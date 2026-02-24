from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List, Dict, Any

from app.database import get_db
from app.models.models import User, Project, Cluster, FeedbackEntry, Embedding
from app.schemas.schemas import AnalysisRequest, AnalysisResponse, ClusterResponse
from app.services.auth_service import get_current_user
from app.services.embedding_service import embedding_service
from app.services.clustering_engine import clustering_engine
from app.services.sentiment_engine import sentiment_engine
from app.services.impact_scoring import impact_scoring_engine
from app.services.prioritization_engine import prioritization_engine
from app.services.ai_reasoning import ai_reasoning

router = APIRouter()

# Track running analysis jobs
_running_jobs: Dict[str, str] = {}


@router.post("/run/{project_id}", response_model=AnalysisResponse)
async def run_full_analysis(
    project_id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Trigger the full analysis pipeline asynchronously."""
    project = _verify_project(db, project_id, current_user.id)
    feedback_count = db.query(FeedbackEntry).filter(
        FeedbackEntry.project_id == project_id
    ).count()

    if feedback_count == 0:
        raise HTTPException(status_code=400, detail="No feedback to analyze. Upload data first.")

    _running_jobs[project_id] = "running"
    background_tasks.add_task(_run_pipeline, project_id, db)

    return AnalysisResponse(
        project_id=project_id,
        feedback_count=feedback_count,
        cluster_count=0,
        feature_count=0,
        status="started",
        message=f"Analysis pipeline started for {feedback_count} feedback entries.",
    )


@router.post("/run-sync/{project_id}", response_model=AnalysisResponse)
def run_full_analysis_sync(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Run the full analysis pipeline synchronously (for small datasets)."""
    project = _verify_project(db, project_id, current_user.id)

    feedback_count = db.query(FeedbackEntry).filter(
        FeedbackEntry.project_id == project_id
    ).count()

    if feedback_count == 0:
        raise HTTPException(status_code=400, detail="No feedback to analyze.")

    # 1. Sentiment analysis
    sentiment_scores = sentiment_engine.analyze_project_feedback(db, project_id)

    # 2. Embed all feedback
    embedding_service.embed_project_feedback(db, project_id)

    # 3. Cluster embeddings
    embeddings, matrix = embedding_service.get_project_embeddings(db, project_id)
    if len(embeddings) >= 3:
        cluster_groups = clustering_engine.cluster_embeddings(db, embeddings, matrix)
        clusters = clustering_engine.save_clusters(db, project_id, cluster_groups, sentiment_scores)
    else:
        clusters = []

    # 4. Impact scoring
    impact_scoring_engine.score_all_clusters(db, project_id)

    # 5. Prioritization
    features = prioritization_engine.prioritize_clusters(db, project_id)

    # 6. AI reasoning
    ai_reasoning.analyze_all_features(db, project_id)

    return AnalysisResponse(
        project_id=project_id,
        feedback_count=feedback_count,
        cluster_count=len(clusters),
        feature_count=len(features),
        status="completed",
        message=f"Analysis complete: {len(clusters)} clusters, {len(features)} features.",
    )


@router.get("/status/{project_id}")
def get_analysis_status(project_id: str):
    status = _running_jobs.get(project_id, "idle")
    return {"project_id": project_id, "status": status}


@router.get("/clusters/{project_id}", response_model=List[ClusterResponse])
def get_clusters(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_project(db, project_id, current_user.id)
    clusters = db.query(Cluster).filter(Cluster.project_id == project_id).all()
    return clusters


@router.get("/sentiment/{project_id}")
def get_sentiment_distribution(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_project(db, project_id, current_user.id)
    entries = db.query(FeedbackEntry).filter(
        FeedbackEntry.project_id == project_id,
        FeedbackEntry.sentiment_score.isnot(None),
    ).all()
    scores = [e.sentiment_score for e in entries]
    distribution = sentiment_engine.get_distribution(scores)
    avg = sum(scores) / len(scores) if scores else 0.0
    return {
        "distribution": distribution,
        "avg_sentiment": round(avg, 4),
        "total_scored": len(scores),
        "scores": scores[:200],  # sample for charts
    }


def _verify_project(db: Session, project_id: str, user_id) -> Project:
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.user_id == user_id,
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


def _run_pipeline(project_id: str, db: Session):
    """Background task for full pipeline."""
    try:
        sentiment_engine.analyze_project_feedback(db, project_id)
        embedding_service.embed_project_feedback(db, project_id)
        embeddings, matrix = embedding_service.get_project_embeddings(db, project_id)
        if len(embeddings) >= 3:
            sentiment_scores = {
                str(e.feedback.id): e.feedback.sentiment_score or 0.0
                for e in embeddings if e.feedback
            }
            cluster_groups = clustering_engine.cluster_embeddings(db, embeddings, matrix)
            clustering_engine.save_clusters(db, project_id, cluster_groups, sentiment_scores)
        impact_scoring_engine.score_all_clusters(db, project_id)
        prioritization_engine.prioritize_clusters(db, project_id)
        ai_reasoning.analyze_all_features(db, project_id)
        _running_jobs[project_id] = "completed"
    except Exception as e:
        _running_jobs[project_id] = f"error: {str(e)}"
