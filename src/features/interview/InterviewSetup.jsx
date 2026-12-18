import {
  AlertCircle,
  BrainCircuit,
  Check,
  Code2,
  Database,
  Flame,
  Gauge,
  Globe,
  Layers,
  MessageSquareHeart,
  Network,
  Play,
  Shuffle,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { AiTag, Badge, Button, Card, CardBody, CardHeader } from '@/components/ui';
import { DIFFICULTY_LEVELS, INTERVIEW_DOMAINS, INTERVIEW_MODES } from './interviewData';
import { cn } from '@/lib/utils';

const MODE_ICONS = {
  technical: Code2,
  hr: MessageSquareHeart,
  mixed: Shuffle,
};

const DOMAIN_ICONS = {
  Python: Terminal,
  Java: Layers,
  'AI/ML': BrainCircuit,
  'Web Development': Globe,
  DSA: Network,
  'System Design': Sparkles,
  'SQL & Databases': Database,
};

const QUESTION_COUNTS = [3, 5, 7];

export function InterviewSetup({
  config,
  onChange,
  onStart,
  starting = false,
  startError = '',
  recentSessionCount = 0,
  onViewHistory,
}) {
  const selectedMode = INTERVIEW_MODES.find((m) => m.id === config.mode) || INTERVIEW_MODES[0];
  const selectedDiff = DIFFICULTY_LEVELS.find((d) => d.id === config.difficulty) || DIFFICULTY_LEVELS[1];
  const estimatedMinutes = config.questionCount * (config.difficulty === 'advanced' ? 4 : 3);

  const patch = (next) => onChange({ ...config, ...next });

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-start animate-fade-up">
      {/* Left Configuration Column */}
      <div className="space-y-6 lg:col-span-8">
        {/* 1. Interview Mode */}
        <Card>
          <CardHeader
            title="1. Choose interview mode"
            description="Select the format that matches your upcoming round"
            icon={Sparkles}
            action={<AiTag>Adaptive</AiTag>}
          />
          <CardBody>
            <div className="grid gap-3 sm:grid-cols-3">
              {INTERVIEW_MODES.map((mode) => {
                const Icon = MODE_ICONS[mode.id] || Code2;
                const active = config.mode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => patch({ mode: mode.id })}
                    aria-pressed={active}
                    className={cn(
                      'group relative flex flex-col items-start rounded-xl border p-4 text-left transition-all',
                      active
                        ? 'border-brand bg-brand-soft/45 ring-1 ring-brand shadow-[var(--shadow-card)]'
                        : 'border-line bg-surface hover:border-line-strong hover:bg-surface-2/50',
                    )}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span
                        className={cn(
                          'grid h-9 w-9 place-items-center rounded-lg border transition-colors',
                          active
                            ? 'border-brand/30 bg-brand text-white'
                            : 'border-line bg-surface-2 text-muted group-hover:text-fg',
                        )}
                      >
                        <Icon size={17} />
                      </span>
                      {active && (
                        <span className="grid h-5 w-5 place-items-center rounded-full bg-brand text-white">
                          <Check size={12} strokeWidth={2.5} />
                        </span>
                      )}
                    </div>
                    <div className="mt-3 font-semibold text-fg">{mode.label}</div>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{mode.shortDesc}</p>
                  </button>
                );
              })}
            </div>
          </CardBody>
        </Card>

        {/* 2. Domain Selection */}
        <Card>
          <CardHeader
            title="2. Select domain"
            description={
              config.mode === 'hr'
                ? 'Pick your primary engineering track so behavioral prompts reflect your background'
                : 'Questions and rubric keywords will be tailored to this domain'
            }
            icon={Layers}
          />
          <CardBody>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {INTERVIEW_DOMAINS.map((dom) => {
                const Icon = DOMAIN_ICONS[dom.id] || Code2;
                const active = config.domain === dom.id;
                return (
                  <button
                    key={dom.id}
                    type="button"
                    onClick={() => patch({ domain: dom.id })}
                    aria-pressed={active}
                    className={cn(
                      'flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all',
                      active
                        ? 'border-brand bg-brand-soft/45 ring-1 ring-brand'
                        : 'border-line bg-surface hover:border-line-strong hover:bg-surface-2/50',
                    )}
                  >
                    <span
                      className={cn(
                        'mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border',
                        active ? 'border-brand/30 bg-brand text-white' : 'border-line bg-surface-2 text-muted',
                      )}
                    >
                      <Icon size={15} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-fg">{dom.label}</span>
                      </div>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-muted">{dom.tagline}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </CardBody>
        </Card>

        {/* 3. Difficulty & Length */}
        <Card>
          <CardHeader
            title="3. Difficulty & session length"
            description="Calibrate question depth and number of prompts"
            icon={Gauge}
          />
          <CardBody className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              {DIFFICULTY_LEVELS.map((diff) => {
                const active = config.difficulty === diff.id;
                return (
                  <button
                    key={diff.id}
                    type="button"
                    onClick={() => patch({ difficulty: diff.id })}
                    aria-pressed={active}
                    className={cn(
                      'flex flex-col items-start rounded-xl border p-3.5 text-left transition-all',
                      active
                        ? 'border-brand bg-brand-soft/45 ring-1 ring-brand'
                        : 'border-line bg-surface hover:border-line-strong hover:bg-surface-2/50',
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-fg">{diff.label}</span>
                      <Badge tone={diff.tone}>{diff.badge}</Badge>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted">{diff.description}</p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface-2/40 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-medium text-fg">Questions in this mock round</div>
                <div className="text-xs text-muted">Instant AI feedback after each answer before moving on.</div>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface p-1">
                {QUESTION_COUNTS.map((count) => {
                  const active = config.questionCount === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => patch({ questionCount: count })}
                      className={cn(
                        'h-8 rounded-md px-3 text-xs font-semibold tabular-nums transition-all',
                        active ? 'bg-brand text-white shadow-[var(--shadow-xs)]' : 'text-muted hover:text-fg',
                      )}
                    >
                      {count} Qs
                    </button>
                  );
                })}
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Right Sticky Summary Column */}
      <div className="space-y-4 lg:sticky lg:top-20 lg:col-span-4">
        <Card>
          <CardHeader title="Session blueprint" description="Ready when you are" icon={Flame} />
          <CardBody className="space-y-4">
            <div className="space-y-2.5 rounded-xl border border-line bg-surface-2/45 p-3.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted">Mode</span>
                <Badge tone="brand">{selectedMode.label}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Domain</span>
                <span className="font-medium text-fg">{config.domain}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Difficulty</span>
                <Badge tone={selectedDiff.tone}>{selectedDiff.label}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Length</span>
                <span className="font-medium tabular-nums text-fg">
                  {config.questionCount} questions · ~{estimatedMinutes}m
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-subtle">Scoring Rubric (0–100)</div>
              <ul className="space-y-1.5 text-xs text-muted">
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                  <span>
                    <strong className="text-fg">Technical Accuracy (40%)</strong> — factual correctness &amp; precision
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-violet" />
                  <span>
                    <strong className="text-fg">Concept Understanding (30%)</strong> — depth, internals &amp; trade-offs
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-info" />
                  <span>
                    <strong className="text-fg">Completeness (20%)</strong> — coverage of expected concepts
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-teal" />
                  <span>
                    <strong className="text-fg">Communication Clarity (10%)</strong> — structure &amp; conciseness
                  </span>
                </li>
              </ul>
            </div>

            {startError && (
              <div className="flex items-start gap-2.5 rounded-xl border border-danger/35 bg-danger-soft/45 p-3 text-xs leading-relaxed text-danger">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>{startError}</span>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <Button
                variant="gradient"
                size="lg"
                icon={Play}
                loading={starting}
                className="w-full"
                onClick={onStart}
              >
                {starting ? 'Preparing Question 1...' : 'Start mock interview'}
              </Button>
              {recentSessionCount > 0 && onViewHistory && (
                <Button variant="secondary" size="sm" className="w-full" onClick={onViewHistory}>
                  View {recentSessionCount} past sessions
                </Button>
              )}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
