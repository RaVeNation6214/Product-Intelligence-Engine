import json
import logging
from typing import List, Dict
from sqlalchemy.orm import Session

from app.config import settings
from app.models.models import FeatureRecommendation, Ticket

logger = logging.getLogger(__name__)


TICKET_PROMPT = """You are a senior engineering manager. Break down this feature into engineering tickets.

**Feature**: {feature_title}
**PRD Overview**: {prd_overview}
**Requirements**: {requirements}
**Technical Considerations**: {tech_considerations}
**Acceptance Criteria from PRD**: {acceptance_criteria}

Generate a JSON response with this EXACT structure:
{{
  "epic": {{
    "title": "Epic: {feature_title}",
    "description": "High-level epic description",
    "story_points": 0,
    "priority": "high"
  }},
  "stories": [
    {{
      "title": "Story title",
      "description": "As a [user], I want [goal] so that [benefit]",
      "story_points": 5,
      "priority": "high",
      "acceptance_criteria": ["Given X when Y then Z"],
      "qa_checklist": ["Test case 1", "Test case 2"],
      "tasks": [
        {{
          "title": "Task title",
          "description": "Technical task description",
          "story_points": 2,
          "priority": "medium",
          "acceptance_criteria": ["Task completion criteria"],
          "qa_checklist": ["Verify task completion"]
        }}
      ]
    }}
  ]
}}

Generate 2-4 stories with 2-3 tasks each. Respond ONLY with valid JSON."""


class TicketGenerator:
    """Breaks PRDs into hierarchical engineering tickets (Epic → Story → Task)."""

    def __init__(self):
        self._client = None

    @property
    def client(self):
        if self._client is None:
            import google.generativeai as genai
            genai.configure(api_key=settings.GOOGLE_API_KEY)
            self._client = genai.GenerativeModel(
                model_name="gemini-1.5-flash",
                generation_config={
                    "temperature": 0.2,
                    "top_p": 0.8,
                    "max_output_tokens": 4096,
                },
            )
        return self._client

    def generate_tickets(self, feature: FeatureRecommendation) -> Dict:
        """Generate ticket hierarchy from a feature + PRD."""
        prd = feature.prd_json or {}

        prompt = TICKET_PROMPT.format(
            feature_title=feature.title or "Feature",
            prd_overview=prd.get("overview", "Feature implementation"),
            requirements="\n".join(prd.get("requirements", [])),
            tech_considerations="\n".join(prd.get("technical_considerations", [])),
            acceptance_criteria="\n".join(
                feature.ai_analysis.get("acceptance_criteria", []) if feature.ai_analysis else []
            ),
        )

        try:
            response = self.client.generate_content(prompt)
            text = response.text.strip()
            if text.startswith("```"):
                lines = text.split("\n")
                text = "\n".join(lines[1:-1])
            return json.loads(text)
        except Exception as e:
            logger.error(f"Ticket generation error: {e}")
            return self._fallback_tickets(feature)

    def _fallback_tickets(self, feature: FeatureRecommendation) -> Dict:
        title = feature.title or "Feature"
        return {
            "epic": {
                "title": f"Epic: {title}",
                "description": f"Implementation of {title}",
                "story_points": 0,
                "priority": "high",
            },
            "stories": [
                {
                    "title": f"Story: Implement core {title}",
                    "description": f"As a user, I want {title} so that I can solve my problem",
                    "story_points": 8,
                    "priority": "high",
                    "acceptance_criteria": ["Feature works as specified"],
                    "qa_checklist": ["Manual testing complete", "Unit tests pass"],
                    "tasks": [
                        {
                            "title": f"Backend API for {title}",
                            "description": "Implement backend endpoints",
                            "story_points": 3,
                            "priority": "high",
                            "acceptance_criteria": ["API endpoints functional"],
                            "qa_checklist": ["API tests pass"],
                        },
                        {
                            "title": f"Frontend UI for {title}",
                            "description": "Implement UI components",
                            "story_points": 3,
                            "priority": "high",
                            "acceptance_criteria": ["UI renders correctly"],
                            "qa_checklist": ["Visual testing complete"],
                        },
                    ],
                }
            ],
        }

    def save_tickets(self, db: Session, feature: FeatureRecommendation, ticket_data: Dict) -> List[Ticket]:
        """Persist generated tickets to the database."""
        # Delete existing tickets for this feature
        db.query(Ticket).filter(Ticket.feature_id == feature.id).delete()
        db.commit()

        tickets = []
        epic_data = ticket_data.get("epic", {})

        # Create Epic
        epic = Ticket(
            feature_id=feature.id,
            ticket_type="epic",
            title=epic_data.get("title", f"Epic: {feature.title}"),
            description=epic_data.get("description", ""),
            story_points=epic_data.get("story_points", 0),
            priority=epic_data.get("priority", "high"),
            acceptance_criteria=[],
            qa_checklist=[],
        )
        db.add(epic)
        db.flush()
        tickets.append(epic)

        for story_data in ticket_data.get("stories", []):
            story = Ticket(
                feature_id=feature.id,
                ticket_type="story",
                title=story_data.get("title", "Story"),
                description=story_data.get("description", ""),
                story_points=story_data.get("story_points", 5),
                priority=story_data.get("priority", "medium"),
                acceptance_criteria=story_data.get("acceptance_criteria", []),
                qa_checklist=story_data.get("qa_checklist", []),
                parent_id=epic.id,
            )
            db.add(story)
            db.flush()
            tickets.append(story)

            for task_data in story_data.get("tasks", []):
                task = Ticket(
                    feature_id=feature.id,
                    ticket_type="task",
                    title=task_data.get("title", "Task"),
                    description=task_data.get("description", ""),
                    story_points=task_data.get("story_points", 2),
                    priority=task_data.get("priority", "medium"),
                    acceptance_criteria=task_data.get("acceptance_criteria", []),
                    qa_checklist=task_data.get("qa_checklist", []),
                    parent_id=story.id,
                )
                db.add(task)
                tickets.append(task)

        db.commit()
        logger.info(f"Saved {len(tickets)} tickets for feature {feature.id}")
        return tickets

    def generate_and_save(self, db: Session, feature_id: str) -> List[Ticket]:
        """Full pipeline: generate + save tickets."""
        feature = db.query(FeatureRecommendation).filter(
            FeatureRecommendation.id == feature_id
        ).first()
        if not feature:
            raise ValueError(f"Feature {feature_id} not found")

        ticket_data = self.generate_tickets(feature)
        return self.save_tickets(db, feature, ticket_data)

    def export_jira_csv(self, tickets: List[Ticket]) -> str:
        """Export tickets as Jira-compatible CSV."""
        import csv
        import io
        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=[
            "Issue Type", "Summary", "Description", "Story Points",
            "Priority", "Status", "Parent"
        ])
        writer.writeheader()
        for ticket in tickets:
            writer.writerow({
                "Issue Type": ticket.ticket_type.title(),
                "Summary": ticket.title,
                "Description": ticket.description or "",
                "Story Points": ticket.story_points,
                "Priority": ticket.priority.title(),
                "Status": ticket.status.title(),
                "Parent": str(ticket.parent_id) if ticket.parent_id else "",
            })
        return output.getvalue()


ticket_generator = TicketGenerator()
