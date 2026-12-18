"""Sentence Transformers embedding service for CareerPilot AI RAG."""

from __future__ import annotations

import logging
from functools import lru_cache
from typing import Optional

from app.config import Settings, get_settings

logger = logging.getLogger(__name__)


class EmbeddingServiceError(Exception):
    """Raised when SentenceTransformer loading or encoding fails."""


@lru_cache(maxsize=2)
def _load_sentence_transformer(model_name: str):
    try:
        from sentence_transformers import SentenceTransformer

        return SentenceTransformer(model_name)
    except Exception as exc:
        logger.exception("Failed to load embedding model '%s'", model_name)
        raise EmbeddingServiceError(
            f"Unable to load SentenceTransformer model '{model_name}': {exc}"
        ) from exc


class EmbeddingService:
    """Generates normalized dense embeddings for documents and student queries."""

    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()
        self.model_name = self.settings.embedding_model
        self.expected_dimension = self.settings.embedding_dimension

    def _get_model(self):
        return _load_sentence_transformer(self.model_name)

    def embed_texts(self, texts: list[str]) -> list[list[float]]:
        """Encode a batch of strings into L2-normalized float vectors."""
        if not texts:
            return []
        cleaned = [t.strip() for t in texts]
        model = self._get_model()
        try:
            vectors = model.encode(
                cleaned,
                normalize_embeddings=True,
                convert_to_numpy=True,
                show_progress_bar=False,
            )
            result = [vec.tolist() for vec in vectors]
            if result and len(result[0]) != self.expected_dimension:
                raise EmbeddingServiceError(
                    f"Embedding dimension mismatch: expected {self.expected_dimension}, got {len(result[0])}."
                )
            return result
        except EmbeddingServiceError:
            raise
        except Exception as exc:
            raise EmbeddingServiceError(f"Failed to compute text embeddings: {exc}") from exc

    def embed_query(self, text: str) -> list[float]:
        """Encode a single query or student answer into an L2-normalized float vector."""
        if not text or not text.strip():
            raise EmbeddingServiceError("Cannot embed empty query text.")
        return self.embed_texts([text])[0]
