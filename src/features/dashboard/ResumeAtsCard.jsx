import { ArrowUpRight, CheckCircle2, CircleAlert, FileText } from 'lucide-react';
import { Card, CardHeader, CardBody, Badge, Button, Progress } from '@/components/ui';
import { ScoreRing } from '@/components/charts';
import { resumeSummary } from '@/data/mock';
import { scoreTone, timeAgo } from '@/lib/utils';

export function ResumeAtsCard() {
  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Resume & ATS health"
        description={`${resumeSummary.title} · Updated ${timeAgo(resumeSummary.updatedAt)}`}
        icon={FileText}
        action={
          <Button to="/resume" variant="ghost" size="sm" iconRight={ArrowUpRight}>
            Studio
          </Button>
        }
      />
      <CardBody className="flex flex-1 flex-col justify-between gap-5">
        <div className="flex items-center gap-5">
          <ScoreRing value={resumeSummary.atsScore} size={96} stroke={9} label="ATS" />
          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-muted">Resume completion</span>
                <span className="font-semibold tabular-nums text-fg">{resumeSummary.completion}%</span>
              </div>
              <Progress value={resumeSummary.completion} tone={scoreTone(resumeSummary.completion)} size="md" className="mt-1.5" />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="success">+{resumeSummary.atsDelta} ATS pts</Badge>
              <Badge tone="neutral">{resumeSummary.template} template</Badge>
            </div>
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-line bg-surface-2/50 p-3.5">
          <div className="text-xs font-medium text-muted">ATS checklist</div>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {resumeSummary.checks.map((c) => (
              <div key={c.label} className="flex items-center gap-2 text-xs">
                {c.ok ? (
                  <CheckCircle2 size={14} className="shrink-0 text-success" />
                ) : (
                  <CircleAlert size={14} className="shrink-0 text-warning" />
                )}
                <span className={c.ok ? 'text-fg' : 'text-muted'}>{c.label}</span>
              </div>
            ))}
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
