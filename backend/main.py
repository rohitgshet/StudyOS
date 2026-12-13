"""
AI StudyOS — FastAPI Backend
Implements PDF text extraction & chunking (PyMuPDF), passage retrieval,
deterministic quiz evaluation, weak-topic identification, and adaptive study-plan generation.
"""

from datetime import date, timedelta
from typing import List, Optional
import uuid

import fitz  # PyMuPDF
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(
    title="AI StudyOS Backend API",
    description="Personalized AI Learning & Exam Assistant (FastAPI + PyMuPDF + MySQL)",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory store for local prototype execution; swap with MySQL connector in production
DOCUMENTS_STORE = []
QUIZ_ATTEMPTS_STORE = []


class DocumentQueryRequest(BaseModel):
    query: str
    subject_id: Optional[str] = None
    top_k: int = 4


class QuizEvaluationRequest(BaseModel):
    topic: str
    subject_id: Optional[str] = None
    selected_indices: List[int]
    correct_indices: List[int]
    weak_threshold_percent: int = 60


class StudyPlanRequest(BaseModel):
    daily_minutes: int = 180
    weak_threshold_percent: int = 60
    pending_topics: List[str] = []


def chunk_text(text: str, doc_id: str, doc_title: str, chunk_size: int = 650, overlap: int = 100):
    normalized = " ".join(text.split())
    chunks = []
    start = 0
    idx = 0
    while start < len(normalized):
        end = min(len(normalized), start + chunk_size)
        piece = normalized[start:end].strip()
        if piece:
            chunks.append({
                "id": f"chk_{doc_id}_{idx}",
                "document_id": doc_id,
                "document_title": doc_title,
                "chunk_index": idx,
                "content": piece,
            })
            idx += 1
        if end >= len(normalized):
            break
        start = max(start + 1, end - overlap)
    return chunks


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "AI StudyOS FastAPI Backend"}


@app.post("/api/documents/upload")
async def upload_pdf_document(
    file: UploadFile = File(...),
    subject_id: Optional[str] = Form(None),
):
    raw_bytes = await file.read()
    filename = file.filename or "document.pdf"
    extracted_text = ""
    page_count = 1

    if filename.lower().endswith(".pdf"):
        try:
            with fitz.open(stream=raw_bytes, filetype="pdf") as doc:
                page_count = len(doc)
                extracted_text = "\n".join(page.get_text("text") for page in doc)
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Failed to parse PDF: {exc}")
    else:
        extracted_text = raw_bytes.decode("utf-8", errors="ignore")

    if len(extracted_text.strip()) < 10:
        raise HTTPException(status_code=400, detail="No readable text found in uploaded document.")

    doc_id = uuid.uuid4().hex[:10]
    title = filename.rsplit(".", 1)[0]
    chunks = chunk_text(extracted_text, doc_id, title)

    record = {
        "id": doc_id,
        "title": title,
        "filename": filename,
        "subject_id": subject_id,
        "page_count": page_count,
        "chunk_count": len(chunks),
        "chunks": chunks,
    }
    DOCUMENTS_STORE.append(record)
    return record


@app.post("/api/documents/query")
def query_documents(payload: DocumentQueryRequest):
    tokens = [t for t in payload.query.lower().split() if len(t) >= 3]
    pool = [
        chunk
        for doc in DOCUMENTS_STORE
        if not payload.subject_id or doc.get("subject_id") in (None, payload.subject_id)
        for chunk in doc["chunks"]
    ]
    scored = []
    for chunk in pool:
        lower = chunk["content"].lower()
        score = sum(lower.count(tok) for tok in tokens)
        if score > 0:
            scored.append((score, chunk))
    scored.sort(key=lambda item: item[0], reverse=True)
    return {"passages": [c for _, c in scored[: payload.top_k]]}


@app.post("/api/quizzes/evaluate")
def evaluate_quiz(payload: QuizEvaluationRequest):
    total = min(len(payload.selected_indices), len(payload.correct_indices))
    if total == 0:
        raise HTTPException(status_code=400, detail="Quiz must contain at least one question.")

    score = sum(
        1 for i in range(total) if payload.selected_indices[i] == payload.correct_indices[i]
    )
    percentage = round((score / total) * 100)
    attempt = {
        "id": uuid.uuid4().hex[:10],
        "topic": payload.topic,
        "subject_id": payload.subject_id,
        "score": score,
        "total_questions": total,
        "percentage": percentage,
        "is_weak_area": percentage < payload.weak_threshold_percent,
    }
    QUIZ_ATTEMPTS_STORE.append(attempt)
    return attempt


@app.get("/api/analytics/weak-topics")
def get_weak_topics(threshold: int = 60):
    grouped = {}
    for attempt in QUIZ_ATTEMPTS_STORE:
        key = attempt["topic"].strip().lower()
        grouped.setdefault(key, []).append(attempt)

    results = []
    for _, items in grouped.items():
        avg = round(sum(i["percentage"] for i in items) / len(items))
        results.append({
            "topic": items[-1]["topic"],
            "attempts_count": len(items),
            "average_score": avg,
            "is_weak_area": avg < threshold,
        })
    results.sort(key=lambda x: x["average_score"])
    return {"threshold": threshold, "topics": results}


@app.post("/api/study-plan/generate")
def generate_study_plan(payload: StudyPlanRequest):
    weak = get_weak_topics(payload.weak_threshold_percent)["topics"]
    weak_names = [t["topic"] for t in weak if t["is_weak_area"]]

    ordered = [(name, "critical", "Flagged weak area") for name in weak_names]
    for topic in payload.pending_topics:
        if topic not in weak_names:
            ordered.append((topic, "normal", "Pending syllabus topic"))

    plan = []
    day_offset = 0
    used_mins = 0
    for topic_title, priority, reason in ordered:
        duration = 45
        if used_mins + duration > max(45, payload.daily_minutes):
            day_offset += 1
            used_mins = 0
        scheduled = (date.today() + timedelta(days=day_offset)).isoformat()
        used_mins += duration
        plan.append({
            "id": uuid.uuid4().hex[:10],
            "topic_title": topic_title,
            "scheduled_date": scheduled,
            "duration_minutes": duration,
            "priority": priority,
            "reason": reason,
            "status": "pending",
        })
    return {"study_plan": plan}
