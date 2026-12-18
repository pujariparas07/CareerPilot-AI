import { useMemo } from 'react';
import { ArrowUpRight, MessagesSquare, Play } from 'lucide-react';
import { Card, CardHeader, CardBody, Badge, Button, Progress } from '@/components/ui';
import { interviewService } from '@/services/interviewService';
import { scoreTone, timeAgo } from '@/lib/utils';

const MODE_LABELS = {
  technical: 'Technical',
  hr: 'HR & Behavioral',
  mixed: 'Mixed',
};

export function InterviewCard() {
  const sessions = useMemo(() => interviewService.loadSessions(), []);
  const stats = useMemo(() => interviewService.computeStats(sessions), [sessions]);

  const metrics = [
    { label: 'Overall Score', score: stats.averageOverall },
    { label: 'Accuracy (40%)', score: stats.averageAccuracy },
    { label: 'Concepts (30%)', score: stats.averageTechnicalKnowledge },
    { label: 'Completeness (20%)', score: stats.averageCompleteness },
    { label: 'Clarity (10%)', score: stats.averageCommunication },
  ];

  const recent = sessions.slice(0, 3);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Interview performance"
        description={`${stats.totalSessions} mock sessions completed · ${stats.completionRate}% completion`}
        icon={MessagesSquare}
        action={
          <Button to="/interview" variant="soft" size="sm" icon={Play}>
            Practice
          </Button>
        }
      />
      <CardBody className="flex flex-1 flex-col justify-between gap-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {metrics.map((item, idx) => (
            <div
              key={item.label}
              className={`rounded-xl border border-line bg-surface-2/40 p-3 ${idx === 0 ? 'col-span-2 sm:col-span-1' : ''}`}
            >
              <div className="flex items-center justify-between gap-1 text-xs">
                <span className="truncate text-muted">{item.label}</span>
                <span className="font-semibold tabular-nums text-fg">{item.score}%</span>
              </div>
              <Progress value={item.score} tone={scoreTone(item.score)} size="sm" className="mt-2" />
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Recent sessions</span>
            <Button to="/interview/history" variant="link" size="xs" iconRight={ArrowUpRight}>
              View history
            </Button>
          </div>
          {recent.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line px-3.5 py-4 text-center text-xs text-muted">
              No mock interviews yet. Start a practice session to see your scores here.
            </div>
          ) : (
            <div className="divide-y divide-line rounded-xl border border-line">
              {recent.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-fg">{s.title}</div>
                    <div className="text-xs text-subtle">
                      {MODE_LABELS[s.mode] || s.mode} · {Math.max(1, Math.round((s.durationSeconds || 0) / 60))}m ·{' '}
                      {timeAgo(s.createdAt)}
                    </div>
                  </div>
                  <Badge tone={scoreTone(s.scores?.overall || 0)}>{s.scores?.overall || 0}/100</Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
