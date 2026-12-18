import { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  CircleAlert,
  Clock,
  Database,
  Eye,
  History,
  MessagesSquare,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Input,
  Modal,
  Progress,
  Select,
  StatCard,
  Tabs,
  useToast,
} from '@/components/ui';
import { ScoreRing, TrendChart } from '@/components/charts';
import { interviewApi } from '@/services/interviewApi';
import { interviewService } from '@/services/interviewService';
import { InterviewFeedbackPanel } from './InterviewFeedbackPanel';
import { formatDate, scoreLabel, scoreTone, timeAgo } from '@/lib/utils';

const MODE_LABELS = {
  technical: 'Technical',
  hr: 'HR & Behavioral',
  mixed: 'Mixed',
};

function formatMins(seconds = 0) {
  return `${Math.max(1, Math.round(seconds / 60))}m`;
}

export function InterviewHistoryView({
  sessions,
  storageConfigured = false,
  onSessionsChange,
  onStartNew,
  onRetakeConfig,
}) {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [selectedSession, setSelectedSession] = useState(null);

  const stats = useMemo(() => interviewService.computeStats(sessions), [sessions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sessions.filter((s) => {
      if (modeFilter !== 'all' && s.mode !== modeFilter) return false;
      if (difficultyFilter !== 'all' && s.difficulty !== difficultyFilter) return false;
      if (q) {
        const hay = `${s.title} ${s.domain} ${s.mode} ${s.difficulty}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sessions, modeFilter, difficultyFilter, search]);

  const handleDelete = (sessionId, e) => {
    e?.stopPropagation();
    const updated = interviewService.deleteSession(sessionId);
    onSessionsChange(updated);
    if (storageConfigured) {
      interviewApi.deleteStoredSession(sessionId).catch(() => {});
    }
    if (selectedSession?.id === sessionId) setSelectedSession(null);
    toast({ title: 'Mock session deleted' });
  };

  const handleRetake = (session) => {
    setSelectedSession(null);
    onRetakeConfig?.({
      mode: session.mode,
      domain: session.domain,
      difficulty: session.difficulty,
      questionCount: Math.max(3, session.questionCount || 3),
    });
  };

  const individualMetrics = [
    { label: 'Accuracy (40%)', value: stats.averageAccuracy, hint: 'Factual correctness' },
    { label: 'Concepts (30%)', value: stats.averageTechnicalKnowledge, hint: 'Depth & trade-offs' },
    { label: 'Completeness (20%)', value: stats.averageCompleteness, hint: 'Key concept coverage' },
    { label: 'Clarity (10%)', value: stats.averageCommunication, hint: 'Structure & conciseness' },
  ];

  return (
    <div className="space-y-6 animate-fade-up">
      {/* KPI Overview */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Overall interview score"
          value={stats.averageOverall}
          suffix="/100"
          icon={TrendingUp}
        >
          <Badge tone={scoreTone(stats.averageOverall)}>{scoreLabel(stats.averageOverall)}</Badge>
        </StatCard>
        <StatCard
          label="Personal best"
          value={stats.bestScore}
          suffix="/100"
          icon={Award}
        >
          <Badge tone={scoreTone(stats.bestScore)}>Top round</Badge>
        </StatCard>
        <StatCard
          label="Completed interviews"
          value={stats.totalSessions}
          icon={History}
          deltaLabel={`${stats.completionRate}% completion`}
        />
        <StatCard
          label="Questions answered"
          value={stats.totalQuestionsAnswered}
          icon={MessagesSquare}
        >
          <Button size="xs" variant="soft" icon={Play} onClick={onStartNew}>
            New
          </Button>
        </StatCard>
      </div>

      {/* Individual Performance Metrics + Score Progression + Mode Breakdown */}
      {sessions.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader
              title="Score progression"
              description="Overall, accuracy, technical knowledge, and communication across recent interviews"
              icon={TrendingUp}
            />
            <CardBody className="space-y-5">
              {stats.trendData.length >= 2 ? (
                <TrendChart
                  data={stats.trendData}
                  height={210}
                  suffix="%"
                  series={[
                    { key: 'overall', name: 'Overall', color: 'var(--brand)' },
                    { key: 'accuracy', name: 'Accuracy', color: 'var(--teal)' },
                    { key: 'technicalKnowledge', name: 'Concepts', color: 'var(--violet)' },
                    { key: 'completeness', name: 'Completeness', color: 'var(--warning)' },
                    { key: 'communication', name: 'Clarity', color: 'var(--info)' },
                  ]}
                />
              ) : (
                <div className="flex h-[210px] items-center justify-center rounded-xl border border-dashed border-line text-xs text-muted">
                  Complete at least 2 sessions to view your score progression chart.
                </div>
              )}

              {/* Individual Metric Bars */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {individualMetrics.map((m) => (
                  <div key={m.label} className="rounded-xl border border-line bg-surface-2/40 p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-muted">{m.label}</span>
                      <span className="font-display text-sm font-semibold tabular-nums text-fg">{m.value}%</span>
                    </div>
                    <Progress value={m.value} tone={scoreTone(m.value)} size="sm" className="mt-2" />
                    <p className="mt-1.5 text-[11px] text-subtle">{m.hint}</p>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Completion & mode breakdown"
              description="Performance across interview types and domains"
              icon={BarChart3}
            />
            <CardBody className="space-y-4">
              {stats.byMode.map((item) => (
                <div key={item.mode} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-fg">
                      {item.label}{' '}
                      <span className="font-normal text-subtle">({item.count})</span>
                    </span>
                    <span className="font-semibold tabular-nums text-fg">
                      {item.count ? `${item.score}%` : '—'}
                    </span>
                  </div>
                  <Progress
                    value={item.count ? item.score : 0}
                    tone={item.count ? scoreTone(item.score) : 'brand'}
                    size="sm"
                  />
                </div>
              ))}

              <div className="rounded-xl border border-line bg-surface-2/40 p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between text-muted">
                  <span>Completion summary</span>
                  <span className="font-semibold tabular-nums text-fg">
                    {stats.totalQuestionsAnswered}/{stats.totalQuestions} Qs ({stats.completionRate}%)
                  </span>
                </div>
                <div className="flex items-center justify-between text-muted">
                  <span>Practice time logged</span>
                  <span className="font-semibold tabular-nums text-fg">{formatMins(stats.totalDurationSeconds)}</span>
                </div>
              </div>

              {stats.byDomain.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-subtle">
                    <span className="flex items-center gap-1.5">
                      <Sparkles size={12} />
                      Domain-wise performance
                    </span>
                    <Badge tone={storageConfigured ? 'teal' : 'neutral'} icon={Database}>
                      {storageConfigured ? 'PostgreSQL' : 'Local'}
                    </Badge>
                  </div>
                  <div className="space-y-2 pt-1">
                    {stats.byDomain.map((d) => (
                      <div key={d.domain} className="rounded-lg border border-line bg-surface-2/35 p-2.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-fg">
                            {d.domain}{' '}
                            <span className="font-normal text-subtle">
                              ({d.count} {d.count === 1 ? 'session' : 'sessions'} · {d.questionsCount} Qs)
                            </span>
                          </span>
                          <Badge tone={scoreTone(d.score)}>{d.score}/100</Badge>
                        </div>
                        <Progress value={d.score} tone={scoreTone(d.score)} size="sm" className="mt-1.5" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {/* Concept Analytics, Improvement Suggestions & Previous Interview Comparisons */}
      {sessions.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Strongest & Weakest Concepts */}
          <Card>
            <CardHeader
              title="Concept Mastery"
              description="Strongest vs weakest concepts across evaluated answers"
              icon={Sparkles}
            />
            <CardBody className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-success">
                  <CheckCircle2 size={12} />
                  Strongest concepts
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {stats.strongestConcepts.length ? (
                    stats.strongestConcepts.map((c) => (
                      <Badge key={c.concept} tone="success">
                        {c.concept} · {c.count}x
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-muted">Complete evaluated sessions to see mastered concepts.</span>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-warning">
                  <CircleAlert size={12} />
                  Weakest concepts
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {stats.weakestConcepts.length ? (
                    stats.weakestConcepts.map((c) => (
                      <Badge key={c.concept} tone={c.incorrectCount > 0 ? 'danger' : 'warning'}>
                        {c.concept}
                        {c.incorrectCount > 0 ? ` (${c.incorrectCount} err)` : ` (${c.missingCount} missed)`}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-muted">No recurring concept gaps detected.</span>
                  )}
                </div>
              </div>
            </CardBody>
          </Card>

          {/* Improvement Suggestions */}
          <Card>
            <CardHeader
              title="Improvement Suggestions"
              description="Prioritized study recommendations from your performance history"
              icon={BookOpen}
            />
            <CardBody>
              {stats.improvementSuggestions.length ? (
                <ul className="space-y-2.5 text-xs leading-relaxed text-fg">
                  {stats.improvementSuggestions.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-2 rounded-lg border border-line bg-surface-2/35 p-2.5">
                      <ArrowUpRight size={14} className="mt-0.5 shrink-0 text-brand" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted">
                  Submit answers in mock interviews to receive personalized improvement suggestions.
                </p>
              )}
            </CardBody>
          </Card>

          {/* Previous Interview Comparisons */}
          <Card>
            <CardHeader
              title="Previous Interview Comparisons"
              description="Session-to-session and domain-level score progression"
              icon={TrendingUp}
            />
            <CardBody className="space-y-2.5">
              {stats.previousComparisons.slice(0, 5).map((comp) => (
                <div
                  key={comp.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface-2/35 p-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-fg">{comp.domain}</div>
                    <div className="text-[11px] text-subtle">
                      {timeAgo(comp.createdAt)} · {comp.difficulty}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Badge tone={scoreTone(comp.overall)}>{comp.overall}/100</Badge>
                    {comp.deltaFromPrevious !== null && (
                      <Badge
                        tone={comp.deltaFromPrevious >= 0 ? 'success' : 'danger'}
                        icon={comp.deltaFromPrevious >= 0 ? ArrowUpRight : ArrowDownRight}
                        title="Change vs immediately previous session"
                      >
                        {comp.deltaFromPrevious >= 0 ? `+${comp.deltaFromPrevious}` : comp.deltaFromPrevious}
                      </Badge>
                    )}
                    {comp.domainDeltaFromPrevious !== null && comp.domainDeltaFromPrevious !== comp.deltaFromPrevious && (
                      <Badge tone="neutral" title={`Change vs previous ${comp.domain} session`}>
                        {comp.domainDeltaFromPrevious >= 0
                          ? `+${comp.domainDeltaFromPrevious} dom`
                          : `${comp.domainDeltaFromPrevious} dom`}
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      )}

      {/* Filter Bar + Session List */}
      <Card>
        <CardHeader
          title="Previous interview history"
          description="Click any session to review answers, evaluation scores, suggestions, and ideal sample responses"
          icon={History}
        />
        <CardBody className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <Tabs
              variant="pill"
              value={modeFilter}
              onChange={setModeFilter}
              items={[
                { value: 'all', label: 'All', count: sessions.length },
                { value: 'technical', label: 'Technical', count: sessions.filter((s) => s.mode === 'technical').length },
                { value: 'hr', label: 'HR', count: sessions.filter((s) => s.mode === 'hr').length },
                { value: 'mixed', label: 'Mixed', count: sessions.filter((s) => s.mode === 'mixed').length },
              ]}
            />

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="w-full sm:w-56">
                <Input
                  icon={Search}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search domain or title..."
                  className="h-9"
                />
              </div>
              <div className="w-full sm:w-40">
                <Select
                  value={difficultyFilter}
                  onChange={(e) => setDifficultyFilter(e.target.value)}
                  className="h-9 text-xs"
                  aria-label="Filter by difficulty"
                >
                  <option value="all">All difficulties</option>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </Select>
              </div>
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={History}
              title={sessions.length === 0 ? 'No mock interviews yet' : 'No matching sessions'}
              description={
                sessions.length === 0
                  ? 'Complete your first AI mock interview to track your accuracy, technical knowledge, and communication.'
                  : 'Try clearing your search or switching the mode/difficulty filters.'
              }
              action={
                <Button variant="gradient" icon={Play} onClick={onStartNew}>
                  Start mock interview
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-line rounded-xl border border-line">
              {filtered.map((session) => (
                <div
                  key={session.id}
                  onClick={() => setSelectedSession(session)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedSession(session);
                    }
                  }}
                  className="flex flex-col gap-4 p-4 transition-colors hover:bg-surface-2/45 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-fg">{session.title}</span>
                      <Badge tone="brand">{MODE_LABELS[session.mode] || session.mode}</Badge>
                      <Badge tone="neutral">{session.domain}</Badge>
                      <Badge tone="outline">{session.difficulty}</Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Calendar size={12} />
                        {timeAgo(session.createdAt)} ({formatDate(session.createdAt)})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={12} />
                        {formatMins(session.durationSeconds)} · {session.answeredCount}/{session.questionCount} answered
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
                    <div className="flex items-center gap-3 text-xs tabular-nums">
                      <div className="text-center">
                        <div className="text-[10.5px] text-subtle">Acc</div>
                        <div className="font-semibold text-fg">{session.scores?.accuracy ?? 0}%</div>
                      </div>
                      <div className="text-center">
                        <div className="text-[10.5px] text-subtle">Con</div>
                        <div className="font-semibold text-fg">
                          {session.scores?.technicalKnowledge ?? session.scores?.confidence ?? 0}%
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-[10.5px] text-subtle">Comp</div>
                        <div className="font-semibold text-fg">
                          {session.scores?.completeness ?? session.scores?.technicalKnowledge ?? 0}%
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-[10.5px] text-subtle">Comm</div>
                        <div className="font-semibold text-fg">{session.scores?.communication ?? 0}%</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge tone={scoreTone(session.scores?.overall || 0)} size="md" dot>
                        {session.scores?.overall || 0}/100
                      </Badge>
                      <Button
                        size="xs"
                        variant="secondary"
                        icon={Eye}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedSession(session);
                        }}
                      >
                        Review
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`Delete ${session.title}`}
                        onClick={(e) => handleDelete(session.id, e)}
                      >
                        <Trash2 size={15} className="text-subtle hover:text-danger" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      {/* Session Detail Modal */}
      <Modal
        open={Boolean(selectedSession)}
        onClose={() => setSelectedSession(null)}
        title={selectedSession?.title || 'Session details'}
        description={
          selectedSession
            ? `${MODE_LABELS[selectedSession.mode] || selectedSession.mode} · ${selectedSession.domain} · ${selectedSession.difficulty} · ${formatDate(selectedSession.createdAt)}`
            : ''
        }
        size="xl"
        footer={
          selectedSession && (
            <>
              <Button variant="danger-soft" icon={Trash2} onClick={() => handleDelete(selectedSession.id)}>
                Delete
              </Button>
              <Button variant="secondary" onClick={() => setSelectedSession(null)}>
                Close
              </Button>
              {onRetakeConfig && (
                <Button variant="gradient" icon={RotateCcw} onClick={() => handleRetake(selectedSession)}>
                  Retake this setup
                </Button>
              )}
            </>
          )
        }
      >
        {selectedSession && (
          <div className="space-y-5">
            <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface-2/40 p-4 sm:flex-row sm:items-center">
              <ScoreRing value={selectedSession.scores?.overall || 0} size={88} stroke={8} label="Overall" />
              <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Accuracy (40%)', value: selectedSession.scores?.accuracy || 0 },
                  {
                    label: 'Concepts (30%)',
                    value: selectedSession.scores?.technicalKnowledge ?? selectedSession.scores?.confidence ?? 0,
                  },
                  {
                    label: 'Completeness (20%)',
                    value: selectedSession.scores?.completeness ?? selectedSession.scores?.technicalKnowledge ?? 0,
                  },
                  { label: 'Clarity (10%)', value: selectedSession.scores?.communication || 0 },
                ].map((m) => (
                  <div key={m.label} className="rounded-lg border border-line bg-surface p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted">{m.label}</span>
                      <span className="font-semibold tabular-nums text-fg">{m.value}%</span>
                    </div>
                    <Progress value={m.value} tone={scoreTone(m.value)} size="sm" className="mt-2" />
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {selectedSession.items?.map((item, idx) => (
                <div key={item.questionId || idx} className="space-y-3 rounded-xl border border-line p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge tone="brand">Q{idx + 1}</Badge>
                      <Badge tone="neutral">{item.domain}</Badge>
                    </div>
                    {item.skipped ? (
                      <Badge tone="outline">Skipped</Badge>
                    ) : (
                      <Badge tone={scoreTone(item.evaluation?.overall || 0)}>
                        {item.evaluation?.overall || 0}/100
                      </Badge>
                    )}
                  </div>

                  <p className="text-sm font-semibold text-fg">{item.prompt}</p>

                  {item.skipped ? (
                    <p className="text-xs text-muted">Skipped during session.</p>
                  ) : (
                    <>
                      <div className="rounded-lg border border-line bg-surface-2/40 p-3 text-xs leading-relaxed text-muted">
                        <span className="mb-1 block font-semibold uppercase tracking-wider text-subtle">
                          Your answer
                        </span>
                        {item.userAnswer}
                      </div>
                      <InterviewFeedbackPanel
                        evaluation={item.evaluation}
                        userAnswer={item.userAnswer}
                        compact
                      />
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
