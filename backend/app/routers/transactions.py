from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
from typing import Literal
from datetime import datetime

from app.database import get_connection
from app.security import get_current_user

router = APIRouter(
    prefix="/api/transactions",
    tags=["Transactions"]
)


# TRANSACTION DATA MODEL
class TransactionCreate(BaseModel):
    type: Literal["income", "expense", "loan", "repayment", "savings"]
    amount: float = Field(gt=0)
    category: str
    description: str = ""
    date: str


# VALIDATE DATE
def validate_transaction_date(date_value):
    try:
        datetime.strptime(date_value, "%Y-%m-%d")
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Invalid date. Use YYYY-MM-DD format."
        )


# CHECK FOR DUPLICATE MONTHLY SALARY
def check_duplicate_salary(
    connection,
    transaction,
    user_id,
    exclude_id=None
):
    if transaction.type != "income" or transaction.category != "Salary":
        return

    month = transaction.date[:7]

    query = """
        SELECT id
        FROM transactions
        WHERE user_id = %s
          AND type = 'income'
          AND category = 'Salary'
          AND substr(date, 1, 7) = %s
    """

    parameters = [user_id, month]

    if exclude_id is not None:
        query += " AND id != %s"
        parameters.append(exclude_id)

    existing_salary = connection.execute(
        query,
        parameters
    ).fetchone()

    if existing_salary:
        raise HTTPException(
            status_code=409,
            detail=f"A regular salary has already been recorded for {month}."
        )


# ADD TRANSACTION
@router.post("", status_code=201)
@router.post("/", status_code=201, include_in_schema=False)
def add_transaction(
    transaction: TransactionCreate,
    current_user: dict = Depends(get_current_user)
):
    validate_transaction_date(transaction.date)

    connection = get_connection()

    try:
        check_duplicate_salary(
            connection,
            transaction,
            current_user["id"]
        )

        result = connection.execute(
            """
            INSERT INTO transactions
            (type, amount, category, description, date, user_id)
            VALUES (%s, %s, %s, %s, %s, %s)
            RETURNING id
            """,
            (
                transaction.type,
                transaction.amount,
                transaction.category,
                transaction.description,
                transaction.date,
                current_user["id"]
            )
        )

        transaction_id = result.fetchone()["id"]

        connection.commit()

        return {
            "message": "Transaction added successfully",
            "id": transaction_id
        }

    finally:
        connection.close()


# GET TRANSACTIONS OF LOGGED-IN USER
@router.get("")
@router.get("/", include_in_schema=False)
def get_transactions(
    current_user: dict = Depends(get_current_user)
):
    connection = get_connection()

    try:
        result = connection.execute(
            """
            SELECT * FROM transactions
            WHERE user_id = %s
            ORDER BY date DESC, id DESC
            """,
            (current_user["id"],)
        )

        return result.fetchall()

    finally:
        connection.close()


# UPDATE TRANSACTION
@router.put("/{transaction_id}")
def update_transaction(
    transaction_id: int,
    transaction: TransactionCreate,
    current_user: dict = Depends(get_current_user)
):
    validate_transaction_date(transaction.date)

    connection = get_connection()

    try:
        existing = connection.execute(
            """
            SELECT id FROM transactions
            WHERE id = %s AND user_id = %s
            """,
            (transaction_id, current_user["id"])
        ).fetchone()

        if existing is None:
            raise HTTPException(
                status_code=404,
                detail="Transaction not found"
            )

        check_duplicate_salary(
            connection,
            transaction,
            current_user["id"],
            exclude_id=transaction_id
        )

        connection.execute(
            """
            UPDATE transactions
            SET type = %s,
                amount = %s,
                category = %s,
                description = %s,
                date = %s
            WHERE id = %s AND user_id = %s
            """,
            (
                transaction.type,
                transaction.amount,
                transaction.category,
                transaction.description,
                transaction.date,
                transaction_id,
                current_user["id"]
            )
        )

        connection.commit()

        return {
            "message": "Transaction updated successfully"
        }

    finally:
        connection.close()


# DELETE TRANSACTION
@router.delete("/{transaction_id}")
def delete_transaction(
    transaction_id: int,
    current_user: dict = Depends(get_current_user)
):
    connection = get_connection()

    try:
        result = connection.execute(
            """
            DELETE FROM transactions
            WHERE id = %s AND user_id = %s
            """,
            (transaction_id, current_user["id"])
        )

        connection.commit()

        if result.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Transaction not found"
            )

        return {
            "message": "Transaction deleted successfully"
        }

    finally:
        connection.close()