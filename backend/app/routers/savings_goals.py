
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
from datetime import date

from app.database import get_connection
from app.security import get_current_user

router = APIRouter(
    prefix="/api/savings-goals",
    tags=["Savings Goals"]
)


# REQUEST MODELS
class SavingsGoalCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    target_amount: float = Field(gt=0)


class SavingsContribution(BaseModel):
    amount: float = Field(gt=0)


# GET ALL SAVINGS GOALS
@router.get("")
@router.get("/", include_in_schema=False)
def get_savings_goals(
    current_user: dict = Depends(get_current_user)
):
    connection = get_connection()

    try:
        rows = connection.execute(
            """
            SELECT id, name, target_amount, saved_amount, created_at
            FROM savings_goals
            WHERE user_id = ?
            ORDER BY id DESC
            """,
            (current_user["id"],)
        ).fetchall()

        return [dict(row) for row in rows]

    finally:
        connection.close()


# CREATE SAVINGS GOAL
@router.post("", status_code=201)
@router.post("/", status_code=201, include_in_schema=False)
def create_savings_goal(
    goal: SavingsGoalCreate,
    current_user: dict = Depends(get_current_user)
):
    name = goal.name.strip()

    if not name:
        raise HTTPException(
            status_code=400,
            detail="Goal name cannot be empty."
        )

    connection = get_connection()

    try:
        cursor = connection.execute(
            """
            INSERT INTO savings_goals
            (user_id, name, target_amount, saved_amount)
            VALUES (?, ?, ?, 0)
            """,
            (
                current_user["id"],
                name,
                goal.target_amount
            )
        )

        connection.commit()

        row = connection.execute(
            """
            SELECT id, name, target_amount, saved_amount, created_at
            FROM savings_goals
            WHERE id = ? AND user_id = ?
            """,
            (cursor.lastrowid, current_user["id"])
        ).fetchone()

        return dict(row)

    finally:
        connection.close()


# ADD SAVINGS CONTRIBUTION
# Also creates a savings transaction automatically.
@router.post("/{goal_id}/contribute")
def contribute_to_goal(
    goal_id: int,
    contribution: SavingsContribution,
    current_user: dict = Depends(get_current_user)
):
    connection = get_connection()

    try:
        goal = connection.execute(
            """
            SELECT id, name, target_amount, saved_amount
            FROM savings_goals
            WHERE id = ? AND user_id = ?
            """,
            (goal_id, current_user["id"])
        ).fetchone()

        if goal is None:
            raise HTTPException(
                status_code=404,
                detail="Savings goal not found."
            )

        remaining = float(goal["target_amount"]) - float(goal["saved_amount"])

        if remaining <= 0:
            raise HTTPException(
                status_code=400,
                detail="This goal is already completed."
            )

        if contribution.amount > remaining + 1e-9:
            raise HTTPException(
                status_code=400,
                detail=f"Contribution exceeds the remaining amount ({remaining:.2f})."
            )

        new_saved_amount = (
            float(goal["saved_amount"]) + contribution.amount
        )

        today = date.today().isoformat()

        # Update goal progress
        connection.execute(
            """
            UPDATE savings_goals
            SET saved_amount = ?
            WHERE id = ? AND user_id = ?
            """,
            (
                new_saved_amount,
                goal_id,
                current_user["id"]
            )
        )

        # Automatically create the corresponding transaction
        connection.execute(
            """
            INSERT INTO transactions
            (type, amount, category, description, date, user_id)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                "savings",
                contribution.amount,
                "Personal Savings",
                f"Savings contribution - {goal['name']}",
                today,
                current_user["id"]
            )
        )

        connection.commit()

        return {
            "message": "Savings contribution added successfully.",
            "goal_id": goal_id,
            "goal_name": goal["name"],
            "saved_amount": new_saved_amount,
            "target_amount": float(goal["target_amount"])
        }

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


# DELETE SAVINGS GOAL
@router.delete("/{goal_id}")
def delete_savings_goal(
    goal_id: int,
    current_user: dict = Depends(get_current_user)
):
    connection = get_connection()

    try:
        cursor = connection.execute(
            """
            DELETE FROM savings_goals
            WHERE id = ? AND user_id = ?
            """,
            (goal_id, current_user["id"])
        )

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Savings goal not found."
            )

        connection.commit()

        return {
            "message": "Savings goal deleted successfully."
        }

    finally:
        connection.close()
