import uuid
from typing import Any, Dict

import httpx
from fastapi import APIRouter, Depends, HTTPException, status

from database import database
from models import AuthLoginRequest, AuthRegisterRequest, ProfileUpdateRequest, RoleUpdateRequest
from services.auth_service import (
    SUPABASE_PUBLISHABLE_KEY,
    SUPABASE_URL,
    VALID_ROLES,
    _supabase_service_headers,
    create_local_token,
    get_current_user,
    get_local_user_by_id,
    hash_password,
    is_supabase_configured,
    normalize_role,
    require_roles,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.get("/config")
async def auth_config():
    return {
        "provider": "supabase" if is_supabase_configured() else "local",
        "supabase_configured": is_supabase_configured(),
        "roles": list(VALID_ROLES),
        "schema_fields": ["id (uuid -> auth.users.id)", "full_name (text)", "employee_id (text)", "role (text)", "created_at (timestamptz)"],
    }


@router.post("/register")
async def register(req: AuthRegisterRequest):
    email = req.email.strip().lower()
    full_name = req.full_name.strip()
    employee_id = req.employee_id.strip()
    role = normalize_role(req.role)

    if not email or "@" not in email:
        raise HTTPException(status_code=400, detail="Valid email is required.")
    if len(req.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")
    if not full_name:
        raise HTTPException(status_code=400, detail="Full name is required.")
    if not employee_id:
        raise HTTPException(status_code=400, detail="Employee ID is required.")

    if is_supabase_configured():
        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.post(
                f"{SUPABASE_URL}/auth/v1/signup",
                headers={
                    "apikey": SUPABASE_PUBLISHABLE_KEY,
                    "Content-Type": "application/json",
                },
                json={
                    "email": email,
                    "password": req.password,
                    "data": {
                        "full_name": full_name,
                        "employee_id": employee_id,
                        "role": role,
                    },
                },
            )
            data = resp.json()
            if resp.status_code not in (200, 201):
                raise HTTPException(
                    status_code=resp.status_code,
                    detail=data.get("msg") or data.get("error_description") or data.get("message") or "Supabase signup failed",
                )
            user_obj = data.get("user") or data
            user_id = user_obj.get("id")
            session_obj = data.get("session") or data
            access_token = session_obj.get("access_token")
            if user_id:
                await client.post(
                    f"{SUPABASE_URL}/rest/v1/profiles",
                    headers={**_supabase_service_headers(), "Prefer": "resolution=merge-duplicates"},
                    json={
                        "id": user_id,
                        "full_name": full_name,
                        "employee_id": employee_id,
                        "role": role,
                    },
                )
            return {
                "access_token": access_token,
                "token_type": "bearer",
                "requires_email_confirmation": access_token is None,
                "user": {
                    "id": user_id,
                    "auth_user_id": user_id,
                    "email": email,
                    "full_name": full_name,
                    "employee_id": employee_id,
                    "role": role,
                    "created_at": user_obj.get("created_at"),
                    "auth_provider": "supabase",
                },
            }

    # Local SQLite fallback matching Supabase auth.users + public.profiles schema
    existing_email = await database.fetch_one("SELECT id FROM auth_users WHERE email = :email", {"email": email})
    if existing_email:
        raise HTTPException(status_code=400, detail="An account with this email already exists.")
    existing_emp = await database.fetch_one("SELECT id FROM profiles WHERE employee_id = :employee_id", {"employee_id": employee_id})
    if existing_emp:
        raise HTTPException(status_code=400, detail=f"Employee ID '{employee_id}' is already registered.")

    user_id = str(uuid.uuid4())
    await database.execute(
        "INSERT INTO auth_users (id, email, password_hash) VALUES (:id, :email, :password_hash)",
        {"id": user_id, "email": email, "password_hash": hash_password(req.password)},
    )
    await database.execute(
        "INSERT INTO profiles (id, full_name, employee_id, role) VALUES (:id, :full_name, :employee_id, :role)",
        {"id": user_id, "full_name": full_name, "employee_id": employee_id, "role": role},
    )
    profile = await get_local_user_by_id(user_id)
    token = create_local_token(profile)
    return {
        "access_token": token,
        "token_type": "bearer",
        "requires_email_confirmation": False,
        "user": profile,
    }


@router.post("/login")
async def login(req: AuthLoginRequest):
    email = req.email.strip().lower()

    if is_supabase_configured():
        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.post(
                f"{SUPABASE_URL}/auth/v1/token?grant_type=password",
                headers={
                    "apikey": SUPABASE_PUBLISHABLE_KEY,
                    "Content-Type": "application/json",
                },
                json={"email": email, "password": req.password},
            )
            data = resp.json()
            if resp.status_code != 200:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail=data.get("error_description") or data.get("msg") or "Invalid email or password.",
                )
            access_token = data.get("access_token")
            sb_user = data.get("user") or {}
            user_id = sb_user.get("id")
            prof_resp = await client.get(
                f"{SUPABASE_URL}/rest/v1/profiles",
                params={"id": f"eq.{user_id}", "select": "id,full_name,employee_id,role,created_at"},
                headers=_supabase_service_headers(),
            )
            prof = prof_resp.json()[0] if prof_resp.status_code == 200 and prof_resp.json() else {}
            meta = sb_user.get("user_metadata") or {}
            return {
                "access_token": access_token,
                "token_type": "bearer",
                "user": {
                    "id": prof.get("id", user_id),
                    "auth_user_id": user_id,
                    "email": sb_user.get("email", email),
                    "full_name": prof.get("full_name") or meta.get("full_name") or email.split("@")[0],
                    "employee_id": prof.get("employee_id") or meta.get("employee_id") or "",
                    "role": normalize_role(prof.get("role") or meta.get("role")),
                    "created_at": prof.get("created_at") or sb_user.get("created_at"),
                    "auth_provider": "supabase",
                },
            }

    row = await database.fetch_one("SELECT id, email, password_hash FROM auth_users WHERE email = :email", {"email": email})
    if not row or not verify_password(req.password, row["password_hash"]):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    profile = await get_local_user_by_id(row["id"])
    if not profile:
        raise HTTPException(status_code=404, detail="User profile not found.")
    token = create_local_token(profile)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": profile,
    }


@router.get("/me")
async def get_me(user: Dict[str, Any] = Depends(get_current_user)):
    return user


@router.patch("/me")
async def update_me(req: ProfileUpdateRequest, user: Dict[str, Any] = Depends(get_current_user)):
    updates = {}
    if req.full_name is not None and req.full_name.strip():
        updates["full_name"] = req.full_name.strip()
    if req.employee_id is not None and req.employee_id.strip():
        updates["employee_id"] = req.employee_id.strip()
    if not updates:
        return user

    if is_supabase_configured():
        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.patch(
                f"{SUPABASE_URL}/rest/v1/profiles",
                params={"id": f"eq.{user['id']}"},
                headers={**_supabase_service_headers(), "Prefer": "return=representation"},
                json=updates,
            )
            if resp.status_code not in (200, 204):
                raise HTTPException(status_code=400, detail="Failed to update Supabase profile.")
            updated = resp.json()[0] if resp.status_code == 200 and resp.json() else {**user, **updates}
            return {**user, **updated}

    set_clause = ", ".join(f"{k} = :{k}" for k in updates)
    updates["id"] = user["id"]
    await database.execute(f"UPDATE profiles SET {set_clause} WHERE id = :id", updates)
    return await get_local_user_by_id(user["id"])


@router.get("/profiles")
async def list_profiles(_admin: Dict[str, Any] = Depends(require_roles("admin", "manager"))):
    if is_supabase_configured():
        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.get(
                f"{SUPABASE_URL}/rest/v1/profiles",
                params={"select": "id,full_name,employee_id,role,created_at", "order": "created_at.desc"},
                headers=_supabase_service_headers(),
            )
            if resp.status_code != 200:
                raise HTTPException(status_code=400, detail="Could not fetch Supabase profiles.")
            return resp.json()

    rows = await database.fetch_all(
        """
        SELECT p.id, u.email, p.full_name, p.employee_id, p.role, p.created_at
        FROM profiles p
        JOIN auth_users u ON p.id = u.id
        ORDER BY p.created_at DESC
        """
    )
    return [dict(r) for r in rows]


@router.patch("/profiles/{user_id}/role")
async def update_user_role(
    user_id: str,
    req: RoleUpdateRequest,
    _admin: Dict[str, Any] = Depends(require_roles("admin")),
):
    new_role = normalize_role(req.role)
    if req.role.strip().lower() not in VALID_ROLES:
        raise HTTPException(status_code=400, detail=f"Invalid role. Must be one of: {', '.join(VALID_ROLES)}")

    if is_supabase_configured():
        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.patch(
                f"{SUPABASE_URL}/rest/v1/profiles",
                params={"id": f"eq.{user_id}"},
                headers={**_supabase_service_headers(), "Prefer": "return=representation"},
                json={"role": new_role},
            )
            if resp.status_code not in (200, 204):
                raise HTTPException(status_code=400, detail="Could not update role in Supabase.")
            return {"message": "Role updated", "id": user_id, "role": new_role}

    await database.execute("UPDATE profiles SET role = :role WHERE id = :id", {"role": new_role, "id": user_id})
    updated = await get_local_user_by_id(user_id)
    if not updated:
        raise HTTPException(status_code=404, detail="Profile not found.")
    return updated
