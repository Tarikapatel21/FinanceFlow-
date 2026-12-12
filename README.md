
## Running locally

Backend (port 8000):
    cd backend && pip install -r requirements.txt && uvicorn app.main:app --reload

Frontend (port 5173):
    cd frontend && npm install && npm run dev

Tests: `cd backend && python -m pytest`

Note: after pulling these fixes, log in again once (old tokens are cleared automatically if rejected).
