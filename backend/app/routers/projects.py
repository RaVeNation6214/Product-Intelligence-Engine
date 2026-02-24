from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import User, Project, FeedbackEntry, Cluster
from app.schemas.schemas import ProjectCreate, ProjectUpdate, ProjectResponse
from app.services.auth_service import get_current_user

router = APIRouter()


@router.post("/", response_model=ProjectResponse)
def create_project(
    data: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = Project(
        user_id=current_user.id,
        name=data.name,
        description=data.description,
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return _enrich(db, project)


@router.get("/", response_model=List[ProjectResponse])
def list_projects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    projects = db.query(Project).filter(Project.user_id == current_user.id).all()
    return [_enrich(db, p) for p in projects]


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = _get_or_404(db, project_id, current_user.id)
    return _enrich(db, project)


@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    data: ProjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = _get_or_404(db, project_id, current_user.id)
    if data.name is not None:
        project.name = data.name
    if data.description is not None:
        project.description = data.description
    db.commit()
    db.refresh(project)
    return _enrich(db, project)


@router.delete("/{project_id}")
def delete_project(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = _get_or_404(db, project_id, current_user.id)
    db.delete(project)
    db.commit()
    return {"message": "Project deleted"}


def _get_or_404(db: Session, project_id: str, user_id) -> Project:
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.user_id == user_id,
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


def _enrich(db: Session, project: Project) -> dict:
    feedback_count = db.query(FeedbackEntry).filter(
        FeedbackEntry.project_id == project.id
    ).count()
    cluster_count = db.query(Cluster).filter(
        Cluster.project_id == project.id
    ).count()
    return {
        **{c.name: getattr(project, c.name) for c in project.__table__.columns},
        "feedback_count": feedback_count,
        "cluster_count": cluster_count,
    }
