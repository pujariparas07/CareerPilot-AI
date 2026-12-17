import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  HelpCircle,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react';
import { Badge, Button, Card, CardBody, CardHeader, Progress, Textarea, useToast } from '@/components/ui';
import { evaluateInterviewAnswer } from './interviewEvaluator';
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

export function InterviewSession({ config, questions, onComplete, onAbort }) {
  const toast = useToast();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [highestVisited, setHighestVisited] = useState(0);
  const [draftAnswer, setDraftAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [paused, setPaused] = useState(false);
  const [results, setResults] = useState(() =>
    questions.map((q) => ({
      questionId: q.id,
      prompt: q.prompt,
      domain: q.domain,
      mode: q.mode,
      difficulty: q.difficulty,
      userAnswer: '',
      timeSpentSeconds: 0,
      skipped: false,
      evaluation: null,
    })),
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

  const currentQuestion = questions[currentIndex];
  const currentResult = results[currentIndex];
  const isLast = currentIndex === questions.length - 1;
  const hasSubmitted = Boolean(currentResult?.evaluation);
  const wordCount = draftAnswer.trim() ? draftAnswer.trim().split(/\s+/).length : 0;
  const answeredCount = results.filter((r) => Boolean(r.evaluation)).length;
  const progressPct = (Math.max(answeredCount, currentIndex + (hasSubmitted ? 1 : 0)) / questions.length) * 100;

  const jumpToQuestion = (targetIdx) => {
    if (targetIdx < 0 || targetIdx >= questions.length || targetIdx === currentIndex) return;
    setCurrentIndex(targetIdx);
    setDraftAnswer(results[targetIdx]?.userAnswer || '');
    setQuestionSeconds(results[targetIdx]?.timeSpentSeconds || 0);
    setShowHint(false);
    setHighestVisited((prev) => Math.max(prev, targetIdx));
  };

  const handleSubmitAnswer = () => {
    if (!draftAnswer.trim()) {
      toast({
        type: 'warning',
        title: 'Write an answer first',
        description: 'Type your response in the answer box before submitting for AI feedback.',
      });
      return;
    }

    const evaluation = evaluateInterviewAnswer(currentQuestion, draftAnswer);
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

    toast({
      type: 'success',
      title: `Answer evaluated (${evaluation.overall}/100)`,
      description: 'Review your accuracy, technical knowledge, and communication feedback below.',
    });

    setTimeout(() => {
      feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);
  };

  const handleNextQuestion = () => {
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
      onComplete(nextResults, totalSeconds);
      return;
    }

    const nextIdx = currentIndex + 1;
    setCurrentIndex(nextIdx);
    setHighestVisited((prev) => Math.max(prev, nextIdx));
    setDraftAnswer(nextResults[nextIdx]?.userAnswer || '');
    setQuestionSeconds(nextResults[nextIdx]?.timeSpentSeconds || 0);
    setShowHint(false);
  };

  const handleInsertStructure = () => {
    const template =
      currentQuestion.mode === 'hr'
        ? 'Situation: \nTask: \nAction: \nResult: '
        : 'Core concept: \nHow it works: \nTrade-off / Edge case: \nExample: ';
    setDraftAnswer((prev) => (prev.trim() ? `${prev.trim()}\n\n${template}` : template));
  };

  const handleFinishEarly = () => {
    const answeredAny = results.some((r) => r.evaluation);
    if (!answeredAny) {
      onAbort();
      return;
    }
    onComplete(results, totalSeconds);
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
                Question {currentIndex + 1} of {questions.length}
              </Badge>
              <Badge tone="neutral">{currentQuestion.domain}</Badge>
              <Badge tone={DIFF_TONE[currentQuestion.difficulty] || 'neutral'}>
                {currentQuestion.difficulty}
              </Badge>
              <Badge tone={currentQuestion.mode === 'hr' ? 'teal' : 'info'}>
                {currentQuestion.mode === 'hr' ? 'HR / Behavioral' : 'Technical'}
              </Badge>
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
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Resume timer' : 'Pause timer'}
              >
                {paused ? 'Resume' : 'Pause'}
              </Button>
              <Button variant="ghost" size="xs" icon={Flag} onClick={handleFinishEarly}>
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
                const canJump = idx <= highestVisited || isAnswered || isSkipped;
                return (
                  <button
                    key={r.questionId}
                    type="button"
                    disabled={!canJump}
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
              {answeredCount}/{questions.length} evaluated
            </span>
          </div>
        </CardBody>
      </Card>

      {/* Single Question Prompt Card */}
      <Card>
        <CardHeader
          title={`Prompt ${currentIndex + 1}`}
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
                <Button size="xs" variant="ghost" onClick={handleInsertStructure}>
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

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                {currentIndex > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={ArrowLeft}
                    onClick={() => jumpToQuestion(currentIndex - 1)}
                  >
                    Previous
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  icon={RotateCcw}
                  disabled={!draftAnswer}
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
                  onClick={handleSubmitAnswer}
                >
                  {hasSubmitted ? 'Re-evaluate Answer' : 'Submit Answer'}
                </Button>

                <Button
                  variant={hasSubmitted ? 'gradient' : 'secondary'}
                  size="md"
                  iconRight={ArrowRight}
                  onClick={handleNextQuestion}
                >
                  {isLast ? 'Finish & View Summary' : hasSubmitted ? 'Next Question' : 'Skip / Next Question'}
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
