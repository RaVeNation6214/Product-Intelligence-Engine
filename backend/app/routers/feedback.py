from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import User, Project, FeedbackEntry
from app.schemas.schemas import FeedbackResponse
from app.services.auth_service import get_current_user
from app.services.ingestion_engine import ingestion_engine

router = APIRouter()

ALLOWED_TYPES = {"pdf", "txt", "csv", "json"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


@router.post("/upload/{project_id}", response_model=List[FeedbackResponse])
async def upload_feedback(
    project_id: str,
    file: UploadFile = File(...),
    source_type: Optional[str] = Form(default="transcript"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Upload a file and ingest feedback entries."""
    _verify_project(db, project_id, current_user.id)

    ext = file.filename.split(".")[-1].lower()
    if ext not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"File type .{ext} not supported. Allowed: {ALLOWED_TYPES}",
        )

    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File too large (max 10MB)")

    entries = ingestion_engine.ingest_file(db, project_id, content, file.filename)
    return entries


@router.post("/text/{project_id}", response_model=FeedbackResponse)
def ingest_text(
    project_id: str,
    text: str,
    source_type: str = "transcript",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Ingest a single text entry."""
    _verify_project(db, project_id, current_user.id)
    return ingestion_engine.ingest_text(db, project_id, text, source_type)


@router.get("/{project_id}", response_model=List[FeedbackResponse])
def list_feedback(
    project_id: str,
    skip: int = 0,
    limit: int = 100,
    source_type: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_project(db, project_id, current_user.id)
    query = db.query(FeedbackEntry).filter(FeedbackEntry.project_id == project_id)
    if source_type:
        query = query.filter(FeedbackEntry.source_type == source_type)
    return query.offset(skip).limit(limit).all()


@router.delete("/{feedback_id}")
def delete_feedback(
    feedback_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    entry = db.query(FeedbackEntry).filter(FeedbackEntry.id == feedback_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Feedback not found")
    db.delete(entry)
    db.commit()
    return {"message": "Deleted"}


def _verify_project(db: Session, project_id: str, user_id):
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.user_id == user_id,
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
