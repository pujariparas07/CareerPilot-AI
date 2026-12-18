const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

function buildUrl(path) {
  return `${API_BASE_URL}${path}`;
}

async function requestJson(path, options = {}) {
  const url = buildUrl(path);
  let response;

  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch {
    throw new Error(
      'Unable to reach the CareerPilot AI backend server. Ensure the FastAPI server is running on port 8000.',
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const detail = data?.detail || data?.message || `Request failed with status ${response.status}.`;
    throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
  }

  return data;
}

export function mapGeneratedQuestion(data) {
  return {
    id: data.question_id,
    mode: data.interview_type,
    domain: data.domain,
    topic: data.topic,
    difficulty: (data.difficulty || 'Intermediate').toLowerCase(),
    difficultyLabel: data.difficulty || 'Intermediate',
    estimatedMinutes: data.estimated_minutes || 3,
    prompt: data.question,
    hint: data.hint,
    evaluationCriteria: data.evaluation_criteria || [],
    expectedKeywords: data.key_concepts || [],
    suggestedFollowUp: data.suggested_follow_up || '',
    sampleAnswer: data.ideal_answer_reference || '',
    datasetGrounded: Boolean(data.dataset_grounded),
    isFollowUp: Boolean(data.is_follow_up),
    parentQuestion: data.parent_question || null,
  };
}

export function mapEvaluationResponse(data) {
  const accuracy = data.accuracy_score ?? 0;
  const technicalKnowledge = data.concept_understanding_score ?? 0;
  const completeness = data.completeness_score ?? technicalKnowledge;
  const communication = data.communication_score ?? 0;
  const overall =
    data.overall_score ??
    Math.round(accuracy * 0.4 + technicalKnowledge * 0.3 + completeness * 0.2 + communication * 0.1);

  const learningRecommendations = Array.isArray(data.learning_recommendations)
    ? data.learning_recommendations
    : [];

  const suggestions = [...learningRecommendations];
  if (data.constructive_explanation && !suggestions.includes(data.constructive_explanation)) {
    suggestions.unshift(data.constructive_explanation);
  }
  if (Array.isArray(data.missing_concepts) && data.missing_concepts.length > 0 && learningRecommendations.length === 0) {
    suggestions.push(`Explicitly incorporate: ${data.missing_concepts.slice(0, 4).join(', ')}.`);
  }

  return {
    overall,
    accuracy,
    technicalKnowledge,
    completeness,
    communication,
    scoreWeights: data.score_weights || {
      technical_accuracy: 0.4,
      concept_understanding: 0.3,
      completeness: 0.2,
      communication_clarity: 0.1,
    },
    matchedConcepts: data.correct_concepts || [],
    incorrectConcepts: data.incorrect_concepts || [],
    missingConcepts: data.missing_concepts || [],
    strengths: data.strengths || [],
    weaknesses: data.weaknesses || [],
    learningRecommendations,
    suggestions,
    constructiveExplanation: data.constructive_explanation || '',
    improvedSampleAnswer: data.improved_answer || '',
    followUpQuestion: data.follow_up_question || '',
    difficultyRecommendation: data.difficulty_recommendation || null,
    contextStatus: data.context_status || 'dataset_rubric',
    contextNote: data.context_note || '',
    retrievedQuestionIds: data.retrieved_question_ids || [],
    raw: data,
  };
}

export const interviewApi = {
  async checkHealth(verifyGemini = false) {
    const query = verifyGemini ? '?verify_gemini=true' : '';
    return requestJson(`/api/interview/health${query}`, { method: 'GET' });
  },

  async generateQuestion({
    domain,
    difficulty,
    interviewType,
    questionNumber = 1,
    totalQuestions = 5,
    askedQuestions = [],
    previousScore = null,
    previousScores = [],
    previousMissingConcepts = [],
    previousQuestion = null,
    previousFollowUp = null,
    followupStreak = 0,
  }) {
    const payload = {
      domain,
      difficulty,
      interview_type: interviewType,
      question_number: questionNumber,
      total_questions: totalQuestions,
      asked_questions: askedQuestions,
      previous_score: previousScore,
      previous_scores: previousScores,
      previous_missing_concepts: previousMissingConcepts,
      previous_question: previousQuestion,
      previous_follow_up: previousFollowUp,
      followup_streak: followupStreak,
    };

    const data = await requestJson('/api/interview/question', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    return mapGeneratedQuestion(data);
  },

  async evaluateAnswer({ questionObj, studentAnswer, previousScores = [] }) {
    const payload = {
      question_id: questionObj?.id || null,
      topic: questionObj?.topic || null,
      question: questionObj?.prompt || '',
      student_answer: studentAnswer,
      domain: questionObj?.domain || 'General',
      difficulty: questionObj?.difficultyLabel || questionObj?.difficulty || 'Intermediate',
      interview_type: questionObj?.mode || 'technical',
      ideal_answer: questionObj?.sampleAnswer || null,
      evaluation_criteria: questionObj?.evaluationCriteria || [],
      key_concepts: questionObj?.expectedKeywords || [],
      follow_up_question: questionObj?.suggestedFollowUp || null,
      previous_scores: previousScores,
    };

    const data = await requestJson('/api/interview/evaluate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    return mapEvaluationResponse(data);
  },

  async generateFinalReport({ domain, startingDifficulty, finalDifficulty, evaluations }) {
    return requestJson('/api/interview/report', {
      method: 'POST',
      body: JSON.stringify({
        domain,
        starting_difficulty: startingDifficulty,
        final_difficulty: finalDifficulty,
        evaluations,
      }),
    });
  },

  async getStorageStatus() {
    return requestJson('/api/interview/storage/status', { method: 'GET' });
  },

  async listStoredSessions(userId = null) {
    const query = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
    return requestJson(`/api/interview/sessions${query}`, { method: 'GET' });
  },

  async createStoredSession(payload) {
    return requestJson('/api/interview/sessions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async saveStoredTurn(sessionId, payload) {
    return requestJson(`/api/interview/sessions/${encodeURIComponent(sessionId)}/turns`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async completeStoredSession(sessionId, payload) {
    return requestJson(`/api/interview/sessions/${encodeURIComponent(sessionId)}/complete`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async deleteStoredSession(sessionId) {
    return requestJson(`/api/interview/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    });
  },

  async getAnalytics(userId = null) {
    const query = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
    return requestJson(`/api/interview/analytics${query}`, { method: 'GET' });
  },
};
