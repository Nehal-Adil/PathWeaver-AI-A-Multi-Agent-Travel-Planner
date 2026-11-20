import os
import secrets
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, EmailStr, Field
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from pwdlib import PasswordHash

from .db import _conn

router = APIRouter(prefix="/api/auth", tags=["auth"])

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
IS_PROD = os.getenv("ENV") == "production"
SESSION_COOKIE_NAME = "pathweaver_session"
SESSION_TTL_DAYS = 14

password_hasher = PasswordHash.recommended()


# --- Pydantic Schemas ---
class GoogleAuthRequest(BaseModel):
    credential: str


class SignupRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str
    name: str
    email: str
    avatar: str | None = None


# --- Session Helpers ---
def _create_session(response: Response, user_id: str) -> None:
    session_id = secrets.token_urlsafe(32)
    expires_at = datetime.now(timezone.utc) + timedelta(days=SESSION_TTL_DAYS)

    with _conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO user_sessions (session_id, user_id, expires_at)
            VALUES (%s, %s, %s)
            """,
            (session_id, user_id, expires_at),
        )

    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=session_id,
        httponly=True,
        secure=IS_PROD,          # True in HTTPS production, False on localhost
        samesite="lax",
        max_age=SESSION_TTL_DAYS * 86400,
        path="/",
    )


def get_current_user(request: Request) -> dict:
    session_id = request.cookies.get(SESSION_COOKIE_NAME)
    if not session_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    with _conn.cursor() as cur:
        cur.execute(
            """
            SELECT u.id::text, u.name, u.email, u.avatar_url AS avatar, s.expires_at
            FROM user_sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.session_id = %s
            """,
            (session_id,),
        )
        row = cur.fetchone()

    if not row:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid session")

    if row["expires_at"] < datetime.now(timezone.utc):
        with _conn.cursor() as cur:
            cur.execute("DELETE FROM user_sessions WHERE session_id = %s", (session_id,))
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired")

    return {
        "id": row["id"],
        "name": row["name"],
        "email": row["email"],
        "avatar": row["avatar"],
    }


# --- Endpoints ---
@router.post("/google", response_model=UserOut)
def auth_google(payload: GoogleAuthRequest, response: Response):
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=500, detail="GOOGLE_CLIENT_ID not configured")

    try:
        idinfo = id_token.verify_oauth2_token(
            payload.credential,
            google_requests.Request(),
            GOOGLE_CLIENT_ID,
        )
    except ValueError:
        raise HTTPException(status_code=401, detail="Invalid Google token")

    email = idinfo["email"].lower()
    name = idinfo.get("name") or email.split("@")[0]
    avatar = idinfo.get("picture")
    google_sub = idinfo["sub"]

    # Upsert user in Postgres
    with _conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO users (email, name, avatar_url, google_sub)
            VALUES (%s, %s, %s, %s)
            ON CONFLICT (email) DO UPDATE SET
                google_sub = COALESCE(users.google_sub, EXCLUDED.google_sub),
                avatar_url = COALESCE(EXCLUDED.avatar_url, users.avatar_url),
                name = COALESCE(users.name, EXCLUDED.name)
            RETURNING id::text, name, email, avatar_url AS avatar
            """,
            (email, name, avatar, google_sub),
        )
        user = cur.fetchone()

    _create_session(response, user["id"])
    return user


@router.post("/signup", response_model=UserOut)
def auth_signup(payload: SignupRequest, response: Response):
    email = payload.email.lower()
    hashed = password_hasher.hash(payload.password)

    with _conn.cursor() as cur:
        cur.execute("SELECT id FROM users WHERE email = %s", (email,))
        if cur.fetchone():
            raise HTTPException(status_code=409, detail="Email is already registered")

        cur.execute(
            """
            INSERT INTO users (email, name, password_hash)
            VALUES (%s, %s, %s)
            RETURNING id::text, name, email, avatar_url AS avatar
            """,
            (email, payload.name.strip(), hashed),
        )
        user = cur.fetchone()

    _create_session(response, user["id"])
    return user


@router.post("/login", response_model=UserOut)
def auth_login(payload: LoginRequest, response: Response):
    email = payload.email.lower()

    with _conn.cursor() as cur:
        cur.execute(
            """
            SELECT id::text, name, email, avatar_url AS avatar, password_hash
            FROM users WHERE email = %s
            """,
            (email,),
        )
        user = cur.fetchone()

    if not user or not user["password_hash"] or not password_hasher.verify(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    _create_session(response, user["id"])
    return {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
        "avatar": user["avatar"],
    }


@router.get("/me", response_model=UserOut)
def auth_me(current_user: dict = Depends(get_current_user)):
    return current_user


@router.post("/logout")
def auth_logout(request: Request, response: Response):
    session_id = request.cookies.get(SESSION_COOKIE_NAME)
    if session_id:
        with _conn.cursor() as cur:
            cur.execute("DELETE FROM user_sessions WHERE session_id = %s", (session_id,))

    response.delete_cookie(key=SESSION_COOKIE_NAME, path="/")
    return {"success": True}