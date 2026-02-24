import json
import logging
from typing import Dict, Optional
from sqlalchemy.orm import Session

from app.config import settings
from app.models.models import FeatureRecommendation, Cluster

logger = logging.getLogger(__name__)


PRD_PROMPT = """You are a senior product manager. Generate a complete, structured PRD (Product Requirements Document).

**Feature**: {feature_title}
**Problem Statement**: {problem_statement}
**Proposed Solution**: {proposed_solution}
**Affected Users**: {affected_persona}
**Impact Score**: {impact_score}/10
**RICE Score**: {rice_score}

Generate a JSON PRD with EXACTLY this structure:
{{
  "title": "Feature title",
  "overview": "2-3 sentence executive summary",
  "background": "Context and why this matters now",
  "problem": "Detailed problem description with user impact",
  "goals": ["Goal 1", "Goal 2", "Goal 3"],
  "non_goals": ["What we are NOT building", "Out of scope item"],
  "requirements": [
    "REQ-001: Functional requirement 1",
    "REQ-002: Functional requirement 2",
    "REQ-003: Non-functional requirement"
  ],
  "technical_considerations": ["Tech consideration 1", "Tech consideration 2"],
  "metrics": [
    "Primary: metric name - measurement approach",
    "Secondary: metric name - measurement approach"
  ],
  "rollout_plan": "Phased rollout strategy: Phase 1 → Phase 2 → GA",
  "risks": [
    "Risk 1: description | Mitigation: approach",
    "Risk 2: description | Mitigation: approach"
  ]
}}

Respond ONLY with valid JSON."""


class PRDGenerator:
    """Generates structured Product Requirements Documents using Gemini."""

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
                    "temperature": 0.25,
                    "top_p": 0.8,
                    "max_output_tokens": 4096,
                },
            )
        return self._client

    def generate_prd(self, feature: FeatureRecommendation) -> Dict:
        """Generate a full PRD for a feature recommendation."""
        analysis = feature.ai_analysis or {}

        prompt = PRD_PROMPT.format(
            feature_title=feature.title or "Feature",
            problem_statement=analysis.get("problem_statement", "User pain point identified from feedback"),
            proposed_solution=analysis.get("proposed_solution", "Solution to be defined"),
            affected_persona=analysis.get("affected_persona", "Product users"),
            impact_score=round(feature.impact, 2),
            rice_score=round(feature.rice_score, 2),
        )

        try:
            response = self.client.generate_content(prompt)
            text = response.text.strip()
            if text.startswith("```"):
                lines = text.split("\n")
                text = "\n".join(lines[1:-1])
            prd = json.loads(text)
            return prd
        except Exception as e:
            logger.error(f"PRD generation error: {e}")
            return self._fallback_prd(feature, analysis)

    def _fallback_prd(self, feature: FeatureRecommendation, analysis: Dict) -> Dict:
        title = feature.title or "New Feature"
        return {
            "title": title,
            "overview": f"This document describes the requirements for: {title}",
            "background": analysis.get("root_cause", "Based on user feedback analysis"),
            "problem": analysis.get("problem_statement", "User pain point requiring resolution"),
            "goals": ["Resolve user pain point", "Improve user satisfaction", "Reduce support tickets"],
            "non_goals": ["Out of scope for this release"],
            "requirements": ["REQ-001: Core functionality implementation"],
            "technical_considerations": analysis.get("technical_considerations", []),
            "metrics": ["Primary: User satisfaction score", "Secondary: Support ticket reduction"],
            "rollout_plan": "Phase 1: Internal testing → Phase 2: Beta users → Phase 3: General availability",
            "risks": ["Risk: Implementation complexity | Mitigation: Phased approach"],
        }

    def generate_and_save(self, db: Session, feature_id: str) -> FeatureRecommendation:
        """Generate PRD and save to feature record."""
        feature = db.query(FeatureRecommendation).filter(
            FeatureRecommendation.id == feature_id
        ).first()

        if not feature:
            raise ValueError(f"Feature {feature_id} not found")

        prd = self.generate_prd(feature)
        feature.prd_json = prd
        db.commit()
        db.refresh(feature)
        return feature

    def export_markdown(self, prd: Dict) -> str:
        """Convert PRD dict to Markdown string."""
        md = f"# {prd.get('title', 'PRD')}\n\n"
        md += f"## Overview\n{prd.get('overview', '')}\n\n"
        md += f"## Background\n{prd.get('background', '')}\n\n"
        md += f"## Problem\n{prd.get('problem', '')}\n\n"

        md += "## Goals\n"
        for g in prd.get("goals", []):
            md += f"- {g}\n"
        md += "\n"

        md += "## Non-Goals\n"
        for ng in prd.get("non_goals", []):
            md += f"- {ng}\n"
        md += "\n"

        md += "## Requirements\n"
        for r in prd.get("requirements", []):
            md += f"- {r}\n"
        md += "\n"

        md += "## Technical Considerations\n"
        for t in prd.get("technical_considerations", []):
            md += f"- {t}\n"
        md += "\n"

        md += "## Success Metrics\n"
        for m in prd.get("metrics", []):
            md += f"- {m}\n"
        md += "\n"

        md += f"## Rollout Plan\n{prd.get('rollout_plan', '')}\n\n"

        md += "## Risks\n"
        for risk in prd.get("risks", []):
            md += f"- {risk}\n"

        return md


prd_generator = PRDGenerator()
