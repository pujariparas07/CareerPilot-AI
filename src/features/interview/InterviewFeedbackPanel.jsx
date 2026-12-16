import { useState } from 'react';
import { Check, CheckCircle2, CircleAlert, Copy, Lightbulb, Sparkles } from 'lucide-react';
import { AiTag, Badge, Button, Card, CardBody, CardHeader, Progress, useToast } from '@/components/ui';
import { ScoreRing } from '@/components/charts';
import { cn, scoreLabel, scoreTone } from '@/lib/utils';

const METRICS = [
  { key: 'accuracy', label: 'Accuracy', hint: 'Technical & conceptual precision' },
  { key: 'communication', label: 'Communication', hint: 'Structure, clarity & examples' },
  { key: 'confidence', label: 'Confidence', hint: 'Decisive & direct delivery' },
];

export function InterviewFeedbackPanel({ evaluation, userAnswer, compact = false }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  if (!evaluation) return null;

  const handleCopySample = async () => {
    try {
      await navigator.clipboard.writeText(evaluation.improvedSampleAnswer || '');
      setCopied(true);
      toast({ type: 'success', title: 'Sample answer copied' });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast({ type: 'info', title: 'Copy unavailable', description: 'Select and copy the sample text directly.' });
    }
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Score Overview + 3 Dimensions */}
      <Card>
        <CardHeader
          title="AI Answer Feedback"
          description="Evaluated on technical accuracy, communication clarity, and confidence"
          icon={Sparkles}
          action={<AiTag>Coach Rubric</AiTag>}
        />
        <CardBody className="space-y-5">
          <div className="flex flex-col gap-5 rounded-xl border border-line bg-surface-2/45 p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <ScoreRing value={evaluation.overall} size={compact ? 84 : 96} stroke={8} label="Score" />
              <div className="sm:hidden">
                <Badge tone={scoreTone(evaluation.overall)} size="md">
                  {scoreLabel(evaluation.overall)}
                </Badge>
                <p className="mt-1 text-xs text-muted">Weighted answer evaluation</p>
              </div>
            </div>

            <div className="grid flex-1 gap-3 sm:grid-cols-3">
              {METRICS.map((m) => {
                const val = evaluation[m.key] ?? 0;
                return (
                  <div key={m.key} className="rounded-xl border border-line bg-surface p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-muted">{m.label}</span>
                      <span className="font-display text-sm font-semibold tabular-nums text-fg">{val}%</span>
                    </div>
                    <Progress value={val} tone={scoreTone(val)} size="sm" className="mt-2" />
                    <p className="mt-1.5 text-[11px] text-subtle">{m.hint}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Concept Tags */}
          {(evaluation.matchedConcepts?.length > 0 || evaluation.missingConcepts?.length > 0) && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-muted">Key concepts:</span>
              {evaluation.matchedConcepts?.map((kw) => (
                <Badge key={`m_${kw}`} tone="success">
                  ✓ {kw}
                </Badge>
              ))}
              {evaluation.missingConcepts?.slice(0, 4).map((kw) => (
                <Badge key={`x_${kw}`} tone="outline">
                  + {kw}
                </Badge>
              ))}
            </div>
          )}

          {/* Strengths & Weaknesses */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-line bg-success-soft/35 p-4">
              <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-success">
                <CheckCircle2 size={14} />
                Strengths
              </div>
              <ul className="space-y-2 text-[13px] leading-relaxed text-fg">
                {evaluation.strengths?.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-success" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-line bg-warning-soft/35 p-4">
              <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-warning">
                <CircleAlert size={14} />
                Areas to improve
              </div>
              <ul className="space-y-2 text-[13px] leading-relaxed text-fg">
                {evaluation.weaknesses?.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-warning" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Improved Sample Answer */}
      <Card>
        <CardHeader
          title="Improved sample answer"
          description="Model response demonstrating structure, depth, and crisp phrasing"
          icon={Lightbulb}
          action={
            <Button size="xs" variant="secondary" icon={copied ? Check : Copy} onClick={handleCopySample}>
              {copied ? 'Copied' : 'Copy'}
            </Button>
          }
        />
        <CardBody className="space-y-3">
          <div className="rounded-xl border border-brand/25 bg-brand-soft/25 p-4 text-sm leading-relaxed text-fg">
            {evaluation.improvedSampleAnswer}
          </div>

          {userAnswer && !compact && (
            <details className="group rounded-xl border border-line bg-surface-2/40 px-4 py-2.5 text-xs">
              <summary className="cursor-pointer font-medium text-muted hover:text-fg">
                Compare with your submitted answer
              </summary>
              <p className="mt-2 whitespace-pre-wrap text-[13px] leading-relaxed text-muted">{userAnswer}</p>
            </details>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
