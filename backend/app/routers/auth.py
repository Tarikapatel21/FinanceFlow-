from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
import psycopg

from app.database import get_connection
from app.security import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user
)

router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)


# Registration request
class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=8, max_length=128)


# Login request
class LoginRequest(BaseModel):
    email: str
    password: str


# REGISTER
@router.post("/register", status_code=201)
def register(user: RegisterRequest):

    name = user.name.strip()
    email = user.email.strip().lower()

    if not name:
        raise HTTPException(
            status_code=400,
            detail="Name cannot be empty"
        )

    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid email address"
        )

    connection = get_connection()

    try:
        existing_user = connection.execute(
            "SELECT id FROM users WHERE email = %s",
            (email,)
        ).fetchone()

        if existing_user:
            raise HTTPException(
                status_code=409,
                detail="An account with this email already exists"
            )

        hashed_password = hash_password(user.password)

        new_user = connection.execute(
            """
            INSERT INTO users (name, email, password_hash)
            VALUES (%s, %s, %s)
            RETURNING id
            """,
            (name, email, hashed_password)
        ).fetchone()

        user_id = new_user["id"]

        # Assign existing unowned transactions to the first account.
        connection.execute(
            """
            UPDATE transactions
            SET user_id = %s
            WHERE user_id IS NULL
            """,
            (user_id,)
        )

        connection.commit()

        return {
            "message": "Account created successfully",
            "user": {
                "id": user_id,
                "name": name,
                "email": email
            }
        }

    except psycopg.IntegrityError:
        connection.rollback()

        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists"
        )

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


# LOGIN
@router.post("/login")
def login(user: LoginRequest):

    email = user.email.strip().lower()

    connection = get_connection()

    try:
        account = connection.execute(
            """
            SELECT id, name, email, password_hash
            FROM users
            WHERE email = %s
            """,
            (email,)
        ).fetchone()

        if not account or not verify_password(
            user.password,
            account["password_hash"]
        ):
            raise HTTPException(
                status_code=401,
                detail="Incorrect email or password"
            )

        access_token = create_access_token(account["id"])

        return {
            "message": "Login successful",
            "access_token": access_token,
            "token_type": "bearer",
            "user": {
                "id": account["id"],
                "name": account["name"],
                "email": account["email"]
            }
        }

    finally:
        connection.close()


# GET CURRENT LOGGED-IN USER
@router.get("/me")
def get_profile(current_user: dict = Depends(get_current_user)):
    return current_user