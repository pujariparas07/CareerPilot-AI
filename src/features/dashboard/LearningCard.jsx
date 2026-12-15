import { useState } from 'react';
import { ArrowUpRight, Flame, GraduationCap } from 'lucide-react';
import { Card, CardHeader, CardBody, Badge, Button, Progress } from '@/components/ui';
import { ActivityBars } from '@/components/charts';
import { learning } from '@/data/mock';

export function LearningCard() {
  const [items, setItems] = useState(learning.roadmap);

  const bumpProgress = (id) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, progress: Math.min(100, it.progress + 15) } : it)),
    );
  };

  return (
    <Card className="lg:col-span-3">
      <CardHeader
        title="Learning progress"
        description="Weekly study time and active skill roadmap milestones"
        icon={GraduationCap}
        action={
          <div className="flex items-center gap-2">
            <Badge tone="warning" icon={Flame}>
              {learning.streak}-day streak
            </Badge>
            <Button to="/prep" variant="ghost" size="sm" iconRight={ArrowUpRight}>
              Prep hub
            </Button>
          </div>
        }
      />
      <CardBody className="grid gap-6 md:grid-cols-5 md:items-center">
        <div className="md:col-span-2">
          <div className="mb-2 flex items-center justify-between text-xs text-muted">
            <span>Minutes studied this week</span>
            <span className="font-semibold tabular-nums text-fg">
              {learning.weeklyMinutes.reduce((a, b) => a + b.value, 0)}m
            </span>
          </div>
          <ActivityBars data={learning.weeklyMinutes} height={130} suffix="m" />
        </div>

        <div className="space-y-3 md:col-span-3">
          {items.map((item) => (
            <div key={item.id} className="rounded-xl border border-line bg-surface-2/40 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-fg">{item.title}</div>
                  <div className="text-xs text-subtle">{item.progress >= 100 ? 'Completed' : item.eta}</div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-xs font-semibold tabular-nums text-fg">{item.progress}%</span>
                  <Button
                    size="xs"
                    variant="secondary"
                    disabled={item.progress >= 100}
                    onClick={() => bumpProgress(item.id)}
                  >
                    {item.progress >= 100 ? 'Done' : '+15%'}
                  </Button>
                </div>
              </div>
              <Progress value={item.progress} tone={item.tone} size="sm" className="mt-2.5" />
            </div>
          ))}
        </div>
      </CardBody>
    </Card>
  );
}
