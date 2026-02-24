from pydantic import BaseModel, EmailStr, UUID4, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum


# ─────────────────────────────────────────────
# AUTH
# ─────────────────────────────────────────────

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: UUID4
    name: str
    email: str
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


# ─────────────────────────────────────────────
# PROJECTS
# ─────────────────────────────────────────────

class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None


class ProjectResponse(BaseModel):
    id: UUID4
    name: str
    description: Optional[str]
    created_at: datetime
    feedback_count: Optional[int] = 0
    cluster_count: Optional[int] = 0

    class Config:
        from_attributes = True


# ─────────────────────────────────────────────
# FEEDBACK
# ─────────────────────────────────────────────

class SourceType(str, Enum):
    transcript = "transcript"
    review = "review"
    support_ticket = "support_ticket"
    analytics = "analytics"


class FeedbackResponse(BaseModel):
    id: UUID4
    project_id: UUID4
    source_type: str
    raw_text: str
    cleaned_text: Optional[str]
    sentiment_score: Optional[float]
    meta: Optional[Dict[str, Any]]
    created_at: datetime

    class Config:
        from_attributes = True


# ─────────────────────────────────────────────
# CLUSTERS
# ─────────────────────────────────────────────

class ClusterResponse(BaseModel):
    id: UUID4
    project_id: UUID4
    cluster_label: Optional[str]
    frequency: int
    avg_sentiment: float
    impact_score: float
    keywords: Optional[List[str]]
    created_at: datetime

    class Config:
        from_attributes = True


class AnalysisRequest(BaseModel):
    project_id: UUID4
    run_clustering: bool = True
    run_sentiment: bool = True
    run_impact: bool = True
    run_prioritization: bool = True
    run_ai_reasoning: bool = True


class AnalysisResponse(BaseModel):
    project_id: UUID4
    feedback_count: int
    cluster_count: int
    feature_count: int
    status: str
    message: str


# ─────────────────────────────────────────────
# FEATURES
# ─────────────────────────────────────────────

class RICEWeights(BaseModel):
    reach_weight: float = 1.0
    impact_weight: float = 1.0
    confidence_weight: float = 1.0
    effort_weight: float = 1.0


class FeatureUpdate(BaseModel):
    title: Optional[str] = None
    reach: Optional[float] = None
    impact: Optional[float] = None
    confidence: Optional[float] = None
    effort: Optional[float] = None
    ease: Optional[float] = None


class FeatureResponse(BaseModel):
    id: UUID4
    cluster_id: UUID4
    title: Optional[str]
    rice_score: float
    ice_score: float
    reach: float
    impact: float
    confidence: float
    effort: float
    ease: float
    priority_rank: Optional[int]
    prd_json: Optional[Dict[str, Any]]
    ai_analysis: Optional[Dict[str, Any]]
    created_at: datetime

    class Config:
        from_attributes = True


# ─────────────────────────────────────────────
# PRD
# ─────────────────────────────────────────────

class PRDSection(BaseModel):
    title: str
    content: str


class PRDResponse(BaseModel):
    feature_id: UUID4
    title: str
    overview: str
    background: str
    problem: str
    goals: List[str]
    non_goals: List[str]
    requirements: List[str]
    technical_considerations: List[str]
    metrics: List[str]
    rollout_plan: str
    risks: List[str]


# ─────────────────────────────────────────────
# TICKETS
# ─────────────────────────────────────────────

class TicketResponse(BaseModel):
    id: UUID4
    feature_id: UUID4
    ticket_type: str
    title: str
    description: Optional[str]
    acceptance_criteria: List[str]
    story_points: int
    priority: str
    status: str
    qa_checklist: List[str]
    parent_id: Optional[UUID4]
    created_at: datetime

    class Config:
        from_attributes = True


# ─────────────────────────────────────────────
# SIMULATION
# ─────────────────────────────────────────────

class SimulationInput(BaseModel):
    project_id: UUID4
    current_conversion_rate: float = Field(ge=0, le=100)
    current_retention_rate: float = Field(ge=0, le=100)
    active_users: int = Field(ge=0)
    feature_adoption_percent: float = Field(ge=0, le=100)
    avg_revenue_per_user: float = Field(ge=0)


class SimulationResult(BaseModel):
    revenue_lift_percent: float
    retention_increase_percent: float
    mau_delta: int
    projected_revenue: float
    confidence_interval: Dict[str, float]
    assumptions: List[str]
