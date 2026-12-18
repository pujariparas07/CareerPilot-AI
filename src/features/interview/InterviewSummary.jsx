import { useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  History,
  Layers,
  MessageSquare,
  RotateCcw,
  SlidersHorizontal,
  Target,
  TrendingUp,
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

function DeltaPill({ delta }) {
  if (delta === null || delta === undefined) return null;
  if (delta === 0) return <Badge tone="neutral">0 vs prev</Badge>;
  const positive = delta > 0;
  return (
    <Badge tone={positive ? 'success' : 'danger'} icon={positive ? ArrowUpRight : ArrowDownRight}>
      {positive ? `+${delta}` : delta} vs prev
    </Badge>
  );
}

export function InterviewSummary({ session, previousSession = null, onPracticeAgain, onNewSetup, onViewHistory }) {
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
  const completenessScore = scores.completeness ?? techScore;

  const masteredConcepts = session.aiReport?.concepts_mastered?.length
    ? session.aiReport.concepts_mastered
    : Array.from(
        new Set(answeredItems.flatMap((it) => it.evaluation?.matchedConcepts || [])),
      ).slice(0, 8);

  const reviewConcepts = session.aiReport?.concepts_to_review?.length
    ? session.aiReport.concepts_to_review
    : Array.from(
        new Set(
          answeredItems.flatMap((it) => [
            ...(it.evaluation?.incorrectConcepts || []),
            ...(it.evaluation?.missingConcepts || []),
          ]),
        ),
      ).slice(0, 8);

  const learningRecommendations = session.aiReport?.learning_recommendations?.length
    ? session.aiReport.learning_recommendations
    : Array.from(
        new Set(answeredItems.flatMap((it) => it.evaluation?.learningRecommendations || [])),
      ).slice(0, 6);

  const difficultyProgression =
    session.aiReport?.difficulty_progression ||
    session.difficultyProgression ||
    answeredItems.map((it) => it.difficultyLabel || it.difficulty || difficulty);

  const prevOverallDelta =
    previousSession && previousSession.scores?.overall !== undefined
      ? scores.overall - previousSession.scores.overall
      : null;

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

      {/* Individual Performance Metrics (4 Weighted Dimensions + Overall) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Overall score" value={scores.overall} suffix="/100" icon={Award}>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={scoreTone(scores.overall)}>{scoreLabel(scores.overall)}</Badge>
            <DeltaPill delta={prevOverallDelta} />
          </div>
        </StatCard>
        <StatCard label="Accuracy (40%)" value={scores.accuracy} suffix="%" icon={Target}>
          <div className="w-20">
            <Progress value={scores.accuracy} tone={scoreTone(scores.accuracy)} size="md" />
          </div>
        </StatCard>
        <StatCard label="Concepts (30%)" value={techScore} suffix="%" icon={BrainCircuit}>
          <div className="w-20">
            <Progress value={techScore} tone={scoreTone(techScore)} size="md" />
          </div>
        </StatCard>
        <StatCard label="Completeness (20%)" value={completenessScore} suffix="%" icon={Layers}>
          <div className="w-20">
            <Progress value={completenessScore} tone={scoreTone(completenessScore)} size="md" />
          </div>
        </StatCard>
        <StatCard label="Clarity (10%)" value={scores.communication} suffix="%" icon={MessageSquare}>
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
              <TrendingUp size={17} />
            </span>
            <div>
              <div className="text-xs text-muted">Difficulty progression</div>
              <div className="text-sm font-semibold text-fg">
                {difficultyProgression.length ? difficultyProgression.join(' → ') : difficulty}
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Previous Session Comparison */}
      {previousSession && (
        <Card>
          <CardHeader
            title="Previous interview comparison"
            description={`Compared against ${previousSession.title} (${previousSession.scores?.overall ?? 0}/100)`}
            icon={TrendingUp}
            action={<DeltaPill delta={prevOverallDelta} />}
          />
          <CardBody className="grid gap-3 sm:grid-cols-4">
            {[
              { label: 'Accuracy', cur: scores.accuracy, prev: previousSession.scores?.accuracy ?? 0 },
              {
                label: 'Concept Understanding',
                cur: techScore,
                prev: previousSession.scores?.technicalKnowledge ?? previousSession.scores?.confidence ?? 0,
              },
              {
                label: 'Completeness',
                cur: completenessScore,
                prev: previousSession.scores?.completeness ?? previousSession.scores?.technicalKnowledge ?? 0,
              },
              { label: 'Communication', cur: scores.communication, prev: previousSession.scores?.communication ?? 0 },
            ].map((m) => {
              const d = m.cur - m.prev;
              return (
                <div key={m.label} className="rounded-xl border border-line bg-surface-2/40 p-3 text-xs">
                  <div className="text-muted">{m.label}</div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="font-display text-base font-semibold tabular-nums text-fg">{m.cur}%</span>
                    <span className={cn('font-semibold tabular-nums', d >= 0 ? 'text-success' : 'text-danger')}>
                      {d >= 0 ? `+${d}%` : `${d}%`}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-subtle">Previous: {m.prev}%</div>
                </div>
              );
            })}
          </CardBody>
        </Card>
      )}

      {/* Final AI Performance Report & Recommendations */}
      <Card>
        <CardHeader
          title="Final Interview Performance Report"
          description={
            session.aiReport?.summary_feedback ||
            'Synthesized concept mastery, areas to review, and targeted learning recommendations.'
          }
          icon={BrainCircuit}
          action={
            session.aiReport?.readiness_level ? (
              <Badge tone="brand">{session.aiReport.readiness_level}</Badge>
            ) : null
          }
        />
        <CardBody className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 rounded-xl border border-line bg-surface-2/40 p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-success">Strongest concepts</div>
            <div className="flex flex-wrap gap-1.5">
              {masteredConcepts.length ? (
                masteredConcepts.map((c, idx) => (
                  <Badge key={idx} tone="success">
                    ✓ {c}
                  </Badge>
                ))
              ) : (
                <span className="text-xs text-muted">Complete more questions to identify mastered concepts.</span>
              )}
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-line bg-surface-2/40 p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-warning">Weakest concepts to review</div>
            <div className="flex flex-wrap gap-1.5">
              {reviewConcepts.length ? (
                reviewConcepts.map((c, idx) => (
                  <Badge key={idx} tone="warning">
                    {c}
                  </Badge>
                ))
              ) : (
                <span className="text-xs text-muted">Strong coverage across tested concepts.</span>
              )}
            </div>
          </div>

          {learningRecommendations.length > 0 && (
            <div className="space-y-2 rounded-xl border border-line bg-info-soft/25 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-info">
                <BookOpen size={13} />
                Learning recommendations
              </div>
              <ul className="space-y-1.5 text-xs leading-relaxed text-fg">
                {learningRecommendations.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-info" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {session.aiReport?.study_action_plan?.length > 0 && (
            <div className="space-y-2 rounded-xl border border-line bg-surface-2/40 p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-fg">Study action plan</div>
              <ul className="space-y-1.5 text-xs leading-relaxed text-muted">
                {session.aiReport.study_action_plan.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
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
