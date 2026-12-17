import { INITIAL_INTERVIEW_SESSIONS } from '@/features/interview/interviewData';

const STORAGE_KEY = 'cp-interview-sessions-v1';

function normalizeDomain(domain) {
  if (domain === 'Data Structures') return 'DSA';
  return domain;
}

function normalizeEvaluation(evaluation) {
  if (!evaluation) return null;
  const technicalKnowledge = evaluation.technicalKnowledge ?? evaluation.confidence ?? evaluation.accuracy ?? 0;
  const suggestions =
    Array.isArray(evaluation.suggestions) && evaluation.suggestions.length > 0
      ? evaluation.suggestions
      : evaluation.missingConcepts?.length
        ? [`Explicitly cover ${evaluation.missingConcepts.slice(0, 3).join(', ')} to deepen your response.`]
        : evaluation.weaknesses?.slice(0, 2) || [];
  return {
    ...evaluation,
    technicalKnowledge,
    suggestions,
  };
}

function normalizeSession(session) {
  const domain = normalizeDomain(session.domain);
  const scores = {
    overall: session.scores?.overall || 0,
    accuracy: session.scores?.accuracy || 0,
    technicalKnowledge: session.scores?.technicalKnowledge ?? session.scores?.confidence ?? 0,
    communication: session.scores?.communication || 0,
  };
  const items = Array.isArray(session.items)
    ? session.items.map((item) => ({
        ...item,
        domain: normalizeDomain(item.domain),
        evaluation: normalizeEvaluation(item.evaluation),
      }))
    : [];

  return {
    ...session,
    domain,
    title: typeof session.title === 'string' ? session.title.replace('Data Structures', 'DSA') : session.title,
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
    const next = [normalizeSession(session), ...current];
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

  computeStats(sessions) {
    if (!sessions.length) {
      return {
        totalSessions: 0,
        averageOverall: 0,
        averageAccuracy: 0,
        averageTechnicalKnowledge: 0,
        averageCommunication: 0,
        bestScore: 0,
        totalQuestionsAnswered: 0,
        totalQuestions: 0,
        completionRate: 0,
        totalDurationSeconds: 0,
        trendData: [],
        byMode: [],
        byDomain: [],
      };
    }

    const avg = (picker) =>
      Math.round(sessions.reduce((sum, s) => sum + picker(s), 0) / sessions.length);

    const bestScore = Math.max(...sessions.map((s) => s.scores?.overall || 0));
    const totalQuestionsAnswered = sessions.reduce((sum, s) => sum + (s.answeredCount || 0), 0);
    const totalQuestions = sessions.reduce((sum, s) => sum + (s.questionCount || 0), 0);
    const completionRate = totalQuestions ? Math.round((totalQuestionsAnswered / totalQuestions) * 100) : 0;
    const totalDurationSeconds = sessions.reduce((sum, s) => sum + (s.durationSeconds || 0), 0);

    const trendData = [...sessions]
      .reverse()
      .slice(-8)
      .map((s, idx) => ({
        label: `#${idx + 1}`,
        overall: s.scores?.overall || 0,
        accuracy: s.scores?.accuracy || 0,
        technicalKnowledge: s.scores?.technicalKnowledge ?? s.scores?.confidence ?? 0,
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
      const entry = domainMap.get(key) || { domain: key, count: 0, sum: 0 };
      entry.count += 1;
      entry.sum += s.scores?.overall || 0;
      domainMap.set(key, entry);
    });
    const byDomain = Array.from(domainMap.values()).map((d) => ({
      domain: d.domain,
      count: d.count,
      score: Math.round(d.sum / d.count),
    }));

    return {
      totalSessions: sessions.length,
      averageOverall: avg((s) => s.scores?.overall || 0),
      averageAccuracy: avg((s) => s.scores?.accuracy || 0),
      averageTechnicalKnowledge: avg((s) => s.scores?.technicalKnowledge ?? s.scores?.confidence ?? 0),
      averageCommunication: avg((s) => s.scores?.communication || 0),
      bestScore,
      totalQuestionsAnswered,
      totalQuestions,
      completionRate,
      totalDurationSeconds,
      trendData,
      byMode,
      byDomain,
    };
  },
};
