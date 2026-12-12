import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

import app.database as database


@pytest.fixture()
def client(monkeypatch):
    tmp = Path(tempfile.mkdtemp()) / "test.db"
    monkeypatch.setattr(database, "DATABASE_PATH", tmp)
    from app.main import app
    with TestClient(app) as c:
        yield c


def auth(client, email="a@b.com"):
    client.post("/api/auth/register", json={"name": "Test", "email": email, "password": "password123"})
    token = client.post("/api/auth/login", json={"email": email, "password": "password123"}).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_requires_auth(client):
    assert client.get("/api/savings-goals").status_code == 401
    assert client.get("/api/transactions/").status_code == 401


def test_goal_flow_without_trailing_slash(client):
    h = auth(client)
    r = client.post("/api/savings-goals", json={"name": "Car", "target_amount": 1000}, headers=h)
    assert r.status_code == 201
    gid = r.json()["id"]
    assert client.post(f"/api/savings-goals/{gid}/contribute", json={"amount": 400}, headers=h).status_code == 200
    assert client.post(f"/api/savings-goals/{gid}/contribute", json={"amount": 700}, headers=h).status_code == 400
    assert client.get("/api/savings-goals", headers=h).json()[0]["saved_amount"] == 400
    assert any(t["type"] == "savings" for t in client.get("/api/transactions", headers=h).json())
    assert client.delete(f"/api/savings-goals/{gid}", headers=h).status_code == 200


def test_cors_127(client):
    r = client.options("/api/savings-goals", headers={
        "Origin": "http://127.0.0.1:5173",
        "Access-Control-Request-Method": "GET",
        "Access-Control-Request-Headers": "authorization"})
    assert r.status_code == 200
