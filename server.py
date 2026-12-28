#!/usr/bin/env python3
"""
Hidaya Jewellers — Lightweight Local Server & Secure Nebula Gold Rate Proxy
Uses Python standard library ONLY (zero external dependencies).

Run:
    python server.py

Reads NEBULA_API_KEY from local .env file or OS environment variable.
Never exposes the API key to the browser, logs, or static files.
"""

from __future__ import annotations

import json
import math
import mimetypes
import os
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone, timedelta
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
ENV_FILE = BASE_DIR / ".env"
CACHE_FILE = BASE_DIR / ".gold_rate_cache.json"

NEBULA_BASE_URL = "https://workspace.nebulaapi.com/gold_price"
NEBULA_PARAMS = {
    "level": "retail",
    "rate": "daily",
    "city": "Greater Mumbai",
}
REQUEST_TIMEOUT_SEC = 10
RETRY_COOLDOWN_SEC = 300  # Avoid burning API credits on repeated failures

IST = timezone(timedelta(hours=5, minutes=30))

# Block direct HTTP access to sensitive local files
BLOCKED_NAMES = {
    ".env",
    ".env.local",
    ".env.example",
    ".gitignore",
    ".gold_rate_cache.json",
    "server.py",
}

_cache_lock = threading.Lock()
_last_attempt_ts = 0.0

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
            "User-Agent": "HidayaJewellersLocalProxy/1.0",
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


def get_gold_rate_response(force_refresh: bool = False) -> dict:
    """Thread-safe daily IST cache + graceful fallback."""
    global _last_attempt_ts
    today = today_ist_str()

    with _cache_lock:
        cached = read_cache()
        if cached and not force_refresh and cached.get("cache_date_ist") == today:
            return {
                "status": "ok",
                "cached": True,
                "city": cached.get("city", NEBULA_PARAMS["city"]),
                "currency": "INR",
                "unit": "gram",
                "rates": cached["rates"],
                "fetched_at": cached.get("fetched_at"),
                "provider_date": cached.get("provider_date"),
            }

        api_key = get_api_key()
        if not api_key:
            if cached:
                return {
                    "status": "cached_fallback",
                    "reason": "missing_api_key",
                    "city": cached.get("city", NEBULA_PARAMS["city"]),
                    "currency": "INR",
                    "unit": "gram",
                    "rates": cached["rates"],
                    "fetched_at": cached.get("fetched_at"),
                    "provider_date": cached.get("provider_date"),
                }
            return {
                "status": "unavailable",
                "reason": "missing_api_key",
                "city": NEBULA_PARAMS["city"],
                "currency": "INR",
                "unit": "gram",
            }

        now_ts = time.time()
        if not force_refresh and (now_ts - _last_attempt_ts) < RETRY_COOLDOWN_SEC:
            if cached:
                return {
                    "status": "cached_fallback",
                    "reason": "cooldown",
                    "city": cached.get("city", NEBULA_PARAMS["city"]),
                    "currency": "INR",
                    "unit": "gram",
                    "rates": cached["rates"],
                    "fetched_at": cached.get("fetched_at"),
                    "provider_date": cached.get("provider_date"),
                }
            return {
                "status": "unavailable",
                "reason": "temporarily_unavailable",
                "city": NEBULA_PARAMS["city"],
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
                "cached": False,
                "city": record["city"],
                "currency": "INR",
                "unit": "gram",
                "rates": rates,
                "fetched_at": fetched_at,
                "provider_date": provider_date,
            }

        if cached:
            return {
                "status": "cached_fallback",
                "reason": err_code or "api_error",
                "city": cached.get("city", NEBULA_PARAMS["city"]),
                "currency": "INR",
                "unit": "gram",
                "rates": cached["rates"],
                "fetched_at": cached.get("fetched_at"),
                "provider_date": cached.get("provider_date"),
            }

        return {
            "status": "unavailable",
            "reason": err_code or "api_error",
            "city": NEBULA_PARAMS["city"],
            "currency": "INR",
            "unit": "gram",
        }


class HidayaRequestHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE_DIR), **kwargs)

    def _send_json(self, status_code: int, payload: dict) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        req_path = parsed.path

        if req_path == "/api/gold-rate":
            data = get_gold_rate_response(force_refresh=False)
            code = 200 if data["status"] in ("ok", "cached_fallback") else 503
            self._send_json(code, data)
            return

        # Protect local secrets, backend code, and cache from static access
        basename = os.path.basename(urllib.parse.unquote(req_path)).lower()
        if basename in BLOCKED_NAMES or basename.startswith(".env"):
            self._send_json(403, {"error": "Forbidden"})
            return

        super().do_GET()

    def log_message(self, format: str, *args) -> None:
        # Never log secrets; keep output clean and concise
        print(f"[{datetime.now(IST).strftime('%H:%M:%S')}] {format % args}", flush=True)


def main() -> None:
    port = int(os.environ.get("PORT", "8000"))
    host = "127.0.0.1"

    # Attempt one warm-up fetch on startup (silently respects cache & missing key)
    startup_status = get_gold_rate_response(force_refresh=False).get("status")
    print(f"Hidaya Jewellers server starting at http://localhost:{port}/")
    print(f"Gold rate status on startup: {startup_status}")
    if startup_status == "unavailable" and not get_api_key():
        print("Note: Create a .env file with NEBULA_API_KEY=<your_key> to enable live Greater Mumbai rates.")

    server = ThreadingHTTPServer((host, port), HidayaRequestHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
