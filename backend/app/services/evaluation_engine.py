"""Core scoring, adaptive difficulty, and analytics computation for CareerPilot AI."""

from __future__ import annotations

import re
from collections import Counter
from typing import Literal, Optional

DifficultyLevel = Literal["Beginner", "Intermediate", "Advanced"]
ReadinessLevel = Literal["Needs Foundation", "Developing", "Interview Ready", "Strong Hire"]

SCORE_WEIGHTS: dict[str, float] = {
    "technical_accuracy": 0.40,
    "concept_understanding": 0.30,
    "completeness": 0.20,
    "communication_clarity": 0.10,
}

DIFFICULTY_ORDER: tuple[DifficultyLevel, ...] = ("Beginner", "Intermediate", "Advanced")


def clamp_score(value: float | int) -> int:
    """Clamp any numeric score into the integer range [0, 100]."""
    return max(0, min(100, int(round(value))))


def compute_weighted_score(
    accuracy_score: int,
    concept_understanding_score: int,
    completeness_score: int,
    communication_score: int,
) -> int:
    """Compute overall score from 0-100 using the required 40/30/20/10 weights."""
    acc = clamp_score(accuracy_score)
    con = clamp_score(concept_understanding_score)
    comp = clamp_score(completeness_score)
    comm = clamp_score(communication_score)
    weighted = (
        acc * SCORE_WEIGHTS["technical_accuracy"]
        + con * SCORE_WEIGHTS["concept_understanding"]
        + comp * SCORE_WEIGHTS["completeness"]
        + comm * SCORE_WEIGHTS["communication_clarity"]
    )
    return clamp_score(weighted)


def detect_low_substance_verbosity(answer: str) -> tuple[bool, float]:
    """
    Detect repetitive or padded answers where word count is high but unique lexical signal is low.
    Returns (is_padded, lexical_diversity_ratio).
    """
    tokens = re.findall(r"[a-zA-Z0-9_+#]+", (answer or "").lower())
    if len(tokens) < 25:
        return False, 1.0
    unique_ratio = len(set(tokens)) / len(tokens)
    # Normal technical answers >= 25 words typically have > 0.38 unique token ratio; heavy repetition drops below 0.28.
    return unique_ratio < 0.28, round(unique_ratio, 3)


def apply_scoring_guardrails(
    *,
    student_answer: str,
    accuracy_score: int,
    concept_understanding_score: int,
    completeness_score: int,
    communication_score: int,
    correct_concepts: list[str],
    incorrect_concepts: list[str],
) -> tuple[int, int, int, int]:
    """
    Ensure scores are clamped and never reward long answers simply for being long,
    or inflate completeness/communication on irrelevant or padded answers.
    """
    acc = clamp_score(accuracy_score)
    con = clamp_score(concept_understanding_score)
    comp = clamp_score(completeness_score)
    comm = clamp_score(communication_score)

    is_padded, _ = detect_low_substance_verbosity(student_answer)
    if is_padded:
        # Penalize repetitive verbosity so length cannot inflate completeness or communication.
        comp = min(comp, max(acc, con))
        comm = min(comm, 45)

    # If the answer is irrelevant / factually wrong (zero correct concepts and low accuracy),
    # do not let communication or completeness stay artificially high due to answer length.
    if acc <= 20 and len(correct_concepts) == 0:
        con = min(con, 25)
        comp = min(comp, 20)
        comm = min(comm, 40)

    # If multiple misconceptions were stated, cap completeness so errors aren't masked by length.
    if len(incorrect_concepts) >= 2 and acc < 50:
        comp = min(comp, 55)

    return acc, con, comp, comm


def compute_adaptive_difficulty(
    *,
    current_difficulty: DifficultyLevel,
    overall_score: int,
    accuracy_score: int,
    incorrect_concepts: list[str],
    previous_scores: Optional[list[int]] = None,
) -> tuple[DifficultyLevel, Literal["increase", "maintain", "decrease"], str]:
    """
    Deterministically compute next difficulty tier based on current & rolling performance:
    - Increase when performance is consistently strong (single turn >= 85 with zero misconceptions,
      or >= 78 following a >= 75 turn with zero misconceptions).
    - Decrease when struggling (overall < 55, accuracy < 45, >= 2 misconceptions, or two consecutive < 65 turns).
    - Otherwise maintain.
    """
    history = [clamp_score(s) for s in (previous_scores or [])]
    idx = DIFFICULTY_ORDER.index(current_difficulty)
    misconception_count = len(incorrect_concepts)

    # Check struggle conditions first
    consecutive_struggle = len(history) >= 1 and history[-1] < 60 and overall_score < 65
    if overall_score < 55 or accuracy_score < 45 or misconception_count >= 2 or consecutive_struggle:
        if idx > 0:
            next_diff = DIFFICULTY_ORDER[idx - 1]
            return (
                next_diff,
                "decrease",
                (
                    f"Score {overall_score}/100"
                    f"{f' with {misconception_count} misconception(s)' if misconception_count else ''}; "
                    f"stepping down from {current_difficulty} to {next_diff} to rebuild core fundamentals."
                ),
            )
        return (
            current_difficulty,
            "maintain",
            (
                f"Score {overall_score}/100 at {current_difficulty} tier; "
                "maintaining Beginner level to reinforce foundational concepts."
            ),
        )

    # Check consistently strong conditions
    consistent_strong = (
        misconception_count == 0
        and len(history) >= 1
        and history[-1] >= 75
        and overall_score >= 78
    )
    exceptional_turn = misconception_count == 0 and overall_score >= 85

    if consistent_strong or exceptional_turn:
        if idx < len(DIFFICULTY_ORDER) - 1:
            next_diff = DIFFICULTY_ORDER[idx + 1]
            trigger = (
                f"consistent strong performance ({history[-1]}/100 -> {overall_score}/100)"
                if consistent_strong
                else f"strong mastery ({overall_score}/100 with zero misconceptions)"
            )
            return (
                next_diff,
                "increase",
                f"Demonstrated {trigger}; stepping up from {current_difficulty} to {next_diff}.",
            )
        return (
            current_difficulty,
            "maintain",
            f"Strong score ({overall_score}/100) at peak {current_difficulty} tier; continuing deep-dive assessment.",
        )

    # Maintain current tier
    if overall_score >= 75 and misconception_count == 0:
        reason = (
            f"Solid {overall_score}/100 at {current_difficulty} level; "
            "one more strong turn will unlock the next difficulty tier."
        )
    elif misconception_count > 0:
        reason = (
            f"Score {overall_score}/100 with {misconception_count} misconception(s); "
            f"maintaining {current_difficulty} until the concept gap is resolved."
        )
    else:
        reason = f"Score {overall_score}/100 is within the target band; maintaining {current_difficulty} difficulty."

    return current_difficulty, "maintain", reason


def should_select_follow_up(
    *,
    previous_score: Optional[int],
    previous_missing_concepts: list[str],
    previous_follow_up: Optional[str],
    asked_questions: list[str],
    followup_streak: int,
    question_number: int,
    total_questions: int,
) -> bool:
    """
    Decide whether the next turn (within total_questions limit) should be a targeted follow-up probe.
    """
    if question_number > total_questions:
        return False
    if followup_streak >= 1:
        return False
    if not previous_follow_up or not previous_follow_up.strip():
        return False
    asked_lower = {q.strip().lower() for q in asked_questions if q}
    if previous_follow_up.strip().lower() in asked_lower:
        return False
    if previous_score is not None and (previous_score < 82 or len(previous_missing_concepts) > 0):
        return True
    return False


def classify_readiness(overall_score: int) -> ReadinessLevel:
    if overall_score >= 85:
        return "Strong Hire"
    if overall_score >= 72:
        return "Interview Ready"
    if overall_score >= 55:
        return "Developing"
    return "Needs Foundation"


def aggregate_turn_metrics(evaluations: list[dict], default_difficulty: DifficultyLevel) -> dict:
    """Deterministically aggregate turn-level evaluations for final report accuracy."""
    if not evaluations:
        return {
            "questions_completed": 0,
            "accuracy_score": 0,
            "concept_understanding_score": 0,
            "completeness_score": 0,
            "communication_score": 0,
            "overall_score": 0,
            "readiness_level": "Needs Foundation",
            "difficulty_progression": [default_difficulty],
            "concepts_mastered": [],
            "concepts_to_review": [],
            "learning_recommendations": [],
        }

    acc_vals: list[int] = []
    con_vals: list[int] = []
    comp_vals: list[int] = []
    comm_vals: list[int] = []
    overall_vals: list[int] = []
    progression: list[DifficultyLevel] = []
    mastered_counter: Counter[str] = Counter()
    review_counter: Counter[str] = Counter()
    rec_seen: list[str] = []

    for ev in evaluations:
        acc = clamp_score(ev.get("accuracy_score", ev.get("accuracy", 0)))
        con = clamp_score(ev.get("concept_understanding_score", ev.get("technicalKnowledge", 0)))
        comp = clamp_score(ev.get("completeness_score", ev.get("completeness", con)))
        comm = clamp_score(ev.get("communication_score", ev.get("communication", 0)))
        overall = compute_weighted_score(acc, con, comp, comm)

        acc_vals.append(acc)
        con_vals.append(con)
        comp_vals.append(comp)
        comm_vals.append(comm)
        overall_vals.append(overall)

        diff_rec = ev.get("difficulty_recommendation") or ev.get("difficultyRecommendation") or {}
        cur_diff = diff_rec.get("current_difficulty") or default_difficulty
        if cur_diff in DIFFICULTY_ORDER:
            progression.append(cur_diff)
        else:
            progression.append(default_difficulty)

        for item in ev.get("correct_concepts") or ev.get("matchedConcepts") or []:
            cleaned = str(item).strip()
            if cleaned:
                mastered_counter[cleaned] += 1

        for item in (ev.get("missing_concepts") or ev.get("missingConcepts") or []):
            cleaned = str(item).strip()
            if cleaned:
                review_counter[cleaned] += 1

        for item in (ev.get("incorrect_concepts") or ev.get("incorrectConcepts") or []):
            cleaned = str(item).strip()
            if cleaned:
                review_counter[cleaned] += 1

        for rec in (ev.get("learning_recommendations") or ev.get("learningRecommendations") or []):
            cleaned = str(rec).strip()
            if cleaned and cleaned not in rec_seen:
                rec_seen.append(cleaned)

    n = len(evaluations)
    avg_acc = clamp_score(sum(acc_vals) / n)
    avg_con = clamp_score(sum(con_vals) / n)
    avg_comp = clamp_score(sum(comp_vals) / n)
    avg_comm = clamp_score(sum(comm_vals) / n)
    avg_overall = compute_weighted_score(avg_acc, avg_con, avg_comp, avg_comm)

    # Remove concepts from mastered if they later appeared in review/incorrect
    concepts_to_review = [c for c, _ in review_counter.most_common(10)]
    review_lower = {c.lower() for c in concepts_to_review}
    concepts_mastered = [
        c for c, _ in mastered_counter.most_common(10) if c.lower() not in review_lower
    ]

    return {
        "questions_completed": n,
        "accuracy_score": avg_acc,
        "concept_understanding_score": avg_con,
        "completeness_score": avg_comp,
        "communication_score": avg_comm,
        "overall_score": avg_overall,
        "readiness_level": classify_readiness(avg_overall),
        "difficulty_progression": progression or [default_difficulty],
        "concepts_mastered": concepts_mastered,
        "concepts_to_review": concepts_to_review,
        "learning_recommendations": rec_seen[:6],
    }
