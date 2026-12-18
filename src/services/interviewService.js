import { INITIAL_INTERVIEW_SESSIONS } from '@/features/interview/interviewData';
import { interviewApi, mapEvaluationResponse } from '@/services/interviewApi';

const STORAGE_KEY = 'cp-interview-sessions-v1';

function normalizeDomain(domain) {
  if (domain === 'Data Structures') return 'DSA';
  return domain;
}

function normalizeEvaluation(evaluation) {
  if (!evaluation) return null;
  if (evaluation.accuracy_score !== undefined && evaluation.overall === undefined) {
    return mapEvaluationResponse(evaluation);
  }
  const accuracy = evaluation.accuracy ?? 0;
  const technicalKnowledge = evaluation.technicalKnowledge ?? evaluation.confidence ?? accuracy ?? 0;
  const completeness = evaluation.completeness ?? technicalKnowledge;
  const communication = evaluation.communication ?? 0;
  const overall =
    evaluation.overall ??
    Math.round(accuracy * 0.4 + technicalKnowledge * 0.3 + completeness * 0.2 + communication * 0.1);

  const learningRecommendations =
    Array.isArray(evaluation.learningRecommendations) && evaluation.learningRecommendations.length > 0
      ? evaluation.learningRecommendations
      : Array.isArray(evaluation.suggestions) && evaluation.suggestions.length > 0
        ? evaluation.suggestions
        : evaluation.missingConcepts?.length
          ? [`Explicitly cover ${evaluation.missingConcepts.slice(0, 3).join(', ')} to deepen your response.`]
          : evaluation.weaknesses?.slice(0, 2) || [];

  return {
    ...evaluation,
    overall,
    accuracy,
    technicalKnowledge,
    completeness,
    communication,
    learningRecommendations,
    suggestions: evaluation.suggestions?.length ? evaluation.suggestions : learningRecommendations,
  };
}

function normalizeSession(session) {
  const domain = normalizeDomain(session.domain);
  const accuracy = session.scores?.accuracy ?? session.accuracy_score ?? 0;
  const technicalKnowledge =
    session.scores?.technicalKnowledge ??
    session.scores?.confidence ??
    session.concept_understanding_score ??
    0;
  const completeness = session.scores?.completeness ?? session.completeness_score ?? technicalKnowledge;
  const communication = session.scores?.communication ?? session.communication_score ?? 0;
  const overall =
    session.scores?.overall ??
    session.overall_score ??
    Math.round(accuracy * 0.4 + technicalKnowledge * 0.3 + completeness * 0.2 + communication * 0.1);

  const scores = {
    overall,
    accuracy,
    technicalKnowledge,
    completeness,
    communication,
  };

  const rawItems = Array.isArray(session.items)
    ? session.items
    : Array.isArray(session.turns)
      ? session.turns.map((t) => ({
          questionId: t.question_id,
          prompt: t.question_text,
          domain: t.domain,
          topic: t.topic,
          mode: t.interview_type,
          difficulty: (t.difficulty || 'Intermediate').toLowerCase(),
          difficultyLabel: t.difficulty,
          isFollowUp: Boolean(t.is_follow_up),
          userAnswer: t.student_answer,
          timeSpentSeconds: t.time_spent_seconds,
          skipped: Boolean(t.skipped),
          evaluation: t.evaluation ? mapEvaluationResponse(t.evaluation) : null,
        }))
      : [];

  const items = rawItems.map((item) => ({
    ...item,
    domain: normalizeDomain(item.domain),
    evaluation: normalizeEvaluation(item.evaluation),
  }));

  const questionCount = session.questionCount ?? session.question_limit ?? items.length;
  const answeredCount =
    session.answeredCount ??
    session.questions_completed ??
    items.filter((i) => !i.skipped && i.evaluation).length;

  return {
    ...session,
    domain,
    difficulty: (session.difficulty || session.starting_difficulty || 'intermediate').toLowerCase(),
    finalDifficulty: session.finalDifficulty || session.final_difficulty || null,
    difficultyProgression: session.difficultyProgression || session.difficulty_progression || null,
    title: typeof session.title === 'string' ? session.title.replace('Data Structures', 'DSA') : session.title,
    questionCount,
    answeredCount,
    durationSeconds: session.durationSeconds ?? session.duration_seconds ?? 0,
    createdAt: session.createdAt || session.created_at || new Date().toISOString(),
    aiReport: session.aiReport || session.final_report || null,
    persistedToDb: Boolean(session.persistedToDb || session.final_report !== undefined || session.turns !== undefined),
    scores,
    items,
  };
}

export const interviewService = {
  loadSessions() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.map(normalizeSession);
      }
    } catch {
      // Ignore malformed JSON and fall back to seeded mock sessions.
    }

    const seeded = structuredClone(INITIAL_INTERVIEW_SESSIONS).map(normalizeSession);
    this.saveSessions(seeded);
    return seeded;
  },

  saveSessions(sessions) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // Ignore storage quota errors in restricted environments.
    }
    return sessions;
  },

  addSession(session) {
    const current = this.loadSessions();
    const normalized = normalizeSession(session);
    const filtered = current.filter((s) => s.id !== normalized.id);
    const next = [normalized, ...filtered];
    this.saveSessions(next);
    return next;
  },

  deleteSession(sessionId) {
    const current = this.loadSessions();
    const next = current.filter((s) => s.id !== sessionId);
    this.saveSessions(next);
    return next;
  },

  resetToDefaults() {
    const seeded = structuredClone(INITIAL_INTERVIEW_SESSIONS).map(normalizeSession);
    this.saveSessions(seeded);
    return seeded;
  },

  async syncFromBackend(userId = null) {
    try {
      const res = await interviewApi.listStoredSessions(userId);
      if (!res?.storage_configured) {
        return { storageConfigured: false, sessions: this.loadSessions() };
      }
      const dbSessions = (res.sessions || []).map((s) => normalizeSession({ ...s, persistedToDb: true }));
      if (dbSessions.length > 0) {
        const local = this.loadSessions();
        const dbIds = new Set(dbSessions.map((s) => s.id));
        const merged = [...dbSessions, ...local.filter((s) => !dbIds.has(s.id))];
        this.saveSessions(merged);
        return { storageConfigured: true, sessions: merged };
      }
      return { storageConfigured: true, sessions: this.loadSessions() };
    } catch {
      return { storageConfigured: false, sessions: this.loadSessions() };
    }
  },

  computeStats(sessions) {
    if (!sessions.length) {
      return {
        totalSessions: 0,
        averageOverall: 0,
        averageAccuracy: 0,
        averageTechnicalKnowledge: 0,
        averageCompleteness: 0,
        averageCommunication: 0,
        bestScore: 0,
        totalQuestionsAnswered: 0,
        totalQuestions: 0,
        completionRate: 0,
        totalDurationSeconds: 0,
        trendData: [],
        byMode: [],
        byDomain: [],
        strongestConcepts: [],
        weakestConcepts: [],
        improvementSuggestions: [],
        previousComparisons: [],
      };
    }

    const avg = (picker) =>
      Math.round(sessions.reduce((sum, s) => sum + picker(s), 0) / sessions.length);

    const bestScore = Math.max(...sessions.map((s) => s.scores?.overall || 0));
    const totalQuestionsAnswered = sessions.reduce((sum, s) => sum + (s.answeredCount || 0), 0);
    const totalQuestions = sessions.reduce((sum, s) => sum + (s.questionCount || 0), 0);
    const completionRate = totalQuestions ? Math.round((totalQuestionsAnswered / totalQuestions) * 100) : 0;
    const totalDurationSeconds = sessions.reduce((sum, s) => sum + (s.durationSeconds || 0), 0);

    const averageAccuracy = avg((s) => s.scores?.accuracy || 0);
    const averageTechnicalKnowledge = avg((s) => s.scores?.technicalKnowledge ?? s.scores?.confidence ?? 0);
    const averageCompleteness = avg(
      (s) => s.scores?.completeness ?? s.scores?.technicalKnowledge ?? s.scores?.confidence ?? 0,
    );
    const averageCommunication = avg((s) => s.scores?.communication || 0);

    const trendData = [...sessions]
      .reverse()
      .slice(-8)
      .map((s, idx) => ({
        label: `#${idx + 1}`,
        overall: s.scores?.overall || 0,
        accuracy: s.scores?.accuracy || 0,
        technicalKnowledge: s.scores?.technicalKnowledge ?? s.scores?.confidence ?? 0,
        completeness:
          s.scores?.completeness ?? s.scores?.technicalKnowledge ?? s.scores?.confidence ?? 0,
        communication: s.scores?.communication || 0,
      }));

    const modes = ['technical', 'hr', 'mixed'];
    const byMode = modes.map((mode) => {
      const matching = sessions.filter((s) => s.mode === mode);
      const score = matching.length
        ? Math.round(matching.reduce((sum, s) => sum + (s.scores?.overall || 0), 0) / matching.length)
        : 0;
      return {
        mode,
        label: mode === 'hr' ? 'HR & Behavioral' : mode === 'technical' ? 'Technical' : 'Mixed',
        count: matching.length,
        score,
      };
    });

    const domainMap = new Map();
    sessions.forEach((s) => {
      const key = s.domain || 'General';
      const entry = domainMap.get(key) || {
        domain: key,
        count: 0,
        questionsCount: 0,
        sumOverall: 0,
        sumAcc: 0,
        sumTech: 0,
        sumComp: 0,
        sumComm: 0,
      };
      entry.count += 1;
      entry.questionsCount += s.answeredCount || 0;
      entry.sumOverall += s.scores?.overall || 0;
      entry.sumAcc += s.scores?.accuracy || 0;
      entry.sumTech += s.scores?.technicalKnowledge ?? s.scores?.confidence ?? 0;
      entry.sumComp += s.scores?.completeness ?? s.scores?.technicalKnowledge ?? s.scores?.confidence ?? 0;
      entry.sumComm += s.scores?.communication || 0;
      domainMap.set(key, entry);
    });
    const byDomain = Array.from(domainMap.values())
      .map((d) => ({
        domain: d.domain,
        count: d.count,
        questionsCount: d.questionsCount,
        score: Math.round(d.sumOverall / d.count),
        accuracy: Math.round(d.sumAcc / d.count),
        technicalKnowledge: Math.round(d.sumTech / d.count),
        completeness: Math.round(d.sumComp / d.count),
        communication: Math.round(d.sumComm / d.count),
      }))
      .sort((a, b) => b.count - a.count || b.score - a.score);

    // Aggregate strongest & weakest concepts + learning recommendations across all evaluated items
    const strongMap = new Map();
    const weakMap = new Map();
    const suggestions = [];

    sessions.forEach((s) => {
      (s.items || []).forEach((item) => {
        const ev = item.evaluation;
        if (!ev) return;
        (ev.matchedConcepts || []).forEach((c) => {
          const k = String(c).trim();
          if (k) strongMap.set(k, (strongMap.get(k) || 0) + 1);
        });
        (ev.missingConcepts || []).forEach((c) => {
          const k = String(c).trim();
          if (!k) return;
          const prev = weakMap.get(k) || { concept: k, missingCount: 0, incorrectCount: 0, totalIssues: 0 };
          prev.missingCount += 1;
          prev.totalIssues += 1;
          weakMap.set(k, prev);
        });
        (ev.incorrectConcepts || []).forEach((c) => {
          const k = String(c).trim();
          if (!k) return;
          const prev = weakMap.get(k) || { concept: k, missingCount: 0, incorrectCount: 0, totalIssues: 0 };
          prev.incorrectCount += 1;
          prev.totalIssues += 2;
          weakMap.set(k, prev);
        });
        (ev.learningRecommendations || ev.suggestions || []).forEach((rec) => {
          const txt = String(rec).trim();
          if (txt && !suggestions.includes(txt)) suggestions.push(txt);
        });
      });
    });

    const strongestConcepts = Array.from(strongMap.entries())
      .map(([concept, count]) => ({ concept, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const weakestConcepts = Array.from(weakMap.values())
      .sort((a, b) => b.totalIssues - a.totalIssues)
      .slice(0, 8);

    const dimEntries = [
      { label: 'Technical Accuracy (40%)', score: averageAccuracy },
      { label: 'Concept Understanding (30%)', score: averageTechnicalKnowledge },
      { label: 'Completeness (20%)', score: averageCompleteness },
      { label: 'Communication Clarity (10%)', score: averageCommunication },
    ].sort((a, b) => a.score - b.score);

    if (dimEntries[0].score < 78) {
      const tip = `Focus on ${dimEntries[0].label} (avg ${dimEntries[0].score}%) to maximize your overall interview score.`;
      if (!suggestions.includes(tip)) suggestions.unshift(tip);
    }

    // Previous interview comparisons (chronological comparison)
    const asc = [...sessions].sort(
      (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime(),
    );
    let prevOverall = null;
    const prevDomainMap = new Map();
    const comparisonsAsc = asc.map((s) => {
      const overall = s.scores?.overall || 0;
      const dom = s.domain || 'General';
      const deltaFromPrevious = prevOverall !== null ? overall - prevOverall : null;
      const domainPrev = prevDomainMap.get(dom);
      const domainDeltaFromPrevious = domainPrev !== undefined ? overall - domainPrev : null;
      prevOverall = overall;
      prevDomainMap.set(dom, overall);
      return {
        id: s.id,
        title: s.title,
        domain: dom,
        mode: s.mode,
        difficulty: s.finalDifficulty || s.difficulty,
        overall,
        accuracy: s.scores?.accuracy || 0,
        technicalKnowledge: s.scores?.technicalKnowledge ?? s.scores?.confidence ?? 0,
        completeness: s.scores?.completeness ?? s.scores?.technicalKnowledge ?? 0,
        communication: s.scores?.communication || 0,
        deltaFromPrevious,
        domainDeltaFromPrevious,
        createdAt: s.createdAt,
      };
    });

    return {
      totalSessions: sessions.length,
      averageOverall: avg((s) => s.scores?.overall || 0),
      averageAccuracy,
      averageTechnicalKnowledge,
      averageCompleteness,
      averageCommunication,
      bestScore,
      totalQuestionsAnswered,
      totalQuestions,
      completionRate,
      totalDurationSeconds,
      trendData,
      byMode,
      byDomain,
      strongestConcepts,
      weakestConcepts,
      improvementSuggestions: suggestions.slice(0, 6),
      previousComparisons: comparisonsAsc.reverse().slice(0, 8),
    };
  },
};
