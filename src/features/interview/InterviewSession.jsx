import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  HelpCircle,
  Lightbulb,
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
  const [draftAnswer, setDraftAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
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
  const questionStartRef = useRef(0);
  const feedbackRef = useRef(null);

  useEffect(() => {
    const id = setInterval(() => setTotalSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const currentQuestion = questions[currentIndex];
  const currentResult = results[currentIndex];
  const isLast = currentIndex === questions.length - 1;
  const hasSubmitted = Boolean(currentResult?.evaluation);
  const wordCount = draftAnswer.trim() ? draftAnswer.trim().split(/\s+/).length : 0;
  const progressPct = ((currentIndex + (hasSubmitted ? 1 : 0)) / questions.length) * 100;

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
    const spent = Math.max(5, totalSeconds - questionStartRef.current);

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
      description: 'Review your accuracy, communication, and confidence feedback below.',
    });

    setTimeout(() => {
      feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);
  };

  const handleNextQuestion = () => {
    let nextResults = results;

    if (!hasSubmitted) {
      const spent = Math.max(2, totalSeconds - questionStartRef.current);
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
    setDraftAnswer(nextResults[nextIdx]?.userAnswer || '');
    setShowHint(false);
    questionStartRef.current = totalSeconds;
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

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-2.5 py-1 font-mono text-xs font-medium tabular-nums text-fg">
                <Clock size={13} className="text-brand" />
                {formatClock(totalSeconds)}
              </span>
              <Button variant="ghost" size="xs" icon={Flag} onClick={handleFinishEarly}>
                {results.some((r) => r.evaluation) ? 'Finish early' : 'Exit'}
              </Button>
            </div>
          </div>

          <Progress value={progressPct} tone="brand" size="sm" />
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
