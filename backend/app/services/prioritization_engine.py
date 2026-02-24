import logging
from typing import List, Dict, Optional
from sqlalchemy.orm import Session

from app.models.models import Cluster, FeatureRecommendation

logger = logging.getLogger(__name__)


class PrioritizationEngine:
    """
    Computes RICE and ICE scores for feature recommendations.

    RICE = (Reach × Impact × Confidence) / Effort
    ICE  = Impact × Confidence × Ease
    """

    def compute_rice(
        self,
        reach: float,
        impact: float,
        confidence: float,
        effort: float,
    ) -> float:
        """RICE score. Higher = higher priority."""
        if effort <= 0:
            effort = 0.1
        return round((reach * impact * confidence) / effort, 4)

    def compute_ice(
        self,
        impact: float,
        confidence: float,
        ease: float,
    ) -> float:
        """ICE score. Higher = higher priority."""
        return round(impact * confidence * ease, 4)

    def estimate_effort(self, cluster_label: str, frequency: int) -> float:
        """
        Estimate development effort (1-10 scale).
        This is a heuristic; LLM can refine this.
        Lower frequency → simpler feature → lower effort.
        """
        if frequency >= 50:
            return 8.0
        elif frequency >= 20:
            return 6.0
        elif frequency >= 10:
            return 4.0
        else:
            return 2.0

    def compute_confidence(self, frequency: int, total_feedback: int) -> float:
        """
        Confidence based on statistical significance.
        More mentions relative to total = higher confidence.
        Scale: 0.1 to 1.0
        """
        ratio = frequency / max(total_feedback, 1)
        confidence = min(0.1 + ratio * 5, 1.0)
        return round(confidence, 4)

    def prioritize_clusters(
        self,
        db: Session,
        project_id: str,
        rice_weights: Optional[Dict[str, float]] = None,
    ) -> List[FeatureRecommendation]:
        """
        For each cluster, create/update a FeatureRecommendation
        with RICE/ICE scores, then rank them.
        """
        from app.models.models import FeedbackEntry

        clusters = db.query(Cluster).filter(Cluster.project_id == project_id).all()
        if not clusters:
            return []

        total_feedback = (
            db.query(FeedbackEntry)
            .filter(FeedbackEntry.project_id == project_id)
            .count()
        )

        recommendations = []

        for cluster in clusters:
            reach = float(cluster.frequency)
            impact = cluster.impact_score
            confidence = self.compute_confidence(cluster.frequency, total_feedback)
            effort = self.estimate_effort(cluster.cluster_label or "", cluster.frequency)
            ease = round(10.0 - effort, 2)  # Inverse of effort

            rice = self.compute_rice(reach, impact, confidence, effort)
            ice = self.compute_ice(impact, confidence, ease)

            # Upsert feature recommendation
            existing = (
                db.query(FeatureRecommendation)
                .filter(FeatureRecommendation.cluster_id == cluster.id)
                .first()
            )

            if existing:
                existing.rice_score = rice
                existing.ice_score = ice
                existing.reach = reach
                existing.impact = impact
                existing.confidence = confidence
                existing.effort = effort
                existing.ease = ease
                existing.title = cluster.cluster_label
                recommendations.append(existing)
            else:
                rec = FeatureRecommendation(
                    cluster_id=cluster.id,
                    title=cluster.cluster_label,
                    rice_score=rice,
                    ice_score=ice,
                    reach=reach,
                    impact=impact,
                    confidence=confidence,
                    effort=effort,
                    ease=ease,
                )
                db.add(rec)
                recommendations.append(rec)

        db.flush()

        # Sort by RICE descending and assign ranks
        recommendations.sort(key=lambda r: r.rice_score, reverse=True)
        for rank, rec in enumerate(recommendations, 1):
            rec.priority_rank = rank

        db.commit()
        logger.info(f"Prioritized {len(recommendations)} features")
        return recommendations


prioritization_engine = PrioritizationEngine()
