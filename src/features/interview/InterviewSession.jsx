import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  HelpCircle,
  Lightbulb,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react';
import { Badge, Button, Card, CardBody, CardHeader, Progress, Textarea, useToast } from '@/components/ui';
import { interviewApi } from '@/services/interviewApi';
import { InterviewFeedbackPanel } from './InterviewFeedbackPanel';
import { cn } from '@/lib/utils';

function formatClock(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const DIFF_TONE = {
  beginner: 'success',
  intermediate: 'warning',
  advanced: 'danger',
};

function createResultSlot(question, fallbackConfig, idx) {
  if (question) {
    return {
      questionId: question.id,
      prompt: question.prompt,
      topic: question.topic || '',
      domain: question.domain,
      mode: question.mode,
      difficulty: question.difficulty,
      difficultyLabel: question.difficultyLabel || 'Intermediate',
      isFollowUp: Boolean(question.isFollowUp),
      userAnswer: '',
      timeSpentSeconds: 0,
      skipped: false,
      evaluation: null,
    };
  }
  return {
    questionId: `pending_${idx + 1}`,
    prompt: '',
    topic: '',
    domain: fallbackConfig.domain,
    mode: fallbackConfig.mode === 'hr' ? 'hr' : 'technical',
    difficulty: fallbackConfig.difficulty,
    difficultyLabel: fallbackConfig.difficulty
      ? fallbackConfig.difficulty.charAt(0).toUpperCase() + fallbackConfig.difficulty.slice(1)
      : 'Intermediate',
    isFollowUp: false,
    userAnswer: '',
    timeSpentSeconds: 0,
    skipped: false,
    evaluation: null,
  };
}

export function InterviewSession({ config, questions, backendSessionId = null, onComplete, onAbort }) {
  const toast = useToast();
  const totalCount = Math.max(config?.questionCount || 1, questions.length);

  const [questionSlots, setQuestionSlots] = useState(() =>
    Array.from({ length: totalCount }, (_, idx) => questions[idx] || null),
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [highestVisited, setHighestVisited] = useState(0);
  const [draftAnswer, setDraftAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [paused, setPaused] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isLoadingNext, setIsLoadingNext] = useState(false);
  const [apiError, setApiError] = useState('');
  const [results, setResults] = useState(() =>
    Array.from({ length: totalCount }, (_, idx) => createResultSlot(questions[idx], config, idx)),
  );
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [questionSeconds, setQuestionSeconds] = useState(0);
  const feedbackRef = useRef(null);

  useEffect(() => {
    if (paused) return undefined;
    const id = setInterval(() => {
      setTotalSeconds((s) => s + 1);
      setQuestionSeconds((q) => q + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [paused]);

  const currentQuestion = questionSlots[currentIndex];
  const currentResult = results[currentIndex];
  const isLast = currentIndex === totalCount - 1;
  const hasSubmitted = Boolean(currentResult?.evaluation);
  const wordCount = draftAnswer.trim() ? draftAnswer.trim().split(/\s+/).length : 0;
  const answeredCount = results.filter((r) => Boolean(r.evaluation)).length;
  const progressPct = (Math.max(answeredCount, currentIndex + (hasSubmitted ? 1 : 0)) / totalCount) * 100;
  const isBusy = isEvaluating || isLoadingNext;

  const jumpToQuestion = (targetIdx) => {
    if (isBusy) return;
    if (targetIdx < 0 || targetIdx >= totalCount || targetIdx === currentIndex || !questionSlots[targetIdx]) {
      return;
    }
    setCurrentIndex(targetIdx);
    setDraftAnswer(results[targetIdx]?.userAnswer || '');
    setQuestionSeconds(results[targetIdx]?.timeSpentSeconds || 0);
    setShowHint(false);
    setApiError('');
    setHighestVisited((prev) => Math.max(prev, targetIdx));
  };

  const handleSubmitAnswer = async () => {
    if (isBusy) return;
    if (!draftAnswer.trim()) {
      toast({
        type: 'warning',
        title: 'Write an answer first',
        description: 'Type your response in the answer box before submitting for AI feedback.',
      });
      return;
    }

    setIsEvaluating(true);
    setApiError('');

    try {
      const previousScores = results
        .slice(0, currentIndex)
        .filter((r) => !r.skipped && r.evaluation)
        .map((r) => r.evaluation.overall);

      const evaluation = await interviewApi.evaluateAnswer({
        questionObj: currentQuestion,
        studentAnswer: draftAnswer.trim(),
        previousScores,
      });
      const spent = Math.max(5, questionSeconds);

      setResults((prev) =>
        prev.map((item, idx) =>
          idx === currentIndex
            ? {
                ...item,
                userAnswer: draftAnswer.trim(),
                timeSpentSeconds: spent,
                skipped: false,
                evaluation,
              }
            : item,
        ),
      );

      if (backendSessionId) {
        interviewApi
          .saveStoredTurn(backendSessionId, {
            turn_number: currentIndex + 1,
            question_id: currentQuestion.id || `q_${currentIndex + 1}`,
            domain: currentQuestion.domain || config.domain,
            topic: currentQuestion.topic || '',
            difficulty: currentQuestion.difficultyLabel || 'Intermediate',
            interview_type: currentQuestion.mode || config.mode,
            is_follow_up: Boolean(currentQuestion.isFollowUp),
            question_text: currentQuestion.prompt,
            student_answer: draftAnswer.trim(),
            time_spent_seconds: spent,
            skipped: false,
            evaluation: evaluation.raw || null,
          })
          .catch(() => {
            // Non-blocking: local session state remains intact if DB is unconfigured/offline.
          });
      }

      toast({
        type: 'success',
        title: `Answer evaluated (${evaluation.overall}/100)`,
        description: 'Review accuracy, concept understanding, completeness, and communication feedback below.',
      });

      setTimeout(() => {
        feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 80);
    } catch (err) {
      const message = err?.message || 'Failed to evaluate your answer with Gemini AI.';
      setApiError(message);
      toast({
        type: 'danger',
        title: 'Evaluation failed',
        description: message,
      });
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleNextQuestion = async () => {
    if (isBusy) return;
    setApiError('');

    let nextResults = results;

    if (!hasSubmitted) {
      const spent = Math.max(2, questionSeconds);
      nextResults = results.map((item, idx) =>
        idx === currentIndex
          ? {
              ...item,
              userAnswer: draftAnswer.trim(),
              timeSpentSeconds: spent,
              skipped: true,
              evaluation: null,
            }
          : item,
      );
      setResults(nextResults);
    }

    if (isLast) {
      onComplete(
        nextResults.filter((r) => Boolean(r.prompt)),
        totalSeconds,
      );
      return;
    }

    const nextIdx = currentIndex + 1;

    // If already generated previously (e.g., user went back), just switch to it.
    if (questionSlots[nextIdx]) {
      setCurrentIndex(nextIdx);
      setHighestVisited((prev) => Math.max(prev, nextIdx));
      setDraftAnswer(nextResults[nextIdx]?.userAnswer || '');
      setQuestionSeconds(nextResults[nextIdx]?.timeSpentSeconds || 0);
      setShowHint(false);
      return;
    }

    setIsLoadingNext(true);
    try {
      const latestEval = nextResults[currentIndex]?.evaluation;
      const adaptiveDifficulty =
        latestEval?.difficultyRecommendation?.next_difficulty ||
        currentQuestion?.difficultyLabel ||
        config.difficulty;

      const askedQuestions = questionSlots.filter(Boolean).map((q) => q.prompt);
      const previousScores = nextResults
        .slice(0, nextIdx)
        .filter((r) => !r.skipped && r.evaluation)
        .map((r) => r.evaluation.overall);

      let followupStreak = 0;
      for (let i = currentIndex; i >= 0; i -= 1) {
        if (questionSlots[i]?.isFollowUp) followupStreak += 1;
        else break;
      }

      const nextQuestion = await interviewApi.generateQuestion({
        domain: config.domain,
        difficulty: adaptiveDifficulty,
        interviewType: config.mode,
        questionNumber: nextIdx + 1,
        totalQuestions: totalCount,
        askedQuestions,
        previousScore: latestEval?.overall ?? null,
        previousScores,
        previousMissingConcepts: latestEval?.missingConcepts ?? [],
        previousQuestion: currentQuestion?.prompt ?? null,
        previousFollowUp: latestEval?.followUpQuestion ?? currentQuestion?.suggestedFollowUp ?? null,
        followupStreak,
      });

      const updatedResults = nextResults.map((item, idx) =>
        idx === nextIdx ? createResultSlot(nextQuestion, config, idx) : item,
      );

      setQuestionSlots((prev) => prev.map((q, idx) => (idx === nextIdx ? nextQuestion : q)));
      setResults(updatedResults);
      setCurrentIndex(nextIdx);
      setHighestVisited((prev) => Math.max(prev, nextIdx));
      setDraftAnswer('');
      setQuestionSeconds(0);
      setShowHint(false);
    } catch (err) {
      const message = err?.message || 'Unable to generate the next interview question.';
      setApiError(message);
      toast({
        type: 'danger',
        title: 'Question generation failed',
        description: message,
      });
    } finally {
      setIsLoadingNext(false);
    }
  };

  const handleInsertStructure = () => {
    const template =
      currentQuestion.mode === 'hr'
        ? 'Situation: \nTask: \nAction: \nResult: '
        : 'Core concept: \nHow it works: \nTrade-off / Edge case: \nExample: ';
    setDraftAnswer((prev) => (prev.trim() ? `${prev.trim()}\n\n${template}` : template));
  };

  const handleFinishEarly = () => {
    if (isBusy) return;
    const answeredAny = results.some((r) => r.evaluation);
    if (!answeredAny) {
      onAbort();
      return;
    }
    onComplete(
      results.filter((r) => Boolean(r.prompt)),
      totalSeconds,
    );
  };

  if (!currentQuestion) return null;

  return (
    <div className="mx-auto max-w-4xl space-y-5 animate-fade-up">
      {/* Top Progress Strip */}
      <Card>
        <CardBody className="space-y-3 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand" size="md">
                Question {currentIndex + 1} of {totalCount}
              </Badge>
              <Badge tone="neutral">{currentQuestion.domain}</Badge>
              <Badge tone={DIFF_TONE[currentQuestion.difficulty] || 'neutral'}>
                {currentQuestion.difficulty}
              </Badge>
              <Badge tone={currentQuestion.mode === 'hr' ? 'teal' : 'info'}>
                {currentQuestion.mode === 'hr' ? 'HR / Behavioral' : 'Technical'}
              </Badge>
              {currentQuestion.isFollowUp && (
                <Badge tone="brand" icon={Sparkles}>
                  Adaptive Follow-up
                </Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs font-medium tabular-nums',
                  paused ? 'border-warning/40 bg-warning-soft/40 text-warning' : 'border-line bg-surface-2 text-fg',
                )}
                title="Total interview elapsed time"
              >
                <Clock size={13} className={paused ? 'text-warning' : 'text-brand'} />
                {formatClock(totalSeconds)}
              </span>
              <span className="hidden rounded-lg border border-line bg-surface-2/50 px-2 py-1 font-mono text-[11px] tabular-nums text-muted sm:inline-flex">
                Q{currentIndex + 1}: {formatClock(questionSeconds)}
              </span>
              <Button
                variant="ghost"
                size="xs"
                icon={paused ? Play : Pause}
                disabled={isBusy}
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Resume timer' : 'Pause timer'}
              >
                {paused ? 'Resume' : 'Pause'}
              </Button>
              <Button variant="ghost" size="xs" icon={Flag} disabled={isBusy} onClick={handleFinishEarly}>
                {answeredAnyOrVisited(results) ? 'Finish early' : 'Exit'}
              </Button>
            </div>
          </div>

          <Progress value={progressPct} tone="brand" size="sm" />

          {/* Stepper Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex flex-wrap items-center gap-1.5" role="navigation" aria-label="Question progress">
              {results.map((r, idx) => {
                const isCurrent = idx === currentIndex;
                const isAnswered = Boolean(r.evaluation);
                const isSkipped = r.skipped && !r.evaluation;
                const canJump = Boolean(questionSlots[idx]) && (idx <= highestVisited || isAnswered || isSkipped);
                return (
                  <button
                    key={r.questionId}
                    type="button"
                    disabled={!canJump || isBusy}
                    onClick={() => jumpToQuestion(idx)}
                    className={cn(
                      'inline-flex h-7 min-w-8 items-center justify-center gap-1 rounded-md border px-2 text-xs font-medium tabular-nums transition-all',
                      isCurrent
                        ? 'border-brand bg-brand text-white shadow-[var(--shadow-xs)]'
                        : isAnswered
                          ? 'border-success/30 bg-success-soft/60 text-success hover:brightness-95'
                          : isSkipped
                            ? 'border-line bg-surface-2 text-muted hover:text-fg'
                            : 'border-line bg-surface text-subtle opacity-60',
                    )}
                  >
                    <span>Q{idx + 1}</span>
                    {isAnswered && !isCurrent && <CheckCircle2 size={11} />}
                  </button>
                );
              })}
            </div>
            <span className="text-xs text-muted tabular-nums">
              {answeredCount}/{totalCount} evaluated
            </span>
          </div>
        </CardBody>
      </Card>

      {/* Single Question Prompt Card */}
      <Card>
        <CardHeader
          title={`Prompt ${currentIndex + 1}${currentQuestion.topic ? ` · ${currentQuestion.topic}` : ''}`}
          description={`Estimated ~${currentQuestion.estimatedMinutes || 3} min · Mode: ${config.mode.toUpperCase()}`}
          icon={Sparkles}
          action={
            <Button
              size="xs"
              variant={showHint ? 'soft' : 'secondary'}
              icon={HelpCircle}
              onClick={() => setShowHint((v) => !v)}
            >
              {showHint ? 'Hide tip' : 'Interviewer tip'}
            </Button>
          }
        />
        <CardBody className="space-y-4">
          <h2 className="font-display text-lg font-semibold leading-snug text-fg sm:text-xl">
            {currentQuestion.prompt}
          </h2>

          {showHint && currentQuestion.hint && (
            <div className="flex items-start gap-2.5 rounded-xl border border-brand/25 bg-brand-soft/35 p-3.5 text-xs leading-relaxed text-fg animate-fade-in">
              <Lightbulb size={15} className="mt-0.5 shrink-0 text-brand" />
              <div>
                <span className="font-semibold">What interviewers look for: </span>
                <span className="text-muted">{currentQuestion.hint}</span>
              </div>
            </div>
          )}

          {/* Answer Input Area */}
          <div className="space-y-2.5 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="interview-answer-input" className="text-[13px] font-medium text-fg">
                Your answer
              </label>
              <div className="flex items-center gap-2">
                <Button size="xs" variant="ghost" disabled={isBusy} onClick={handleInsertStructure}>
                  {currentQuestion.mode === 'hr' ? 'Insert STAR template' : 'Insert answer outline'}
                </Button>
                <span className={cn('text-xs tabular-nums', wordCount >= 40 ? 'text-success' : 'text-subtle')}>
                  {wordCount} {wordCount === 1 ? 'word' : 'words'}
                </span>
              </div>
            </div>

            <Textarea
              id="interview-answer-input"
              value={draftAnswer}
              disabled={isBusy}
              onChange={(e) => setDraftAnswer(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  handleSubmitAnswer();
                }
              }}
              placeholder={
                currentQuestion.mode === 'hr'
                  ? 'Describe the Situation, Task, Action you took, and measurable Result...'
                  : 'Explain the core mechanism, trade-offs, complexity, and a practical example...'
              }
              className="min-h-40 text-[14.5px]"
            />

            {isEvaluating && (
              <div className="flex items-center gap-2.5 rounded-xl border border-brand/25 bg-brand-soft/35 p-3 text-xs text-fg">
                <Loader2 size={15} className="animate-spin text-brand" />
                <span>Gemini AI is evaluating technical accuracy (40%), concept depth (30%), completeness (20%), and clarity (10%)...</span>
              </div>
            )}

            {isLoadingNext && (
              <div className="flex items-center gap-2.5 rounded-xl border border-brand/25 bg-brand-soft/35 p-3 text-xs text-fg">
                <Loader2 size={15} className="animate-spin text-brand" />
                <span>Generating your next adaptive question...</span>
              </div>
            )}

            {apiError && (
              <div className="flex items-start justify-between gap-3 rounded-xl border border-danger/35 bg-danger-soft/45 p-3 text-xs leading-relaxed text-danger">
                <div className="flex items-start gap-2">
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  <span>{apiError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setApiError('')}
                  className="shrink-0 font-semibold underline underline-offset-2"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                {currentIndex > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={ArrowLeft}
                    disabled={isBusy}
                    onClick={() => jumpToQuestion(currentIndex - 1)}
                  >
                    Previous
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  icon={RotateCcw}
                  disabled={!draftAnswer || isBusy}
                  onClick={() => setDraftAnswer('')}
                >
                  Clear
                </Button>
                <span className="hidden text-xs text-subtle sm:inline">Ctrl/⌘ + Enter to submit</span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  variant={hasSubmitted ? 'secondary' : 'gradient'}
                  size="md"
                  icon={hasSubmitted ? CheckCircle2 : Send}
                  loading={isEvaluating}
                  disabled={isLoadingNext}
                  onClick={handleSubmitAnswer}
                >
                  {isEvaluating
                    ? 'Evaluating...'
                    : hasSubmitted
                      ? 'Re-evaluate Answer'
                      : 'Submit Answer'}
                </Button>

                <Button
                  variant={hasSubmitted ? 'gradient' : 'secondary'}
                  size="md"
                  iconRight={ArrowRight}
                  loading={isLoadingNext}
                  disabled={isEvaluating}
                  onClick={handleNextQuestion}
                >
                  {isLoadingNext
                    ? 'Loading Next...'
                    : isLast
                      ? 'Finish & View Summary'
                      : hasSubmitted
                        ? 'Next Question'
                        : 'Skip / Next Question'}
                </Button>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Live AI Feedback Panel after Submitting */}
      {hasSubmitted && (
        <div ref={feedbackRef}>
          <InterviewFeedbackPanel evaluation={currentResult.evaluation} userAnswer={currentResult.userAnswer} />
        </div>
      )}
    </div>
  );
}

function answeredAnyOrVisited(results) {
  return results.some((r) => Boolean(r.evaluation));
}
