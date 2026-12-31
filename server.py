#!/usr/bin/env python3
"""
Hidaya Jewellers — Lightweight Server, Secure Admin Gold Rate Backend
& Nebula Metals Fallback Proxy.

Run locally:
    python server.py

Routes:
    GET  /admin                     Private mobile-first Admin Panel UI
    POST /api/admin/login           Authenticate admin (rate-limited, HttpOnly cookie)
    POST /api/admin/logout          End session (auth + CSRF)
    GET  /api/admin/session         Session & CSRF status
    GET  /api/admin/gold-rates      Read saved manual gold rates (auth required)
    POST /api/admin/gold-rates      Save manual gold rates permanently (auth + CSRF)
    POST /api/admin/change-password Change admin password & revoke old sessions (auth + CSRF)
    GET  /api/gold-rates            Public read-only rates (manual-first, Nebula fallback)
    GET  /api/gold-rate             Legacy alias of /api/gold-rates
"""

from __future__ import annotations

import hmac
import http.cookies
import json
import math
import mimetypes
import os
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from admin_store import (
    SESSION_TTL_SECONDS,
    AdminStore,
    LoginRateLimiter,
    decode_and_validate_image,
    sanitize_blog_payload,
    validate_rates_payload,
)

BASE_DIR = Path(__file__).resolve().parent
ENV_FILE = BASE_DIR / ".env"
CACHE_FILE = BASE_DIR / ".gold_rate_cache.json"
ADMIN_HTML_FILE = BASE_DIR / "admin.html"

NEBULA_BASE_URL = "https://workspace.nebulaapi.com/gold_price"
NEBULA_PARAMS = {
    "level": "retail",
    "rate": "daily",
    "city": "Greater Mumbai",
}
REQUEST_TIMEOUT_SEC = 10
RETRY_COOLDOWN_SEC = 300  # Avoid burning API credits on repeated failures
MAX_JSON_BODY_BYTES = 64 * 1024
MAX_UPLOAD_BODY_BYTES = 8 * 1024 * 1024  # Allows ~5 MB image as base64 JSON
SESSION_COOKIE_NAME = "hidaya_admin_session"

DEFAULT_ALLOWED_ORIGINS = (
    "https://hidaya-jewellers-1.onrender.com",
    "https://hidaya-jewellers.onrender.com",
)


def get_allowed_origins() -> set[str]:
    origins = {o.rstrip("/").lower() for o in DEFAULT_ALLOWED_ORIGINS}
    extra = (os.environ.get("ALLOWED_ORIGINS") or "").strip()
    if extra:
        for item in extra.split(","):
            cleaned = item.strip().rstrip("/").lower()
            if cleaned:
                origins.add(cleaned)
    return origins

IST = timezone(timedelta(hours=5, minutes=30))

# Block direct HTTP access to sensitive local files & backend code
BLOCKED_NAMES = {
    ".env",
    ".env.local",
    ".env.example",
    ".gitignore",
    ".gold_rate_cache.json",
    ".hidaya_admin.db",
    ".hidaya_admin.db-wal",
    ".hidaya_admin.db-shm",
    "server.py",
    "admin_store.py",
    "requirements.txt",
    "render.yaml",
}

_cache_lock = threading.Lock()
_last_attempt_ts = 0.0
_admin_store: AdminStore | None = None
_login_limiter = LoginRateLimiter()

mimetypes.add_type("video/mp4", ".mp4")
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("application/json", ".json")


def load_env_file(path: Path) -> None:
    """Minimal safe .env parser — loads only keys not already set in os.environ."""
    if not path.is_file():
        return
    try:
        for raw_line in path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = val
    except OSError:
        pass


def get_api_key() -> str:
    load_env_file(ENV_FILE)
    key = (os.environ.get("NEBULA_API_KEY") or "").strip()
    if not key or key.upper() in {"YOUR_SECRET_API_KEY", "REPLACE_ME"}:
        return ""
    return key


def get_store() -> AdminStore:
    global _admin_store
    if _admin_store is None:
        load_env_file(ENV_FILE)
        _admin_store = AdminStore()
        init_user = (os.environ.get("ADMIN_USERNAME") or "").strip()
        init_pass = (os.environ.get("ADMIN_PASSWORD") or "").strip()
        if init_user and init_pass:
            seed_status = _admin_store.seed_initial_admin(init_user, init_pass)
            if seed_status == "seeded":
                print(f"Initial admin account created in {_admin_store.storage_mode} store.", flush=True)
            elif seed_status == "already_exists":
                print(f"Existing admin account preserved in {_admin_store.storage_mode} store.", flush=True)
        elif not _admin_store.has_admin_user():
            print(
                "Note: Set ADMIN_USERNAME and ADMIN_PASSWORD environment variables to enable /admin login.",
                flush=True,
            )
        # Seed initial showroom rates ONLY when DB has no saved rates yet
        rate_seed = _admin_store.seed_initial_rates(
            {"gold24k": 12665.00, "gold22k": 11610.00, "gold18k": 9499.00},
            updated_by="Initial Showroom Rate",
        )
        if rate_seed == "seeded":
            print(f"Initial showroom gold rates seeded in {_admin_store.storage_mode} store.", flush=True)
    return _admin_store


def today_ist_str() -> str:
    return datetime.now(IST).strftime("%Y-%m-%d")


def read_cache() -> dict | None:
    if not CACHE_FILE.is_file():
        return None
    try:
        data = json.loads(CACHE_FILE.read_text(encoding="utf-8"))
        if isinstance(data, dict) and _is_valid_rates(data.get("rates")):
            return data
    except (OSError, json.JSONDecodeError):
        pass
    return None


def write_cache(record: dict) -> None:
    try:
        tmp = CACHE_FILE.with_suffix(".tmp")
        tmp.write_text(json.dumps(record, indent=2), encoding="utf-8")
        tmp.replace(CACHE_FILE)
    except OSError:
        pass


def _positive_number(val: object) -> float | None:
    if isinstance(val, bool):
        return None
    if isinstance(val, (int, float)):
        num = float(val)
        return num if math.isfinite(num) and num > 0 else None
    if isinstance(val, str):
        try:
            num = float(val.strip().replace(",", ""))
            return num if math.isfinite(num) and num > 0 else None
        except ValueError:
            return None
    return None


def _is_valid_rates(rates: object) -> bool:
    if not isinstance(rates, dict):
        return False
    return all(
        _positive_number(rates.get(k)) is not None
        for k in ("gold24k", "gold22k", "gold18k")
    )


def _extract_nebula_rates(payload: object) -> tuple[dict | None, str | None]:
    """Validate strictly against prices.gold{24k,22k,18k}.basePricePerGram."""
    if not isinstance(payload, dict):
        return None, None
    prices = payload.get("prices")
    if not isinstance(prices, dict):
        return None, None

    r24 = _positive_number((prices.get("gold24k") or {}).get("basePricePerGram") if isinstance(prices.get("gold24k"), dict) else None)
    r22 = _positive_number((prices.get("gold22k") or {}).get("basePricePerGram") if isinstance(prices.get("gold22k"), dict) else None)
    r18 = _positive_number((prices.get("gold18k") or {}).get("basePricePerGram") if isinstance(prices.get("gold18k"), dict) else None)

    if r24 is None or r22 is None or r18 is None:
        return None, None

    provider_date = None
    for field in ("date", "updatedAt", "lastUpdated", "timestamp"):
        v = payload.get(field)
        if isinstance(v, str) and v.strip():
            provider_date = v.strip()
            break

    return (
        {
            "gold24k": round(r24, 2),
            "gold22k": round(r22, 2),
            "gold18k": round(r18, 2),
        },
        provider_date,
    )


def fetch_nebula_rates(api_key: str) -> tuple[dict | None, str | None, str | None]:
    """Returns (rates_dict, provider_date, error_code)."""
    url = f"{NEBULA_BASE_URL}?{urllib.parse.urlencode(NEBULA_PARAMS)}"
    req = urllib.request.Request(
        url,
        headers={
            "x-api-key": api_key,
            "Accept": "application/json",
            "User-Agent": "HidayaJewellersProxy/2.0",
        },
        method="GET",
    )
    try:
        with urllib.request.urlopen(req, timeout=REQUEST_TIMEOUT_SEC) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            payload = json.loads(raw)
    except urllib.error.HTTPError as err:
        if err.code in (401, 403):
            return None, None, "auth_error"
        return None, None, f"http_{err.code}"
    except (urllib.error.URLError, TimeoutError, OSError):
        return None, None, "network_error"
    except json.JSONDecodeError:
        return None, None, "invalid_response"

    rates, provider_date = _extract_nebula_rates(payload)
    if not rates:
        return None, None, "invalid_response"
    return rates, provider_date, None


def get_nebula_fallback_response(force_refresh: bool = False) -> dict:
    """Thread-safe daily IST cache + graceful fallback (never overrides manual rates)."""
    global _last_attempt_ts
    today = today_ist_str()

    with _cache_lock:
        cached = read_cache()
        if cached and not force_refresh and cached.get("cache_date_ist") == today:
            return {
                "status": "ok",
                "source": "market_api",
                "cached": True,
                "city": cached.get("city", NEBULA_PARAMS["city"]),
                "currency": "INR",
                "unit": "gram",
                "rates": cached["rates"],
                "updated_at": cached.get("fetched_at"),
                "provider_date": cached.get("provider_date"),
            }

        api_key = get_api_key()
        if not api_key:
            if cached:
                return {
                    "status": "cached_fallback",
                    "source": "market_api",
                    "reason": "missing_api_key",
                    "city": cached.get("city", NEBULA_PARAMS["city"]),
                    "currency": "INR",
                    "unit": "gram",
                    "rates": cached["rates"],
                    "updated_at": cached.get("fetched_at"),
                    "provider_date": cached.get("provider_date"),
                }
            return {
                "status": "unavailable",
                "source": "none",
                "reason": "missing_api_key",
                "currency": "INR",
                "unit": "gram",
            }

        now_ts = time.time()
        if not force_refresh and (now_ts - _last_attempt_ts) < RETRY_COOLDOWN_SEC:
            if cached:
                return {
                    "status": "cached_fallback",
                    "source": "market_api",
                    "reason": "cooldown",
                    "city": cached.get("city", NEBULA_PARAMS["city"]),
                    "currency": "INR",
                    "unit": "gram",
                    "rates": cached["rates"],
                    "updated_at": cached.get("fetched_at"),
                    "provider_date": cached.get("provider_date"),
                }
            return {
                "status": "unavailable",
                "source": "none",
                "reason": "temporarily_unavailable",
                "currency": "INR",
                "unit": "gram",
            }

        _last_attempt_ts = now_ts
        rates, provider_date, err_code = fetch_nebula_rates(api_key)

        if rates:
            fetched_at = datetime.now(IST).isoformat(timespec="seconds")
            record = {
                "city": NEBULA_PARAMS["city"],
                "currency": "INR",
                "unit": "gram",
                "rates": rates,
                "fetched_at": fetched_at,
                "provider_date": provider_date,
                "cache_date_ist": today,
            }
            write_cache(record)
            return {
                "status": "ok",
                "source": "market_api",
                "cached": False,
                "city": record["city"],
                "currency": "INR",
                "unit": "gram",
                "rates": rates,
                "updated_at": fetched_at,
                "provider_date": provider_date,
            }

        if cached:
            return {
                "status": "cached_fallback",
                "source": "market_api",
                "reason": err_code or "api_error",
                "city": cached.get("city", NEBULA_PARAMS["city"]),
                "currency": "INR",
                "unit": "gram",
                "rates": cached["rates"],
                "updated_at": cached.get("fetched_at"),
                "provider_date": cached.get("provider_date"),
            }

        return {
            "status": "unavailable",
            "source": "none",
            "reason": err_code or "api_error",
            "currency": "INR",
            "unit": "gram",
        }


def get_public_gold_rates() -> dict:
    """
    Manual admin rates are ALWAYS the primary source.
    Nebula Metals API is only consulted when NO manual rates have ever been saved.
    Never exposes admin usernames, password hashes, session tokens, or API keys.
    """
    manual = get_store().get_manual_rates()
    if manual and _is_valid_rates(manual.get("rates")):
        return {
            "status": "ok",
            "source": "manual",
            "currency": "INR",
            "unit": "gram",
            "rates": manual["rates"],
            "updated_at": manual.get("updated_at"),
        }
    return get_nebula_fallback_response(force_refresh=False)


class HidayaRequestHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE_DIR), **kwargs)

    def _client_ip(self) -> str:
        xff = self.headers.get("X-Forwarded-For") or ""
        if xff:
            return xff.split(",")[0].strip()
        return self.client_address[0] if self.client_address else "unknown"

    def _is_secure_request(self) -> bool:
        proto = (self.headers.get("X-Forwarded-Proto") or "").lower()
        if proto == "https":
            return True
        if os.environ.get("RENDER") or os.environ.get("RENDER_SERVICE_ID"):
            return True
        return False

    def _cors_origin(self) -> str | None:
        origin = (self.headers.get("Origin") or "").strip().rstrip("/")
        if not origin:
            return None
        origin_lc = origin.lower()
        host = (self.headers.get("Host") or "").strip().lower()
        parsed = urllib.parse.urlparse(origin_lc)
        if parsed.netloc == host:
            return origin
        if origin_lc in get_allowed_origins():
            return origin
        return None

    def _add_cors_headers(self) -> None:
        allow_origin = self._cors_origin()
        if allow_origin:
            self.send_header("Access-Control-Allow-Origin", allow_origin)
            self.send_header("Access-Control-Allow-Credentials", "true")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, Accept, X-CSRF-Token")
            self.send_header("Vary", "Origin")

    def _add_security_headers(self, no_store: bool = False, deny_frame: bool = False) -> None:
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "same-origin")
        if deny_frame:
            self.send_header("X-Frame-Options", "DENY")
        if no_store:
            self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
            self.send_header("Pragma", "no-cache")

    def _send_json(
        self,
        status_code: int,
        payload: dict,
        extra_headers: list[tuple[str, str]] | None = None,
    ) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self._add_security_headers(no_store=True, deny_frame=True)
        self._add_cors_headers()
        if extra_headers:
            for k, v in extra_headers:
                self.send_header(k, v)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _send_html_file(self, path: Path, no_store: bool = True, deny_frame: bool = True) -> None:
        if not path.is_file():
            self._send_json(404, {"error": "Not found"})
            return
        body = path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self._add_security_headers(no_store=no_store, deny_frame=deny_frame)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _build_session_cookie(self, value: str, max_age: int) -> str:
        parts = [
            f"{SESSION_COOKIE_NAME}={value}",
            "Path=/",
            "HttpOnly",
            "SameSite=Lax",
            f"Max-Age={max_age}",
        ]
        if self._is_secure_request():
            parts.append("Secure")
        return "; ".join(parts)

    def _get_session_token(self) -> str | None:
        cookie_hdr = self.headers.get("Cookie")
        if not cookie_hdr:
            return None
        jar = http.cookies.SimpleCookie()
        try:
            jar.load(cookie_hdr)
        except http.cookies.CookieError:
            return None
        morsel = jar.get(SESSION_COOKIE_NAME)
        return morsel.value if morsel else None

    def _require_session(self) -> dict | None:
        token = self._get_session_token()
        session = get_store().get_session(token)
        if not session:
            self._send_json(401, {"error": "Authentication required. Please log in."})
            return None
        return session

    def _check_origin(self) -> bool:
        origin = (self.headers.get("Origin") or "").strip().rstrip("/")
        if not origin:
            return True
        return self._cors_origin() is not None

    def do_OPTIONS(self) -> None:
        allow_origin = self._cors_origin()
        if not allow_origin and self.headers.get("Origin"):
            self._send_json(403, {"error": "Origin not allowed."})
            return
        self.send_response(204)
        self._add_security_headers(no_store=True, deny_frame=True)
        self._add_cors_headers()
        self.send_header("Content-Length", "0")
        self.end_headers()

    def _require_csrf(self, session: dict) -> bool:
        if not self._check_origin():
            self._send_json(403, {"error": "Cross-origin request blocked."})
            return False
        provided = (self.headers.get("X-CSRF-Token") or "").strip()
        expected = session.get("csrf_token") or ""
        if not provided or not expected or not hmac.compare_digest(provided, expected):
            self._send_json(403, {"error": "Invalid security token. Please refresh the page."})
            return False
        return True

    def _read_json_body(self, max_bytes: int = MAX_JSON_BODY_BYTES) -> dict | None:
        raw_len = self.headers.get("Content-Length")
        if not raw_len:
            return {}
        try:
            length = int(raw_len)
        except ValueError:
            self._send_json(400, {"error": "Invalid Content-Length."})
            return None
        if length < 0 or length > max_bytes:
            self._send_json(413, {"error": "Request body too large."})
            return None
        if length == 0:
            return {}
        raw = self.rfile.read(length)
        try:
            data = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            self._send_json(400, {"error": "Invalid JSON body."})
            return None
        if not isinstance(data, dict):
            self._send_json(400, {"error": "Expected a JSON object."})
            return None
        return data

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        req_path = parsed.path

        # Dedicated mobile-first Admin Panel route
        if req_path in ("/admin", "/admin/"):
            self._send_html_file(ADMIN_HTML_FILE, no_store=True, deny_frame=True)
            return

        # Public read-only gold rate endpoints (manual-first, never leaks secrets)
        if req_path in ("/api/gold-rates", "/api/gold-rate"):
            data = get_public_gold_rates()
            code = 200 if data["status"] in ("ok", "cached_fallback") else 503
            self._send_json(code, data)
            return

        # Public read-only blog posts (PUBLISHED ONLY — drafts never visible!)
        if req_path == "/api/blog-posts":
            posts = get_store().list_blog_posts(published_only=True)
            self._send_json(200, {"status": "ok", "posts": posts})
            return

        if req_path.startswith("/api/blog-posts/"):
            post_id = req_path[len("/api/blog-posts/"):].strip("/")
            post = get_store().get_blog_post(post_id, published_only=True)
            if not post:
                self._send_json(404, {"error": "Article not found."})
                return
            self._send_json(200, {"status": "ok", "post": post})
            return

        # Public validated blog image serving (magic-byte checked on upload)
        if req_path.startswith("/api/blog-images/"):
            image_id = req_path[len("/api/blog-images/"):].strip("/")
            found = get_store().get_blog_image(image_id)
            if not found:
                self._send_json(404, {"error": "Image not found."})
                return
            img_bytes, mime_type = found
            self.send_response(200)
            self.send_header("Content-Type", mime_type)
            self.send_header("X-Content-Type-Options", "nosniff")
            self._add_cors_headers()
            self.send_header("Cache-Control", "public, max-age=31536000, immutable")
            self.send_header("Content-Length", str(len(img_bytes)))
            self.end_headers()
            self.wfile.write(img_bytes)
            return

        # Admin list all blog posts (drafts + published, auth required)
        if req_path == "/api/admin/blog-posts":
            session = self._require_session()
            if not session:
                return
            posts = get_store().list_blog_posts(published_only=False)
            self._send_json(200, {"status": "ok", "posts": posts})
            return

        # Admin session check
        if req_path == "/api/admin/session":
            store = get_store()
            token = self._get_session_token()
            session = store.get_session(token)
            if not session:
                self._send_json(200, {
                    "authenticated": False,
                    "configured": store.has_admin_user(),
                })
                return
            self._send_json(200, {
                "authenticated": True,
                "username": session["username"],
                "csrf_token": session["csrf_token"],
                "storage_mode": store.storage_mode,
                "persistent_warning": store.persistent_warning,
            })
            return

        # Admin read current rates (includes market reference rate separately!)
        if req_path == "/api/admin/gold-rates":
            session = self._require_session()
            if not session:
                return
            store = get_store()
            manual = store.get_manual_rates()
            market = get_nebula_fallback_response(force_refresh=False)
            market_rates = market.get("rates") if market and market.get("rates") else None
            self._send_json(200, {
                "status": "ok",
                "source": "manual" if manual else (market.get("source") if market else "none"),
                "rates": manual["rates"] if manual else market_rates,
                "updated_at": manual.get("updated_at") if manual else (market.get("updated_at") if market else None),
                "market_rates": market_rates,
                "market_city": market.get("city", NEBULA_PARAMS["city"]) if market else NEBULA_PARAMS["city"],
                "market_date": market.get("provider_date") if market else None,
                "storage_mode": store.storage_mode,
                "persistent_warning": store.persistent_warning,
            })
            return

        # Protect local secrets, backend code, DB, and cache from static access
        basename = os.path.basename(urllib.parse.unquote(req_path)).lower()
        if basename in BLOCKED_NAMES or basename.startswith(".env") or basename.endswith(".db"):
            self._send_json(403, {"error": "Forbidden"})
            return

        super().do_GET()

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        req_path = parsed.path

        if req_path == "/api/admin/login":
            if not self._check_origin():
                self._send_json(403, {"error": "Cross-origin request blocked."})
                return
            ip = self._client_ip()
            retry_after = _login_limiter.check_blocked(ip)
            if retry_after > 0:
                self._send_json(
                    429,
                    {
                        "error": f"Too many failed attempts. Please wait {retry_after} seconds and try again.",
                        "retry_after": retry_after,
                    },
                )
                return

            body = self._read_json_body()
            if body is None:
                return

            store = get_store()
            if not store.has_admin_user():
                self._send_json(
                    503,
                    {"error": "Admin credentials are not configured yet on the server."},
                )
                return

            username = str(body.get("username") or "").strip()
            password = str(body.get("password") or "")
            authed_user = store.authenticate_admin(username, password)
            if not authed_user:
                _login_limiter.record_failure(ip)
                self._send_json(401, {"error": "Invalid username or password."})
                return

            _login_limiter.record_success(ip)
            raw_token, csrf_token = store.create_session(authed_user)
            cookie = self._build_session_cookie(raw_token, SESSION_TTL_SECONDS)
            self._send_json(
                200,
                {
                    "status": "ok",
                    "username": authed_user,
                    "csrf_token": csrf_token,
                    "storage_mode": store.storage_mode,
                    "persistent_warning": store.persistent_warning,
                },
                extra_headers=[("Set-Cookie", cookie)],
            )
            return

        if req_path == "/api/admin/logout":
            session = self._require_session()
            if not session:
                return
            if not self._require_csrf(session):
                return
            get_store().delete_session(self._get_session_token())
            clear_cookie = self._build_session_cookie("", 0)
            self._send_json(200, {"status": "ok"}, extra_headers=[("Set-Cookie", clear_cookie)])
            return

        if req_path == "/api/admin/gold-rates":
            session = self._require_session()
            if not session:
                return
            if not self._require_csrf(session):
                return
            body = self._read_json_body()
            if body is None:
                return
            rates, err = validate_rates_payload(body)
            if err or not rates:
                self._send_json(400, {"error": err or "Invalid gold rates."})
                return
            store = get_store()
            saved = store.save_manual_rates(rates, session["username"])
            self._send_json(
                200,
                {
                    "status": "ok",
                    "source": "manual",
                    "rates": saved["rates"],
                    "updated_at": saved["updated_at"],
                    "storage_mode": store.storage_mode,
                    "persistent_warning": store.persistent_warning,
                },
            )
            return

        if req_path == "/api/admin/change-password":
            session = self._require_session()
            if not session:
                return
            if not self._require_csrf(session):
                return
            body = self._read_json_body()
            if body is None:
                return
            current_pw = str(body.get("current_password") or "")
            new_pw = str(body.get("new_password") or "")
            confirm_pw = str(body.get("confirm_password") or "")
            if confirm_pw and new_pw != confirm_pw:
                self._send_json(400, {"error": "New password and confirmation do not match."})
                return

            store = get_store()
            ok, msg = store.change_password(session["username"], current_pw, new_pw)
            if not ok:
                self._send_json(400, {"error": msg})
                return

            # Issue fresh session + CSRF token after revoking all old sessions
            new_token, new_csrf = store.create_session(session["username"])
            cookie = self._build_session_cookie(new_token, SESSION_TTL_SECONDS)
            self._send_json(
                200,
                {
                    "status": "ok",
                    "message": msg,
                    "csrf_token": new_csrf,
                },
                extra_headers=[("Set-Cookie", cookie)],
            )
            return

        if req_path == "/api/admin/blog-images":
            session = self._require_session()
            if not session:
                return
            if not self._require_csrf(session):
                return
            body = self._read_json_body(max_bytes=MAX_UPLOAD_BODY_BYTES)
            if body is None:
                return
            raw_bytes, mime_type, err = decode_and_validate_image(body.get("data"))
            if err or not raw_bytes or not mime_type:
                self._send_json(400, {"error": err or "Invalid image."})
                return
            saved = get_store().save_blog_image(raw_bytes, mime_type)
            self._send_json(201, {"status": "ok", "image": saved})
            return

        if req_path == "/api/admin/blog-posts":
            session = self._require_session()
            if not session:
                return
            if not self._require_csrf(session):
                return
            body = self._read_json_body()
            if body is None:
                return
            clean, err = sanitize_blog_payload(body)
            if err or not clean:
                self._send_json(400, {"error": err or "Invalid blog post."})
                return
            post = get_store().create_blog_post(clean)
            self._send_json(201, {"status": "ok", "post": post})
            return

        if req_path.startswith("/api/admin/blog-posts/") and req_path.endswith("/status"):
            session = self._require_session()
            if not session:
                return
            if not self._require_csrf(session):
                return
            post_id = req_path[len("/api/admin/blog-posts/"):-len("/status")].strip("/")
            body = self._read_json_body()
            if body is None:
                return
            status = str(body.get("status") or "").strip().lower()
            if status not in ("draft", "published"):
                self._send_json(400, {"error": "Status must be 'draft' or 'published'."})
                return
            post = get_store().set_blog_post_status(post_id, status)
            if not post:
                self._send_json(404, {"error": "Blog post not found."})
                return
            self._send_json(200, {"status": "ok", "post": post})
            return

        self._send_json(404, {"error": "Not found"})

    def do_PUT(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        req_path = parsed.path

        if req_path.startswith("/api/admin/blog-posts/"):
            session = self._require_session()
            if not session:
                return
            if not self._require_csrf(session):
                return
            post_id = req_path[len("/api/admin/blog-posts/"):].strip("/")
            body = self._read_json_body()
            if body is None:
                return
            clean, err = sanitize_blog_payload(body)
            if err or not clean:
                self._send_json(400, {"error": err or "Invalid blog post."})
                return
            post = get_store().update_blog_post(post_id, clean)
            if not post:
                self._send_json(404, {"error": "Blog post not found."})
                return
            self._send_json(200, {"status": "ok", "post": post})
            return

        self._send_json(404, {"error": "Not found"})

    def do_DELETE(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        req_path = parsed.path

        if req_path.startswith("/api/admin/blog-posts/"):
            session = self._require_session()
            if not session:
                return
            if not self._require_csrf(session):
                return
            post_id = req_path[len("/api/admin/blog-posts/"):].strip("/")
            deleted = get_store().delete_blog_post(post_id)
            if not deleted:
                self._send_json(404, {"error": "Blog post not found."})
                return
            self._send_json(200, {"status": "ok"})
            return

        self._send_json(404, {"error": "Not found"})

    def log_message(self, format: str, *args) -> None:
        # Never log credentials, cookies, or secrets
        print(f"[{datetime.now(IST).strftime('%H:%M:%S')}] {format % args}", flush=True)


def main() -> None:
    port = int(os.environ.get("PORT", "8000"))
    host = "0.0.0.0"

    store = get_store()
    startup_data = get_public_gold_rates()
    print(f"Hidaya Jewellers server starting at http://localhost:{port}/")
    print(f"Admin panel available at http://localhost:{port}/admin")
    print(f"Storage mode: {store.storage_mode}")
    print(f"Gold rate status on startup: {startup_data.get('status')} (source: {startup_data.get('source')})")

    server = ThreadingHTTPServer((host, port), HidayaRequestHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
