import { Bookmark, Briefcase, Clock, Globe, MapPin, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Badge, Button, CompanyLogo } from '@/components/ui';
import { STATUS_META_MAP } from '@/services/jobService';
import { cn, formatSalary, scoreTone, timeAgo } from '@/lib/utils';

export function JobCard({
  enriched,
  selected = false,
  savedRecord = null,
  onSelect,
  onToggleSave,
}) {
  const { job, match } = enriched;
  const isSaved = Boolean(savedRecord);
  const statusMeta = savedRecord ? STATUS_META_MAP[savedRecord.status] : null;
  const hasSalary = job.salary_min || job.salary_max;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect?.(enriched)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect?.(enriched);
        }
      }}
      className={cn(
        'group rounded-xl border p-4 text-left transition-all cursor-pointer',
        selected
          ? 'border-brand bg-brand-soft/35 ring-1 ring-brand shadow-[var(--shadow-card)]'
          : 'border-line bg-surface hover:border-line-strong hover:bg-surface-2/40',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <CompanyLogo name={job.company.name} color={job.company.color} size="md" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold text-fg leading-snug">{job.title}</h3>
              <Badge tone={scoreTone(match.compatibility_score)}>{match.compatibility_score}% match</Badge>
            </div>
            <p className="mt-0.5 text-xs font-medium text-muted">
              {job.company.name} · {job.company.industry}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave?.(job);
          }}
          aria-label={isSaved ? `Remove ${job.title} from saved jobs` : `Save ${job.title}`}
          className={cn(
            'grid h-8 w-8 shrink-0 place-items-center rounded-lg border transition-colors',
            isSaved
              ? 'border-brand/40 bg-brand-soft text-brand'
              : 'border-line bg-surface text-subtle hover:border-line-strong hover:text-fg',
          )}
        >
          <Bookmark size={14} fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* Metadata strip */}
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted">
        <span className="inline-flex items-center gap-1">
          <MapPin size={12} className="text-subtle" />
          {job.location}
        </span>
        {job.remote && (
          <Badge tone="teal" icon={Globe}>
            Remote
          </Badge>
        )}
        <Badge tone="neutral" icon={Briefcase}>
          {job.job_type}
        </Badge>
        <Badge tone="outline">{job.experience_years}</Badge>
        <span className="font-medium text-fg tabular-nums">
          {hasSalary
            ? `${formatSalary(job.salary_min, job.salary_max, job.salary_currency)}/${job.salary_period || 'year'}`
            : 'Salary not disclosed'}
        </span>
      </div>

      {/* Skill match preview */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {match.matching_skills.slice(0, 3).map((s) => (
          <Badge key={`ok_${s}`} tone="success">
            ✓ {s}
          </Badge>
        ))}
        {match.missing_skills.slice(0, 2).map((s) => (
          <Badge key={`miss_${s}`} tone="warning">
            + {s}
          </Badge>
        ))}
        {job.required_skills.length > 5 && (
          <span className="text-[11px] text-subtle">+{job.required_skills.length - 5} more</span>
        )}
      </div>

      {/* Footer: Source honesty badge + saved status + time */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-2.5 text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5">
          {job.is_live_verified ? (
            <Badge tone="success" icon={ShieldCheck}>
              Verified Live
            </Badge>
          ) : (
            <Badge tone="outline" icon={ShieldAlert}>
              Sample / Mock
            </Badge>
          )}
          {statusMeta && (
            <Badge tone={statusMeta.tone} dot>
              {statusMeta.label}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2 text-subtle">
          <span className="inline-flex items-center gap-1">
            <Clock size={11} />
            {timeAgo(job.posted_at)}
          </span>
          <Button
            size="xs"
            variant={selected ? 'soft' : 'ghost'}
            onClick={(e) => {
              e.stopPropagation();
              onSelect?.(enriched);
            }}
          >
            Details
          </Button>
        </div>
      </div>
    </div>
  );
}
