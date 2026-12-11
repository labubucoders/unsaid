import hashlib
import hmac
import os
import secrets
import time
from pathlib import Path

import requests
from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_from_directory

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "")

app = Flask(__name__, static_folder=str(BASE_DIR), static_url_path="")

# In-memory store for pending email verifications:
# token -> {email, password, full_name, salt, code_hash, expires_at, attempts}
_PENDING_VERIFICATIONS = {}
VERIFICATION_TTL_SECONDS = 600  # 10 minutes
MAX_VERIFICATION_ATTEMPTS = 5


def _hash_code(code: str, salt: str) -> str:
    return hashlib.sha256(f"{salt}:{code}".encode("utf-8")).hexdigest()


def _supabase_headers():
    return {
        "apikey": SUPABASE_ANON_KEY,
        "Authorization": f"Bearer {SUPABASE_ANON_KEY}",
        "Content-Type": "application/json",
    }


@app.get("/api/config")
def get_config():
    """Return public Supabase config from .env so keys are not hardcoded in HTML."""
    if not SUPABASE_URL or not SUPABASE_ANON_KEY:
        return jsonify({"error": "Supabase configuration missing in .env"}), 500
    return jsonify({
        "supabaseUrl": SUPABASE_URL,
        "supabaseAnonKey": SUPABASE_ANON_KEY,
    })


@app.post("/api/auth/signup")
def signup():
    """Start sign-up by generating a cryptographically secure 6-digit verification code."""
    if not SUPABASE_URL or not SUPABASE_ANON_KEY:
        return jsonify({"error": "Supabase configuration missing on server"}), 500

    body = request.get_json(silent=True) or {}
    email = (body.get("email") or "").strip()
    password = body.get("password") or ""
    full_name = (body.get("full_name") or "").strip()

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    # Clean up expired entries
    now = time.time()
    expired = [k for k, v in _PENDING_VERIFICATIONS.items() if v["expires_at"] < now]
    for k in expired:
        _PENDING_VERIFICATIONS.pop(k, None)

    code = f"{secrets.randbelow(1_000_000):06d}"
    token = secrets.token_urlsafe(32)
    salt = secrets.token_hex(16)

    _PENDING_VERIFICATIONS[token] = {
        "email": email,
        "password": password,
        "full_name": full_name,
        "salt": salt,
        "code_hash": _hash_code(code, salt),
        "expires_at": now + VERIFICATION_TTL_SECONDS,
        "attempts": 0,
    }

    print(f"[UNSAID AUTH] Verification code for {email}: {code}")

    return jsonify({
        "requires_verification": True,
        "verification_token": token,
        "expires_in": VERIFICATION_TTL_SECONDS,
    }), 200


@app.post("/api/auth/verify")
def verify_signup():
    """Verify the 6-digit code in constant time and complete Supabase sign-up."""
    if not SUPABASE_URL or not SUPABASE_ANON_KEY:
        return jsonify({"error": "Supabase configuration missing on server"}), 500

    body = request.get_json(silent=True) or {}
    token = (body.get("verification_token") or "").strip()
    code = (body.get("code") or "").strip()

    if not token or not code:
        return jsonify({"error": "Verification token and code are required."}), 400

    pending = _PENDING_VERIFICATIONS.get(token)
    if not pending:
        return jsonify({"error": "Verification session not found or expired. Please sign up again."}), 400

    if time.time() > pending["expires_at"]:
        _PENDING_VERIFICATIONS.pop(token, None)
        return jsonify({"error": "Verification code expired. Please sign up again."}), 400

    if pending["attempts"] >= MAX_VERIFICATION_ATTEMPTS:
        _PENDING_VERIFICATIONS.pop(token, None)
        return jsonify({"error": "Too many failed attempts. Please sign up again."}), 429

    expected_hash = pending["code_hash"]
    actual_hash = _hash_code(code, pending["salt"])
    if not hmac.compare_digest(expected_hash, actual_hash):
        pending["attempts"] += 1
        remaining = MAX_VERIFICATION_ATTEMPTS - pending["attempts"]
        return jsonify({"error": f"Invalid verification code. {remaining} attempt(s) remaining."}), 400

    _PENDING_VERIFICATIONS.pop(token, None)

    payload = {
        "email": pending["email"],
        "password": pending["password"],
        "data": {"full_name": pending["full_name"]},
    }

    try:
        resp = requests.post(
            f"{SUPABASE_URL}/auth/v1/signup",
            headers=_supabase_headers(),
            json=payload,
            timeout=15,
        )
        data = resp.json()
    except requests.RequestException as exc:
        return jsonify({"error": f"Auth service error: {exc}"}), 502

    if not resp.ok:
        msg = data.get("msg") or data.get("error_description") or data.get("message") or "Sign up failed."
        return jsonify({"error": msg}), resp.status_code

    return jsonify(data), 200


@app.post("/api/auth/login")
def login():
    """Handle email/password sign-in via Supabase Auth REST API."""
    if not SUPABASE_URL or not SUPABASE_ANON_KEY:
        return jsonify({"error": "Supabase configuration missing on server"}), 500

    body = request.get_json(silent=True) or {}
    email = (body.get("email") or "").strip()
    password = body.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    try:
        resp = requests.post(
            f"{SUPABASE_URL}/auth/v1/token?grant_type=password",
            headers=_supabase_headers(),
            json={"email": email, "password": password},
            timeout=15,
        )
        data = resp.json()
    except requests.RequestException as exc:
        return jsonify({"error": f"Auth service error: {exc}"}), 502

    if not resp.ok:
        msg = data.get("error_description") or data.get("msg") or data.get("message") or "Invalid login credentials."
        return jsonify({"error": msg}), resp.status_code

    return jsonify(data), 200


@app.get("/")
def serve_index():
    return send_from_directory(BASE_DIR, "index.html")


@app.get("/<path:path>")
def serve_static(path):
    target = BASE_DIR / path
    if target.is_file():
        return send_from_directory(BASE_DIR, path)
    return send_from_directory(BASE_DIR, "404.html"), 404


if __name__ == "__main__":
    port = int(os.getenv("PORT", "8000"))
    app.run(host="0.0.0.0", port=port, debug=True)
