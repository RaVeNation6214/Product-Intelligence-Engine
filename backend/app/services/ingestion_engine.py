import re
import io
import csv
import json
import logging
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session

from app.models.models import FeedbackEntry

logger = logging.getLogger(__name__)


class IngestionEngine:
    """Handles ingestion of PDF, TXT, CSV, and JSON feedback data."""

    NOISE_PATTERNS = [
        r'\[.*?\]',          # bracketed content
        r'http[s]?://\S+',  # URLs
        r'\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b',  # dates
        r'[^\w\s.,!?;:\-\(\)]',  # special chars except punctuation
        r'\s+',             # multiple whitespace
    ]

    def extract_text(self, file_content: bytes, filename: str) -> List[Dict[str, Any]]:
        """Route to appropriate extractor based on file type."""
        ext = filename.lower().split(".")[-1]
        extractors = {
            "pdf": self._extract_pdf,
            "txt": self._extract_txt,
            "csv": self._extract_csv,
            "json": self._extract_json,
        }
        extractor = extractors.get(ext)
        if not extractor:
            raise ValueError(f"Unsupported file type: .{ext}")
        return extractor(file_content, filename)

    def _extract_pdf(self, content: bytes, filename: str) -> List[Dict[str, Any]]:
        try:
            import pdfplumber
            entries = []
            with pdfplumber.open(io.BytesIO(content)) as pdf:
                for page_num, page in enumerate(pdf.pages, 1):
                    text = page.extract_text() or ""
                    if text.strip():
                        paragraphs = [p.strip() for p in text.split("\n\n") if len(p.strip()) > 30]
                        for para in paragraphs:
                            entries.append({
                                "raw_text": para,
                                "source_type": "transcript",
                                "meta": {"filename": filename, "page": page_num},
                            })
            return entries
        except ImportError:
            # Fallback: treat as plain text
            return self._extract_txt(content, filename)

    def _extract_txt(self, content: bytes, filename: str) -> List[Dict[str, Any]]:
        text = content.decode("utf-8", errors="ignore")
        paragraphs = [p.strip() for p in text.split("\n\n") if len(p.strip()) > 20]
        if not paragraphs:
            paragraphs = [line.strip() for line in text.split("\n") if len(line.strip()) > 20]
        return [
            {
                "raw_text": p,
                "source_type": "transcript",
                "meta": {"filename": filename},
            }
            for p in paragraphs
        ]

    def _extract_csv(self, content: bytes, filename: str) -> List[Dict[str, Any]]:
        text = content.decode("utf-8", errors="ignore")
        reader = csv.DictReader(io.StringIO(text))
        entries = []
        text_columns = ["feedback", "comment", "review", "text", "description", "message", "body"]

        for row in reader:
            # Find text column
            text_val = None
            source = "review"
            for col in row.keys():
                if any(tc in col.lower() for tc in text_columns):
                    text_val = row[col]
                    break
            if not text_val:
                text_val = " ".join(str(v) for v in row.values() if v)

            if text_val and len(text_val.strip()) > 10:
                entries.append({
                    "raw_text": text_val.strip(),
                    "source_type": row.get("source_type", source),
                    "meta": {"filename": filename, "row": dict(row)},
                })
        return entries

    def _extract_json(self, content: bytes, filename: str) -> List[Dict[str, Any]]:
        data = json.loads(content.decode("utf-8", errors="ignore"))
        entries = []
        if isinstance(data, list):
            items = data
        elif isinstance(data, dict):
            items = data.get("feedback", data.get("entries", data.get("data", [data])))
        else:
            return []

        text_keys = ["text", "content", "feedback", "comment", "body", "message", "description"]
        for item in items:
            if not isinstance(item, dict):
                continue
            text_val = None
            for key in text_keys:
                if key in item and item[key]:
                    text_val = str(item[key])
                    break
            if not text_val:
                text_val = str(item)

            if text_val and len(text_val.strip()) > 10:
                entries.append({
                    "raw_text": text_val.strip(),
                    "source_type": item.get("source_type", item.get("type", "support_ticket")),
                    "meta": {"filename": filename, **{k: v for k, v in item.items() if k not in text_keys}},
                })
        return entries

    def clean_text(self, text: str) -> str:
        """Normalize and clean extracted text."""
        # Lowercase
        text = text.lower()
        # Remove URLs
        text = re.sub(r'http[s]?://\S+', '', text)
        # Remove brackets
        text = re.sub(r'\[.*?\]', '', text)
        text = re.sub(r'\(.*?\)', '', text)
        # Remove special characters but keep punctuation
        text = re.sub(r'[^\w\s.,!?;:\-]', ' ', text)
        # Collapse whitespace
        text = re.sub(r'\s+', ' ', text)
        return text.strip()

    def ingest_file(
        self,
        db: Session,
        project_id: str,
        file_content: bytes,
        filename: str,
    ) -> List[FeedbackEntry]:
        """Full ingestion pipeline: extract → clean → store."""
        raw_entries = self.extract_text(file_content, filename)
        feedback_entries = []

        for entry in raw_entries:
            raw = entry["raw_text"]
            cleaned = self.clean_text(raw)
            if len(cleaned) < 10:
                continue

            fb = FeedbackEntry(
                project_id=project_id,
                source_type=entry.get("source_type", "transcript"),
                raw_text=raw,
                cleaned_text=cleaned,
                meta=entry.get("meta", {}),
            )
            db.add(fb)
            feedback_entries.append(fb)

        db.commit()
        for fb in feedback_entries:
            db.refresh(fb)

        logger.info(f"Ingested {len(feedback_entries)} entries from {filename}")
        return feedback_entries

    def ingest_text(
        self,
        db: Session,
        project_id: str,
        text: str,
        source_type: str = "transcript",
    ) -> FeedbackEntry:
        """Ingest a single text entry."""
        cleaned = self.clean_text(text)
        fb = FeedbackEntry(
            project_id=project_id,
            source_type=source_type,
            raw_text=text,
            cleaned_text=cleaned,
            meta={},
        )
        db.add(fb)
        db.commit()
        db.refresh(fb)
        return fb


ingestion_engine = IngestionEngine()
