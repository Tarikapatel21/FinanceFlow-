from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.database import get_connection
from app.security import get_current_user

router = APIRouter(
    prefix="/api/monthly-balances",
    tags=["Monthly Balances"]
)


class OpeningBalanceUpdate(BaseModel):
    opening_balance: float


def validate_month(month: str):
    try:
        date.fromisoformat(f"{month}-01")
        if len(month) != 7:
            raise ValueError
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Invalid month. Use YYYY-MM format."
        )


def get_previous_month(month: str):
    year, month_number = map(int, month.split("-"))

    if month_number == 1:
        return f"{year - 1}-12"

    return f"{year}-{month_number - 1:02d}"


def get_month_totals(connection, user_id: int, month: str):
    rows = connection.execute(
        """
        SELECT type, SUM(amount) AS total
        FROM transactions
        WHERE user_id = %s
          AND substr(date, 1, 7) = %s
        GROUP BY type
        """,
        (user_id, month)
    ).fetchall()

    totals = {
        "income": 0,
        "expenses": 0,
        "money_lent": 0,
        "repayments": 0,
        "savings": 0
    }

    for row in rows:
        amount = float(row["total"] or 0)

        if row["type"] == "income":
            totals["income"] = amount
        elif row["type"] == "expense":
            totals["expenses"] = amount
        elif row["type"] == "loan":
            totals["money_lent"] = amount
        elif row["type"] == "repayment":
            totals["repayments"] = amount
        elif row["type"] == "savings":
            totals["savings"] = amount

    return totals


def get_month_closing(connection, user_id: int, month: str):
    balance = connection.execute(
        """
        SELECT opening_balance
        FROM monthly_balances
        WHERE user_id = %s AND month = %s
        """,
        (user_id, month)
    ).fetchone()

    if balance is None:
        return None

    totals = get_month_totals(connection, user_id, month)

    return (
        float(balance["opening_balance"])
        + totals["income"]
        - totals["expenses"]
        - totals["money_lent"]
        + totals["repayments"]
        - totals["savings"]
    )


@router.get("/{month}")
def get_monthly_balance(
    month: str,
    current_user: dict = Depends(get_current_user)
):
    validate_month(month)

    connection = get_connection()

    try:
        user_id = current_user["id"]
        previous_month = get_previous_month(month)

        previous_closing = get_month_closing(
            connection, user_id, previous_month
        )

        saved_balance = connection.execute(
            """
            SELECT opening_balance
            FROM monthly_balances
            WHERE user_id = %s AND month = %s
            """,
            (user_id, month)
        ).fetchone()

        is_saved = saved_balance is not None

        if is_saved:
            opening_balance = float(saved_balance["opening_balance"])
        else:
            opening_balance = (
                previous_closing if previous_closing is not None else 0
            )

        totals = get_month_totals(connection, user_id, month)

        total_available = (
            opening_balance
            + totals["income"]
            + totals["repayments"]
        )

        closing_balance = (
            total_available
            - totals["expenses"]
            - totals["money_lent"]
            - totals["savings"]
        )

        return {
            "month": month,
            "previous_month": previous_month,
            "previous_closing_balance": previous_closing,
            "opening_balance": opening_balance,
            "opening_balance_saved": is_saved,
            "opening_balance_difference": (
                opening_balance - previous_closing
                if previous_closing is not None else None
            ),
            "income": totals["income"],
            "total_available_balance": total_available,
            "expenses": totals["expenses"],
            "money_lent": totals["money_lent"],
            "repayments": totals["repayments"],
            "savings": totals["savings"],
            "closing_balance": closing_balance
        }

    finally:
        connection.close()


@router.put("/{month}")
def save_monthly_opening_balance(
    month: str,
    data: OpeningBalanceUpdate,
    current_user: dict = Depends(get_current_user)
):
    validate_month(month)

    connection = get_connection()

    try:
        connection.execute(
            """
            INSERT INTO monthly_balances
                (user_id, month, opening_balance)
            VALUES (%s, %s, %s)
            ON CONFLICT(user_id, month)
            DO UPDATE SET
                opening_balance = EXCLUDED.opening_balance,
                updated_at = CURRENT_TIMESTAMP
            """,
            (
                current_user["id"],
                month,
                data.opening_balance
            )
        )

        connection.commit()

        return {
            "message": "Monthly opening balance saved successfully",
            "month": month,
            "opening_balance": data.opening_balance
        }

    finally:
        connection.close()