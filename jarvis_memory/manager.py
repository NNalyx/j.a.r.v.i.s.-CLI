"""Local long-term memory backed by SQLite and vector retrieval."""

from __future__ import annotations

import array
import collections
import hashlib
import json
import logging
import math
import re
import sqlite3
import threading
import time
from contextlib import closing
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, Iterable, List

from jarvis_core.constants import MEMORY_DB_FILE, MEMORY_FILE

logger = logging.getLogger(__name__)


class MemoryManager:
    """Manage durable memory records and retrieve the most relevant ones."""

    MAX_CHARS = 5000
    CHUNK_CHARS = 500
    VECTOR_DIMENSIONS = 4096
    HASH_MODEL = "local-hash-ngrams-v2"
    EMBEDDING_MODEL = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
    EMBEDDING_VERSION = f"{EMBEDDING_MODEL}:fastembed-onnx-q-v1"
    MODEL_CACHE = Path.home() / ".cache" / "jarvis" / "fastembed"
    MODEL_RETRY_SECONDS = 300
    _timestamp_prefix = re.compile(r"^\[\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\]\s*")
    _lock = threading.RLock()
    _embedder = None
    _next_model_attempt = 0.0

    @classmethod
    def _connect(cls) -> sqlite3.Connection:
        connection = sqlite3.connect(str(MEMORY_DB_FILE), timeout=15)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA journal_mode=WAL")
        connection.execute("PRAGMA foreign_keys=ON")
        connection.execute(
            "CREATE TABLE IF NOT EXISTS memory_records ("
            "id INTEGER PRIMARY KEY AUTOINCREMENT, content TEXT NOT NULL, "
            "created_at TEXT NOT NULL, embedding BLOB, embedding_model TEXT)"
        )
        connection.execute(
            "CREATE TABLE IF NOT EXISTS memory_metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL)"
        )
        cls._migrate_legacy_json(connection)
        return connection

    @classmethod
    def _migrate_legacy_json(cls, connection: sqlite3.Connection) -> None:
        migrated = connection.execute(
            "SELECT value FROM memory_metadata WHERE key='legacy_json_migrated'"
        ).fetchone()
        if migrated:
            return

        try:
            with open(MEMORY_FILE, "r", encoding="utf-8") as legacy_file:
                data = json.load(legacy_file)
            content = str(data.get("content") or "").strip()
            if content and "память пуста" not in content.lower():
                created_at = str(data.get("last_updated") or cls._now())
                cls._insert_chunks(connection, content, created_at)
        except FileNotFoundError:
            pass
        except Exception:
            # Leave the legacy file untouched and let normal memory operations work.
            return

        connection.execute(
            "INSERT OR REPLACE INTO memory_metadata(key, value) VALUES('legacy_json_migrated', '1')"
        )
        connection.commit()

    @staticmethod
    def _now() -> str:
        return datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    @classmethod
    def _chunks(cls, content: str) -> List[str]:
        text = str(content or "").strip()
        if not text:
            return []
        chunks: List[str] = []
        paragraphs = [part.strip() for part in re.split(r"\n\s*\n", text) if part.strip()]
        for paragraph in paragraphs or [text]:
            while len(paragraph) > cls.CHUNK_CHARS:
                cut = paragraph.rfind(" ", 0, cls.CHUNK_CHARS)
                if cut < cls.CHUNK_CHARS // 2:
                    cut = cls.CHUNK_CHARS
                chunks.append(paragraph[:cut].strip())
                paragraph = paragraph[cut:].strip()
            if paragraph:
                chunks.append(paragraph)
        return chunks

    @classmethod
    def _insert_chunks(cls, connection: sqlite3.Connection, content: str, created_at: str) -> int:
        chunks = cls._chunks(content)
        connection.executemany(
            "INSERT INTO memory_records(content, created_at) VALUES(?, ?)",
            [(chunk, created_at) for chunk in chunks],
        )
        return len(chunks)

    @classmethod
    def _tokens(cls, text: str) -> List[str]:
        normalized = re.sub(r"\s+", " ", str(text or "").lower().replace("ё", "е")).strip()
        return re.findall(r"[\w]+", normalized, flags=re.UNICODE)

    @classmethod
    def _hash_embedding(cls, text: str) -> List[float]:
        words = cls._tokens(text)
        # Keep word identity strongest, add adjacent word pairs for phrases,
        # and use character n-grams to make inflected Russian words overlap.
        features = collections.Counter()
        for word in words:
            features[f"w:{word}"] += 1.5
        for left, right in zip(words, words[1:]):
            features[f"p:{left}_{right}"] += 0.8
        for word in words:
            padded = f"^{word}$"
            if len(word) >= 3:
                for index in range(len(padded) - 2):
                    features[f"c:{padded[index:index + 3]}"] += 0.22

        vector = [0.0] * cls.VECTOR_DIMENSIONS
        for feature, weight in features.items():
            digest = hashlib.blake2b(feature.encode("utf-8"), digest_size=8).digest()
            index = int.from_bytes(digest[:4], "little") % cls.VECTOR_DIMENSIONS
            sign = 1.0 if digest[4] & 1 else -1.0
            # Sublinear term frequency prevents repeated words from dominating.
            vector[index] += sign * weight * (1.0 + math.log1p(weight))
        norm = math.sqrt(sum(value * value for value in vector))
        return [value / norm for value in vector] if norm else vector

    @classmethod
    def _load_embedder(cls) -> None:
        try:
            from fastembed import TextEmbedding

            embedder = TextEmbedding(
                model_name=cls.EMBEDDING_MODEL,
                cache_dir=str(cls.MODEL_CACHE),
                threads=2,
            )
        except Exception as exc:
            logger.warning("Memory will use lexical retrieval: %s", type(exc).__name__)
            with cls._lock:
                cls._next_model_attempt = time.monotonic() + cls.MODEL_RETRY_SECONDS
            return

        with cls._lock:
            cls._embedder = embedder

    @classmethod
    def _start_embedder(cls) -> None:
        # Called with _lock held. An infinite deadline marks an active or successful load.
        if cls._next_model_attempt <= time.monotonic():
            cls._next_model_attempt = math.inf
            threading.Thread(target=cls._load_embedder, name="jarvis-memory-model", daemon=True).start()

    @classmethod
    def _lexical_scores(cls, query_words: List[str], rows) -> Dict[int, float]:
        """Small BM25-style boost for exact words, complementary to vectors."""
        if not query_words or not rows:
            return {}
        tokenized = [cls._tokens(row["content"]) for row in rows]
        document_frequencies = collections.Counter()
        for words in tokenized:
            document_frequencies.update(set(words))
        avg_length = sum(map(len, tokenized)) / max(1, len(tokenized))
        total = len(rows)
        scores: Dict[int, float] = {}
        for index, words in enumerate(tokenized):
            frequencies = collections.Counter(words)
            score = 0.0
            for word in set(query_words):
                tf = frequencies.get(word, 0)
                if not tf:
                    continue
                df = document_frequencies[word]
                idf = math.log(1.0 + (total - df + 0.5) / (df + 0.5))
                denominator = tf + 1.2 * (1.0 - 0.75 + 0.75 * len(words) / max(1.0, avg_length))
                score += idf * tf * 2.2 / denominator
            scores[index] = score / (score + 2.0)
        return scores

    @staticmethod
    def _vector_blob(vector: Iterable[float]) -> bytes:
        values = array.array("f", vector)
        return values.tobytes()

    @staticmethod
    def _blob_vector(blob: bytes) -> List[float]:
        values = array.array("f")
        values.frombytes(blob)
        return list(values)

    @staticmethod
    def _cosine(left: List[float], right: List[float]) -> float:
        if len(left) != len(right) or not left:
            return 0.0
        dot = sum(a * b for a, b in zip(left, right))
        left_norm = math.sqrt(sum(value * value for value in left))
        right_norm = math.sqrt(sum(value * value for value in right))
        return dot / (left_norm * right_norm) if left_norm and right_norm else 0.0

    @classmethod
    def _semantic_scores(cls, connection: sqlite3.Connection, rows, query: str) -> List[float]:
        query_vector = next(cls._embedder.embed([query])).tolist()
        missing = [
            row for row in rows
            if row["embedding_model"] != cls.EMBEDDING_VERSION or not row["embedding"]
        ]
        blobs = {}
        if missing:
            texts = [cls._timestamp_prefix.sub("", row["content"]) for row in missing]
            vectors = cls._embedder.embed(texts, batch_size=32)
            blobs = {
                row["id"]: cls._vector_blob(vector)
                for row, vector in zip(missing, vectors, strict=True)
            }
            connection.executemany(
                "UPDATE memory_records SET embedding=?, embedding_model=? WHERE id=?",
                [(blob, cls.EMBEDDING_VERSION, row_id) for row_id, blob in blobs.items()],
            )
            connection.commit()
        return [
            cls._cosine(query_vector, cls._blob_vector(blobs.get(row["id"], row["embedding"])))
            for row in rows
        ]

    @classmethod
    def read(cls) -> Dict[str, Any]:
        try:
            with cls._lock, cls._connect() as connection:
                rows = connection.execute(
                    "SELECT content, created_at FROM memory_records ORDER BY id"
                ).fetchall()
                if rows:
                    cls._start_embedder()
            content = "\n\n".join(row["content"] for row in rows)
            last_updated = rows[-1]["created_at"] if rows else cls._now()
            return {"success": True, "content": content or "Память пуста.", "last_updated": last_updated}
        except Exception as exc:
            return {"success": False, "error": str(exc), "content": ""}

    @classmethod
    def write(cls, content: str) -> Dict[str, Any]:
        try:
            text = str(content or "")[:cls.MAX_CHARS].strip()
            with cls._lock, cls._connect() as connection:
                connection.execute("DELETE FROM memory_records")
                cls._insert_chunks(connection, text, cls._now())
                connection.commit()
            return {"success": True, "message": "Память записана в локальную векторную базу"}
        except Exception as exc:
            return {"success": False, "error": str(exc)}

    @classmethod
    def append(cls, content: str) -> Dict[str, Any]:
        try:
            text = str(content or "").strip()
            if not text:
                return {"success": False, "error": "Нельзя добавить пустую запись"}
            with cls._lock, cls._connect() as connection:
                cls._insert_chunks(connection, f"[{cls._now()}] {text}", cls._now())
                connection.commit()
            return {"success": True, "message": "Запись добавлена в локальную векторную базу"}
        except Exception as exc:
            return {"success": False, "error": str(exc)}

    @classmethod
    def clear(cls) -> Dict[str, Any]:
        try:
            with cls._lock, cls._connect() as connection:
                connection.execute("DELETE FROM memory_records")
                connection.execute(
                    "INSERT OR REPLACE INTO memory_metadata(key, value) VALUES('legacy_json_migrated', '1')"
                )
                connection.commit()
            return {"success": True, "message": "Векторная память очищена"}
        except Exception as exc:
            return {"success": False, "error": str(exc)}

    @classmethod
    def search(cls, query: str, limit: int = 5) -> List[Dict[str, Any]]:
        text = str(query or "").strip()
        if not text:
            return []
        try:
            with cls._lock, closing(cls._connect()) as connection:
                rows = connection.execute(
                    "SELECT id, content, created_at, embedding, embedding_model "
                    "FROM memory_records ORDER BY id",
                ).fetchall()
                if not rows:
                    return []
                cls._start_embedder()
                query_words = cls._tokens(text)
                lexical_scores = cls._lexical_scores(query_words, rows)
                semantic_scores = []
                if cls._embedder is not None:
                    try:
                        semantic_scores = cls._semantic_scores(connection, rows, text)
                    except Exception as exc:
                        connection.rollback()
                        logger.warning("Memory embedding failed: %s", type(exc).__name__)

                if semantic_scores:
                    scores = [
                        0.85 * similarity + 0.15 * lexical_scores.get(index, 0.0)
                        for index, similarity in enumerate(semantic_scores)
                    ]
                    threshold = 0.34
                else:
                    query_vector = cls._hash_embedding(text)
                    scores = [
                        0.75 * cls._cosine(
                            query_vector,
                            cls._blob_vector(row["embedding"])
                            if row["embedding_model"] == cls.HASH_MODEL and row["embedding"]
                            else cls._hash_embedding(row["content"]),
                        ) + 0.25 * lexical_scores.get(index, 0.0)
                        for index, row in enumerate(rows)
                    ]
                    threshold = 0.12
                ranked = [
                    (score, row) for score, row in zip(scores, rows) if score >= threshold
                ]
                ranked.sort(key=lambda item: item[0], reverse=True)
                return [
                    {"content": row["content"], "created_at": row["created_at"], "score": score}
                    for score, row in ranked[:max(1, int(limit))]
                ]
        except Exception:
            return []

    @classmethod
    def get_summary(cls) -> str:
        result = cls.read()
        if result["success"]:
            return str(result["content"])[-3000:]
        return "Не удалось загрузить память."

    @classmethod
    def get_context_for_prompt(cls, query: str = "", limit: int = 5) -> str:
        matches = cls.search(query, limit=limit) if query else []
        if not matches:
            return ""
        return "\n".join(f"- {item['content']}" for item in matches)
