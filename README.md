# AI Content Moderation Dashboard

A React + FastAPI dashboard that analyzes AI-generated text for toxic words, suspicious factual claims, hallucination risk, safety score, trust score, moderation logs, and exportable reports.

## Features

- Modern moderation dashboard UI
- Text input area, strictness slider, and analyze action
- REST API for text analysis
- Forbidden words filtering and censored output
- Hallucination detection simulation for unsupported or overconfident claims
- Safety score, trust score, and confidence score
- Session history and moderation logs
- JSON export for moderation reports
- Optional MongoDB persistence through `MONGO_URI`

## Frontend

```bash
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` by default. If the backend is not running, the dashboard uses the same local analysis rules as a demo fallback.

## Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Optional MongoDB storage:

```bash
set MONGO_URI=mongodb://localhost:27017
set MONGO_DB=moderation_dashboard
```

## API

- `GET /api/health`
- `POST /api/analyze`
- `GET /api/history`
- `GET /api/logs`

## Production Build

```bash
npm run build
npm run preview
```
