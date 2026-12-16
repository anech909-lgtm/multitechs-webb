"""Multi Techs Solutions — Local Static & Form API Server.

Serves the static multi-page website on port 8000 and provides secure,
CSRF-protected endpoints for partnership applications and contact enquiries.
Zero external dependencies (Python 3 standard library only).
"""

from __future__ import annotations

import html
import json
import mimetypes
import os
import re
import secrets
import sys
import time
from datetime import datetime, timezone
from http import HTTPStatus
from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "data"

EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")
CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")

ALLOWED_PARTNERSHIP_MODELS = {
    "White-Label Development",
    "Referral Partnership",
    "Strategic Technology Partnership",
    "Other / Not Sure",
}

BLOCKED_PREFIXES = ("/data/", "/server.py", "/.git", "/.htaccess", "/_headers", "/_redirects")

# In-memory CSRF store {token: expires_epoch} and per-IP rate limiter {ip: [timestamps]}
CSRF_TOKENS: dict[str, float] = {}
RATE_LIMITS: dict[str, list[float]] = {}
CSRF_TTL_SECONDS = 7200
RATE_WINDOW_SECONDS = 300
RATE_MAX_REQUESTS = 20

# Ensure modern web MIME types
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("font/woff", ".woff")
mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("application/manifest+json", ".webmanifest")


def sanitize_text(value: object, max_len: int = 1000) -> str:
    if not isinstance(value, str):
        return ""
    cleaned = CONTROL_CHARS_RE.sub("", value).strip()
    return cleaned[:max_len]


def is_valid_url(value: str) -> bool:
    if not value:
        return True
    try:
        parsed = urlparse(value)
        return parsed.scheme in ("http", "https") and bool(parsed.netloc) and "." in parsed.netloc
    except ValueError:
        return False


def cleanup_stores(now: float) -> None:
    expired = [tok for tok, exp in CSRF_TOKENS.items() if exp < now]
    for tok in expired:
        CSRF_TOKENS.pop(tok, None)


class MultiTechHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "SAMEORIGIN")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
        super().end_headers()

    def send_json(self, status: int, payload: dict, extra_headers: dict[str, str] | None = None):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def check_rate_limit(self) -> bool:
        now = time.time()
        ip = self.client_address[0]
        timestamps = [t for t in RATE_LIMITS.get(ip, []) if now - t < RATE_WINDOW_SECONDS]
        if len(timestamps) >= RATE_MAX_REQUESTS:
            RATE_LIMITS[ip] = timestamps
            return False
        timestamps.append(now)
        RATE_LIMITS[ip] = timestamps
        return True

    def verify_csrf(self) -> bool:
        now = time.time()
        cleanup_stores(now)
        header_token = self.headers.get("X-CSRF-Token", "").strip()
        if not header_token:
            return False
        cookie_header = self.headers.get("Cookie", "")
        cookie = SimpleCookie()
        cookie.load(cookie_header)
        morsel = cookie.get("mts_csrf")
        if not morsel or not secrets.compare_digest(morsel.value, header_token):
            return False
        exp = CSRF_TOKENS.get(header_token)
        return exp is not None and exp >= now

    def read_json_body(self) -> dict | None:
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return None
        if length <= 0 or length > 65536:
            return None
        raw = self.rfile.read(length)
        try:
            data = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            return None
        return data if isinstance(data, dict) else None

    def do_GET(self):
        parsed = urlparse(self.path)
        path = unquote(parsed.path)

        if any(path.startswith(prefix) for prefix in BLOCKED_PREFIXES):
            self.send_error(HTTPStatus.FORBIDDEN, "Access denied")
            return

        if path == "/api/health":
            self.send_json(HTTPStatus.OK, {"status": "ok", "service": "Multi Techs Solutions"})
            return

        if path == "/api/csrf-token":
            now = time.time()
            cleanup_stores(now)
            token = secrets.token_urlsafe(32)
            CSRF_TOKENS[token] = now + CSRF_TTL_SECONDS
            cookie_val = f"mts_csrf={token}; Path=/; HttpOnly; SameSite=Strict"
            self.send_json(
                HTTPStatus.OK,
                {"csrfToken": token},
                extra_headers={"Set-Cookie": cookie_val},
            )
            return

        # Serve custom 404.html when target doesn't exist
        target = self.translate_path(self.path)
        p = Path(target)
        if not p.exists() or (p.is_dir() and not (p / "index.html").exists()):
            not_found = ROOT / "404.html"
            if not_found.exists():
                content = not_found.read_bytes()
                self.send_response(HTTPStatus.NOT_FOUND)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(content)))
                self.end_headers()
                self.wfile.write(content)
                return

        super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        path = unquote(parsed.path)

        if path not in ("/api/partnerships", "/api/contact"):
            self.send_json(HTTPStatus.NOT_FOUND, {"ok": False, "message": "Endpoint not found."})
            return

        if not self.check_rate_limit():
            self.send_json(
                HTTPStatus.TOO_MANY_REQUESTS,
                {"ok": False, "message": "Too many requests. Please wait a few minutes and try again."},
            )
            return

        if not self.verify_csrf():
            self.send_json(
                HTTPStatus.FORBIDDEN,
                {"ok": False, "message": "Security verification failed. Please refresh the page and try again."},
            )
            return

        data = self.read_json_body()
        if data is None:
            self.send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "message": "Invalid JSON request body."})
            return

        # Spam honeypot check
        if sanitize_text(data.get("_honey", ""), 200):
            self.send_json(HTTPStatus.OK, {"ok": True, "message": "Thank you."})
            return

        if path == "/api/partnerships":
            self.handle_partnership_submission(data)
        else:
            self.handle_contact_submission(data)

    def handle_partnership_submission(self, data: dict):
        errors: dict[str, str] = {}

        first_name = sanitize_text(data.get("first_name"), 80)
        last_name = sanitize_text(data.get("last_name"), 80)
        email = sanitize_text(data.get("email"), 254).lower()
        company = sanitize_text(data.get("company"), 160)
        website = sanitize_text(data.get("website"), 250)
        country = sanitize_text(data.get("country"), 100)
        model = sanitize_text(data.get("partnership_model"), 80)
        requirements = sanitize_text(data.get("requirements"), 3000)
        consent = data.get("privacy_consent") is True

        if len(first_name) < 1:
            errors["first_name"] = "Please enter your first name."
        if len(last_name) < 1:
            errors["last_name"] = "Please enter your last name."
        if not EMAIL_RE.match(email):
            errors["email"] = "Please enter a valid business email address."
        if len(company) < 2:
            errors["company"] = "Please enter your company name."
        if website and not is_valid_url(website):
            errors["website"] = "Please enter a valid URL starting with http:// or https://."
        if len(country) < 2:
            errors["country"] = "Please enter your country."
        if model not in ALLOWED_PARTNERSHIP_MODELS:
            errors["partnership_model"] = "Please select a valid partnership model."
        if len(requirements) < 20:
            errors["requirements"] = "Please provide at least 20 characters describing your business and requirements."
        if not consent:
            errors["privacy_consent"] = "Please agree to the Privacy Policy before submitting."

        if errors:
            self.send_json(
                HTTPStatus.BAD_REQUEST,
                {
                    "ok": False,
                    "message": "Please correct the highlighted fields and try again.",
                    "errors": errors,
                },
            )
            return

        ref_id = "MTS-P-" + secrets.token_hex(4).upper()
        record = {
            "referenceId": ref_id,
            "submittedAt": datetime.now(timezone.utc).isoformat(),
            "firstName": html.escape(first_name),
            "lastName": html.escape(last_name),
            "email": email,
            "company": html.escape(company),
            "website": website,
            "country": html.escape(country),
            "partnershipModel": model,
            "requirements": html.escape(requirements),
            "privacyConsent": True,
        }
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        with (DATA_DIR / "partnership-applications.jsonl").open("a", encoding="utf-8") as f:
            f.write(json.dumps(record) + "\n")

        self.send_json(
            HTTPStatus.CREATED,
            {
                "ok": True,
                "referenceId": ref_id,
                "message": (
                    f"Application received (Reference: {ref_id}). "
                    "Our partnership team will review your details and reply within one business day."
                ),
            },
        )

    def handle_contact_submission(self, data: dict):
        errors: dict[str, str] = {}

        name = sanitize_text(data.get("name"), 150)
        email = sanitize_text(data.get("email"), 254).lower()
        phone = sanitize_text(data.get("phone"), 40)
        company = sanitize_text(data.get("company"), 150)
        website = sanitize_text(data.get("website"), 250)
        industry = sanitize_text(data.get("industry"), 100)
        goals = sanitize_text(data.get("goals"), 5000)
        budget = sanitize_text(data.get("budget"), 80)
        timeline = sanitize_text(data.get("timeline"), 80)
        services = data.get("services")
        if not isinstance(services, list):
            services = []
        clean_services = [sanitize_text(s, 100) for s in services[:12] if isinstance(s, str)]

        if len(name) < 2:
            errors["name"] = "Please enter your name."
        if not EMAIL_RE.match(email):
            errors["email"] = "Please enter a valid work email address."
        if website and not is_valid_url(website):
            errors["website"] = "Please enter a valid website URL starting with http:// or https://."
        if len(goals) < 20:
            errors["goals"] = "Please share at least 20 characters about what you would like to improve."

        if errors:
            self.send_json(
                HTTPStatus.BAD_REQUEST,
                {
                    "ok": False,
                    "message": "Please correct the highlighted fields and try again.",
                    "errors": errors,
                },
            )
            return

        ref_id = "MTS-C-" + secrets.token_hex(4).upper()
        record = {
            "referenceId": ref_id,
            "submittedAt": datetime.now(timezone.utc).isoformat(),
            "name": html.escape(name),
            "email": email,
            "phone": html.escape(phone),
            "company": html.escape(company),
            "website": website,
            "industry": html.escape(industry),
            "services": [html.escape(s) for s in clean_services],
            "goals": html.escape(goals),
            "budget": html.escape(budget),
            "timeline": html.escape(timeline),
        }
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        with (DATA_DIR / "contact-enquiries.jsonl").open("a", encoding="utf-8") as f:
            f.write(json.dumps(record) + "\n")

        self.send_json(
            HTTPStatus.CREATED,
            {
                "ok": True,
                "referenceId": ref_id,
                "message": (
                    f"Thank you! Your consultation request ({ref_id}) has been received. "
                    "We will respond within one business day."
                ),
            },
        )


def main():
    port = int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer(("0.0.0.0", port), MultiTechHandler)
    print(f"Serving Multi Techs Solutions on http://localhost:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
        server.server_close()


if __name__ == "__main__":
    main()
