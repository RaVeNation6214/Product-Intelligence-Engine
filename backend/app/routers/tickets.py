from typing import List
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import User, FeatureRecommendation, Ticket, Cluster
from app.schemas.schemas import TicketResponse
from app.services.auth_service import get_current_user
from app.services.ticket_generator import ticket_generator

router = APIRouter()


@router.post("/generate/{feature_id}", response_model=List[TicketResponse])
def generate_tickets(
    feature_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate engineering tickets for a feature."""
    return ticket_generator.generate_and_save(db, feature_id)


@router.get("/{feature_id}", response_model=List[TicketResponse])
def list_tickets(
    feature_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    tickets = db.query(Ticket).filter(Ticket.feature_id == feature_id).all()
    return tickets


@router.put("/{ticket_id}", response_model=TicketResponse)
def update_ticket(
    ticket_id: str,
    title: str = None,
    description: str = None,
    story_points: int = None,
    status: str = None,
    priority: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if title:
        ticket.title = title
    if description:
        ticket.description = description
    if story_points is not None:
        ticket.story_points = story_points
    if status:
        ticket.status = status
    if priority:
        ticket.priority = priority
    db.commit()
    db.refresh(ticket)
    return ticket


@router.get("/export/{feature_id}/csv", response_class=PlainTextResponse)
def export_tickets_csv(
    feature_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Export tickets as Jira-compatible CSV."""
    tickets = db.query(Ticket).filter(Ticket.feature_id == feature_id).all()
    if not tickets:
        raise HTTPException(status_code=404, detail="No tickets found")
    return ticket_generator.export_jira_csv(tickets)


@router.get("/project/{project_id}", response_model=List[TicketResponse])
def list_project_tickets(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all tickets for a project."""
    tickets = (
        db.query(Ticket)
        .join(FeatureRecommendation)
        .join(Cluster)
        .filter(Cluster.project_id == project_id)
        .all()
    )
    return tickets
