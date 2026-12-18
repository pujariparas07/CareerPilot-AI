"""Loads, validates, and prepares the Interview Knowledge Dataset and Prompt Config."""

from __future__ import annotations

import json
from dataclasses import dataclass
from typing import Optional

from app.config import Settings, get_settings

REQUIRED_QUESTION_FIELDS = (
    "id",
    "domain",
    "topic",
    "difficulty",
    "question",
    "ideal_answer",
    "evaluation_criteria",
    "key_concepts",
    "follow_up_question",
)
VALID_DIFFICULTIES = {"Beginner", "Intermediate", "Advanced"}


class DatasetValidationError(ValueError):
    """Raised when the interview knowledge JSON fails structural validation."""


@dataclass(frozen=True)
class PreparedKnowledgeDocument:
    """Embedding-ready document built from a validated interview dataset record."""

    doc_id: str
    question_id: str
    doc_type: str
    domain: str
    topic: str
    difficulty: str
    question: str
    ideal_answer: str
    evaluation_criteria: list[str]
    key_concepts: list[str]
    follow_up_question: str
    content_for_embedding: str
    metadata: dict


def validate_dataset_records(questions: list[dict]) -> list[dict]:
    """Validate dataset integrity: required fields, types, difficulties, and unique IDs."""
    if not isinstance(questions, list) or len(questions) == 0:
        raise DatasetValidationError("Dataset 'questions' must be a non-empty list.")

    seen_ids: set[str] = set()
    validated: list[dict] = []

    for idx, item in enumerate(questions):
        if not isinstance(item, dict):
            raise DatasetValidationError(f"Question at index {idx} must be a JSON object.")

        for field in REQUIRED_QUESTION_FIELDS:
            if field not in item:
                raise DatasetValidationError(f"Question index {idx} missing required field '{field}'.")
            val = item[field]
            if isinstance(val, str) and not val.strip():
                raise DatasetValidationError(f"Question '{item.get('id', idx)}' has empty '{field}'.")
            if field in ("evaluation_criteria", "key_concepts"):
                if not isinstance(val, list) or len(val) == 0 or not all(isinstance(x, str) and x.strip() for x in val):
                    raise DatasetValidationError(
                        f"Question '{item.get('id', idx)}' field '{field}' must be a non-empty list of strings."
                    )

        qid = item["id"].strip()
        if qid in seen_ids:
            raise DatasetValidationError(f"Duplicate question ID detected: '{qid}'.")
        seen_ids.add(qid)

        diff = item["difficulty"].strip()
        if diff not in VALID_DIFFICULTIES:
            raise DatasetValidationError(
                f"Question '{qid}' has invalid difficulty '{diff}'. Expected one of {sorted(VALID_DIFFICULTIES)}."
            )

        validated.append(item)

    return validated


def prepare_documents_for_embedding(questions: list[dict]) -> list[PreparedKnowledgeDocument]:
    """Organize validated questions, ideal answers, key concepts, and criteria into documents."""
    validated = validate_dataset_records(questions)
    documents: list[PreparedKnowledgeDocument] = []

    for item in validated:
        qid = item["id"].strip()
        domain = item["domain"].strip()
        topic = item["topic"].strip()
        difficulty = item["difficulty"].strip()
        question = item["question"].strip()
        ideal_answer = item["ideal_answer"].strip()
        evaluation_criteria = [c.strip() for c in item["evaluation_criteria"]]
        key_concepts = [k.strip() for k in item["key_concepts"]]
        follow_up = item["follow_up_question"].strip()

        content = (
            f"Domain: {domain}\n"
            f"Topic: {topic}\n"
            f"Difficulty: {difficulty}\n"
            f"Interview Question: {question}\n"
            f"Ideal Answer: {ideal_answer}\n"
            f"Key Concepts: {', '.join(key_concepts)}\n"
            f"Evaluation Criteria: {'; '.join(evaluation_criteria)}"
        )

        metadata = {
            "question_id": qid,
            "domain": domain,
            "topic": topic,
            "difficulty": difficulty,
            "key_concepts": key_concepts,
            "evaluation_criteria": evaluation_criteria,
            "follow_up_question": follow_up,
        }

        documents.append(
            PreparedKnowledgeDocument(
                doc_id=f"{qid}::qa",
                question_id=qid,
                doc_type="qa_pair",
                domain=domain,
                topic=topic,
                difficulty=difficulty,
                question=question,
                ideal_answer=ideal_answer,
                evaluation_criteria=evaluation_criteria,
                key_concepts=key_concepts,
                follow_up_question=follow_up,
                content_for_embedding=content,
                metadata=metadata,
            )
        )

    return documents


@dataclass
class KnowledgeBase:
    dataset_name: str
    version: str
    questions: list[dict]
    questions_by_id: dict[str, dict]
    domains: list[str]
    prompt_config: dict
    system_instruction: str
    domain_aliases: dict[str, str]

    def normalize_domain(self, domain: str, interview_type: str = "technical") -> str:
        """Map UI domain labels to canonical dataset domain names when applicable."""
        if interview_type == "hr":
            return "Human Resources (HR)"
        cleaned = (domain or "").strip()
        return self.domain_aliases.get(cleaned, cleaned)

    def resolve_effective_turn(
        self, domain: str, interview_type: str, question_number: int
    ) -> tuple[str, str]:
        """Resolve effective (interview_type, domain) for a specific question turn."""
        if interview_type == "hr":
            return "hr", "Human Resources (HR)"
        if interview_type == "mixed":
            if question_number % 2 == 0:
                return "hr", "Human Resources (HR)"
            return "technical", self.normalize_domain(domain, "technical")
        return "technical", self.normalize_domain(domain, "technical")

    def get_record_by_id(self, question_id: Optional[str]) -> Optional[dict]:
        if not question_id:
            return None
        return self.questions_by_id.get(question_id)

    def find_grounding_records(
        self,
        domain: str,
        difficulty: str,
        asked_questions: list[str],
        limit: int = 3,
    ) -> list[dict]:
        """Find unasked dataset questions matching domain and difficulty to ground Gemini."""
        asked_lower = {q.strip().lower() for q in asked_questions if q and q.strip()}

        exact = [
            q
            for q in self.questions
            if q.get("domain", "").lower() == domain.lower()
            and q.get("difficulty", "").lower() == difficulty.lower()
            and q.get("question", "").strip().lower() not in asked_lower
        ]
        if exact:
            return exact[:limit]

        same_domain = [
            q
            for q in self.questions
            if q.get("domain", "").lower() == domain.lower()
            and q.get("question", "").strip().lower() not in asked_lower
        ]
        return same_domain[:limit]

    def prepare_rag_documents(self) -> list[PreparedKnowledgeDocument]:
        """Validate and organize all dataset items for embedding & vector storage."""
        return prepare_documents_for_embedding(self.questions)


_cached_kb: Optional[KnowledgeBase] = None


def load_knowledge_base(settings: Optional[Settings] = None) -> KnowledgeBase:
    """Load and validate the existing dataset and prompt config from disk (cached)."""
    global _cached_kb
    if _cached_kb is not None:
        return _cached_kb

    cfg = settings or get_settings()

    with cfg.dataset_path.open("r", encoding="utf-8") as f:
        dataset_raw = json.load(f)

    with cfg.prompt_config_path.open("r", encoding="utf-8") as f:
        prompt_cfg = json.load(f)

    questions = validate_dataset_records(dataset_raw.get("questions", []))
    by_id = {q["id"]: q for q in questions}

    _cached_kb = KnowledgeBase(
        dataset_name=dataset_raw.get("dataset_name", "CareerPilot AI Interview Knowledge Dataset"),
        version=dataset_raw.get("version", "1.0.0"),
        questions=questions,
        questions_by_id=by_id,
        domains=dataset_raw.get("domains", []),
        prompt_config=prompt_cfg,
        system_instruction=prompt_cfg.get("system_instruction", ""),
        domain_aliases=prompt_cfg.get("domain_aliases", {}),
    )
    return _cached_kb
