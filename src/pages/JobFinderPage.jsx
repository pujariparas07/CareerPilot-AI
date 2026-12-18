import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Bookmark,
  Briefcase,
  FilterX,
  Info,
  Search,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { PageHeader } from '@/components/layout';
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyState,
  Input,
  Modal,
  Select,
  Skeleton,
  Tabs,
  TagInput,
  useToast,
} from '@/components/ui';
import { JobCard } from '@/features/jobs/JobCard';
import { JobDetailsPanel } from '@/features/jobs/JobDetailsPanel';
import { JobRecommendationsTab } from '@/features/jobs/JobRecommendationsTab';
import { SavedJobsTab } from '@/features/jobs/SavedJobsTab';
import { buildStudentJobProfile, jobService } from '@/services/jobService';
import { resumeService } from '@/services/resumeService';

const SKILL_FILTER_SUGGESTIONS = ['React', 'JavaScript', 'TypeScript', 'Python', 'SQL', 'Node.js', 'FastAPI', 'Java', 'Docker'];

export default function JobFinderPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const primaryResume = useMemo(() => {
    const all = resumeService.loadAll(user);
    return all?.[0] || null;
  }, [user]);

  const [profileOverrides, setProfileOverrides] = useState({});
  const studentProfile = useMemo(
    () => buildStudentJobProfile(user, primaryResume, profileOverrides),
    [user, primaryResume, profileOverrides],
  );

  // 'explore' | 'recommendations' | 'saved'
  const [activeTab, setActiveTab] = useState(() => {
    const t = searchParams.get('tab');
    return t === 'recommendations' || t === 'saved' ? t : 'explore';
  });

  // Search & Filter states
  const [query, setQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('all');
  const [jobTypeFilter, setJobTypeFilter] = useState('all');
  const [experienceFilter, setExperienceFilter] = useState('all');
  const [skillFilters, setSkillFilters] = useState([]);
  const [sortBy, setSortBy] = useState('match');

  // Data states
  const [meta, setMeta] = useState({
    live_data_configured: false,
    data_mode_notice: '',
    locations: ['Bengaluru', 'Chennai', 'Hyderabad', 'Mumbai', 'Pune', 'Remote'],
  });
  const [results, setResults] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [savedJobs, setSavedJobs] = useState([]);
  const [storageConfigured, setStorageConfigured] = useState(false);

  const [loadingJobs, setLoadingJobs] = useState(true);
  const [loadingRecs, setLoadingRecs] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [selectedJob, setSelectedJob] = useState(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [enrichingMatch, setEnrichingMatch] = useState(false);

  const savedMap = useMemo(() => {
    const map = new Map();
    savedJobs.forEach((rec) => map.set(rec.job_id, rec));
    return map;
  }, [savedJobs]);

  // Initial metadata + saved jobs load
  useEffect(() => {
    let mounted = true;
    jobService
      .getMeta()
      .then((m) => {
        if (mounted && m) setMeta(m);
      })
      .catch(() => {});

    jobService.loadSavedJobs(user?.id || 'anonymous').then((res) => {
      if (!mounted) return;
      setStorageConfigured(Boolean(res.storageConfigured));
      setSavedJobs(res.savedJobs || []);
    });

    return () => {
      mounted = false;
    };
  }, [user?.id]);

  const requestedJobIdRef = useRef(searchParams.get('job'));
  requestedJobIdRef.current = searchParams.get('job');

  // Search jobs whenever filters or profile change
  const runSearch = useCallback(async () => {
    setLoadingJobs(true);
    setErrorMsg('');
    try {
      const res = await jobService.searchJobs({
        query,
        location: locationFilter === 'all' ? '' : locationFilter,
        jobType: jobTypeFilter,
        experienceLevel: experienceFilter,
        skills: skillFilters,
        sortBy,
        profile: studentProfile,
      });
      const list = res.results || [];
      setResults(list);
      setMeta((prev) => ({
        ...prev,
        live_data_configured: Boolean(res.live_data_configured),
        data_mode_notice: res.data_mode_notice || prev.data_mode_notice,
      }));

      const requestedId = requestedJobIdRef.current;
      setSelectedJob((current) => {
        if (requestedId) {
          const hit = list.find((item) => item.job.id === requestedId);
          if (hit) return hit;
        }
        if (current) {
          const updated = list.find((item) => item.job.id === current.job.id);
          if (updated) return updated;
        }
        return list[0] || null;
      });
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to load job listings from backend.');
    } finally {
      setLoadingJobs(false);
    }
  }, [experienceFilter, jobTypeFilter, locationFilter, query, skillFilters, sortBy, studentProfile]);

  useEffect(() => {
    const timer = setTimeout(() => {
      runSearch();
    }, 150);
    return () => clearTimeout(timer);
  }, [runSearch]);

  const loadRecommendations = useCallback(async () => {
    setLoadingRecs(true);
    try {
      const res = await jobService.getRecommendations({ profile: studentProfile, limit: 8 });
      setRecommendations(res.recommendations || []);
    } catch (err) {
      toast({
        type: 'danger',
        title: 'Recommendations unavailable',
        description: err?.message || 'Unable to compute AI job recommendations.',
      });
    } finally {
      setLoadingRecs(false);
    }
  }, [studentProfile, toast]);

  useEffect(() => {
    loadRecommendations();
  }, [loadRecommendations]);

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    const nextParams = new URLSearchParams(searchParams);
    if (nextTab === 'explore') nextParams.delete('tab');
    else nextParams.set('tab', nextTab);
    setSearchParams(nextParams, { replace: true });
  };

  const handleSelectJob = (enriched) => {
    setSelectedJob(enriched);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('job', enriched.job.id);
    setSearchParams(nextParams, { replace: true });
    if (window.innerWidth < 1024) {
      setMobileDetailOpen(true);
    }
  };

  const handleSelectFromSaved = async (job) => {
    const existing = results.find((r) => r.job.id === job.id) || recommendations.find((r) => r.job.id === job.id);
    if (existing) {
      setSelectedJob(existing);
      setActiveTab('explore');
      if (window.innerWidth < 1024) setMobileDetailOpen(true);
      return;
    }
    try {
      const match = await jobService.matchJob({ jobId: job.id, profile: studentProfile });
      setSelectedJob({ job, match });
      setActiveTab('explore');
      if (window.innerWidth < 1024) setMobileDetailOpen(true);
    } catch {
      // ignore
    }
  };

  const handleToggleSave = async (job, status = 'saved', notes = '') => {
    const userId = user?.id || 'anonymous';
    const exists = savedMap.has(job.id);
    if (exists && status === 'saved' && !notes) {
      const res = await jobService.removeSavedJob({ userId, jobId: job.id });
      setSavedJobs(res.savedJobs);
      toast({ title: 'Removed from saved jobs', description: job.title });
    } else {
      const res = await jobService.saveJob({ userId, job, status, notes });
      setSavedJobs(res.savedJobs);
      toast({
        type: 'success',
        title: exists ? 'Saved job updated' : 'Job saved',
        description: `${job.title} at ${job.company.name}`,
      });
    }
  };

  const handleUpdateSavedStatus = async (jobId, status, notes = null) => {
    const res = await jobService.updateSavedStatus({
      userId: user?.id || 'anonymous',
      jobId,
      status,
      notes,
    });
    setSavedJobs(res.savedJobs);
    toast({ type: 'success', title: `Status updated to "${status}"` });
  };

  const handleRemoveSaved = async (jobId) => {
    const res = await jobService.removeSavedJob({
      userId: user?.id || 'anonymous',
      jobId,
    });
    setSavedJobs(res.savedJobs);
    toast({ title: 'Removed from saved jobs' });
  };

  const handleRefreshGeminiMatch = async (jobId) => {
    setEnrichingMatch(true);
    try {
      const updatedMatch = await jobService.matchJob({
        jobId,
        profile: studentProfile,
        useGemini: true,
      });
      setSelectedJob((prev) => (prev && prev.job.id === jobId ? { ...prev, match: updatedMatch } : prev));
      setResults((prev) => prev.map((item) => (item.job.id === jobId ? { ...item, match: updatedMatch } : item)));
      toast({
        type: updatedMatch.ai_enriched ? 'success' : 'info',
        title: updatedMatch.ai_enriched ? 'Gemini AI advice generated' : 'Using deterministic match analysis',
        description: updatedMatch.ai_enriched
          ? 'Tailored suitability explanation and improvement steps updated.'
          : 'GEMINI_API_KEY is not configured in backend/.env; deterministic skill analysis remains active.',
      });
    } catch (err) {
      toast({ type: 'danger', title: 'Could not refresh AI match', description: err?.message });
    } finally {
      setEnrichingMatch(false);
    }
  };

  const hasActiveFilters =
    Boolean(query.trim()) ||
    locationFilter !== 'all' ||
    jobTypeFilter !== 'all' ||
    experienceFilter !== 'all' ||
    skillFilters.length > 0;

  const clearFilters = () => {
    setQuery('');
    setLocationFilter('all');
    setJobTypeFilter('all');
    setExperienceFilter('all');
    setSkillFilters([]);
    setSortBy('match');
  };

  const appliedCount = savedJobs.filter((s) => ['applied', 'interview', 'offer'].includes(s.status)).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Apply"
        title="AI Job Finder"
        description="Search roles, inspect skill compatibility scores (0–100), review personalized recommendations, and track saved applications."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={meta.live_data_configured ? 'success' : 'warning'}>
              {meta.live_data_configured ? 'Verified Live Feed' : 'Sample / Mock Catalog'}
            </Badge>
            <Button variant="secondary" size="sm" icon={Bookmark} onClick={() => handleTabChange('saved')}>
              Saved ({savedJobs.length})
            </Button>
          </div>
        }
      >
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge tone="brand" icon={Briefcase}>
            {results.length} matching roles
          </Badge>
          <Badge tone="teal" icon={Sparkles}>
            {recommendations.length} AI picks
          </Badge>
          <Badge tone="neutral">
            {appliedCount} active applications
          </Badge>
        </div>
      </PageHeader>

      {/* Honest Data Source Notice */}
      {!meta.live_data_configured && (
        <div className="flex items-start gap-2.5 rounded-xl border border-warning/35 bg-warning-soft/35 p-3.5 text-xs leading-relaxed text-fg">
          <Info size={16} className="mt-0.5 shrink-0 text-warning" />
          <div>
            <span className="font-semibold">Mock / Sample Job Listings Active: </span>
            <span className="text-muted">
              {meta.data_mode_notice ||
                'Live job-board integration is not configured. Listings shown are clearly marked Sample / Mock data for compatibility scoring and practice—no live vacancy links are invented.'}
            </span>
          </div>
        </div>
      )}

      <Tabs
        value={activeTab}
        onChange={handleTabChange}
        items={[
          { value: 'explore', label: 'Explore Jobs', icon: Search, count: results.length },
          { value: 'recommendations', label: 'AI Recommendations', icon: Sparkles, count: recommendations.length },
          { value: 'saved', label: 'Saved & Applied', icon: Bookmark, count: savedJobs.length },
        ]}
      />

      {activeTab === 'explore' && (
        <div className="space-y-5 animate-fade-up">
          {/* Search & Filters Card */}
          <Card>
            <CardBody className="space-y-4">
              <div className="grid gap-3 md:grid-cols-12">
                <div className="md:col-span-4">
                  <Input
                    icon={Search}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search title, company, or location..."
                    aria-label="Search jobs by title, company, or location"
                  />
                </div>
                <div className="md:col-span-2">
                  <Select
                    aria-label="Filter by location"
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                  >
                    <option value="all">All locations</option>
                    {(meta.locations || []).map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="md:col-span-2">
                  <Select
                    aria-label="Filter by job type"
                    value={jobTypeFilter}
                    onChange={(e) => setJobTypeFilter(e.target.value)}
                  >
                    <option value="all">All job types</option>
                    <option value="Internship">Internship</option>
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                  </Select>
                </div>
                <div className="md:col-span-2">
                  <Select
                    aria-label="Filter by experience level"
                    value={experienceFilter}
                    onChange={(e) => setExperienceFilter(e.target.value)}
                  >
                    <option value="all">All experience</option>
                    <option value="Student / Fresher">Student / Fresher</option>
                    <option value="Junior">Junior (1-3 yrs)</option>
                    <option value="Mid-level">Mid-level (3+ yrs)</option>
                  </Select>
                </div>
                <div className="md:col-span-2">
                  <Select
                    aria-label="Sort job results"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="match">Sort: Best Match</option>
                    <option value="recent">Sort: Most Recent</option>
                    <option value="salary_desc">Sort: Salary High–Low</option>
                    <option value="salary_asc">Sort: Salary Low–High</option>
                    <option value="title">Sort: Title A–Z</option>
                  </Select>
                </div>
              </div>

              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div className="flex-1">
                  <div className="mb-1.5 text-xs font-medium text-muted">Filter by required skills</div>
                  <TagInput
                    value={skillFilters}
                    onChange={setSkillFilters}
                    suggestions={SKILL_FILTER_SUGGESTIONS}
                    placeholder="Type skill (e.g. React, Python, SQL) and press Enter..."
                  />
                </div>
                {hasActiveFilters && (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={FilterX}
                    onClick={clearFilters}
                    className="self-start md:mt-6"
                  >
                    Clear filters
                  </Button>
                )}
              </div>
            </CardBody>
          </Card>

          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-xl border border-danger/35 bg-danger-soft/45 p-3.5 text-xs text-danger">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Split Master-Detail Results */}
          {loadingJobs ? (
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-5">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-44 w-full rounded-xl" />
                ))}
              </div>
              <div className="hidden lg:block lg:col-span-7">
                <Skeleton className="h-[520px] w-full rounded-xl" />
              </div>
            </div>
          ) : results.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching jobs found"
              description="Try loosening your skill tags, switching location, or clearing active filters."
              action={
                hasActiveFilters && (
                  <Button variant="secondary" icon={FilterX} onClick={clearFilters}>
                    Reset all filters
                  </Button>
                )
              }
            />
          ) : (
            <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
              <div className="space-y-3 lg:col-span-5">
                {results.map((item) => (
                  <JobCard
                    key={item.job.id}
                    enriched={item}
                    selected={selectedJob?.job?.id === item.job.id}
                    savedRecord={savedMap.get(item.job.id) || null}
                    onSelect={handleSelectJob}
                    onToggleSave={handleToggleSave}
                  />
                ))}
              </div>

              <div className="hidden lg:block lg:sticky lg:top-20 lg:col-span-7">
                <JobDetailsPanel
                  enriched={selectedJob}
                  savedRecord={selectedJob ? savedMap.get(selectedJob.job.id) || null : null}
                  onToggleSave={handleToggleSave}
                  onUpdateStatus={handleUpdateSavedStatus}
                  onRefreshGeminiMatch={handleRefreshGeminiMatch}
                  enrichingMatch={enrichingMatch}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'recommendations' && (
        <JobRecommendationsTab
          profile={studentProfile}
          onUpdateProfile={(patch) => setProfileOverrides((prev) => ({ ...prev, ...patch }))}
          recommendations={recommendations}
          loading={loadingRecs}
          selectedJobId={selectedJob?.job?.id}
          savedMap={savedMap}
          onSelectJob={(item) => {
            handleSelectJob(item);
            if (window.innerWidth >= 1024) setActiveTab('explore');
          }}
          onToggleSave={handleToggleSave}
          onRefresh={loadRecommendations}
        />
      )}

      {activeTab === 'saved' && (
        <SavedJobsTab
          savedJobs={savedJobs}
          storageConfigured={storageConfigured}
          onSelectJob={handleSelectFromSaved}
          onUpdateStatus={handleUpdateSavedStatus}
          onRemoveSaved={handleRemoveSaved}
          onExploreJobs={() => handleTabChange('explore')}
        />
      )}

      {/* Mobile Job Details Modal */}
      <Modal
        open={mobileDetailOpen && Boolean(selectedJob)}
        onClose={() => setMobileDetailOpen(false)}
        title={selectedJob?.job?.title || 'Job Details'}
        description={selectedJob ? `${selectedJob.job.company.name} · ${selectedJob.job.location}` : ''}
        size="xl"
      >
        <JobDetailsPanel
          enriched={selectedJob}
          savedRecord={selectedJob ? savedMap.get(selectedJob.job.id) || null : null}
          onToggleSave={handleToggleSave}
          onUpdateStatus={handleUpdateSavedStatus}
          onRefreshGeminiMatch={handleRefreshGeminiMatch}
          enrichingMatch={enrichingMatch}
        />
      </Modal>
    </div>
  );
}
