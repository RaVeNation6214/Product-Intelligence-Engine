import logging
import numpy as np
from typing import List, Dict, Tuple, Optional
from collections import Counter
from sqlalchemy.orm import Session

from app.models.models import Embedding, Cluster, FeedbackEntry
from app.config import settings

logger = logging.getLogger(__name__)


class ClusteringEngine:
    """Clusters feedback embeddings using HDBSCAN (primary) or KMeans (fallback)."""

    def run_hdbscan(self, matrix: np.ndarray) -> np.ndarray:
        """Run HDBSCAN clustering."""
        import hdbscan
        clusterer = hdbscan.HDBSCAN(
            min_cluster_size=settings.HDBSCAN_MIN_CLUSTER_SIZE,
            min_samples=settings.HDBSCAN_MIN_SAMPLES,
            metric="euclidean",
            cluster_selection_method="eom",
        )
        labels = clusterer.fit_predict(matrix)
        return labels

    def run_kmeans(self, matrix: np.ndarray, n_clusters: int = 5) -> np.ndarray:
        """Fallback KMeans clustering."""
        from sklearn.cluster import KMeans
        n_clusters = min(n_clusters, len(matrix))
        kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
        labels = kmeans.fit_predict(matrix)
        return labels

    def cluster_embeddings(
        self,
        db: Session,
        embeddings: List[Embedding],
        matrix: np.ndarray,
    ) -> Dict[int, List[Embedding]]:
        """Cluster embeddings, fall back to KMeans if HDBSCAN yields < 2 clusters."""
        if len(matrix) < 3:
            logger.warning("Too few embeddings for clustering")
            return {}

        labels = self.run_hdbscan(matrix)
        unique_labels = set(labels) - {-1}  # -1 = noise in HDBSCAN

        if len(unique_labels) < 2:
            logger.info("HDBSCAN found < 2 clusters, falling back to KMeans")
            n_clusters = max(2, min(8, len(matrix) // 3))
            labels = self.run_kmeans(matrix, n_clusters)
            unique_labels = set(labels)

        # Group embeddings by cluster
        clusters: Dict[int, List[Embedding]] = {}
        for emb, label in zip(embeddings, labels):
            if label == -1:
                continue  # skip noise
            if label not in clusters:
                clusters[label] = []
            clusters[label].append(emb)

        logger.info(f"Found {len(clusters)} clusters from {len(embeddings)} embeddings")
        return clusters

    def extract_keywords(self, texts: List[str], top_n: int = 5) -> List[str]:
        """Extract top keywords from a cluster's texts using TF-IDF."""
        from sklearn.feature_extraction.text import TfidfVectorizer
        if not texts or len(texts) < 2:
            return texts[0].split()[:top_n] if texts else []

        try:
            vectorizer = TfidfVectorizer(
                stop_words="english",
                max_features=50,
                ngram_range=(1, 2),
            )
            tfidf_matrix = vectorizer.fit_transform(texts)
            scores = np.asarray(tfidf_matrix.sum(axis=0)).flatten()
            indices = scores.argsort()[-top_n:][::-1]
            feature_names = vectorizer.get_feature_names_out()
            return [feature_names[i] for i in indices]
        except Exception:
            return []

    def save_clusters(
        self,
        db: Session,
        project_id: str,
        cluster_groups: Dict[int, List[Embedding]],
        sentiment_scores: Dict[str, float],
    ) -> List[Cluster]:
        """Persist cluster records and update embedding cluster assignments."""
        # Delete old clusters for this project
        db.query(Cluster).filter(Cluster.project_id == project_id).delete()
        db.commit()

        cluster_records = []

        for cluster_idx, emb_list in cluster_groups.items():
            # Get feedback texts for this cluster
            feedback_ids = [str(emb.feedback_id) for emb in emb_list]
            feedback_entries = (
                db.query(FeedbackEntry)
                .filter(FeedbackEntry.id.in_(feedback_ids))
                .all()
            )
            texts = [fb.cleaned_text or fb.raw_text for fb in feedback_entries]

            # Compute avg sentiment
            scores = [
                sentiment_scores.get(str(fb.id), 0.0)
                for fb in feedback_entries
            ]
            avg_sentiment = float(np.mean(scores)) if scores else 0.0

            keywords = self.extract_keywords(texts)

            cluster = Cluster(
                project_id=project_id,
                cluster_index=int(cluster_idx),
                frequency=len(emb_list),
                avg_sentiment=round(avg_sentiment, 4),
                keywords=keywords,
                cluster_label=" | ".join(keywords[:3]) if keywords else f"Cluster {cluster_idx}",
            )
            db.add(cluster)
            db.flush()  # get the ID

            # Assign embeddings to cluster
            for emb in emb_list:
                emb.cluster_id = cluster.id

            cluster_records.append(cluster)

        db.commit()
        return cluster_records


clustering_engine = ClusteringEngine()
