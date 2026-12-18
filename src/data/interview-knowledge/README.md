# CareerPilot AI — Interview Knowledge Dataset

This directory contains the structured **Interview Knowledge Dataset** (`interview_knowledge_dataset.json`) designed for the **CareerPilot AI Interview Coach**.

## Overview

- **File:** `src/data/interview-knowledge/interview_knowledge_dataset.json`
- **Total Questions:** 50
- **Domains (10 questions each):**
  1. `Python` (10)
  2. `Java` (10)
  3. `Artificial Intelligence and Machine Learning` (10)
  4. `Web Development` (10)
  5. `Human Resources (HR)` (10)
- **Difficulty Distribution per Domain:** 3 `Beginner`, 4 `Intermediate`, 3 `Advanced` (15 Beginner, 20 Intermediate, 15 Advanced overall).

---

## Dataset Structure

### Top-Level Schema

| Field | Type | Description |
| :--- | :--- | :--- |
| `dataset_name` | `string` | Human-readable name of the dataset. |
| `version` | `string` | Semantic version of the dataset (`1.0.0`). |
| `description` | `string` | Summary of dataset scope and purpose. |
| `total_questions` | `number` | Total number of question entries (`50`). |
| `domains` | `string[]` | Canonical list of the 5 supported domains. |
| `questions` | `Question[]` | Array of structured interview question objects. |

### Question Object Schema

Each object inside `questions` contains the following fields:

| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Unique identifier prefixed by domain (e.g., `py-01`, `java-04`, `aiml-08`, `web-05`, `hr-10`). |
| `domain` | `string` | One of the five domains (`Python`, `Java`, `Artificial Intelligence and Machine Learning`, `Web Development`, `Human Resources (HR)`). |
| `topic` | `string` | Specific sub-topic or concept area tested by the question. |
| `difficulty` | `string` | Difficulty tier: `"Beginner"`, `"Intermediate"`, or `"Advanced"`. |
| `question` | `string` | The interview prompt presented to the candidate. |
| `ideal_answer` | `string` | Clear, technically accurate, and educational model answer. |
| `evaluation_criteria` | `string[]` | Actionable rubric items used to grade a candidate's response. |
| `key_concepts` | `string[]` | Core concepts/keywords expected in a strong answer. |
| `follow_up_question` | `string` | Deeper probing question to test applied understanding after the initial response. |

---

## How the Interview Coach Can Use This Dataset

1. **Session Generation & Filtering (`InterviewSetup` / `InterviewSession`):**
   - Filter `questions` by `domain` and `difficulty` to build targeted practice rounds, or sample across domains for mixed interviews.
   - Map `Human Resources (HR)` questions to HR/Behavioral mode and the four technical domains to Technical mode.

2. **Rubric-Based Answer Evaluation (`interviewEvaluator` / Future AI Scoring):**
   - Compare candidate answers against `key_concepts` and `evaluation_criteria` for structured, transparent scoring.
   - Use `evaluation_criteria` as a deterministic rubric or as grounding context in an LLM evaluation prompt (e.g., future Gemini API integration) so scores remain consistent and explainable.

3. **Educational Feedback (`InterviewFeedbackPanel`):**
   - Surface `ideal_answer` alongside missed `key_concepts` so learners understand *why* an answer is strong and how to improve on their next attempt.

4. **Adaptive Follow-Up Probing:**
   - After a candidate answers the primary `question`, present `follow_up_question` to simulate real interviewer probing on edge cases, trade-offs, or STAR specifics.

---

## Importing in Frontend Code

Because `@/` maps to `src/` in `jsconfig.json`, Vite can import the JSON directly when integrating in a future phase:

```js
import interviewDataset from '@/data/interview-knowledge/interview_knowledge_dataset.json';
```

## Validation

You can validate JSON syntax, required fields, uniqueness, and domain counts using Node.js:

```powershell
node -e "const d=require('./src/data/interview-knowledge/interview_knowledge_dataset.json'); console.log('Total:', d.questions.length);"
```
