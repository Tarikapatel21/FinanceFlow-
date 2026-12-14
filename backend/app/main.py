from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import create_tables
from app.routers.transactions import router as transactions_router
from app.routers.auth import router as auth_router
from app.routers.monthly_balances import router as monthly_balances_router
from app.routers.savings_goals import router as savings_goals_router

@asynccontextmanager
async def lifespan(_app: FastAPI):
    create_tables()
    yield


app = FastAPI(
    title="FinanceFlow API",
    description="Backend API for FinanceFlow",
    version="1.0.0",
    lifespan=lifespan
)

# Allow the Vite dev server on localhost OR 127.0.0.1 (any port).
# Browsers treat these as different origins, so both must be allowed.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://finance-flow-eight-gamma.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "message": "Welcome to FinanceFlow API"
    }


@app.get("/api/health")
def health():
    return {
        "status": "Backend is running successfully"
    }


app.include_router(transactions_router)
app.include_router(auth_router)
app.include_router(monthly_balances_router)
app.include_router(savings_goals_router)