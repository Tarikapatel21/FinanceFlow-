import os

import psycopg
from psycopg.rows import dict_row


# PostgreSQL connection string from environment variables
DATABASE_URL = os.getenv("DATABASE_URL")


def get_connection():
    """
    Create a PostgreSQL database connection.
    Dictionary-style rows allow access using column names.
    """

    if not DATABASE_URL:
        raise RuntimeError(
            "DATABASE_URL environment variable is not configured."
        )

    connection = psycopg.connect(
        DATABASE_URL,
        row_factory=dict_row
    )

    return connection


def create_tables():
    """
    Create all FinanceFlow database tables if they do not exist.
    """

    connection = get_connection()

    try:

        # USERS TABLE
        connection.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # TRANSACTIONS TABLE
        connection.execute("""
            CREATE TABLE IF NOT EXISTS transactions (
                id SERIAL PRIMARY KEY,
                type TEXT NOT NULL,
                amount DOUBLE PRECISION NOT NULL,
                category TEXT NOT NULL,
                description TEXT,
                date TEXT NOT NULL,
                user_id INTEGER REFERENCES users(id)
            )
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_transactions_user_id
            ON transactions(user_id)
        """)

        # MONTHLY BALANCES TABLE
        connection.execute("""
            CREATE TABLE IF NOT EXISTS monthly_balances (
                id SERIAL PRIMARY KEY,
                user_id INTEGER NOT NULL,
                month TEXT NOT NULL,
                opening_balance DOUBLE PRECISION NOT NULL DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

                FOREIGN KEY (user_id)
                    REFERENCES users(id)
                    ON DELETE CASCADE,

                UNIQUE (user_id, month)
            )
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_monthly_balances_user_month
            ON monthly_balances(user_id, month)
        """)

        # SAVINGS GOALS TABLE
        connection.execute("""
            CREATE TABLE IF NOT EXISTS savings_goals (
                id SERIAL PRIMARY KEY,
                user_id INTEGER NOT NULL,
                name TEXT NOT NULL,
                target_amount DOUBLE PRECISION NOT NULL,
                saved_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

                FOREIGN KEY (user_id)
                    REFERENCES users(id)
                    ON DELETE CASCADE
            )
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_savings_goals_user_id
            ON savings_goals(user_id)
        """)

        connection.commit()

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()