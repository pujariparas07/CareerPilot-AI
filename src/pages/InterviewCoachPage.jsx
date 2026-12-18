import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { History, MessagesSquare, Play, Sparkles } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { PageHeader } from '@/components/layout';
import { Badge, Button, Tabs, useToast } from '@/components/ui';
import { INTERVIEW_DOMAINS } from '@/features/interview/interviewData';
import { summarizeSessionEvaluations } from '@/features/interview/interviewEvaluator';
import { InterviewSetup } from '@/features/interview/InterviewSetup';
import { InterviewSession } from '@/features/interview/InterviewSession';
import { InterviewSummary } from '@/features/interview/InterviewSummary';
import { InterviewHistoryView } from '@/features/interview/InterviewHistoryView';
import { interviewApi } from '@/services/interviewApi';
import { interviewService } from '@/services/interviewService';
import { scoreTone } from '@/lib/utils';

function resolveDefaultDomain(user) {
  const target = user?.targetDomain === 'Data Structures' ? 'DSA' : user?.targetDomain;
  if (target && INTERVIEW_DOMAINS.some((d) => d.id === target)) return target;
  return 'Web Development';
}

function formatDiffLabel(diff) {
  if (!diff) return 'Intermediate';
  return diff.charAt(0).toUpperCase() + diff.slice(1);
}

export default function InterviewCoachPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [sessions, setSessions] = useState(() => interviewService.loadSessions());
  const [storageConfigured, setStorageConfigured] = useState(false);
  const [activeBackendSessionId, setActiveBackendSessionId] = useState(null);
  const [config, setConfig] = useState(() => ({
    mode: 'technical',
    domain: resolveDefaultDomain(user),
    difficulty: 'intermediate',
    questionCount: 5,
  }));

  // 'setup' | 'active' | 'summary' | 'history'
  const [stage, setStage] = useState(() =>
    searchParams.get('tab') === 'history' ? 'history' : 'setup',
  );
  const [activeQuestions, setActiveQuestions] = useState([]);
  const [completedSession, setCompletedSession] = useState(null);
  const [previousSessionForSummary, setPreviousSessionForSummary] = useState(null);
  const [isStartingSession, setIsStartingSession] = useState(false);
  const [startError, setStartError] = useState('');

  useEffect(() => {
    let mounted = true;
    interviewService.syncFromBackend(user?.id || null).then((res) => {
      if (!mounted) return;
      setStorageConfigured(Boolean(res.storageConfigured));
      if (Array.isArray(res.sessions)) setSessions(res.sessions);
    });
    return () => {
      mounted = false;
    };
  }, [user?.id]);

  const launchInterview = useCallback(
    async (customConfig = config) => {
      if (isStartingSession) return;
      setIsStartingSession(true);
      setStartError('');

      try {
        const diffLabel = formatDiffLabel(customConfig.difficulty);
        const sessionId = `int_${Date.now()}`;
        const firstQuestion = await interviewApi.generateQuestion({
          domain: customConfig.domain,
          difficulty: diffLabel,
          interviewType: customConfig.mode,
          questionNumber: 1,
          totalQuestions: customConfig.questionCount || 5,
          askedQuestions: [],
        });

        let createdDbSessionId = null;
        try {
          const created = await interviewApi.createStoredSession({
            session_id: sessionId,
            user_id: user?.id || 'anonymous',
            mode: customConfig.mode,
            domain: customConfig.domain,
            starting_difficulty: diffLabel,
            question_limit: customConfig.questionCount || 5,
          });
          if (created?.persisted) {
            createdDbSessionId = created.session?.id || sessionId;
            setStorageConfigured(true);
          }
        } catch {
          createdDbSessionId = null;
        }

        setConfig(customConfig);
        setActiveBackendSessionId(createdDbSessionId || sessionId);
        setActiveQuestions([firstQuestion]);
        setCompletedSession(null);
        setPreviousSessionForSummary(null);
        setStage('active');

        if (searchParams.has('tab')) {
          searchParams.delete('tab');
          setSearchParams(searchParams, { replace: true });
        }
      } catch (err) {
        const message = err?.message || 'Unable to start AI interview session.';
        setStartError(message);
        toast({
          type: 'danger',
          title: 'Could not start interview',
          description: message,
        });
      } finally {
        setIsStartingSession(false);
      }
    },
    [config, isStartingSession, searchParams, setSearchParams, toast, user?.id],
  );

  useEffect(() => {
    const retake = location.state?.retakeConfig;
    if (retake) {
      navigate(location.pathname, { replace: true, state: null });
      launchInterview(retake);
    }
  }, [launchInterview, location.pathname, location.state, navigate]);

  useEffect(() => {
    if (searchParams.get('tab') === 'history' && stage === 'setup') {
      setStage('history');
    }
  }, [searchParams, stage]);

  const stats = interviewService.computeStats(sessions);

  const handleCompleteSession = async (items, durationSeconds) => {
    const scores = summarizeSessionEvaluations(items);
    const answeredItems = items.filter((it) => !it.skipped && it.evaluation);
    const answeredCount = answeredItems.length;
    const modeTitle =
      config.mode === 'hr' ? 'HR & Behavioral' : config.mode === 'mixed' ? 'Mixed' : 'Technical';
    const diffLabel = formatDiffLabel(config.difficulty);
    const lastDiff =
      answeredItems[answeredItems.length - 1]?.evaluation?.difficultyRecommendation?.next_difficulty ||
      diffLabel;

    let aiReport = null;
    if (answeredItems.length > 0) {
      try {
        aiReport = await interviewApi.generateFinalReport({
          domain: config.domain,
          startingDifficulty: diffLabel,
          finalDifficulty: lastDiff,
          evaluations: answeredItems.map((it) => it.evaluation?.raw || it.evaluation),
        });
      } catch {
        // Non-blocking: local score aggregation still builds a complete session summary.
        aiReport = null;
      }
    }

    const sessionId = activeBackendSessionId || `int_${Date.now()}`;
    const title = `${config.domain} · ${diffLabel} ${modeTitle}`;

    let persistedToDb = false;
    try {
      const completedRes = await interviewApi.completeStoredSession(sessionId, {
        user_id: user?.id || 'anonymous',
        title,
        mode: config.mode,
        domain: config.domain,
        starting_difficulty: diffLabel,
        final_difficulty: lastDiff,
        question_limit: config.questionCount || items.length,
        duration_seconds: durationSeconds,
        turns: items.map((it, idx) => ({
          turn_number: idx + 1,
          question_id: it.questionId || `q_${idx + 1}`,
          domain: it.domain || config.domain,
          topic: it.topic || '',
          difficulty: it.difficultyLabel || diffLabel,
          interview_type: it.mode || config.mode,
          is_follow_up: Boolean(it.isFollowUp),
          question_text: it.prompt,
          student_answer: it.userAnswer || '',
          time_spent_seconds: it.timeSpentSeconds || 0,
          skipped: Boolean(it.skipped),
          evaluation: it.evaluation?.raw || null,
        })),
        final_report: aiReport || null,
      });
      persistedToDb = Boolean(completedRes?.persisted);
      if (persistedToDb) setStorageConfigured(true);
    } catch {
      persistedToDb = false;
    }

    const newSession = {
      id: sessionId,
      title,
      mode: config.mode,
      domain: config.domain,
      difficulty: config.difficulty,
      finalDifficulty: lastDiff,
      difficultyProgression:
        aiReport?.difficulty_progression ||
        answeredItems.map((it) => it.difficultyLabel || diffLabel),
      createdAt: new Date().toISOString(),
      durationSeconds,
      questionCount: items.length,
      answeredCount,
      scores,
      items,
      aiReport,
      persistedToDb,
    };

    const prevSession = sessions[0] || null;
    const nextSessions = interviewService.addSession(newSession);
    setSessions(nextSessions);
    setPreviousSessionForSummary(prevSession);
    setCompletedSession(newSession);
    setActiveBackendSessionId(null);
    setStage('summary');
    toast({
      type: 'success',
      title: `Session complete (${scores.overall}/100)`,
      description: persistedToDb
        ? 'Your Gemini AI interview and report were saved to PostgreSQL.'
        : 'Your Gemini AI interview summary has been saved to history.',
    });
  };

  const switchTopTab = (tab) => {
    setStartError('');
    if (tab === 'history') {
      setStage('history');
      setSearchParams({ tab: 'history' }, { replace: true });
    } else {
      setStage('setup');
      if (searchParams.has('tab')) {
        searchParams.delete('tab');
        setSearchParams(searchParams, { replace: true });
      }
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Practice"
        title="AI Interview Coach"
        description="Simulate realistic technical, HR, and mixed interviews powered by Gemini AI with structured scoring on accuracy, concept understanding, and communication."
        actions={
          stage !== 'active' && (
            <>
              <Button to="/interview/history" variant="secondary" icon={History}>
                Full history ({sessions.length})
              </Button>
              {stage !== 'setup' && (
                <Button variant="gradient" icon={Play} onClick={() => switchTopTab('setup')}>
                  New interview
                </Button>
              )}
            </>
          )
        }
      >
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge tone={scoreTone(stats.averageOverall)} icon={Sparkles}>
            Avg Score: {stats.averageOverall}/100
          </Badge>
          <Badge tone="neutral" icon={MessagesSquare}>
            {stats.totalSessions} mock sessions
          </Badge>
        </div>
      </PageHeader>

      {/* Top Mode Switcher (hidden during active Q&A to keep focus) */}
      {stage !== 'active' && (
        <Tabs
          value={stage === 'history' ? 'history' : 'practice'}
          onChange={(v) => switchTopTab(v)}
          items={[
            { value: 'practice', label: stage === 'summary' ? 'Session Summary' : 'Interview Setup', icon: Play },
            { value: 'history', label: 'Performance & History', icon: History, count: sessions.length },
          ]}
        />
      )}

      {stage === 'setup' && (
        <InterviewSetup
          config={config}
          onChange={(next) => {
            setStartError('');
            setConfig(next);
          }}
          onStart={() => launchInterview(config)}
          starting={isStartingSession}
          startError={startError}
          recentSessionCount={sessions.length}
          onViewHistory={() => switchTopTab('history')}
        />
      )}

      {stage === 'active' && (
        <InterviewSession
          config={config}
          questions={activeQuestions}
          backendSessionId={storageConfigured ? activeBackendSessionId : null}
          onComplete={handleCompleteSession}
          onAbort={() => setStage('setup')}
        />
      )}

      {stage === 'summary' && completedSession && (
        <InterviewSummary
          session={completedSession}
          previousSession={previousSessionForSummary}
          onPracticeAgain={() => launchInterview(config)}
          onNewSetup={() => setStage('setup')}
          onViewHistory={() => navigate('/interview/history')}
        />
      )}

      {stage === 'history' && (
        <InterviewHistoryView
          sessions={sessions}
          storageConfigured={storageConfigured}
          onSessionsChange={setSessions}
          onStartNew={() => switchTopTab('setup')}
          onRetakeConfig={(cfg) => launchInterview(cfg)}
        />
      )}
    </div>
  );
}
