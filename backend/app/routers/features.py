from typing import List
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import User, Project, Cluster, FeatureRecommendation
from app.schemas.schemas import FeatureResponse, FeatureUpdate, RICEWeights
from app.services.auth_service import get_current_user
from app.services.prd_generator import prd_generator

router = APIRouter()


@router.get("/{project_id}", response_model=List[FeatureResponse])
def list_features(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_project(db, project_id, current_user.id)
    features = (
        db.query(FeatureRecommendation)
        .join(Cluster)
        .filter(Cluster.project_id == project_id)
        .order_by(FeatureRecommendation.priority_rank)
        .all()
    )
    return features


@router.get("/detail/{feature_id}", response_model=FeatureResponse)
def get_feature(
    feature_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    feature = db.query(FeatureRecommendation).filter(
        FeatureRecommendation.id == feature_id
    ).first()
    if not feature:
        raise HTTPException(status_code=404, detail="Feature not found")
    return feature


@router.put("/detail/{feature_id}", response_model=FeatureResponse)
def update_feature(
    feature_id: str,
    data: FeatureUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update RICE/ICE parameters and recalculate scores."""
    feature = db.query(FeatureRecommendation).filter(
        FeatureRecommendation.id == feature_id
    ).first()
    if not feature:
        raise HTTPException(status_code=404, detail="Feature not found")

    for field, value in data.dict(exclude_none=True).items():
        setattr(feature, field, value)

    # Recalculate
    from app.services.prioritization_engine import prioritization_engine
    effort = feature.effort if feature.effort > 0 else 0.1
    feature.rice_score = (feature.reach * feature.impact * feature.confidence) / effort
    feature.ice_score = feature.impact * feature.confidence * feature.ease

    db.commit()
    db.refresh(feature)
    return feature


@router.post("/generate-prd/{feature_id}", response_model=FeatureResponse)
def generate_prd(
    feature_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate or regenerate PRD for a feature."""
    return prd_generator.generate_and_save(db, feature_id)


@router.get("/export-prd/{feature_id}/markdown", response_class=PlainTextResponse)
def export_prd_markdown(
    feature_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    feature = db.query(FeatureRecommendation).filter(
        FeatureRecommendation.id == feature_id
    ).first()
    if not feature or not feature.prd_json:
        raise HTTPException(status_code=404, detail="PRD not found")
    return prd_generator.export_markdown(feature.prd_json)


@router.post("/recalculate/{project_id}")
def recalculate_scores(
    project_id: str,
    weights: RICEWeights,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Recalculate RICE/ICE with custom weights."""
    _verify_project(db, project_id, current_user.id)
    features = (
        db.query(FeatureRecommendation)
        .join(Cluster)
        .filter(Cluster.project_id == project_id)
        .all()
    )
    for f in features:
        effort = f.effort * weights.effort_weight if f.effort > 0 else 0.1
        f.rice_score = round(
            (f.reach * weights.reach_weight * f.impact * weights.impact_weight
             * f.confidence * weights.confidence_weight) / effort, 4
        )
    db.commit()
    return {"updated": len(features), "message": "Scores recalculated"}


def _verify_project(db: Session, project_id: str, user_id) -> Project:
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.user_id == user_id,
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project
