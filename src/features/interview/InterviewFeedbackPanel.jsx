import { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  CircleAlert,
  Copy,
  Database,
  Lightbulb,
  MessageCircleQuestion,
  Sparkles,
  TrendingUp,
  Wrench,
  XCircle,
} from 'lucide-react';
import { AiTag, Badge, Button, Card, CardBody, CardHeader, Progress, useToast } from '@/components/ui';
import { ScoreRing } from '@/components/charts';
import { scoreLabel, scoreTone } from '@/lib/utils';

const METRICS = [
  { key: 'accuracy', label: 'Technical Accuracy', weight: '40%', hint: 'Factual correctness & precision' },
  { key: 'technicalKnowledge', label: 'Concept Understanding', weight: '30%', hint: 'Depth, internals & trade-offs' },
  { key: 'completeness', label: 'Completeness', weight: '20%', hint: 'Key concept & criteria coverage' },
  { key: 'communication', label: 'Communication Clarity', weight: '10%', hint: 'Structure, clarity & conciseness' },
];

export function InterviewFeedbackPanel({ evaluation, userAnswer, compact = false }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  if (!evaluation) return null;

  const learningRecommendations =
    Array.isArray(evaluation.learningRecommendations) && evaluation.learningRecommendations.length > 0
      ? evaluation.learningRecommendations
      : Array.isArray(evaluation.suggestions) && evaluation.suggestions.length > 0
        ? evaluation.suggestions
        : evaluation.weaknesses?.length
          ? evaluation.weaknesses
          : ['Review the improved sample answer below and practice concise explanations.'];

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
      {/* Score Overview + 4 Weighted Dimensions */}
      <Card>
        <CardHeader
          title="AI Answer Evaluation"
          description="Weighted rubric: Technical Accuracy (40%), Concept Understanding (30%), Completeness (20%), Communication (10%)"
          icon={Sparkles}
          action={
            <div className="flex items-center gap-1.5">
              {evaluation.contextStatus === 'rag_grounded' && (
                <Badge tone="teal" icon={Database}>
                  RAG Grounded
                </Badge>
              )}
              {evaluation.contextStatus === 'insufficient_context' && (
                <Badge tone="warning" icon={AlertTriangle}>
                  Limited Context
                </Badge>
              )}
              <AiTag>Coach Rubric</AiTag>
            </div>
          }
        />
        <CardBody className="space-y-5">
          {evaluation.contextStatus === 'insufficient_context' && evaluation.contextNote && (
            <div className="flex items-start gap-2.5 rounded-xl border border-warning/35 bg-warning-soft/35 p-3 text-xs leading-relaxed text-fg">
              <AlertTriangle size={15} className="mt-0.5 shrink-0 text-warning" />
              <span>{evaluation.contextNote}</span>
            </div>
          )}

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

            <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {METRICS.map((m) => {
                const val =
                  m.key === 'technicalKnowledge'
                    ? (evaluation.technicalKnowledge ?? evaluation.confidence ?? 0)
                    : m.key === 'completeness'
                      ? (evaluation.completeness ?? evaluation.technicalKnowledge ?? 0)
                      : (evaluation[m.key] ?? 0);
                return (
                  <div key={m.key} className="rounded-xl border border-line bg-surface p-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-muted">
                        {m.label} <span className="text-[10.5px] text-subtle">({m.weight})</span>
                      </span>
                      <span className="font-display text-sm font-semibold tabular-nums text-fg">{val}%</span>
                    </div>
                    <Progress value={val} tone={scoreTone(val)} size="sm" className="mt-2" />
                    <p className="mt-1.5 text-[11px] text-subtle">{m.hint}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Concept Diagnosis: Correct / Incorrect / Missing */}
          {(evaluation.matchedConcepts?.length > 0 ||
            evaluation.incorrectConcepts?.length > 0 ||
            evaluation.missingConcepts?.length > 0) && (
            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-line bg-surface-2/35 p-3">
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-success">
                  <CheckCircle2 size={13} />
                  Demonstrated Concepts
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {evaluation.matchedConcepts?.length ? (
                    evaluation.matchedConcepts.map((kw) => (
                      <Badge key={`m_${kw}`} tone="success">
                        ✓ {kw}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-subtle">None clearly demonstrated.</span>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-line bg-surface-2/35 p-3">
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-danger">
                  <XCircle size={13} />
                  Incorrect Concepts
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {evaluation.incorrectConcepts?.length ? (
                    evaluation.incorrectConcepts.map((kw) => (
                      <Badge key={`err_${kw}`} tone="danger" className="whitespace-normal text-left h-auto py-1">
                        ✕ {kw}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-subtle">No misconceptions detected.</span>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-line bg-surface-2/35 p-3">
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-warning">
                  <CircleAlert size={13} />
                  Missing Concepts
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {evaluation.missingConcepts?.length ? (
                    evaluation.missingConcepts.map((kw) => (
                      <Badge key={`x_${kw}`} tone="warning">
                        + {kw}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-subtle">All expected concepts covered.</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {evaluation.difficultyRecommendation && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface-2/40 px-3.5 py-2.5 text-xs">
              <TrendingUp size={14} className="shrink-0 text-brand" />
              <span className="font-semibold text-fg">
                Adaptive Difficulty:{' '}
                {evaluation.difficultyRecommendation.action === 'increase'
                  ? `Stepping up to ${evaluation.difficultyRecommendation.next_difficulty}`
                  : evaluation.difficultyRecommendation.action === 'decrease'
                    ? `Adjusting to ${evaluation.difficultyRecommendation.next_difficulty}`
                    : `Maintaining ${evaluation.difficultyRecommendation.next_difficulty}`}
              </span>
              <span className="text-muted">— {evaluation.difficultyRecommendation.reason}</span>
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

          {/* Constructive Coaching & Learning Recommendations */}
          {evaluation.constructiveExplanation && (
            <div className="rounded-xl border border-line bg-surface-2/40 p-4">
              <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand">
                <Wrench size={14} />
                Coach Explanation
              </div>
              <p className="text-[13px] leading-relaxed text-fg">{evaluation.constructiveExplanation}</p>
            </div>
          )}

          <div className="rounded-xl border border-line bg-info-soft/30 p-4">
            <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-info">
              <BookOpen size={14} />
              Learning Recommendations
            </div>
            <ul className="space-y-2 text-[13px] leading-relaxed text-fg">
              {learningRecommendations.map((item, idx) => (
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

          {evaluation.followUpQuestion && (
            <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface-2/50 p-3.5 text-sm">
              <MessageCircleQuestion size={16} className="mt-0.5 shrink-0 text-brand" />
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-brand">
                  Recommended follow-up question
                </div>
                <p className="mt-1 text-[13.5px] leading-relaxed text-fg">{evaluation.followUpQuestion}</p>
              </div>
            </div>
          )}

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
