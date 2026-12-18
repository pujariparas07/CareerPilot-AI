import { useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Briefcase,
  Building2,
  CheckCircle2,
  CircleAlert,
  ExternalLink,
  FileText,
  GraduationCap,
  Link2Off,
  MapPin,
  MessagesSquare,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  AiTag,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  CompanyLogo,
  Progress,
  Select,
  Textarea,
  useToast,
} from '@/components/ui';
import { ScoreRing } from '@/components/charts';
import { JOB_APPLICATION_STATUSES } from '@/services/jobService';
import { formatDate, formatSalary, scoreLabel, scoreTone } from '@/lib/utils';

export function JobDetailsPanel({
  enriched,
  savedRecord = null,
  onToggleSave,
  onUpdateStatus,
  onRefreshGeminiMatch,
  enrichingMatch = false,
}) {
  const toast = useToast();
  const [notesDraft, setNotesDraft] = useState(savedRecord?.notes || '');
  const [prevJobId, setPrevJobId] = useState(enriched?.job?.id || null);

  if (enriched?.job?.id !== prevJobId) {
    setPrevJobId(enriched?.job?.id || null);
    setNotesDraft(savedRecord?.notes || '');
  }

  if (!enriched) {
    return (
      <Card>
        <CardBody className="py-12 text-center text-sm text-muted">
          Select a job listing to inspect full requirements, AI compatibility analysis, and application tracking.
        </CardBody>
      </Card>
    );
  }

  const { job, match } = enriched;
  const isSaved = Boolean(savedRecord);
  const hasSalary = job.salary_min || job.salary_max;

  const handleSaveNotes = () => {
    if (!isSaved) {
      onToggleSave?.(job, 'saved', notesDraft);
      return;
    }
    onUpdateStatus?.(job.id, savedRecord.status, notesDraft);
    toast({ type: 'success', title: 'Application notes saved' });
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Header & Core Job Details */}
      <Card>
        <CardBody className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3.5">
              <CompanyLogo name={job.company.name} color={job.company.color} size="lg" />
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-semibold text-fg sm:text-xl">{job.title}</h2>
                  {job.is_live_verified ? (
                    <Badge tone="success" icon={ShieldCheck}>
                      Verified Live Listing
                    </Badge>
                  ) : (
                    <Badge tone="warning" icon={ShieldAlert}>
                      Sample / Mock Listing
                    </Badge>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
                  <span className="inline-flex items-center gap-1 font-medium text-fg">
                    <Building2 size={13} className="text-subtle" />
                    {job.company.name}
                  </span>
                  <span>·</span>
                  <span>{job.company.industry}</span>
                  <span>·</span>
                  <span>{job.company.size} employees</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant={isSaved ? 'soft' : 'secondary'}
                size="sm"
                icon={Bookmark}
                onClick={() => onToggleSave?.(job)}
              >
                {isSaved ? 'Saved' : 'Save job'}
              </Button>
              {job.is_live_verified && job.application_url ? (
                <a
                  href={job.application_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8.5 items-center gap-1.5 rounded-lg bg-[image:var(--grad-brand)] px-3 text-[13px] font-medium text-white shadow-[var(--shadow-sm)] hover:brightness-110"
                >
                  Apply on site
                  <ExternalLink size={14} />
                </a>
              ) : (
                <Badge tone="outline" icon={Link2Off}>
                  Demo listing — no live apply URL
                </Badge>
              )}
            </div>
          </div>

          {/* Key Metadata Grid */}
          <div className="grid gap-2.5 rounded-xl border border-line bg-surface-2/40 p-3.5 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="text-subtle">Location</div>
              <div className="mt-0.5 flex items-center gap-1 font-medium text-fg">
                <MapPin size={12} className="text-brand" />
                {job.location}
                {job.remote ? ' (Remote)' : ''}
              </div>
            </div>
            <div>
              <div className="text-subtle">Job Type</div>
              <div className="mt-0.5 flex items-center gap-1 font-medium text-fg">
                <Briefcase size={12} className="text-brand" />
                {job.job_type}
              </div>
            </div>
            <div>
              <div className="text-subtle">Experience Required</div>
              <div className="mt-0.5 font-medium text-fg">
                {job.experience_years} · {job.experience_level}
              </div>
            </div>
            <div>
              <div className="text-subtle">Compensation</div>
              <div className="mt-0.5 font-medium tabular-nums text-fg">
                {hasSalary
                  ? `${formatSalary(job.salary_min, job.salary_max, job.salary_currency)}/${job.salary_period || 'year'}`
                  : 'Not disclosed'}
              </div>
            </div>
          </div>

          {/* Honest Application URL & Source Info */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-xs">
            <div className="flex items-center gap-2 text-muted">
              <span className="font-medium text-fg">Application URL:</span>
              {job.is_live_verified && job.application_url ? (
                <a
                  href={job.application_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-brand underline underline-offset-2"
                >
                  {job.application_url}
                  <ExternalLink size={12} />
                </a>
              ) : (
                <span className="text-subtle">
                  Not available (sample mock listing; configure a live job provider for real vacancy links)
                </span>
              )}
            </div>
            <span className="text-[11px] text-subtle">Posted {formatDate(job.posted_at)}</span>
          </div>

          {/* Application Status Tracker (for Saved / Tracked Jobs) */}
          <div className="rounded-xl border border-line bg-surface-2/35 p-3.5 space-y-2.5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-xs font-semibold text-fg">Application Tracker</div>
                <div className="text-[11px] text-muted">
                  {isSaved
                    ? 'Update your application stage and notes.'
                    : 'Save this role or choose a status to start tracking it.'}
                </div>
              </div>
              <div className="w-full sm:w-48">
                <Select
                  aria-label="Application status"
                  className="h-8.5 text-xs"
                  value={savedRecord?.status || 'saved'}
                  onChange={(e) => {
                    const nextStatus = e.target.value;
                    if (!isSaved) {
                      onToggleSave?.(job, nextStatus, notesDraft);
                    } else {
                      onUpdateStatus?.(job.id, nextStatus, notesDraft);
                    }
                  }}
                >
                  {JOB_APPLICATION_STATUSES.map((st) => (
                    <option key={st.value} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {isSaved && (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                <Textarea
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Add notes (referral contact, interview date, tailored resume version)..."
                  className="min-h-14 flex-1 text-xs"
                />
                <Button size="xs" variant="secondary" onClick={handleSaveNotes}>
                  Save note
                </Button>
              </div>
            )}
          </div>
        </CardBody>
      </Card>

      {/* AI Job Matching Analysis */}
      <Card>
        <CardHeader
          title="AI Compatibility & Skill Match"
          description="Compares your profile & resume skills against this role's requirements"
          icon={Sparkles}
          action={
            <div className="flex items-center gap-2">
              {match.ai_enriched && <AiTag>Gemini Enriched</AiTag>}
              {onRefreshGeminiMatch && (
                <Button
                  size="xs"
                  variant="soft"
                  icon={Sparkles}
                  loading={enrichingMatch}
                  onClick={() => onRefreshGeminiMatch(job.id)}
                >
                  {match.ai_enriched ? 'Refresh AI Advice' : 'Gemini Advice'}
                </Button>
              )}
            </div>
          }
        />
        <CardBody className="space-y-4">
          <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface-2/40 p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <ScoreRing value={match.compatibility_score} size={88} stroke={8} label="Match" />
              <div className="sm:hidden">
                <Badge tone={scoreTone(match.compatibility_score)}>{scoreLabel(match.compatibility_score)} Fit</Badge>
              </div>
            </div>
            <div className="grid flex-1 gap-2.5 sm:grid-cols-2">
              {[
                { label: 'Required & Preferred Skills', value: match.match_breakdown.skills_score },
                { label: 'Experience Fit', value: match.match_breakdown.experience_score },
                { label: 'Location & Type', value: match.match_breakdown.location_type_score },
                { label: 'Role & Education Fit', value: match.match_breakdown.profile_alignment_score },
              ].map((b) => (
                <div key={b.label} className="rounded-lg border border-line bg-surface p-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted">{b.label}</span>
                    <span className="font-semibold tabular-nums text-fg">{b.value}%</span>
                  </div>
                  <Progress value={b.value} tone={scoreTone(b.value)} size="sm" className="mt-1.5" />
                </div>
              ))}
            </div>
          </div>

          {/* Why This Job Is Suitable */}
          <div className="rounded-xl border border-brand/20 bg-brand-soft/25 p-3.5 text-xs leading-relaxed text-fg">
            <span className="font-semibold text-brand">Why this job fits your profile: </span>
            {match.suitability_explanation}
          </div>

          {/* Matching vs Missing Skills */}
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-line bg-success-soft/30 p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-success">
                <CheckCircle2 size={13} />
                Matching Skills ({match.matching_skills.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {match.matching_skills.length ? (
                  match.matching_skills.map((s) => (
                    <Badge key={s} tone="success">
                      ✓ {s}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-muted">No direct required skill matches yet.</span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-line bg-warning-soft/30 p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-warning">
                <CircleAlert size={13} />
                Missing Skills ({match.missing_skills.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {match.missing_skills.length ? (
                  match.missing_skills.map((s) => (
                    <Badge key={s} tone="warning">
                      + {s}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-muted">You cover all listed required skills!</span>
                )}
              </div>
            </div>
          </div>

          {/* Personalised Improvement Suggestions */}
          <div className="rounded-xl border border-line bg-info-soft/25 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-info">
              <Wrench size={13} />
              Personalised Improvement Suggestions
            </div>
            <ul className="space-y-1.5 text-xs leading-relaxed text-fg">
              {match.improvement_suggestions.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <ArrowUpRight size={14} className="mt-0.5 shrink-0 text-info" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button to="/resume" size="xs" variant="secondary" icon={FileText}>
                Tailor Resume
              </Button>
              <Button to="/interview" size="xs" variant="soft" icon={MessagesSquare}>
                Practice Mock Interview
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Description, Required Skills & Qualifications */}
      <Card>
        <CardHeader title="Role Description & Qualifications" icon={GraduationCap} />
        <CardBody className="space-y-4 text-sm">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-subtle">Job Description</h3>
            <p className="mt-1.5 leading-relaxed text-fg">{job.description}</p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-subtle">Required Skills</h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {job.required_skills.map((skill) => (
                <Badge key={skill} tone="brand">
                  {skill}
                </Badge>
              ))}
              {job.preferred_skills?.map((skill) => (
                <Badge key={`pref_${skill}`} tone="outline">
                  {skill} (Preferred)
                </Badge>
              ))}
            </div>
          </div>

          {job.qualifications?.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-subtle">Qualifications</h3>
              <ul className="mt-1.5 space-y-1.5 text-xs leading-relaxed text-muted">
                {job.qualifications.map((q, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                    <span>{q}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
