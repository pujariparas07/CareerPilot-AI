const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const SAVED_STORAGE_KEY = 'cp-saved-jobs-v1';

export const JOB_APPLICATION_STATUSES = [
  { value: 'saved', label: 'Saved', tone: 'neutral' },
  { value: 'draft', label: 'Preparing / Draft', tone: 'warning' },
  { value: 'applied', label: 'Applied', tone: 'info' },
  { value: 'interview', label: 'Interviewing', tone: 'teal' },
  { value: 'offer', label: 'Offer Received', tone: 'success' },
  { value: 'rejected', label: 'Rejected', tone: 'danger' },
];

export const STATUS_META_MAP = Object.fromEntries(
  JOB_APPLICATION_STATUSES.map((s) => [s.value, s]),
);

async function requestJson(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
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

/**
 * Build a unified StudentJobProfile from the authenticated user + primary resume.
 */
export function buildStudentJobProfile(user, primaryResume = null, overrides = {}) {
  const resumeSkills = [
    ...(primaryResume?.skills?.technical || []),
    ...(primaryResume?.skills?.tools || []),
  ];
  const mergedSkills = Array.from(
    new Set([...(user?.skills || []), ...resumeSkills].map((s) => String(s).trim()).filter(Boolean)),
  );

  const education =
    Array.isArray(user?.education) && user.education.length > 0
      ? user.education
      : Array.isArray(primaryResume?.education)
        ? primaryResume.education
        : [];

  const experienceList = Array.isArray(primaryResume?.experience) ? primaryResume.experience : [];
  const experienceSummary = experienceList
    .map((e) => `${e.role || ''} at ${e.company || ''}`.trim())
    .filter(Boolean)
    .join('; ');

  const defaultInterests = Array.from(
    new Set(
      [
        user?.targetRole,
        user?.targetDomain,
        primaryResume?.targetRole,
        ...(user?.careerInterests || []),
      ]
        .map((x) => (x ? String(x).trim() : ''))
        .filter(Boolean),
    ),
  );

  const preferredLocations = Array.from(
    new Set(
      [
        ...(user?.preferredLocations || []),
        ...(user?.location ? [String(user.location).split(',')[0].trim()] : []),
      ].filter(Boolean),
    ),
  );

  return {
    user_id: user?.id || 'anonymous',
    full_name: user?.fullName || '',
    skills: overrides.skills ?? mergedSkills,
    education: overrides.education ?? education,
    experience_level: overrides.experience_level ?? (user?.experienceLevel || 'fresher'),
    experience_summary: overrides.experience_summary ?? experienceSummary,
    preferred_locations: overrides.preferred_locations ?? preferredLocations,
    job_types: overrides.job_types ?? (user?.jobTypes || ['Internship', 'Full-time']),
    target_role: overrides.target_role ?? (user?.targetRole || primaryResume?.targetRole || ''),
    target_domain: overrides.target_domain ?? (user?.targetDomain || ''),
    career_interests: overrides.career_interests ?? defaultInterests,
  };
}

export function loadLocalSavedJobs(userId = 'anonymous') {
  try {
    const raw = localStorage.getItem(SAVED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => !item.user_id || item.user_id === userId || userId === 'anonymous');
  } catch {
    return [];
  }
}

export function saveLocalSavedJobs(records) {
  try {
    localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors in restricted environments.
  }
  return records;
}

export const jobService = {
  async getMeta() {
    return requestJson('/api/jobs/meta', { method: 'GET' });
  },

  async getStorageStatus() {
    return requestJson('/api/jobs/storage/status', { method: 'GET' });
  },

  async searchJobs({ query = '', location = '', jobType = 'all', experienceLevel = 'all', skills = [], sortBy = 'match', profile = null }) {
    return requestJson('/api/jobs/search', {
      method: 'POST',
      body: JSON.stringify({
        query,
        location,
        job_type: jobType,
        experience_level: experienceLevel,
        skills,
        sort_by: sortBy,
        profile,
      }),
    });
  },

  async getRecommendations({ profile, limit = 8 }) {
    return requestJson('/api/jobs/recommendations', {
      method: 'POST',
      body: JSON.stringify({ profile, limit }),
    });
  },

  async matchJob({ jobId, profile, useGemini = false }) {
    return requestJson('/api/jobs/match', {
      method: 'POST',
      body: JSON.stringify({
        job_id: jobId,
        profile,
        use_gemini: useGemini,
      }),
    });
  },

  async loadSavedJobs(userId = 'anonymous') {
    try {
      const res = await requestJson(`/api/jobs/saved/list?user_id=${encodeURIComponent(userId)}`, {
        method: 'GET',
      });
      if (res?.storage_configured) {
        const list = Array.isArray(res.saved_jobs) ? res.saved_jobs : [];
        saveLocalSavedJobs(list);
        return { storageConfigured: true, savedJobs: list };
      }
      return { storageConfigured: false, savedJobs: loadLocalSavedJobs(userId) };
    } catch {
      return { storageConfigured: false, savedJobs: loadLocalSavedJobs(userId) };
    }
  },

  async saveJob({ userId = 'anonymous', job, status = 'saved', notes = '' }) {
    const now = new Date().toISOString();
    const localRecord = {
      id: `sj_${userId}_${job.id}`,
      user_id: userId,
      job_id: job.id,
      job,
      status,
      notes,
      saved_at: now,
      updated_at: now,
    };

    const current = loadLocalSavedJobs(userId);
    const nextLocal = [localRecord, ...current.filter((r) => r.job_id !== job.id)];
    saveLocalSavedJobs(nextLocal);

    try {
      const res = await requestJson('/api/jobs/saved', {
        method: 'POST',
        body: JSON.stringify({ user_id: userId, job, status, notes }),
      });
      if (res?.persisted && res.saved_job) {
        const synced = [res.saved_job, ...current.filter((r) => r.job_id !== job.id)];
        saveLocalSavedJobs(synced);
        return { storageConfigured: true, savedJobs: synced, record: res.saved_job };
      }
    } catch {
      // Local storage record already persisted.
    }

    return { storageConfigured: false, savedJobs: nextLocal, record: localRecord };
  },

  async updateSavedStatus({ userId = 'anonymous', jobId, status, notes = null }) {
    const now = new Date().toISOString();
    const current = loadLocalSavedJobs(userId);
    const nextLocal = current.map((r) =>
      r.job_id === jobId
        ? { ...r, status, notes: notes !== null ? notes : r.notes, updated_at: now }
        : r,
    );
    saveLocalSavedJobs(nextLocal);

    try {
      const res = await requestJson(`/api/jobs/saved/${encodeURIComponent(jobId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ user_id: userId, status, notes }),
      });
      if (res?.persisted && res.saved_job) {
        const synced = current.map((r) => (r.job_id === jobId ? res.saved_job : r));
        saveLocalSavedJobs(synced);
        return { storageConfigured: true, savedJobs: synced };
      }
    } catch {
      // Local update preserved.
    }

    return { storageConfigured: false, savedJobs: nextLocal };
  },

  async removeSavedJob({ userId = 'anonymous', jobId }) {
    const current = loadLocalSavedJobs(userId);
    const nextLocal = current.filter((r) => r.job_id !== jobId);
    saveLocalSavedJobs(nextLocal);

    try {
      const res = await requestJson(
        `/api/jobs/saved/${encodeURIComponent(jobId)}?user_id=${encodeURIComponent(userId)}`,
        { method: 'DELETE' },
      );
      if (res?.storage_configured) {
        return { storageConfigured: true, savedJobs: nextLocal };
      }
    } catch {
      // Local delete preserved.
    }

    return { storageConfigured: false, savedJobs: nextLocal };
  },
};
