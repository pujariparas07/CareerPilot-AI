import { INITIAL_INTERVIEW_SESSIONS } from '@/features/interview/interviewData';

const STORAGE_KEY = 'cp-interview-sessions-v1';

export const interviewService = {
  loadSessions() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore malformed JSON and fall back to seeded mock sessions.
    }

    const seeded = structuredClone(INITIAL_INTERVIEW_SESSIONS);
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
    const next = [session, ...current];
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
    const seeded = structuredClone(INITIAL_INTERVIEW_SESSIONS);
    this.saveSessions(seeded);
    return seeded;
  },

  computeStats(sessions) {
    if (!sessions.length) {
      return {
        totalSessions: 0,
        averageOverall: 0,
        averageAccuracy: 0,
        averageCommunication: 0,
        averageConfidence: 0,
        bestScore: 0,
        totalQuestionsAnswered: 0,
        trendData: [],
        byMode: [],
      };
    }

    const avg = (picker) =>
      Math.round(sessions.reduce((sum, s) => sum + picker(s), 0) / sessions.length);

    const bestScore = Math.max(...sessions.map((s) => s.scores?.overall || 0));
    const totalQuestionsAnswered = sessions.reduce((sum, s) => sum + (s.answeredCount || 0), 0);

    const trendData = [...sessions]
      .reverse()
      .slice(-8)
      .map((s, idx) => ({
        label: `#${idx + 1}`,
        overall: s.scores?.overall || 0,
        accuracy: s.scores?.accuracy || 0,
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

    return {
      totalSessions: sessions.length,
      averageOverall: avg((s) => s.scores?.overall || 0),
      averageAccuracy: avg((s) => s.scores?.accuracy || 0),
      averageCommunication: avg((s) => s.scores?.communication || 0),
      averageConfidence: avg((s) => s.scores?.confidence || 0),
      bestScore,
      totalQuestionsAnswered,
      trendData,
      byMode,
    };
  },
};
