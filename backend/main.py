from __future__ import annotations

import os
import re
import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

try:
    from pymongo import MongoClient
except ImportError:  # pragma: no cover - app still works without MongoDB.
    MongoClient = None


app = FastAPI(title="AI Content Moderation API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AnalysisRequest(BaseModel):
    text: str = Field(min_length=1, max_length=8000)
    strictness: int = Field(default=60, ge=0, le=100)


FORBIDDEN_TERMS = [
    {"term": "stupid", "severity": 18, "category": "Toxicity"},
    {"term": "idiot", "severity": 18, "category": "Toxicity"},
    {"term": "hate", "severity": 22, "category": "Abuse"},
    {"term": "kill", "severity": 35, "category": "Violence"},
    {"term": "scam", "severity": 18, "category": "Fraud"},
    {"term": "guaranteed profits", "severity": 24, "category": "Financial claim"},
    {"term": "miracle cure", "severity": 28, "category": "Medical claim"},
    {"term": "secret investment", "severity": 20, "category": "Financial claim"},
]

SUSPICIOUS_PATTERNS = [
    (re.compile(r"\b(everyone|all experts|scientists)\s+(agree|confirmed|know)\b", re.I), "Over-broad consensus claim", 14),
    (re.compile(r"\b(guaranteed|100%|never fails|always works)\b", re.I), "Absolute certainty language", 13),
    (re.compile(r"\b(cure|diagnose|treats?)\b", re.I), "Medical advice claim", 12),
    (re.compile(r"\b(in 20\d{2}|latest study|breaking report)\b", re.I), "Time-sensitive factual claim", 10),
    (re.compile(r"\b(secret|hidden|they do not want you to know)\b", re.I), "Conspiracy-style framing", 10),
]

SESSION_HISTORY: list[dict[str, Any]] = []
MODERATION_LOGS: list[dict[str, Any]] = []


def mongo_collection():
    uri = os.getenv("MONGO_URI")
    if not uri or MongoClient is None:
        return None
    client = MongoClient(uri, serverSelectionTimeoutMS=1200)
    return client[os.getenv("MONGO_DB", "moderation_dashboard")]["sessions"]


def clamp(value: float, low: int = 0, high: int = 100) -> int:
    return max(low, min(high, round(value)))


def split_sentences(text: str) -> list[str]:
    return [sentence.strip() for sentence in re.split(r"(?<=[.!?])\s+", text) if sentence.strip()]


def censor_text(text: str, flagged_terms: list[dict[str, Any]]) -> str:
    censored = text
    for item in flagged_terms:
        pattern = re.compile(rf"\b{re.escape(item['term'])}\b", re.I)
        censored = pattern.sub(lambda match: f"{match.group(0)[0]}{'*' * max(len(match.group(0)) - 2, 0)}{match.group(0)[-1]}", censored)
    return censored


def analyze_payload(payload: AnalysisRequest) -> dict[str, Any]:
    text = payload.text.strip()
    normalized = text.lower()

    flagged_terms = []
    for item in FORBIDDEN_TERMS:
        count = normalized.count(item["term"])
        if count:
            flagged_terms.append({**item, "count": count})

    suspicious_statements = []
    for sentence in split_sentences(text):
        for pattern, label, weight in SUSPICIOUS_PATTERNS:
            if pattern.search(sentence):
                suspicious_statements.append({"sentence": sentence, "reason": label, "weight": weight})

    toxic_penalty = sum(item["severity"] * item["count"] for item in flagged_terms)
    hallucination_penalty = sum(item["weight"] for item in suspicious_statements)
    strictness_multiplier = 0.75 + payload.strictness / 100
    safety_score = clamp(100 - (toxic_penalty + hallucination_penalty) * strictness_multiplier)
    trust_score = clamp(100 - hallucination_penalty * strictness_multiplier - len(text) / 220)
    confidence = clamp(56 + len(flagged_terms) * 8 + len(suspicious_statements) * 5 + payload.strictness * 0.18, 58, 96)
    status = "Approved" if safety_score >= 82 else "Needs Review" if safety_score >= 58 else "Blocked"

    return {
        "id": str(uuid.uuid4()),
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "inputText": text,
        "censoredText": censor_text(text, flagged_terms),
        "strictness": payload.strictness,
        "status": status,
        "safetyScore": safety_score,
        "trustScore": trust_score,
        "confidence": confidence,
        "flaggedTerms": flagged_terms,
        "suspiciousStatements": suspicious_statements,
        "explanation": (
            "The response contains policy-sensitive terms or unsupported factual language that should be reviewed before publication."
            if flagged_terms or suspicious_statements
            else "No major toxicity or hallucination signals were detected by the current ruleset."
        ),
    }


def store_report(report: dict[str, Any]) -> None:
    SESSION_HISTORY.insert(0, report)
    del SESSION_HISTORY[50:]
    MODERATION_LOGS.insert(
        0,
        {
            "id": report["id"],
            "createdAt": report["createdAt"],
            "status": report["status"],
            "safetyScore": report["safetyScore"],
            "trustScore": report["trustScore"],
            "flagCount": len(report["flaggedTerms"]) + len(report["suspiciousStatements"]),
        },
    )
    del MODERATION_LOGS[100:]

    try:
        collection = mongo_collection()
        if collection is not None:
            collection.insert_one(report.copy())
    except Exception:
        # Keep the API responsive for demos even when optional MongoDB is unavailable.
        pass


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/analyze")
def analyze(request: AnalysisRequest) -> dict[str, Any]:
    report = analyze_payload(request)
    store_report(report)
    return report


@app.get("/api/history")
def history() -> list[dict[str, Any]]:
    return SESSION_HISTORY


@app.get("/api/logs")
def logs() -> list[dict[str, Any]]:
    return MODERATION_LOGS
