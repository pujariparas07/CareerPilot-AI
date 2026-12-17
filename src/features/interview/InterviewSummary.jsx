import { useState } from 'react';
import {
  Award,
  BrainCircuit,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  History,
  MessageSquare,
  RotateCcw,
  SlidersHorizontal,
  Target,
} from 'lucide-react';
import { Badge, Button, Card, CardBody, CardHeader, Progress, StatCard } from '@/components/ui';
import { ScoreRing } from '@/components/charts';
import { InterviewFeedbackPanel } from './InterviewFeedbackPanel';
import { cn, scoreLabel, scoreTone } from '@/lib/utils';

function formatDuration(seconds = 0) {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
}

export function InterviewSummary({ session, onPracticeAgain, onNewSetup, onViewHistory }) {
  const [expandedId, setExpandedId] = useState(session?.items?.find((i) => !i.skipped)?.questionId || null);

  if (!session) return null;

  const { scores, items = [], durationSeconds, mode, domain, difficulty } = session;
  const answeredItems = items.filter((it) => !it.skipped && it.evaluation);
  const skippedCount = Math.max(0, items.length - answeredItems.length);
  const completionPct = items.length ? Math.round((answeredItems.length / items.length) * 100) : 0;
  const avgQuestionSeconds = answeredItems.length
    ? Math.round(
        answeredItems.reduce((sum, it) => sum + (it.timeSpentSeconds || 0), 0) / answeredItems.length,
      )
    : 0;
  const techScore = scores.technicalKnowledge ?? scores.confidence ?? 0;

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Overall Performance Hero Card */}
      <Card>
        <CardBody className="flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <ScoreRing value={scores.overall} size={116} stroke={10} label="Overall" />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={scoreTone(scores.overall)} size="md" dot>
                  {scoreLabel(scores.overall)} Performance
                </Badge>
                <Badge tone="brand">{mode === 'hr' ? 'HR & Behavioral' : mode === 'mixed' ? 'Mixed' : 'Technical'}</Badge>
                <Badge tone="neutral">{domain}</Badge>
                <Badge tone="neutral">{difficulty}</Badge>
              </div>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-fg">
                Interview Completion Summary
              </h2>
              <p className="max-w-xl text-sm text-muted">
                You completed <strong className="text-fg">{answeredItems.length}</strong> of{' '}
                <strong className="text-fg">{items.length}</strong> questions ({completionPct}% completion) in{' '}
                <strong className="text-fg">{formatDuration(durationSeconds)}</strong>
                {avgQuestionSeconds > 0 && (
                  <>
                    {' '}
                    · avg <strong className="text-fg">{formatDuration(avgQuestionSeconds)}</strong>/question
                  </>
                )}
                . Saved to your interview history.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 md:flex-col md:items-stretch">
            <Button variant="gradient" icon={RotateCcw} onClick={onPracticeAgain}>
              Practice again
            </Button>
            <Button variant="secondary" icon={SlidersHorizontal} onClick={onNewSetup}>
              New setup
            </Button>
            <Button variant="soft" icon={History} onClick={onViewHistory}>
              Interview history
            </Button>
          </div>
        </CardBody>
      </Card>

      {/* Individual Performance Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Overall interview score" value={scores.overall} suffix="/100" icon={Award}>
          <Badge tone={scoreTone(scores.overall)}>{scoreLabel(scores.overall)}</Badge>
        </StatCard>
        <StatCard label="Accuracy" value={scores.accuracy} suffix="%" icon={Target}>
          <div className="w-20">
            <Progress value={scores.accuracy} tone={scoreTone(scores.accuracy)} size="md" />
          </div>
        </StatCard>
        <StatCard label="Technical knowledge" value={techScore} suffix="%" icon={BrainCircuit}>
          <div className="w-20">
            <Progress value={techScore} tone={scoreTone(techScore)} size="md" />
          </div>
        </StatCard>
        <StatCard label="Communication" value={scores.communication} suffix="%" icon={MessageSquare}>
          <div className="w-20">
            <Progress value={scores.communication} tone={scoreTone(scores.communication)} size="md" />
          </div>
        </StatCard>
      </div>

      {/* Completion Telemetry Strip */}
      <Card>
        <CardBody className="grid gap-4 py-4 sm:grid-cols-3">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-surface-2 text-success">
              <CheckCircle2 size={17} />
            </span>
            <div>
              <div className="text-xs text-muted">Questions answered</div>
              <div className="text-sm font-semibold tabular-nums text-fg">
                {answeredItems.length} of {items.length} ({skippedCount} skipped)
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-surface-2 text-brand">
              <Clock size={17} />
            </span>
            <div>
              <div className="text-xs text-muted">Total duration</div>
              <div className="text-sm font-semibold tabular-nums text-fg">{formatDuration(durationSeconds)}</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-surface-2 text-teal">
              <Award size={17} />
            </span>
            <div>
              <div className="text-xs text-muted">Strongest area</div>
              <div className="text-sm font-semibold text-fg">
                {scores.accuracy >= techScore && scores.accuracy >= scores.communication
                  ? 'Accuracy'
                  : techScore >= scores.communication
                    ? 'Technical Knowledge'
                    : 'Communication'}
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Question-by-Question Review */}
      <Card>
        <CardHeader
          title="Question-by-question breakdown"
          description="Expand any question to review your response, evaluation metrics, suggestions, and ideal sample answer"
        />
        <CardBody className="space-y-3">
          {items.map((item, idx) => {
            const isOpen = expandedId === item.questionId;
            return (
              <div key={item.questionId} className="overflow-hidden rounded-xl border border-line bg-surface">
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : item.questionId)}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-surface-2/50"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-subtle">Q{idx + 1}</span>
                      <Badge tone="neutral">{item.domain}</Badge>
                      {item.skipped ? (
                        <Badge tone="outline">Skipped</Badge>
                      ) : (
                        <Badge tone={scoreTone(item.evaluation?.overall || 0)}>
                          {item.evaluation?.overall || 0}/100
                        </Badge>
                      )}
                    </div>
                    <p className="truncate text-sm font-medium text-fg">{item.prompt}</p>
                  </div>

                  <span className={cn('shrink-0 text-subtle transition-transform', isOpen && 'text-fg')}>
                    {isOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                  </span>
                </button>

                {isOpen && (
                  <div className="space-y-4 border-t border-line bg-surface-2/25 p-4">
                    <p className="text-sm font-medium text-fg">{item.prompt}</p>

                    {item.skipped ? (
                      <div className="rounded-lg border border-line bg-surface p-3 text-xs text-muted">
                        This question was skipped during the mock session.
                      </div>
                    ) : (
                      <>
                        <div className="rounded-xl border border-line bg-surface p-3.5">
                          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-subtle">
                            Your submitted answer
                          </div>
                          <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">
                            {item.userAnswer || 'No answer recorded.'}
                          </p>
                        </div>
                        <InterviewFeedbackPanel
                          evaluation={item.evaluation}
                          userAnswer={item.userAnswer}
                          compact
                        />
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </CardBody>
      </Card>
    </div>
  );
}
