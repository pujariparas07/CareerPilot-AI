import { INITIAL_RESUMES, createBlankResume } from '@/features/resume/resumeData';

const STORAGE_KEY = 'cp-resumes-v1';

export const resumeService = {
  loadAll(user) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fall back to defaults on parse error.
    }

    // Seed with realistic mock resumes; adapt primary name if a custom signed-up user exists.
    const seeded = structuredClone(INITIAL_RESUMES);
    if (user?.fullName && user.id !== 'u_demo') {
      seeded[0].personal.fullName = user.fullName;
      seeded[0].personal.email = user.email || seeded[0].personal.email;
      if (user.targetRole) seeded[0].targetRole = user.targetRole;
      if (user.skills?.length) seeded[0].skills.technical = [...user.skills];
    }
    this.saveAll(seeded);
    return seeded;
  },

  saveAll(resumes) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(resumes));
    } catch {
      // Ignore storage quota errors in restricted environments.
    }
    return resumes;
  },

  createFromWizard(user, draft) {
    const base = createBlankResume(user, draft);
    return {
      ...base,
      ...draft,
      id: `r_${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
  },
};
