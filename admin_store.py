"""
Hidaya Jewellers — Secure Persistent Storage & Auth Module (admin_store.py)

Supports TWO storage backends transparently:
  1. PostgreSQL (DATABASE_URL env var) — REQUIRED for permanent persistence across
     Render restarts & redeploys (works with Render Postgres, Supabase, or Neon).
  2. Local SQLite WAL (.hidaya_admin.db) — automatic local development fallback
     when DATABASE_URL is not configured.

Stores:
  - hidaya_admin_users     (single private admin account, scrypt salted hash)
  - hidaya_admin_sessions  (SHA-256 hashed session tokens + CSRF tokens)
  - hidaya_gold_rates      (manual 24K / 22K / 18K gold rates)
  - hidaya_blog_images     (validated JPG/PNG/WebP image blobs — zero ephemeral FS risk)
  - hidaya_blog_posts      (New Arrivals blog posts with draft/published status)
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import math
import os
import re
import secrets
import sqlite3
import threading
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

IST = timezone(timedelta(hours=5, minutes=30))
BASE_DIR = Path(__file__).resolve().parent
SQLITE_PATH = BASE_DIR / ".hidaya_admin.db"

SESSION_TTL_SECONDS = 12 * 60 * 60  # 12 hours
LOGIN_WINDOW_SECONDS = 15 * 60      # 15 minutes
LOGIN_MAX_FAILURES = 5
MIN_RATE = 1.0
MAX_RATE = 500000.0
MIN_PASSWORD_LEN = 10

MAX_IMAGE_BYTES = 5 * 1024 * 1024   # 5 MB per image
ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}
SAFE_ID_RE = re.compile(r"^[a-f0-9]{12,40}$")
SAFE_ASSET_RE = re.compile(r"^/assets/images/[A-Za-z0-9_./-]+\.(jpg|jpeg|png|webp)$", re.IGNORECASE)
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

# Optional PostgreSQL driver (installed on Render via requirements.txt)
try:
    import psycopg2  # type: ignore
    HAS_PSYCOPG2 = True
except ImportError:
    psycopg2 = None
    HAS_PSYCOPG2 = False


def now_ist_iso() -> str:
    return datetime.now(IST).isoformat(timespec="seconds")


def today_ist_date() -> str:
    return datetime.now(IST).strftime("%Y-%m-%d")


def hash_password(password: str) -> str:
    """Hash password with memory-hard scrypt + 16-byte random salt."""
    salt = secrets.token_bytes(16)
    n, r, p = 16384, 8, 1
    dk = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=n, r=r, p=p, dklen=32)
    return f"scrypt${n}${r}${p}${salt.hex()}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Constant-time verification against stored scrypt hash."""
    try:
        parts = stored_hash.split("$")
        if len(parts) != 6 or parts[0] != "scrypt":
            return False
        n, r, p = int(parts[1]), int(parts[2]), int(parts[3])
        salt = bytes.fromhex(parts[4])
        expected = bytes.fromhex(parts[5])
        actual = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=n, r=r, p=p, dklen=len(expected))
        return hmac.compare_digest(actual, expected)
    except (ValueError, TypeError):
        return False


def hash_session_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def parse_rate_value(val: object) -> float | None:
    """Strictly validate a single positive INR/gram rate."""
    if isinstance(val, bool) or val is None:
        return None
    if isinstance(val, (int, float)):
        num = float(val)
    elif isinstance(val, str):
        cleaned = val.strip().replace(",", "").replace("₹", "").strip()
        if not cleaned:
            return None
        try:
            num = float(cleaned)
        except ValueError:
            return None
    else:
        return None

    if not math.isfinite(num) or num < MIN_RATE or num > MAX_RATE:
        return None
    return round(num, 2)


def validate_rates_payload(payload: object) -> tuple[dict[str, float] | None, str | None]:
    if not isinstance(payload, dict):
        return None, "Invalid request format."
    rates: dict[str, float] = {}
    labels = {"gold24k": "24K", "gold22k": "22K", "gold18k": "18K"}
    for key in ("gold24k", "gold22k", "gold18k"):
        parsed = parse_rate_value(payload.get(key))
        if parsed is None:
            return None, f"Please enter a valid numeric {labels[key]} gold rate between ₹{int(MIN_RATE):,} and ₹{int(MAX_RATE):,} per gram."
        rates[key] = parsed
    return rates, None


def detect_image_mime(raw: bytes) -> str | None:
    """Verify real image magic bytes — never trust client filename or MIME header."""
    if len(raw) < 12:
        return None
    if raw.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if raw.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
        return "image/webp"
    return None


def decode_and_validate_image(data_url_or_b64: str) -> tuple[bytes | None, str | None, str | None]:
    """Returns (raw_bytes, mime_type, error_message)."""
    if not isinstance(data_url_or_b64, str) or not data_url_or_b64.strip():
        return None, None, "No image data provided."
    raw_str = data_url_or_b64.strip()
    if "," in raw_str and raw_str.lower().startswith("data:"):
        header, raw_str = raw_str.split(",", 1)
        if ";base64" not in header.lower():
            return None, None, "Image must be base64-encoded."
    try:
        raw = base64.b64decode(raw_str, validate=True)
    except (ValueError, TypeError):
        return None, None, "Invalid image encoding."
    if len(raw) == 0:
        return None, None, "Uploaded image is empty."
    if len(raw) > MAX_IMAGE_BYTES:
        return None, None, "Image must be 5 MB or smaller."
    mime = detect_image_mime(raw)
    if not mime or mime not in ALLOWED_IMAGE_TYPES:
        return None, None, "Only JPG, JPEG, PNG, and WebP images are allowed."
    return raw, mime, None


def _is_safe_img_ref(val: str) -> bool:
    if not val:
        return False
    if SAFE_ID_RE.match(val):
        return True
    if SAFE_ASSET_RE.match(val) and ".." not in val:
        return True
    return False


def _img_ref_to_url(ref: str) -> str:
    if not ref:
        return ""
    if ref.startswith("/assets/images/"):
        return ref
    return f"/api/blog-images/{ref}"


def sanitize_blog_payload(payload: object) -> tuple[dict[str, Any] | None, str | None]:
    if not isinstance(payload, dict):
        return None, "Invalid request format."

    title = str(payload.get("title") or "").strip()
    if not title:
        return None, "Blog title is required."
    if len(title) > 160:
        return None, "Blog title must be 160 characters or fewer."

    short_desc = str(payload.get("short_description") or "").strip()
    if not short_desc:
        return None, "Short description is required."
    if len(short_desc) > 400:
        return None, "Short description must be 400 characters or fewer."

    content = str(payload.get("content") or "").strip()
    if not content:
        return None, "Blog content is required."
    if len(content) > 25000:
        return None, "Blog content is too long (max 25,000 characters)."

    product_name = str(payload.get("product_name") or "").strip()[:120]

    pub_date = str(payload.get("published_date") or "").strip() or today_ist_date()
    if not DATE_RE.match(pub_date):
        return None, "Publication date must be in YYYY-MM-DD format."

    status = str(payload.get("status") or "draft").strip().lower()
    if status not in ("draft", "published"):
        return None, "Status must be 'draft' or 'published'."

    cover_raw = str(payload.get("cover_image_id") or "").strip()
    cover_id = cover_raw if _is_safe_img_ref(cover_raw) else ""

    gallery_in = payload.get("gallery_image_ids") or []
    gallery_ids: list[str] = []
    if isinstance(gallery_in, list):
        for item in gallery_in[:20]:
            sid = str(item or "").strip()
            if _is_safe_img_ref(sid) and sid not in gallery_ids:
                gallery_ids.append(sid)

    return {
        "title": title,
        "short_description": short_desc,
        "product_name": product_name,
        "cover_image_id": cover_id,
        "gallery_image_ids": gallery_ids,
        "content": content,
        "published_date": pub_date,
        "status": status,
    }, None


def _row_to_post_dict(row: Any, is_sqlite: bool = False) -> dict[str, Any]:
    if is_sqlite:
        gid_raw = row["gallery_image_ids"]
        cover_id = row["cover_image_id"] or ""
        try:
            gids = json.loads(gid_raw) if gid_raw else []
        except json.JSONDecodeError:
            gids = []
        return {
            "id": row["id"],
            "title": row["title"],
            "short_description": row["short_description"],
            "product_name": row["product_name"] or "",
            "cover_image_id": cover_id,
            "cover_image_url": _img_ref_to_url(cover_id),
            "gallery_image_ids": gids,
            "gallery_image_urls": [_img_ref_to_url(g) for g in gids],
            "content": row["content"],
            "published_date": row["published_date"],
            "status": row["status"],
            "created_at": row["created_at"],
            "updated_at": row["updated_at"],
        }
    else:
        (
            pid, title, short_desc, product_name, cover_id,
            gid_raw, content, pub_date, status, created_at, updated_at,
        ) = row
        cover_id = cover_id or ""
        try:
            gids = json.loads(gid_raw) if gid_raw else []
        except json.JSONDecodeError:
            gids = []
        return {
            "id": pid,
            "title": title,
            "short_description": short_desc,
            "product_name": product_name or "",
            "cover_image_id": cover_id,
            "cover_image_url": _img_ref_to_url(cover_id),
            "gallery_image_ids": gids,
            "gallery_image_urls": [_img_ref_to_url(g) for g in gids],
            "content": content,
            "published_date": pub_date,
            "status": status,
            "created_at": created_at,
            "updated_at": updated_at,
        }


class LoginRateLimiter:
    """Thread-safe sliding-window login failure limiter per IP."""

    def __init__(self, max_failures: int = LOGIN_MAX_FAILURES, window_sec: int = LOGIN_WINDOW_SECONDS) -> None:
        self._max = max_failures
        self._window = window_sec
        self._lock = threading.Lock()
        self._failures: dict[str, list[float]] = {}

    def _prune(self, ip: str, now: float) -> list[float]:
        entries = [ts for ts in self._failures.get(ip, []) if (now - ts) < self._window]
        if entries:
            self._failures[ip] = entries
        else:
            self._failures.pop(ip, None)
        return entries

    def check_blocked(self, ip: str) -> int:
        now = time.time()
        with self._lock:
            entries = self._prune(ip, now)
            if len(entries) >= self._max:
                oldest = entries[0]
                return max(1, int(self._window - (now - oldest)))
            return 0

    def record_failure(self, ip: str) -> None:
        now = time.time()
        with self._lock:
            entries = self._prune(ip, now)
            entries.append(now)
            self._failures[ip] = entries

    def record_success(self, ip: str) -> None:
        with self._lock:
            self._failures.pop(ip, None)


class AdminStore:
    """Persistent store for admin auth, gold rates, blog posts, and blog images."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._db_url = (os.environ.get("DATABASE_URL") or "").strip()
        self._use_pg = bool(self._db_url and HAS_PSYCOPG2)
        self._on_render = bool(os.environ.get("RENDER") or os.environ.get("RENDER_SERVICE_ID"))

        if self._db_url and not HAS_PSYCOPG2:
            print(
                "WARNING: DATABASE_URL is set, but psycopg2 is not installed. "
                "Install requirements.txt to enable PostgreSQL persistence.",
                flush=True,
            )

        if self._on_render and not self._use_pg:
            print(
                "WARNING: Running on Render without PostgreSQL (DATABASE_URL). "
                "Local SQLite storage on Render free tier is EPHEMERAL and will reset on redeploy!",
                flush=True,
            )

        self.storage_mode = "postgres" if self._use_pg else "sqlite"
        self.persistent_warning = bool(self._on_render and not self._use_pg)
        self._init_schema()

    def _connect_pg(self) -> Any:
        url = self._db_url
        if url.startswith("postgres://"):
            url = "postgresql://" + url[len("postgres://"):]
        return psycopg2.connect(url, connect_timeout=10)

    def _connect_sqlite(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(SQLITE_PATH), timeout=10, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("PRAGMA foreign_keys=ON;")
        return conn

    def _init_schema(self) -> None:
        with self._lock:
            if self._use_pg:
                conn = self._connect_pg()
                try:
                    with conn:
                        with conn.cursor() as cur:
                            cur.execute(
                                """
                                CREATE TABLE IF NOT EXISTS hidaya_admin_users (
                                    id INTEGER PRIMARY KEY CHECK (id = 1),
                                    username TEXT NOT NULL UNIQUE,
                                    password_hash TEXT NOT NULL,
                                    updated_at TEXT NOT NULL
                                );
                                """
                            )
                            cur.execute(
                                """
                                CREATE TABLE IF NOT EXISTS hidaya_gold_rates (
                                    id INTEGER PRIMARY KEY CHECK (id = 1),
                                    gold24k DOUBLE PRECISION NOT NULL,
                                    gold22k DOUBLE PRECISION NOT NULL,
                                    gold18k DOUBLE PRECISION NOT NULL,
                                    updated_at TEXT NOT NULL,
                                    updated_by TEXT NOT NULL
                                );
                                """
                            )
                            cur.execute(
                                """
                                CREATE TABLE IF NOT EXISTS hidaya_admin_sessions (
                                    token_hash TEXT PRIMARY KEY,
                                    username TEXT NOT NULL,
                                    csrf_token TEXT NOT NULL,
                                    expires_at DOUBLE PRECISION NOT NULL,
                                    created_at TEXT NOT NULL
                                );
                                """
                            )
                            cur.execute(
                                """
                                CREATE TABLE IF NOT EXISTS hidaya_blog_images (
                                    id TEXT PRIMARY KEY,
                                    mime_type TEXT NOT NULL,
                                    data BYTEA NOT NULL,
                                    size_bytes INTEGER NOT NULL,
                                    created_at TEXT NOT NULL
                                );
                                """
                            )
                            cur.execute(
                                """
                                CREATE TABLE IF NOT EXISTS hidaya_blog_posts (
                                    id TEXT PRIMARY KEY,
                                    title TEXT NOT NULL,
                                    short_description TEXT NOT NULL,
                                    product_name TEXT NOT NULL DEFAULT '',
                                    cover_image_id TEXT NOT NULL DEFAULT '',
                                    gallery_image_ids TEXT NOT NULL DEFAULT '[]',
                                    content TEXT NOT NULL,
                                    published_date TEXT NOT NULL,
                                    status TEXT NOT NULL CHECK (status IN ('draft', 'published')),
                                    created_at TEXT NOT NULL,
                                    updated_at TEXT NOT NULL
                                );
                                """
                            )
                finally:
                    conn.close()
            else:
                conn = self._connect_sqlite()
                try:
                    with conn:
                        conn.execute(
                            """
                            CREATE TABLE IF NOT EXISTS hidaya_admin_users (
                                id INTEGER PRIMARY KEY CHECK (id = 1),
                                username TEXT NOT NULL UNIQUE,
                                password_hash TEXT NOT NULL,
                                updated_at TEXT NOT NULL
                            );
                            """
                        )
                        conn.execute(
                            """
                            CREATE TABLE IF NOT EXISTS hidaya_gold_rates (
                                id INTEGER PRIMARY KEY CHECK (id = 1),
                                gold24k REAL NOT NULL,
                                gold22k REAL NOT NULL,
                                gold18k REAL NOT NULL,
                                updated_at TEXT NOT NULL,
                                updated_by TEXT NOT NULL
                            );
                            """
                        )
                        conn.execute(
                            """
                            CREATE TABLE IF NOT EXISTS hidaya_admin_sessions (
                                token_hash TEXT PRIMARY KEY,
                                username TEXT NOT NULL,
                                csrf_token TEXT NOT NULL,
                                expires_at REAL NOT NULL,
                                created_at TEXT NOT NULL
                            );
                            """
                        )
                        conn.execute(
                            """
                            CREATE TABLE IF NOT EXISTS hidaya_blog_images (
                                id TEXT PRIMARY KEY,
                                mime_type TEXT NOT NULL,
                                data BLOB NOT NULL,
                                size_bytes INTEGER NOT NULL,
                                created_at TEXT NOT NULL
                            );
                            """
                        )
                        conn.execute(
                            """
                            CREATE TABLE IF NOT EXISTS hidaya_blog_posts (
                                id TEXT PRIMARY KEY,
                                title TEXT NOT NULL,
                                short_description TEXT NOT NULL,
                                product_name TEXT NOT NULL DEFAULT '',
                                cover_image_id TEXT NOT NULL DEFAULT '',
                                gallery_image_ids TEXT NOT NULL DEFAULT '[]',
                                content TEXT NOT NULL,
                                published_date TEXT NOT NULL,
                                status TEXT NOT NULL CHECK (status IN ('draft', 'published')),
                                created_at TEXT NOT NULL,
                                updated_at TEXT NOT NULL
                            );
                            """
                        )
                finally:
                    conn.close()

    # ---------- Admin Auth & Sessions ----------

    def seed_initial_admin(self, username: str, password: str) -> str:
        username = (username or "").strip()
        if not username or not password:
            return "not_configured"
        pw_hash = hash_password(password)
        ts = now_ist_iso()
        with self._lock:
            if self._use_pg:
                conn = self._connect_pg()
                try:
                    with conn:
                        with conn.cursor() as cur:
                            cur.execute("SELECT id FROM hidaya_admin_users WHERE id = 1")
                            if cur.fetchone():
                                return "already_exists"
                            cur.execute(
                                "INSERT INTO hidaya_admin_users (id, username, password_hash, updated_at) VALUES (1, %s, %s, %s)",
                                (username, pw_hash, ts),
                            )
                            return "seeded"
                finally:
                    conn.close()
            else:
                conn = self._connect_sqlite()
                try:
                    with conn:
                        if conn.execute("SELECT id FROM hidaya_admin_users WHERE id = 1").fetchone():
                            return "already_exists"
                        conn.execute(
                            "INSERT INTO hidaya_admin_users (id, username, password_hash, updated_at) VALUES (1, ?, ?, ?)",
                            (username, pw_hash, ts),
                        )
                        return "seeded"
                finally:
                    conn.close()

    def has_admin_user(self) -> bool:
        with self._lock:
            if self._use_pg:
                conn = self._connect_pg()
                try:
                    with conn.cursor() as cur:
                        cur.execute("SELECT 1 FROM hidaya_admin_users WHERE id = 1")
                        return cur.fetchone() is not None
                finally:
                    conn.close()
            else:
                conn = self._connect_sqlite()
                try:
                    return conn.execute("SELECT 1 FROM hidaya_admin_users WHERE id = 1").fetchone() is not None
                finally:
                    conn.close()

    def authenticate_admin(self, username: str, password: str) -> str | None:
        username_clean = (username or "").strip()
        if not username_clean or not password:
            return None
        with self._lock:
            row = None
            if self._use_pg:
                conn = self._connect_pg()
                try:
                    with conn.cursor() as cur:
                        cur.execute("SELECT username, password_hash FROM hidaya_admin_users WHERE id = 1")
                        row = cur.fetchone()
                finally:
                    conn.close()
            else:
                conn = self._connect_sqlite()
                try:
                    r = conn.execute("SELECT username, password_hash FROM hidaya_admin_users WHERE id = 1").fetchone()
                    if r:
                        row = (r["username"], r["password_hash"])
                finally:
                    conn.close()
        if not row:
            return None
        stored_user, stored_hash = row[0], row[1]
        user_ok = hmac.compare_digest(username_clean.lower().encode("utf-8"), stored_user.lower().encode("utf-8"))
        pw_ok = verify_password(password, stored_hash)
        return stored_user if (user_ok and pw_ok) else None

    def create_session(self, username: str) -> tuple[str, str]:
        raw_token = secrets.token_urlsafe(32)
        csrf_token = secrets.token_urlsafe(24)
        token_hash = hash_session_token(raw_token)
        now = time.time()
        expires_at = now + SESSION_TTL_SECONDS
        created_at = now_ist_iso()
        with self._lock:
            if self._use_pg:
                conn = self._connect_pg()
                try:
                    with conn:
                        with conn.cursor() as cur:
                            cur.execute("DELETE FROM hidaya_admin_sessions WHERE expires_at < %s", (now,))
                            cur.execute(
                                "INSERT INTO hidaya_admin_sessions (token_hash, username, csrf_token, expires_at, created_at) VALUES (%s, %s, %s, %s, %s)",
                                (token_hash, username, csrf_token, expires_at, created_at),
                            )
                finally:
                    conn.close()
            else:
                conn = self._connect_sqlite()
                try:
                    with conn:
                        conn.execute("DELETE FROM hidaya_admin_sessions WHERE expires_at < ?", (now,))
                        conn.execute(
                            "INSERT INTO hidaya_admin_sessions (token_hash, username, csrf_token, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
                            (token_hash, username, csrf_token, expires_at, created_at),
                        )
                finally:
                    conn.close()
        return raw_token, csrf_token

    def get_session(self, raw_token: str | None) -> dict[str, str] | None:
        if not raw_token:
            return None
        token_hash = hash_session_token(raw_token)
        now = time.time()
        with self._lock:
            if self._use_pg:
                conn = self._connect_pg()
                try:
                    with conn.cursor() as cur:
                        cur.execute(
                            "SELECT username, csrf_token, expires_at FROM hidaya_admin_sessions WHERE token_hash = %s",
                            (token_hash,),
                        )
                        row = cur.fetchone()
                        if not row or float(row[2]) < now:
                            return None
                        return {"username": row[0], "csrf_token": row[1], "token_hash": token_hash}
                finally:
                    conn.close()
            else:
                conn = self._connect_sqlite()
                try:
                    r = conn.execute(
                        "SELECT username, csrf_token, expires_at FROM hidaya_admin_sessions WHERE token_hash = ?",
                        (token_hash,),
                    ).fetchone()
                    if not r or float(r["expires_at"]) < now:
                        return None
                    return {"username": r["username"], "csrf_token": r["csrf_token"], "token_hash": token_hash}
                finally:
                    conn.close()

    def delete_session(self, raw_token: str | None) -> None:
        if not raw_token:
            return
        token_hash = hash_session_token(raw_token)
        with self._lock:
            if self._use_pg:
                conn = self._connect_pg()
                try:
                    with conn:
                        with conn.cursor() as cur:
                            cur.execute("DELETE FROM hidaya_admin_sessions WHERE token_hash = %s", (token_hash,))
                finally:
                    conn.close()
            else:
                conn = self._connect_sqlite()
                try:
                    with conn:
                        conn.execute("DELETE FROM hidaya_admin_sessions WHERE token_hash = ?", (token_hash,))
                finally:
                    conn.close()

    def change_password(self, username: str, current_password: str, new_password: str) -> tuple[bool, str]:
        if len(new_password) < MIN_PASSWORD_LEN:
            return False, f"New password must be at least {MIN_PASSWORD_LEN} characters long."
        if current_password == new_password:
            return False, "New password must be different from your current password."
        if not self.authenticate_admin(username, current_password):
            return False, "Current password is incorrect."
        new_hash = hash_password(new_password)
        ts = now_ist_iso()
        with self._lock:
            if self._use_pg:
                conn = self._connect_pg()
                try:
                    with conn:
                        with conn.cursor() as cur:
                            cur.execute(
                                "UPDATE hidaya_admin_users SET password_hash = %s, updated_at = %s WHERE id = 1",
                                (new_hash, ts),
                            )
                            cur.execute("DELETE FROM hidaya_admin_sessions")
                finally:
                    conn.close()
            else:
                conn = self._connect_sqlite()
                try:
                    with conn:
                        conn.execute(
                            "UPDATE hidaya_admin_users SET password_hash = ?, updated_at = ? WHERE id = 1",
                            (new_hash, ts),
                        )
                        conn.execute("DELETE FROM hidaya_admin_sessions")
                finally:
                    conn.close()
        return True, "Password updated successfully."

    # ---------- Gold Rates ----------

    def get_manual_rates(self) -> dict[str, Any] | None:
        with self._lock:
            if self._use_pg:
                conn = self._connect_pg()
                try:
                    with conn.cursor() as cur:
                        cur.execute(
                            "SELECT gold24k, gold22k, gold18k, updated_at, updated_by FROM hidaya_gold_rates WHERE id = 1"
                        )
                        row = cur.fetchone()
                        if not row:
                            return None
                        return {
                            "rates": {
                                "gold24k": round(float(row[0]), 2),
                                "gold22k": round(float(row[1]), 2),
                                "gold18k": round(float(row[2]), 2),
                            },
                            "updated_at": row[3],
                            "updated_by": row[4],
                        }
                finally:
                    conn.close()
            else:
                conn = self._connect_sqlite()
                try:
                    r = conn.execute(
                        "SELECT gold24k, gold22k, gold18k, updated_at, updated_by FROM hidaya_gold_rates WHERE id = 1"
                    ).fetchone()
                    if not r:
                        return None
                    return {
                        "rates": {
                            "gold24k": round(float(r["gold24k"]), 2),
                            "gold22k": round(float(r["gold22k"]), 2),
                            "gold18k": round(float(r["gold18k"]), 2),
                        },
                        "updated_at": r["updated_at"],
                        "updated_by": r["updated_by"],
                    }
                finally:
                    conn.close()

    def seed_initial_rates(self, rates: dict[str, float], updated_by: str = "system_seed") -> str:
        """
        Seeds initial showroom gold rates ONLY if no manual rates exist yet.
        NEVER overwrites rates saved later by the owner in /admin.
        """
        if self.get_manual_rates() is not None:
            return "already_exists"
        self.save_manual_rates(rates, updated_by)
        return "seeded"

    def save_manual_rates(self, rates: dict[str, float], updated_by: str) -> dict[str, Any]:
        ts = now_ist_iso()
        with self._lock:
            if self._use_pg:
                conn = self._connect_pg()
                try:
                    with conn:
                        with conn.cursor() as cur:
                            cur.execute(
                                """
                                INSERT INTO hidaya_gold_rates (id, gold24k, gold22k, gold18k, updated_at, updated_by)
                                VALUES (1, %s, %s, %s, %s, %s)
                                ON CONFLICT (id) DO UPDATE SET
                                    gold24k = EXCLUDED.gold24k,
                                    gold22k = EXCLUDED.gold22k,
                                    gold18k = EXCLUDED.gold18k,
                                    updated_at = EXCLUDED.updated_at,
                                    updated_by = EXCLUDED.updated_by
                                """,
                                (rates["gold24k"], rates["gold22k"], rates["gold18k"], ts, updated_by),
                            )
                finally:
                    conn.close()
            else:
                conn = self._connect_sqlite()
                try:
                    with conn:
                        conn.execute(
                            """
                            INSERT INTO hidaya_gold_rates (id, gold24k, gold22k, gold18k, updated_at, updated_by)
                            VALUES (1, ?, ?, ?, ?, ?)
                            ON CONFLICT(id) DO UPDATE SET
                                gold24k = excluded.gold24k,
                                gold22k = excluded.gold22k,
                                gold18k = excluded.gold18k,
                                updated_at = excluded.updated_at,
                                updated_by = excluded.updated_by
                            """,
                            (rates["gold24k"], rates["gold22k"], rates["gold18k"], ts, updated_by),
                        )
                finally:
                    conn.close()
        return {
            "rates": {
                "gold24k": round(float(rates["gold24k"]), 2),
                "gold22k": round(float(rates["gold22k"]), 2),
                "gold18k": round(float(rates["gold18k"]), 2),
            },
            "updated_at": ts,
            "updated_by": updated_by,
        }

    # ---------- Blog Images (Persistent DB Blob Storage) ----------

    def save_blog_image(self, raw_bytes: bytes, mime_type: str) -> dict[str, Any]:
        image_id = secrets.token_hex(16)
        ts = now_ist_iso()
        size = len(raw_bytes)
        with self._lock:
            if self._use_pg:
                conn = self._connect_pg()
                try:
                    with conn:
                        with conn.cursor() as cur:
                            cur.execute(
                                "INSERT INTO hidaya_blog_images (id, mime_type, data, size_bytes, created_at) VALUES (%s, %s, %s, %s, %s)",
                                (image_id, mime_type, psycopg2.Binary(raw_bytes), size, ts),
                            )
                finally:
                    conn.close()
            else:
                conn = self._connect_sqlite()
                try:
                    with conn:
                        conn.execute(
                            "INSERT INTO hidaya_blog_images (id, mime_type, data, size_bytes, created_at) VALUES (?, ?, ?, ?, ?)",
                            (image_id, mime_type, raw_bytes, size, ts),
                        )
                finally:
                    conn.close()
        return {"id": image_id, "url": f"/api/blog-images/{image_id}", "mime_type": mime_type, "size_bytes": size}

    def get_blog_image(self, image_id: str) -> tuple[bytes, str] | None:
        if not SAFE_ID_RE.match(image_id or ""):
            return None
        with self._lock:
            if self._use_pg:
                conn = self._connect_pg()
                try:
                    with conn.cursor() as cur:
                        cur.execute("SELECT data, mime_type FROM hidaya_blog_images WHERE id = %s", (image_id,))
                        row = cur.fetchone()
                        if not row:
                            return None
                        return bytes(row[0]), str(row[1])
                finally:
                    conn.close()
            else:
                conn = self._connect_sqlite()
                try:
                    r = conn.execute("SELECT data, mime_type FROM hidaya_blog_images WHERE id = ?", (image_id,)).fetchone()
                    if not r:
                        return None
                    return bytes(r["data"]), str(r["mime_type"])
                finally:
                    conn.close()

    # ---------- Blog Posts (CRUD + Draft/Published) ----------

    def list_blog_posts(self, published_only: bool = False) -> list[dict[str, Any]]:
        with self._lock:
            if self._use_pg:
                conn = self._connect_pg()
                try:
                    with conn.cursor() as cur:
                        if published_only:
                            cur.execute(
                                """
                                SELECT id, title, short_description, product_name, cover_image_id,
                                       gallery_image_ids, content, published_date, status, created_at, updated_at
                                FROM hidaya_blog_posts
                                WHERE status = 'published'
                                ORDER BY published_date DESC, updated_at DESC
                                """
                            )
                        else:
                            cur.execute(
                                """
                                SELECT id, title, short_description, product_name, cover_image_id,
                                       gallery_image_ids, content, published_date, status, created_at, updated_at
                                FROM hidaya_blog_posts
                                ORDER BY published_date DESC, updated_at DESC
                                """
                            )
                        return [_row_to_post_dict(r, is_sqlite=False) for r in cur.fetchall()]
                finally:
                    conn.close()
            else:
                conn = self._connect_sqlite()
                try:
                    if published_only:
                        rows = conn.execute(
                            """
                            SELECT id, title, short_description, product_name, cover_image_id,
                                   gallery_image_ids, content, published_date, status, created_at, updated_at
                            FROM hidaya_blog_posts
                            WHERE status = 'published'
                            ORDER BY published_date DESC, updated_at DESC
                            """
                        ).fetchall()
                    else:
                        rows = conn.execute(
                            """
                            SELECT id, title, short_description, product_name, cover_image_id,
                                   gallery_image_ids, content, published_date, status, created_at, updated_at
                            FROM hidaya_blog_posts
                            ORDER BY published_date DESC, updated_at DESC
                            """
                        ).fetchall()
                    return [_row_to_post_dict(r, is_sqlite=True) for r in rows]
                finally:
                    conn.close()

    def get_blog_post(self, post_id: str, published_only: bool = False) -> dict[str, Any] | None:
        if not SAFE_ID_RE.match(post_id or ""):
            return None
        with self._lock:
            if self._use_pg:
                conn = self._connect_pg()
                try:
                    with conn.cursor() as cur:
                        if published_only:
                            cur.execute(
                                """
                                SELECT id, title, short_description, product_name, cover_image_id,
                                       gallery_image_ids, content, published_date, status, created_at, updated_at
                                FROM hidaya_blog_posts WHERE id = %s AND status = 'published'
                                """,
                                (post_id,),
                            )
                        else:
                            cur.execute(
                                """
                                SELECT id, title, short_description, product_name, cover_image_id,
                                       gallery_image_ids, content, published_date, status, created_at, updated_at
                                FROM hidaya_blog_posts WHERE id = %s
                                """,
                                (post_id,),
                            )
                        row = cur.fetchone()
                        return _row_to_post_dict(row, is_sqlite=False) if row else None
                finally:
                    conn.close()
            else:
                conn = self._connect_sqlite()
                try:
                    if published_only:
                        r = conn.execute(
                            """
                            SELECT id, title, short_description, product_name, cover_image_id,
                                   gallery_image_ids, content, published_date, status, created_at, updated_at
                            FROM hidaya_blog_posts WHERE id = ? AND status = 'published'
                            """,
                            (post_id,),
                        ).fetchone()
                    else:
                        r = conn.execute(
                            """
                            SELECT id, title, short_description, product_name, cover_image_id,
                                   gallery_image_ids, content, published_date, status, created_at, updated_at
                            FROM hidaya_blog_posts WHERE id = ?
                            """,
                            (post_id,),
                        ).fetchone()
                    return _row_to_post_dict(r, is_sqlite=True) if r else None
                finally:
                    conn.close()

    def create_blog_post(self, clean: dict[str, Any]) -> dict[str, Any]:
        post_id = secrets.token_hex(8)
        ts = now_ist_iso()
        gids_json = json.dumps(clean["gallery_image_ids"])
        with self._lock:
            if self._use_pg:
                conn = self._connect_pg()
                try:
                    with conn:
                        with conn.cursor() as cur:
                            cur.execute(
                                """
                                INSERT INTO hidaya_blog_posts (
                                    id, title, short_description, product_name, cover_image_id,
                                    gallery_image_ids, content, published_date, status, created_at, updated_at
                                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                                """,
                                (
                                    post_id, clean["title"], clean["short_description"], clean["product_name"],
                                    clean["cover_image_id"], gids_json, clean["content"],
                                    clean["published_date"], clean["status"], ts, ts,
                                ),
                            )
                finally:
                    conn.close()
            else:
                conn = self._connect_sqlite()
                try:
                    with conn:
                        conn.execute(
                            """
                            INSERT INTO hidaya_blog_posts (
                                id, title, short_description, product_name, cover_image_id,
                                gallery_image_ids, content, published_date, status, created_at, updated_at
                            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                            """,
                            (
                                post_id, clean["title"], clean["short_description"], clean["product_name"],
                                clean["cover_image_id"], gids_json, clean["content"],
                                clean["published_date"], clean["status"], ts, ts,
                            ),
                        )
                finally:
                    conn.close()
        return self.get_blog_post(post_id) or {}

    def update_blog_post(self, post_id: str, clean: dict[str, Any]) -> dict[str, Any] | None:
        if not SAFE_ID_RE.match(post_id or ""):
            return None
        ts = now_ist_iso()
        gids_json = json.dumps(clean["gallery_image_ids"])
        with self._lock:
            if self._use_pg:
                conn = self._connect_pg()
                try:
                    with conn:
                        with conn.cursor() as cur:
                            cur.execute(
                                """
                                UPDATE hidaya_blog_posts SET
                                    title = %s,
                                    short_description = %s,
                                    product_name = %s,
                                    cover_image_id = %s,
                                    gallery_image_ids = %s,
                                    content = %s,
                                    published_date = %s,
                                    status = %s,
                                    updated_at = %s
                                WHERE id = %s
                                """,
                                (
                                    clean["title"], clean["short_description"], clean["product_name"],
                                    clean["cover_image_id"], gids_json, clean["content"],
                                    clean["published_date"], clean["status"], ts, post_id,
                                ),
                            )
                            if cur.rowcount == 0:
                                return None
                finally:
                    conn.close()
            else:
                conn = self._connect_sqlite()
                try:
                    with conn:
                        cur = conn.execute(
                            """
                            UPDATE hidaya_blog_posts SET
                                title = ?,
                                short_description = ?,
                                product_name = ?,
                                cover_image_id = ?,
                                gallery_image_ids = ?,
                                content = ?,
                                published_date = ?,
                                status = ?,
                                updated_at = ?
                            WHERE id = ?
                            """,
                            (
                                clean["title"], clean["short_description"], clean["product_name"],
                                clean["cover_image_id"], gids_json, clean["content"],
                                clean["published_date"], clean["status"], ts, post_id,
                            ),
                        )
                        if cur.rowcount == 0:
                            return None
                finally:
                    conn.close()
        return self.get_blog_post(post_id)

    def set_blog_post_status(self, post_id: str, status: str) -> dict[str, Any] | None:
        if not SAFE_ID_RE.match(post_id or "") or status not in ("draft", "published"):
            return None
        ts = now_ist_iso()
        with self._lock:
            if self._use_pg:
                conn = self._connect_pg()
                try:
                    with conn:
                        with conn.cursor() as cur:
                            cur.execute(
                                "UPDATE hidaya_blog_posts SET status = %s, updated_at = %s WHERE id = %s",
                                (status, ts, post_id),
                            )
                            if cur.rowcount == 0:
                                return None
                finally:
                    conn.close()
            else:
                conn = self._connect_sqlite()
                try:
                    with conn:
                        cur = conn.execute(
                            "UPDATE hidaya_blog_posts SET status = ?, updated_at = ? WHERE id = ?",
                            (status, ts, post_id),
                        )
                        if cur.rowcount == 0:
                            return None
                finally:
                    conn.close()
        return self.get_blog_post(post_id)

    def delete_blog_post(self, post_id: str) -> bool:
        if not SAFE_ID_RE.match(post_id or ""):
            return False
        with self._lock:
            if self._use_pg:
                conn = self._connect_pg()
                try:
                    with conn:
                        with conn.cursor() as cur:
                            cur.execute("DELETE FROM hidaya_blog_posts WHERE id = %s", (post_id,))
                            return cur.rowcount > 0
                finally:
                    conn.close()
            else:
                conn = self._connect_sqlite()
                try:
                    with conn:
                        cur = conn.execute("DELETE FROM hidaya_blog_posts WHERE id = ?", (post_id,))
                        return cur.rowcount > 0
                finally:
                    conn.close()
