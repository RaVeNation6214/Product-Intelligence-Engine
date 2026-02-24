import logging
from typing import Dict, List, Optional
from sqlalchemy.orm import Session

from app.models.models import Cluster, FeedbackEntry

logger = logging.getLogger(__name__)


class ImpactScoringEngine:
    """
    Computes impact score for each cluster.

    Formula:
        Impact = (Frequency × 0.4)
               + (Sentiment Severity × 0.3)
               + (Usage Correlation × 0.2)
               + (Revenue Proxy × 0.1)
    """

    WEIGHTS = {
        "frequency": 0.4,
        "sentiment_severity": 0.3,
        "usage_correlation": 0.2,
        "revenue_proxy": 0.1,
    }

    def _normalize(self, values: List[float]) -> List[float]:
        """Min-max normalize to [0, 1]."""
        if not values:
            return values
        min_v, max_v = min(values), max(values)
        if max_v == min_v:
            return [1.0] * len(values)
        return [(v - min_v) / (max_v - min_v) for v in values]

    def compute_sentiment_severity(self, avg_sentiment: float) -> float:
        """
        High severity = very negative sentiment.
        Maps [-1, 1] → [1, 0] (more negative = higher severity).
        """
        return round((1.0 - avg_sentiment) / 2.0, 4)

    def compute_usage_correlation(
        self,
        frequency: int,
        total_feedback: int,
        dropoff_percent: float = 0.0,
        engagement_percent: float = 0.0,
    ) -> float:
        """
        Proxy for usage correlation using:
        - Share of total feedback volume
        - Drop-off percentage (if provided)
        - Feature engagement (if provided)
        """
        freq_ratio = frequency / max(total_feedback, 1)
        usage = (freq_ratio * 0.5) + (dropoff_percent / 100.0 * 0.3) + (engagement_percent / 100.0 * 0.2)
        return round(min(usage, 1.0), 4)

    def compute_revenue_proxy(self, avg_sentiment: float, frequency: int) -> float:
        """
        Proxy revenue signal: negative sentiment in high-frequency clusters
        indicates churn risk → higher revenue impact.
        """
        churn_risk = (1 + abs(min(avg_sentiment, 0))) * frequency
        return round(min(churn_risk / 100.0, 1.0), 4)

    def score_cluster(
        self,
        cluster: Cluster,
        total_feedback: int,
        dropoff_percent: float = 0.0,
        engagement_percent: float = 0.0,
    ) -> float:
        """Compute the composite impact score for a single cluster."""
        freq_norm = cluster.frequency / max(total_feedback, 1)
        severity = self.compute_sentiment_severity(cluster.avg_sentiment)
        usage = self.compute_usage_correlation(
            cluster.frequency, total_feedback, dropoff_percent, engagement_percent
        )
        revenue = self.compute_revenue_proxy(cluster.avg_sentiment, cluster.frequency)

        impact = (
            freq_norm * self.WEIGHTS["frequency"]
            + severity * self.WEIGHTS["sentiment_severity"]
            + usage * self.WEIGHTS["usage_correlation"]
            + revenue * self.WEIGHTS["revenue_proxy"]
        )
        return round(min(impact * 10, 10.0), 4)  # Scale to 0-10

    def score_all_clusters(
        self,
        db: Session,
        project_id: str,
        dropoff_percent: float = 0.0,
        engagement_percent: float = 0.0,
    ) -> List[Cluster]:
        """Score all clusters for a project and persist impact scores."""
        clusters = db.query(Cluster).filter(Cluster.project_id == project_id).all()
        if not clusters:
            return []

        total_feedback = (
            db.query(FeedbackEntry)
            .filter(FeedbackEntry.project_id == project_id)
            .count()
        )

        for cluster in clusters:
            cluster.impact_score = self.score_cluster(
                cluster, total_feedback, dropoff_percent, engagement_percent
            )

        db.commit()
        logger.info(f"Scored impact for {len(clusters)} clusters")
        return clusters


impact_scoring_engine = ImpactScoringEngine()
