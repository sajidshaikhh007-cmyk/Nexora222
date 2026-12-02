import base64
import hashlib
import hmac
import json
import os
import secrets
import time
import uuid
from typing import Any, Dict, List, Optional

import httpx
from dotenv import load_dotenv
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from database import database

_BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(_BACKEND_DIR, ".env"))

SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
SUPABASE_PUBLISHABLE_KEY = os.getenv("SUPABASE_PUBLISHABLE_KEY", "").strip()
SUPABASE_SECRET_KEY = os.getenv("SUPABASE_SECRET_KEY", "").strip()
AUTH_SECRET_KEY = os.getenv("AUTH_SECRET_KEY", "nexora-default-dev-secret").strip()

VALID_ROLES = ("admin", "manager", "employee")
TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7  # 7 days

bearer_scheme = HTTPBearer(auto_error=False)


def is_supabase_configured() -> bool:
    return (
        bool(SUPABASE_URL)
        and SUPABASE_URL.startswith("https://")
        and "YOUR_PROJECT_REF" not in SUPABASE_URL
        and bool(SUPABASE_PUBLISHABLE_KEY)
    )


def normalize_role(role: Optional[str]) -> str:
    r = (role or "employee").strip().lower()
    return r if r in VALID_ROLES else "employee"


def hash_password(password: str, salt: Optional[str] = None) -> str:
    salt = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return f"{salt}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt, expected_hex = stored_hash.split("$", 1)
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
        return hmac.compare_digest(dk.hex(), expected_hex)
    except Exception:
        return False


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def create_local_token(profile: Dict[str, Any]) -> str:
    header = _b64url_encode(json.dumps({"alg": "HS256", "typ": "JWT"}).encode("utf-8"))
    now = int(time.time())
    payload_dict = {
        "sub": profile["id"],
        "email": profile.get("email", ""),
        "full_name": profile.get("full_name", ""),
        "employee_id": profile.get("employee_id", ""),
        "role": profile.get("role", "employee"),
        "iat": now,
        "exp": now + TOKEN_TTL_SECONDS,
    }
    payload = _b64url_encode(json.dumps(payload_dict).encode("utf-8"))
    signing_input = f"{header}.{payload}".encode("utf-8")
    sig = hmac.new(AUTH_SECRET_KEY.encode("utf-8"), signing_input, hashlib.sha256).digest()
    return f"{header}.{payload}.{_b64url_encode(sig)}"


def decode_local_token(token: str) -> Optional[Dict[str, Any]]:
    try:
        parts = token.split(".")
        if len(parts) != 3:
            return None
        header_b64, payload_b64, sig_b64 = parts
        signing_input = f"{header_b64}.{payload_b64}".encode("utf-8")
        expected_sig = hmac.new(AUTH_SECRET_KEY.encode("utf-8"), signing_input, hashlib.sha256).digest()
        if not hmac.compare_digest(_b64url_encode(expected_sig), sig_b64):
            return None
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
        if int(payload.get("exp", 0)) < int(time.time()):
            return None
        return payload
    except Exception:
        return None


async def seed_default_auth_users() -> None:
    """Seed starter admin and employee accounts for immediate local testing."""
    count = await database.fetch_one("SELECT COUNT(*) AS cnt FROM auth_users")
    if count and count["cnt"] > 0:
        return

    starter_accounts = [
        {
            "id": str(uuid.uuid4()),
            "email": "admin@nexora.com",
            "password": "Admin@123",
            "full_name": "Sajid Shaikh (Admin)",
            "employee_id": "EMP-0001",
            "role": "admin",
        },
        {
            "id": str(uuid.uuid4()),
            "email": "employee@nexora.com",
            "password": "Employee@123",
            "full_name": "Aarav Sharma",
            "employee_id": "EMP-0002",
            "role": "employee",
        },
    ]
    for acc in starter_accounts:
        await database.execute(
            "INSERT OR IGNORE INTO auth_users (id, email, password_hash) VALUES (:id, :email, :password_hash)",
            {"id": acc["id"], "email": acc["email"], "password_hash": hash_password(acc["password"])},
        )
        await database.execute(
            """
            INSERT OR IGNORE INTO profiles (id, full_name, employee_id, role)
            VALUES (:id, :full_name, :employee_id, :role)
            """,
            {
                "id": acc["id"],
                "full_name": acc["full_name"],
                "employee_id": acc["employee_id"],
                "role": acc["role"],
            },
        )


def _supabase_service_headers() -> Dict[str, str]:
    key = SUPABASE_SECRET_KEY or SUPABASE_PUBLISHABLE_KEY
    return {
        "apikey": key,
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
    }


async def verify_supabase_token_and_profile(access_token: str) -> Dict[str, Any]:
    """Validate a Supabase Auth JWT via /auth/v1/user and load/create public.profiles row."""
    auth_headers = {
        "apikey": SUPABASE_PUBLISHABLE_KEY,
        "Authorization": f"Bearer {access_token}",
    }
    async with httpx.AsyncClient(timeout=12.0) as client:
        user_resp = await client.get(f"{SUPABASE_URL}/auth/v1/user", headers=auth_headers)
        if user_resp.status_code != 200:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired Supabase session token.",
            )
        sb_user = user_resp.json()
        user_id = sb_user.get("id")
        email = sb_user.get("email", "")
        meta = sb_user.get("user_metadata") or {}

        # Fetch profile from public.profiles using secret key
        prof_resp = await client.get(
            f"{SUPABASE_URL}/rest/v1/profiles",
            params={"id": f"eq.{user_id}", "select": "id,full_name,employee_id,role,created_at"},
            headers=_supabase_service_headers(),
        )
        profile_row = None
        if prof_resp.status_code == 200 and prof_resp.json():
            profile_row = prof_resp.json()[0]
        else:
            # Upsert profile if trigger hasn't created it yet
            payload = {
                "id": user_id,
                "full_name": meta.get("full_name") or (email.split("@")[0] if email else "Nexora User"),
                "employee_id": meta.get("employee_id") or f"EMP-{str(user_id)[:6].upper()}",
                "role": normalize_role(meta.get("role")),
            }
            upsert_headers = {**_supabase_service_headers(), "Prefer": "return=representation,resolution=merge-duplicates"}
            create_resp = await client.post(f"{SUPABASE_URL}/rest/v1/profiles", json=payload, headers=upsert_headers)
            if create_resp.status_code in (200, 201) and create_resp.json():
                profile_row = create_resp.json()[0]
            else:
                profile_row = {
                    **payload,
                    "created_at": sb_user.get("created_at"),
                }

    return {
        "id": profile_row.get("id", user_id),
        "auth_user_id": user_id,
        "email": email,
        "full_name": profile_row.get("full_name", ""),
        "employee_id": profile_row.get("employee_id", ""),
        "role": normalize_role(profile_row.get("role")),
        "created_at": profile_row.get("created_at") or sb_user.get("created_at"),
        "auth_provider": "supabase",
    }


async def get_local_user_by_id(user_id: str) -> Optional[Dict[str, Any]]:
    row = await database.fetch_one(
        """
        SELECT p.id, u.email, p.full_name, p.employee_id, p.role, p.created_at
        FROM profiles p
        JOIN auth_users u ON p.id = u.id
        WHERE p.id = :id
        """,
        {"id": user_id},
    )
    if not row:
        return None
    d = dict(row)
    d["auth_user_id"] = d["id"]
    d["role"] = normalize_role(d.get("role"))
    d["auth_provider"] = "local"
    return d


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> Dict[str, Any]:
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in.",
        )

    token = credentials.credentials
    if is_supabase_configured():
        return await verify_supabase_token_and_profile(token)

    payload = decode_local_token(token)
    if not payload or not payload.get("sub"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token. Please sign in again.",
        )
    user = await get_local_user_by_id(payload["sub"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User profile not found.",
        )
    return user


def require_roles(*allowed_roles: str):
    allowed = {normalize_role(r) for r in allowed_roles}

    async def _role_guard(user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
        if normalize_role(user.get("role")) not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Authorization denied for role '{user.get('role')}'. Required role: {', '.join(sorted(allowed))}.",
            )
        return user

    return _role_guard
