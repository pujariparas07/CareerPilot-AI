import { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  CircleAlert,
  Copy,
  Lightbulb,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { AiTag, Badge, Button, Card, CardBody, CardHeader, Progress, useToast } from '@/components/ui';
import { ScoreRing } from '@/components/charts';
import { scoreLabel, scoreTone } from '@/lib/utils';

const METRICS = [
  { key: 'accuracy', label: 'Accuracy', hint: 'Factual precision & concept coverage' },
  { key: 'technicalKnowledge', label: 'Technical Knowledge', hint: 'Depth, internals & trade-offs' },
  { key: 'communication', label: 'Communication', hint: 'Structure, clarity & examples' },
];

export function InterviewFeedbackPanel({ evaluation, userAnswer, compact = false }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  if (!evaluation) return null;

  const suggestions =
    Array.isArray(evaluation.suggestions) && evaluation.suggestions.length > 0
      ? evaluation.suggestions
      : evaluation.weaknesses?.length
        ? evaluation.weaknesses
        : ['Review the ideal sample answer below and practice tightening your explanation.'];

  const handleCopySample = async () => {
    try {
      await navigator.clipboard.writeText(evaluation.improvedSampleAnswer || '');
      setCopied(true);
      toast({ type: 'success', title: 'Ideal sample answer copied' });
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
          title="AI Answer Evaluation"
          description="Scored across accuracy, technical knowledge, and communication clarity"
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
                const val =
                  m.key === 'technicalKnowledge'
                    ? (evaluation.technicalKnowledge ?? evaluation.confidence ?? 0)
                    : (evaluation[m.key] ?? 0);
                return (
                  <div key={m.key} className="rounded-xl border border-line bg-surface p-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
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
                Weaknesses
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

          {/* Suggestions for Improvement */}
          <div className="rounded-xl border border-line bg-info-soft/30 p-4">
            <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-info">
              <Wrench size={14} />
              Suggestions for improvement
            </div>
            <ul className="space-y-2 text-[13px] leading-relaxed text-fg">
              {suggestions.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <ArrowUpRight size={14} className="mt-0.5 shrink-0 text-info" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </CardBody>
      </Card>

      {/* Ideal Sample Answer */}
      <Card>
        <CardHeader
          title="Ideal sample answer"
          description="High-scoring reference response demonstrating precision, depth, and crisp delivery"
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
