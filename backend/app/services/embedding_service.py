import logging
import numpy as np
from typing import List, Optional
from sqlalchemy.orm import Session

from app.models.models import FeedbackEntry, Embedding
from app.config import settings

logger = logging.getLogger(__name__)


class EmbeddingService:
    """Converts cleaned text into 768-dim sentence embeddings using SentenceTransformers."""

    def __init__(self):
        self._model = None

    @property
    def model(self):
        if self._model is None:
            from sentence_transformers import SentenceTransformer
            logger.info(f"Loading embedding model: {settings.EMBEDDING_MODEL}")
            self._model = SentenceTransformer(settings.EMBEDDING_MODEL)
        return self._model

    def embed_text(self, text: str) -> List[float]:
        """Embed a single text string into a vector."""
        vector = self.model.encode(text, normalize_embeddings=True)
        return vector.tolist()

    def embed_batch(self, texts: List[str]) -> List[List[float]]:
        """Embed a batch of texts."""
        vectors = self.model.encode(texts, normalize_embeddings=True, batch_size=32, show_progress_bar=False)
        return vectors.tolist()

    def embed_feedback(self, db: Session, feedback_entry: FeedbackEntry) -> Embedding:
        """Embed a single feedback entry and store it."""
        text = feedback_entry.cleaned_text or feedback_entry.raw_text
        vector = self.embed_text(text)

        # Upsert embedding
        existing = db.query(Embedding).filter(
            Embedding.feedback_id == feedback_entry.id
        ).first()

        if existing:
            existing.vector = vector
            db.commit()
            db.refresh(existing)
            return existing

        embedding = Embedding(
            feedback_id=feedback_entry.id,
            vector=vector,
        )
        db.add(embedding)
        db.commit()
        db.refresh(embedding)
        return embedding

    def embed_project_feedback(self, db: Session, project_id: str) -> List[Embedding]:
        """Embed all unembedded feedback for a project."""
        # Get feedback without embeddings
        feedback_entries = (
            db.query(FeedbackEntry)
            .filter(FeedbackEntry.project_id == project_id)
            .filter(~FeedbackEntry.id.in_(
                db.query(Embedding.feedback_id)
            ))
            .all()
        )

        if not feedback_entries:
            logger.info(f"No new feedback to embed for project {project_id}")
            return []

        texts = [fb.cleaned_text or fb.raw_text for fb in feedback_entries]
        vectors = self.embed_batch(texts)

        embeddings = []
        for fb, vector in zip(feedback_entries, vectors):
            emb = Embedding(feedback_id=fb.id, vector=vector)
            db.add(emb)
            embeddings.append(emb)

        db.commit()
        logger.info(f"Embedded {len(embeddings)} feedback entries for project {project_id}")
        return embeddings

    def get_project_embeddings(
        self, db: Session, project_id: str
    ) -> tuple[List[Embedding], np.ndarray]:
        """Retrieve all embeddings for a project as a numpy matrix."""
        embeddings = (
            db.query(Embedding)
            .join(FeedbackEntry)
            .filter(FeedbackEntry.project_id == project_id)
            .all()
        )
        if not embeddings:
            return [], np.array([])

        matrix = np.array([emb.vector for emb in embeddings])
        return embeddings, matrix


embedding_service = EmbeddingService()
