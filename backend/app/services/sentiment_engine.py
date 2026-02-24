import logging
from typing import List, Tuple, Dict
from sqlalchemy.orm import Session

from app.models.models import FeedbackEntry

logger = logging.getLogger(__name__)


class SentimentEngine:
    """Analyzes sentiment of feedback text. Score range: -1.0 to +1.0."""

    def __init__(self):
        self._pipeline = None

    @property
    def pipeline(self):
        if self._pipeline is None:
            from transformers import pipeline
            logger.info("Loading sentiment analysis model...")
            self._pipeline = pipeline(
                "sentiment-analysis",
                model="distilbert-base-uncased-finetuned-sst-2-english",
                truncation=True,
                max_length=512,
            )
        return self._pipeline

    def score_text(self, text: str) -> float:
        """
        Returns a sentiment score in [-1.0, 1.0].
        POSITIVE → positive score, NEGATIVE → negative score.
        """
        try:
            result = self.pipeline(text[:512])[0]
            score = result["score"]
            if result["label"] == "NEGATIVE":
                score = -score
            return round(score, 4)
        except Exception as e:
            logger.warning(f"Sentiment scoring failed: {e}")
            return 0.0

    def score_batch(self, texts: List[str]) -> List[float]:
        """Score a batch of texts."""
        scores = []
        for text in texts:
            scores.append(self.score_text(text))
        return scores

    def analyze_project_feedback(
        self,
        db: Session,
        project_id: str,
    ) -> Dict[str, float]:
        """Score all feedback in a project and store scores. Returns {feedback_id: score}."""
        entries = (
            db.query(FeedbackEntry)
            .filter(FeedbackEntry.project_id == project_id)
            .all()
        )

        scores = {}
        for entry in entries:
            text = entry.cleaned_text or entry.raw_text
            score = self.score_text(text)
            entry.sentiment_score = score
            scores[str(entry.id)] = score

        db.commit()
        logger.info(f"Scored sentiment for {len(entries)} feedback entries")
        return scores

    def get_distribution(self, scores: List[float]) -> Dict[str, int]:
        """Classify scores into positive / neutral / negative buckets."""
        distribution = {"positive": 0, "neutral": 0, "negative": 0}
        for score in scores:
            if score > 0.2:
                distribution["positive"] += 1
            elif score < -0.2:
                distribution["negative"] += 1
            else:
                distribution["neutral"] += 1
        return distribution


sentiment_engine = SentimentEngine()
