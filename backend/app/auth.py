import hashlib
import hmac
import os
from datetime import datetime, timedelta, timezone
from typing import Callable

import httpx
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from .config import get_settings
from .database import get_db
from .models import User

bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    """Hash password with PBKDF2-HMAC-SHA256 and a random 16-byte salt."""
    salt = os.urandom(16).hex()
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
    return f"{salt}${digest}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify password against stored PBKDF2-HMAC-SHA256 hash."""
    try:
        salt, expected_digest = stored_hash.split("$", 1)
    except ValueError:
        return False
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
    return hmac.compare_digest(digest, expected_digest)


def create_access_token(user: User) -> str:
    settings = get_settings()
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.jwt_expire_minutes)
    payload = {
        "sub": user.id,
        "username": user.username,
        "role": user.role,
        "exp": expire,
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def authenticate_with_supabase(email: str, password: str) -> dict | None:
    """Authenticate user via Supabase Auth REST API when SUPABASE_URL & SUPABASE_ANON_KEY are set."""
    settings = get_settings()
    if not settings.supabase_enabled:
        return None
    url = f"{settings.supabase_url.rstrip('/')}/auth/v1/token?grant_type=password"
    headers = {
        "apikey": settings.supabase_anon_key,
        "Content-Type": "application/json",
    }
    try:
        resp = httpx.post(url, json={"email": email, "password": password}, headers=headers, timeout=10.0)
        if resp.status_code != 200:
            return None
        return resp.json()
    except httpx.HTTPError:
        return None


def signup_with_supabase(email: str, password: str, name: str) -> dict | None:
    """Register user in Supabase Auth when SUPABASE_URL & SUPABASE_ANON_KEY are set."""
    settings = get_settings()
    if not settings.supabase_enabled:
        return None
    url = f"{settings.supabase_url.rstrip('/')}/auth/v1/signup"
    headers = {
        "apikey": settings.supabase_anon_key,
        "Content-Type": "application/json",
    }
    try:
        resp = httpx.post(
            url,
            json={"email": email, "password": password, "data": {"name": name}},
            headers=headers,
            timeout=10.0,
        )
        if resp.status_code not in (200, 201):
            return None
        return resp.json()
    except httpx.HTTPError:
        return None


def verify_supabase_token(token: str) -> dict | None:
    """Verify a Supabase Auth access token via /auth/v1/user (works without SUPABASE_JWT_SECRET)."""
    settings = get_settings()
    if not settings.supabase_enabled:
        return None
    url = f"{settings.supabase_url.rstrip('/')}/auth/v1/user"
    headers = {
        "apikey": settings.supabase_anon_key,
        "Authorization": f"Bearer {token}",
    }
    try:
        resp = httpx.get(url, headers=headers, timeout=10.0)
        if resp.status_code != 200:
            return None
        data = resp.json()
        return {"sub": data.get("id"), "email": data.get("email")}
    except httpx.HTTPError:
        return None


def _decode_token(token: str) -> dict:
    settings = get_settings()
    # Try local JWT first, then Supabase JWT secret if configured
    secrets_to_try = [settings.jwt_secret]
    if settings.supabase_jwt_secret:
        secrets_to_try.append(settings.supabase_jwt_secret)

    for secret in secrets_to_try:
        try:
            return jwt.decode(
                token,
                secret,
                algorithms=[settings.jwt_algorithm],
                options={"verify_aud": False},
            )
        except jwt.PyJWTError:
            continue

    # Fallback: verify directly with Supabase Auth /auth/v1/user
    sb_payload = verify_supabase_token(token)
    if sb_payload and sb_payload.get("sub"):
        return sb_payload

    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if not credentials or not credentials.credentials:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")

    payload = _decode_token(credentials.credentials)
    sub = payload.get("sub")
    if not sub:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid authentication token")

    user = db.get(User, sub) or db.query(User).filter(User.supabase_uid == sub).first()
    if not user and payload.get("email"):
        user = db.query(User).filter(User.username == str(payload["email"]).strip().lower()).first()
        if user and not user.supabase_uid:
            user.supabase_uid = sub
            db.commit()
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User account inactive or not found")
    return user


def require_roles(*allowed_roles: str) -> Callable[[User], User]:
    """FastAPI dependency enforcing backend role-based access control."""

    def role_checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{current_user.role}' is not permitted for this action",
            )
        return current_user

    return role_checker
