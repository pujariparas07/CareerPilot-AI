import { ArrowUpRight, Sparkles } from 'lucide-react';
import { Card, CardHeader, CardBody, Badge, Button, Progress } from '@/components/ui';
import { ScoreRing, TrendChart } from '@/components/charts';
import { readiness } from '@/data/mock';
import { scoreLabel, scoreTone } from '@/lib/utils';

export function ReadinessCard({ targetRole }) {
  return (
    <Card className="lg:col-span-2">
      <CardHeader
        title="Career readiness"
        description={`Overall preparedness for ${targetRole || 'Frontend Developer'}`}
        icon={Sparkles}
        action={
          <Button to="/gap-analyzer" variant="ghost" size="sm" iconRight={ArrowUpRight}>
            Gap analyzer
          </Button>
        }
      />
      <CardBody className="grid gap-6 md:grid-cols-[auto_1fr] md:items-center">
        <div className="flex flex-col items-center justify-center rounded-xl border border-line bg-surface-2/40 px-6 py-5">
          <ScoreRing value={readiness.score} size={132} stroke={11} label="of 100" />
          <Badge tone={scoreTone(readiness.score)} dot className="mt-3">
            {scoreLabel(readiness.score)} · +{readiness.delta} pts
          </Badge>
        </div>

        <div className="space-y-5 min-w-0">
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
            {readiness.components.map((c) => (
              <div key={c.key}>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted">{c.label}</span>
                  <span className="font-semibold tabular-nums text-fg">{c.value}%</span>
                </div>
                <Progress value={c.value} tone={scoreTone(c.value)} size="sm" className="mt-1.5" />
              </div>
            ))}
          </div>

          <div className="pt-1">
            <div className="mb-2 flex items-center justify-between text-xs text-muted">
              <span>6-week trajectory</span>
              <span className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-brand" /> Readiness
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-teal" /> Interview
                </span>
              </span>
            </div>
            <TrendChart
              data={readiness.history}
              height={165}
              series={[
                { key: 'readiness', name: 'Readiness', color: 'var(--brand)' },
                { key: 'interview', name: 'Interview', color: 'var(--teal)' },
              ]}
            />
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
