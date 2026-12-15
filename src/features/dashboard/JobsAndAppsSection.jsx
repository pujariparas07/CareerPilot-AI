import { useState } from 'react';
import { ArrowUpRight, Bookmark, Briefcase, KanbanSquare, MapPin } from 'lucide-react';
import { Card, CardHeader, CardBody, Badge, Button, CompanyLogo, useToast } from '@/components/ui';
import { jobs, applications, applicationStatus } from '@/data/mock';
import { cn, formatSalary, scoreTone, timeAgo } from '@/lib/utils';

export function RecommendedJobsCard() {
  const [saved, setSaved] = useState(['j_1']);
  const toast = useToast();

  const toggleSave = (job) => {
    const isSaved = saved.includes(job.id);
    setSaved((prev) => (isSaved ? prev.filter((id) => id !== job.id) : [...prev, job.id]));
    toast({
      type: 'info',
      title: isSaved ? 'Removed from saved jobs' : 'Job saved',
      description: `${job.title} at ${job.company.name}`,
    });
  };

  return (
    <Card className="lg:col-span-2">
      <CardHeader
        title="Recommended jobs"
        description="Ranked by skill overlap, level and location preferences"
        icon={Briefcase}
        action={
          <Button to="/jobs" variant="ghost" size="sm" iconRight={ArrowUpRight}>
            Explore all
          </Button>
        }
      />
      <CardBody className="divide-y divide-line p-0">
        {jobs.slice(0, 4).map((job) => {
          const isSaved = saved.includes(job.id);
          return (
            <div key={job.id} className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-surface-2/40 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3.5 min-w-0">
                <CompanyLogo name={job.company.name} color={job.company.color} size="md" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-fg">{job.title}</span>
                    <Badge tone={scoreTone(job.match)}>{job.match}% match</Badge>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                    <span>{job.company.name}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={11} /> {job.location}
                      {job.remote ? ' (Remote)' : ''}
                    </span>
                    <span>·</span>
                    <span>{job.type}</span>
                    <span>·</span>
                    <span>
                      {formatSalary(job.salaryMin, job.salaryMax)}/{job.salaryPeriod}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                <button
                  onClick={() => toggleSave(job)}
                  aria-label={isSaved ? 'Unsave job' : 'Save job'}
                  className={cn(
                    'grid h-8 w-8 place-items-center rounded-lg border transition-colors',
                    isSaved ? 'border-brand/40 bg-brand-soft text-brand' : 'border-line text-subtle hover:text-fg hover:bg-surface-2',
                  )}
                >
                  <Bookmark size={14} fill={isSaved ? 'currentColor' : 'none'} />
                </button>
                <Button to={`/jobs?job=${job.id}`} variant="secondary" size="sm">
                  View & apply
                </Button>
              </div>
            </div>
          );
        })}
      </CardBody>
    </Card>
  );
}

export function RecentApplicationsCard() {
  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Recent applications"
        description="Track tailored submissions & approvals"
        icon={KanbanSquare}
        action={
          <Button to="/applications" variant="ghost" size="sm" iconRight={ArrowUpRight}>
            Pipeline
          </Button>
        }
      />
      <CardBody className="divide-y divide-line p-0">
        {applications.slice(0, 5).map((app) => {
          const st = applicationStatus[app.status] || applicationStatus.draft;
          return (
            <div key={app.id} className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-surface-2/40">
              <div className="flex items-center gap-3 min-w-0">
                <CompanyLogo name={app.company.name} color={app.company.color} size="sm" />
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-fg">{app.role}</div>
                  <div className="text-xs text-subtle">
                    {app.company.name} · {timeAgo(app.updatedAt)}
                  </div>
                </div>
              </div>
              <Badge tone={st.tone} dot>
                {st.label}
              </Badge>
            </div>
          );
        })}
      </CardBody>
    </Card>
  );
}
