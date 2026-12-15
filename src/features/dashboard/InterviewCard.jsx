import { ArrowUpRight, MessagesSquare, Play } from 'lucide-react';
import { Card, CardHeader, CardBody, Badge, Button, Progress } from '@/components/ui';
import { interviewStats } from '@/data/mock';
import { scoreTone, timeAgo } from '@/lib/utils';

export function InterviewCard() {
  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Interview performance"
        description={`${interviewStats.sessions} mock sessions completed`}
        icon={MessagesSquare}
        action={
          <Button to="/interview" variant="soft" size="sm" icon={Play}>
            Practice
          </Button>
        }
      />
      <CardBody className="flex flex-1 flex-col justify-between gap-5">
        <div className="grid grid-cols-2 gap-3">
          {interviewStats.byType.map((item) => (
            <div key={item.type} className="rounded-xl border border-line bg-surface-2/40 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted">{item.type}</span>
                <span className="font-semibold tabular-nums text-fg">{item.score}%</span>
              </div>
              <Progress value={item.score} tone={scoreTone(item.score)} size="sm" className="mt-2" />
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Recent sessions</span>
            <Button to="/interview" variant="link" size="xs" iconRight={ArrowUpRight}>
              View history
            </Button>
          </div>
          <div className="divide-y divide-line rounded-xl border border-line">
            {interviewStats.recent.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
                <div className="min-w-0">
                  <div className="truncate font-medium text-fg">{s.title}</div>
                  <div className="text-xs text-subtle">
                    {s.type} · {s.duration}m · {timeAgo(s.date)}
                  </div>
                </div>
                <Badge tone={scoreTone(s.score)}>{s.score}/100</Badge>
              </div>
            ))}
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
