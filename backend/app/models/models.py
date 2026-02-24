import uuid
from datetime import datetime
from sqlalchemy import (
    Column, String, Text, Float, Integer, DateTime,
    ForeignKey, Boolean, JSON
)
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    projects = relationship("Project", back_populates="user", cascade="all, delete-orphan")


class Project(Base):
    __tablename__ = "projects"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    name = Column(String(255), nullable=False)
    description = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="projects")
    feedback_entries = relationship("FeedbackEntry", back_populates="project", cascade="all, delete-orphan")
    clusters = relationship("Cluster", back_populates="project", cascade="all, delete-orphan")


class FeedbackEntry(Base):
    __tablename__ = "feedback_entries"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = Column(UUID(as_uuid=True), ForeignKey("projects.id"), nullable=False)
    source_type = Column(String(50), nullable=False)  # transcript | review | support_ticket | analytics
    raw_text = Column(Text, nullable=False)
    cleaned_text = Column(Text)
    sentiment_score = Column(Float)  # -1.0 to 1.0
    meta = Column(JSONB, default={})
    created_at = Column(DateTime, default=datetime.utcnow)

    project = relationship("Project", back_populates="feedback_entries")
    embedding = relationship("Embedding", back_populates="feedback", uselist=False, cascade="all, delete-orphan")


class Embedding(Base):
    __tablename__ = "embeddings"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    feedback_id = Column(UUID(as_uuid=True), ForeignKey("feedback_entries.id"), nullable=False, unique=True)
    vector = Column(JSONB, default=[])  # stored as plain JSON array, no pgvector needed
    cluster_id = Column(UUID(as_uuid=True), ForeignKey("clusters.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    feedback = relationship("FeedbackEntry", back_populates="embedding")
    cluster = relationship("Cluster", back_populates="embeddings")


class Cluster(Base):
    __tablename__ = "clusters"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = Column(UUID(as_uuid=True), ForeignKey("projects.id"), nullable=False)
    cluster_label = Column(String(500))
    frequency = Column(Integer, default=0)
    avg_sentiment = Column(Float, default=0.0)
    impact_score = Column(Float, default=0.0)
    keywords = Column(JSONB, default=[])
    cluster_index = Column(Integer)  # HDBSCAN cluster number
    created_at = Column(DateTime, default=datetime.utcnow)

    project = relationship("Project", back_populates="clusters")
    embeddings = relationship("Embedding", back_populates="cluster")
    feature_recommendations = relationship("FeatureRecommendation", back_populates="cluster", cascade="all, delete-orphan")


class FeatureRecommendation(Base):
    __tablename__ = "feature_recommendations"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    cluster_id = Column(UUID(as_uuid=True), ForeignKey("clusters.id"), nullable=False)
    title = Column(String(500))
    rice_score = Column(Float, default=0.0)
    ice_score = Column(Float, default=0.0)
    reach = Column(Float, default=0.0)
    impact = Column(Float, default=0.0)
    confidence = Column(Float, default=0.0)
    effort = Column(Float, default=0.0)
    ease = Column(Float, default=0.0)
    priority_rank = Column(Integer)
    prd_json = Column(JSONB, default={})
    ai_analysis = Column(JSONB, default={})
    created_at = Column(DateTime, default=datetime.utcnow)

    cluster = relationship("Cluster", back_populates="feature_recommendations")
    tickets = relationship("Ticket", back_populates="feature", cascade="all, delete-orphan")


class Ticket(Base):
    __tablename__ = "tickets"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    feature_id = Column(UUID(as_uuid=True), ForeignKey("feature_recommendations.id"), nullable=False)
    ticket_type = Column(String(50), default="story")  # epic | story | task | subtask
    title = Column(String(500), nullable=False)
    description = Column(Text)
    acceptance_criteria = Column(JSONB, default=[])
    story_points = Column(Integer, default=0)
    priority = Column(String(50), default="medium")  # high | medium | low
    status = Column(String(50), default="backlog")  # backlog | in_progress | done
    qa_checklist = Column(JSONB, default=[])
    parent_id = Column(UUID(as_uuid=True), ForeignKey("tickets.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    feature = relationship("FeatureRecommendation", back_populates="tickets")
    parent = relationship(
        "Ticket",
        back_populates="children",
        foreign_keys="[Ticket.parent_id]",
        remote_side="[Ticket.id]",
    )
    children = relationship(
        "Ticket",
        back_populates="parent",
        foreign_keys="[Ticket.parent_id]",
    )
