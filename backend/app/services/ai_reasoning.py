import json
import logging
from typing import Dict, List, Optional
from sqlalchemy.orm import Session

from app.config import settings
from app.models.models import Cluster, FeedbackEntry, FeatureRecommendation

logger = logging.getLogger(__name__)


REASONING_PROMPT = """You are a senior product manager and system architect.

Analyze the following user feedback cluster and generate a structured product analysis.

**Cluster Label**: {cluster_label}
**Feedback Count**: {frequency}
**Average Sentiment**: {avg_sentiment} (-1.0=very negative, +1.0=very positive)
**Impact Score**: {impact_score}/10
**Top Keywords**: {keywords}
**Sample Feedback**:
{sample_feedback}

Generate a JSON response with EXACTLY this structure:
{{
  "problem_statement": "Clear, one-sentence description of the core problem",
  "affected_persona": "Primary user persona affected (e.g., 'Power users who need bulk operations')",
  "root_cause": "Root cause analysis of why this problem exists",
  "proposed_solution": "Concise feature/improvement proposal",
  "technical_considerations": ["consideration 1", "consideration 2", "consideration 3"],
  "api_design": ["GET /api/resource - description", "POST /api/resource - description"],
  "db_changes": ["Add column X to table Y", "New table Z for ..."],
  "edge_cases": ["edge case 1", "edge case 2"],
  "acceptance_criteria": ["Given X, when Y, then Z", "Given A, when B, then C"],
  "success_metrics": ["Metric 1: description", "Metric 2: description"]
}}

Respond ONLY with valid JSON. No markdown, no explanation."""


class AIReasoningLayer:
    """Uses Google Gemini to generate structured product analysis."""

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
                    "max_output_tokens": 2048,
                },
            )
        return self._client

    def _call_llm(self, prompt: str) -> str:
        """Call Gemini and return text response."""
        try:
            response = self.client.generate_content(prompt)
            return response.text.strip()
        except Exception as e:
            logger.error(f"Gemini API error: {e}")
            raise

    def _parse_json_response(self, text: str) -> dict:
        """Extract and parse JSON from LLM response."""
        # Remove markdown code blocks if present
        text = text.strip()
        if text.startswith("```"):
            lines = text.split("\n")
            text = "\n".join(lines[1:-1])
        return json.loads(text)

    def analyze_cluster(
        self,
        cluster: Cluster,
        sample_texts: List[str],
    ) -> Dict:
        """Generate AI analysis for a single cluster."""
        sample = "\n".join([f"- {t[:200]}" for t in sample_texts[:5]])

        prompt = REASONING_PROMPT.format(
            cluster_label=cluster.cluster_label or f"Cluster {cluster.cluster_index}",
            frequency=cluster.frequency,
            avg_sentiment=round(cluster.avg_sentiment, 2),
            impact_score=round(cluster.impact_score, 2),
            keywords=", ".join(cluster.keywords or []),
            sample_feedback=sample,
        )

        try:
            raw = self._call_llm(prompt)
            return self._parse_json_response(raw)
        except json.JSONDecodeError as e:
            logger.error(f"JSON parse error: {e}\nRaw: {raw[:500]}")
            return self._fallback_analysis(cluster)
        except Exception as e:
            logger.error(f"AI analysis failed: {e}")
            return self._fallback_analysis(cluster)

    def _fallback_analysis(self, cluster: Cluster) -> Dict:
        """Return structured fallback when LLM is unavailable."""
        label = cluster.cluster_label or f"Feature Area {cluster.cluster_index}"
        return {
            "problem_statement": f"Users are experiencing issues related to: {label}",
            "affected_persona": "Product users",
            "root_cause": "Requires further investigation",
            "proposed_solution": f"Address user needs in the area of: {label}",
            "technical_considerations": ["API design needed", "Database schema review"],
            "api_design": [],
            "db_changes": [],
            "edge_cases": ["Edge cases to be determined during design phase"],
            "acceptance_criteria": [f"Feature addresses the core need of: {label}"],
            "success_metrics": ["User satisfaction improvement", "Reduction in related support tickets"],
        }

    def generate_cluster_label(self, keywords: List[str], sample_texts: List[str]) -> str:
        """Generate a human-readable cluster label using LLM."""
        sample = "\n".join([f"- {t[:150]}" for t in sample_texts[:3]])
        prompt = f"""Given these keywords: {', '.join(keywords[:5])}
And these sample user feedbacks:
{sample}

Generate a concise 3-7 word label that captures the core theme.
Respond ONLY with the label, nothing else."""

        try:
            return self._call_llm(prompt)[:100]
        except Exception:
            return " | ".join(keywords[:3]) if keywords else "Unknown Theme"

    def analyze_all_features(self, db: Session, project_id: str) -> None:
        """Run AI analysis for all features in a project."""
        features = (
            db.query(FeatureRecommendation)
            .join(Cluster)
            .filter(Cluster.project_id == project_id)
            .all()
        )

        for feature in features:
            cluster = feature.cluster
            # Get sample texts for this cluster
            from app.models.models import Embedding
            emb_ids = [str(emb.feedback_id) for emb in cluster.embeddings[:5]]
            texts = (
                db.query(FeedbackEntry.cleaned_text)
                .filter(FeedbackEntry.id.in_(emb_ids))
                .all()
            )
            sample_texts = [t[0] for t in texts if t[0]]

            analysis = self.analyze_cluster(cluster, sample_texts)
            feature.ai_analysis = analysis

            # Use LLM to refine cluster label
            if cluster.keywords:
                better_label = self.generate_cluster_label(cluster.keywords, sample_texts)
                cluster.cluster_label = better_label
                feature.title = better_label

        db.commit()
        logger.info(f"AI analysis complete for {len(features)} features")


ai_reasoning = AIReasoningLayer()
