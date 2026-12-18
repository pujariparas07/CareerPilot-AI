# CareerPilot AI — Interviewer Instruction System

This directory defines the **reusable AI Interviewer Instruction System** for CareerPilot AI. It governs how the Technical and HR Interview Coach conducts one-question-at-a-time mock interviews, grades responses against dataset rubrics, adapts difficulty dynamically, and generates structured evaluations and final performance reports.

> **Scope Note:** Existing deterministic modules (`interviewEvaluator.js`, `interviewData.js`, `InterviewSession.jsx`, etc.) remain untouched. These artifacts are structured for drop-in use when integrating the Gemini API and RAG pipeline.

---

## Directory Contents

| File | Purpose |
| :--- | :--- |
| `interviewerSystemPrompt.md` | Full human-readable system prompt defining persona, 10 behavioral rules, scoring rubric, adaptive difficulty policy, and JSON output contracts. |
| `interviewerPromptConfig.json` | Machine-readable bundle with `system_instruction`, prompt templates (`ask_question_turn`, `evaluate_answer_turn`, `generate_final_report`), `domain_aliases`, adaptive rules, Gemini `responseSchema` objects, and validated sample outputs. |
| `evaluationOutput.schema.json` | JSON Schema (Draft 2020-12) for structured per-answer evaluation outputs. |
| `finalReport.schema.json` | JSON Schema (Draft 2020-12) for the end-of-session Final Interview Performance Report. |

---

## Mapping to Existing CareerPilot AI Architecture

1. **Evaluation Score Alignment (`InterviewFeedbackPanel.jsx` & `interviewEvaluator.js`):**
   - `accuracy_score` (0–100) -> `evaluation.accuracy`
   - `concept_understanding_score` (0–100) -> `evaluation.technicalKnowledge`
   - `communication_score` (0–100) -> `evaluation.communication`
   - `correct_concepts` / `missing_concepts` -> `matchedConcepts` / `missingConcepts`
   - `strengths`, `weaknesses`, `improved_answer` -> `strengths`, `weaknesses`, `improvedSampleAnswer`
   - `constructive_explanation` & `follow_up_question` -> extend the feedback panel with educational coaching and interactive probing.

2. **Domain Normalization (`interviewData.js` -> `interview_knowledge_dataset.json`):**
   - `domain_aliases` in `interviewerPromptConfig.json` maps UI labels (e.g., `AI/ML`, `hr`) to dataset canonical domains (`Artificial Intelligence and Machine Learning`, `Human Resources (HR)`).

---

## How It Works with the Interview Dataset & Future RAG Pipeline

### 1. With the Static Interview Knowledge Dataset
1. **Session Initialization:** The Interview Coach filters `src/data/interview-knowledge/interview_knowledge_dataset.json` by the user's selected `domain` and starting `difficulty`.
2. **One Question per Turn:** Using `prompt_templates.ask_question_turn`, only `record.question` is presented to the candidate while keeping `ideal_answer`, `evaluation_criteria`, and `key_concepts` hidden on the backend/prompt context.
3. **Rubric-Grounded Evaluation:** Once the candidate submits `student_answer`, the orchestrator fills `prompt_templates.evaluate_answer_turn` with the dataset record's `evaluation_criteria`, `key_concepts`, `ideal_answer`, and `follow_up_question`.
4. **Adaptive Progression:** The orchestrator reads `difficulty_recommendation.next_difficulty` from the structured evaluation JSON to select the next unasked question at the updated difficulty (`Beginner` / `Intermediate` / `Advanced`).
5. **Final Report:** After all turns complete, `prompt_templates.generate_final_report` aggregates all turn evaluations into the Final Interview Performance Report.

### 2. With Future Gemini API + RAG Integration
- **Gemini API:** Pass `interviewerPromptConfig.system_instruction` into `systemInstruction` and `gemini_response_schemas.turn_evaluation` (or `final_report`) into `generationConfig.responseSchema` with `responseMimeType: "application/json"` to guarantee schema-valid structured outputs.
- **RAG Retrieval:**
  - **Index:** Embed each record from `interview_knowledge_dataset.json` (plus any future domain docs, company-specific behavioral rubrics, or candidate resume snippets) into a vector store with metadata filters (`domain`, `difficulty`, `topic`).
  - **Retrieve per Turn:** Query the vector index using the candidate's target `domain`, `current_difficulty`, resume skills, and previous weak concepts (`concepts_to_review`) to retrieve the best-matching question and supporting technical reference passages (`{{rag_context}}`).
  - **Grounded Grading:** Injecting `{{rag_context}}` alongside `evaluation_criteria` prevents LLM grading drift and hallucinated feedback while preserving natural, personalized coaching and adaptive follow-up questions.
