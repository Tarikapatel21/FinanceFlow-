
from datetime import datetime, timedelta, timezone
import os
from pathlib import Path
import secrets

import jwt
from pwdlib import PasswordHash
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from app.database import get_connection


# Prefer an explicitly configured key. For local development, persist a random
# key in an ignored file so tokens survive backend restarts.
BACKEND_DIR = Path(__file__).resolve().parents[1]
SECRET_FILE = BACKEND_DIR / ".financeflow_secret"

SECRET_KEY = os.getenv("FINANCEFLOW_SECRET_KEY", "").strip()
if not SECRET_KEY:
    try:
        # "x" = create atomically, so two processes can't write different keys
        with open(SECRET_FILE, "x", encoding="utf-8") as f:
            f.write(secrets.token_urlsafe(48))
    except FileExistsError:
        pass
    SECRET_KEY = SECRET_FILE.read_text(encoding="utf-8").strip()

if not SECRET_KEY:
    raise RuntimeError("FINANCEFLOW_SECRET_KEY or a non-empty secret file is required")
ALGORITHM = "HS256"
TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 hours


# Password hashing
password_hash = PasswordHash.recommended()


def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    return password_hash.verify(password, hashed_password)


# JWT token creation
def create_access_token(user_id: int) -> str:
    expires_at = datetime.now(timezone.utc) + timedelta(
        minutes=TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "exp": expires_at
    }

    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


# Bearer token authentication
bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme)
):
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not logged in. Please sign in again.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        user_id = int(payload["sub"])

    except (jwt.InvalidTokenError, KeyError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired login token",
            headers={"WWW-Authenticate": "Bearer"}
        )

    connection = get_connection()

    try:
        user = connection.execute(
            """
            SELECT id, name, email
            FROM users
           WHERE id = %s
            """,
            (user_id,)
        ).fetchone()

        if user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User account not found"
            )

        return dict(user)

    finally:
        connection.close()
