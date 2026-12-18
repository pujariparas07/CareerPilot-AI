import { useMemo, useState } from 'react';
import {
  Bookmark,
  Briefcase,
  Database,
  ExternalLink,
  Eye,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  CompanyLogo,
  EmptyState,
  Select,
  Tabs,
} from '@/components/ui';
import { JOB_APPLICATION_STATUSES, STATUS_META_MAP } from '@/services/jobService';
import { formatSalary, timeAgo } from '@/lib/utils';

export function SavedJobsTab({
  savedJobs = [],
  storageConfigured = false,
  onSelectJob,
  onUpdateStatus,
  onRemoveSaved,
  onExploreJobs,
}) {
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return savedJobs;
    return savedJobs.filter((item) => item.status === statusFilter);
  }, [savedJobs, statusFilter]);

  const tabItems = [
    { value: 'all', label: 'All Saved', count: savedJobs.length },
    ...JOB_APPLICATION_STATUSES.map((s) => ({
      value: s.value,
      label: s.label,
      count: savedJobs.filter((item) => item.status === s.value).length,
    })),
  ];

  return (
    <div className="space-y-4 animate-fade-up">
      <Card>
        <CardHeader
          title="Saved Jobs & Application Status"
          description="Track roles you plan to apply for, update progress stages, and manage personal notes"
          icon={Bookmark}
          action={
            <Badge tone={storageConfigured ? 'teal' : 'neutral'} icon={Database}>
              {storageConfigured ? 'PostgreSQL Synced' : 'Browser Local Storage'}
            </Badge>
          }
        />
        <CardBody className="space-y-4">
          <Tabs variant="pill" value={statusFilter} onChange={setStatusFilter} items={tabItems} />

          {filtered.length === 0 ? (
            <EmptyState
              icon={Bookmark}
              title={savedJobs.length === 0 ? 'No saved jobs yet' : 'No saved jobs with this status'}
              description={
                savedJobs.length === 0
                  ? 'Bookmark roles from Explore Jobs or AI Recommendations to track your applications here.'
                  : 'Switch the status filter above to view your other saved roles.'
              }
              action={
                <Button variant="gradient" icon={Briefcase} onClick={onExploreJobs}>
                  Explore jobs
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-line rounded-xl border border-line">
              {filtered.map((record) => {
                const job = record.job;
                const statusMeta = STATUS_META_MAP[record.status] || STATUS_META_MAP.saved;
                const hasSalary = job.salary_min || job.salary_max;

                return (
                  <div
                    key={record.job_id}
                    className="flex flex-col gap-4 p-4 transition-colors hover:bg-surface-2/40 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <CompanyLogo name={job.company.name} color={job.company.color} size="md" />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-fg">{job.title}</span>
                          <Badge tone={statusMeta.tone} dot>
                            {statusMeta.label}
                          </Badge>
                          {job.is_live_verified ? (
                            <Badge tone="success" icon={ShieldCheck}>
                              Live
                            </Badge>
                          ) : (
                            <Badge tone="outline" icon={ShieldAlert}>
                              Sample / Mock
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
                          <span className="font-medium text-fg">{job.company.name}</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={11} />
                            {job.location}
                            {job.remote ? ' (Remote)' : ''}
                          </span>
                          <span>·</span>
                          <span>{job.job_type}</span>
                          {hasSalary && (
                            <>
                              <span>·</span>
                              <span className="tabular-nums">
                                {formatSalary(job.salary_min, job.salary_max, job.salary_currency)}/
                                {job.salary_period || 'year'}
                              </span>
                            </>
                          )}
                        </div>
                        {record.notes && (
                          <p className="text-xs text-subtle">Note: {record.notes}</p>
                        )}
                        <div className="text-[11px] text-subtle">
                          Updated {timeAgo(record.updated_at)}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                      <div className="w-40">
                        <Select
                          aria-label={`Status for ${job.title}`}
                          className="h-8.5 text-xs"
                          value={record.status}
                          onChange={(e) => onUpdateStatus?.(record.job_id, e.target.value)}
                        >
                          {JOB_APPLICATION_STATUSES.map((st) => (
                            <option key={st.value} value={st.value}>
                              {st.label}
                            </option>
                          ))}
                        </Select>
                      </div>

                      {job.is_live_verified && job.application_url && (
                        <a
                          href={job.application_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8.5 items-center gap-1 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-fg hover:bg-surface-2"
                        >
                          Apply <ExternalLink size={12} />
                        </a>
                      )}

                      <Button
                        size="xs"
                        variant="secondary"
                        icon={Eye}
                        onClick={() => onSelectJob?.(job)}
                      >
                        Details
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`Remove ${job.title}`}
                        onClick={() => onRemoveSaved?.(record.job_id)}
                      >
                        <Trash2 size={15} className="text-subtle hover:text-danger" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
