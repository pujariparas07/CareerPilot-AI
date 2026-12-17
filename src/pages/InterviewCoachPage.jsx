import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { History, MessagesSquare, Play, Sparkles } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { PageHeader } from '@/components/layout';
import { Badge, Button, Tabs, useToast } from '@/components/ui';
import { INTERVIEW_DOMAINS, selectInterviewQuestions } from '@/features/interview/interviewData';
import { summarizeSessionEvaluations } from '@/features/interview/interviewEvaluator';
import { InterviewSetup } from '@/features/interview/InterviewSetup';
import { InterviewSession } from '@/features/interview/InterviewSession';
import { InterviewSummary } from '@/features/interview/InterviewSummary';
import { InterviewHistoryView } from '@/features/interview/InterviewHistoryView';
import { interviewService } from '@/services/interviewService';
import { scoreTone } from '@/lib/utils';

function resolveDefaultDomain(user) {
  const target = user?.targetDomain === 'Data Structures' ? 'DSA' : user?.targetDomain;
  if (target && INTERVIEW_DOMAINS.some((d) => d.id === target)) return target;
  return 'Web Development';
}

export default function InterviewCoachPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [sessions, setSessions] = useState(() => interviewService.loadSessions());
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

  useEffect(() => {
    const retake = location.state?.retakeConfig;
    if (retake) {
      const picked = selectInterviewQuestions({
        mode: retake.mode,
        domain: retake.domain,
        difficulty: retake.difficulty,
        count: retake.questionCount || 5,
      });
      setConfig(retake);
      setActiveQuestions(picked);
      setCompletedSession(null);
      setStage('active');
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  useEffect(() => {
    if (searchParams.get('tab') === 'history' && stage === 'setup') {
      setStage('history');
    }
  }, [searchParams, stage]);

  const stats = interviewService.computeStats(sessions);

  const launchInterview = (customConfig = config) => {
    const picked = selectInterviewQuestions({
      mode: customConfig.mode,
      domain: customConfig.domain,
      difficulty: customConfig.difficulty,
      count: customConfig.questionCount,
    });
    setConfig(customConfig);
    setActiveQuestions(picked);
    setCompletedSession(null);
    setStage('active');
    if (searchParams.has('tab')) {
      searchParams.delete('tab');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const handleCompleteSession = (items, durationSeconds) => {
    const scores = summarizeSessionEvaluations(items);
    const answeredCount = items.filter((it) => !it.skipped && it.evaluation).length;
    const modeTitle =
      config.mode === 'hr' ? 'HR & Behavioral' : config.mode === 'mixed' ? 'Mixed' : 'Technical';
    const diffLabel = config.difficulty.charAt(0).toUpperCase() + config.difficulty.slice(1);

    const newSession = {
      id: `int_${Date.now()}`,
      title: `${config.domain} · ${diffLabel} ${modeTitle}`,
      mode: config.mode,
      domain: config.domain,
      difficulty: config.difficulty,
      createdAt: new Date().toISOString(),
      durationSeconds,
      questionCount: items.length,
      answeredCount,
      scores,
      items,
    };

    const nextSessions = interviewService.addSession(newSession);
    setSessions(nextSessions);
    setCompletedSession(newSession);
    setStage('summary');
    toast({
      type: 'success',
      title: `Session complete (${scores.overall}/100)`,
      description: 'Your interview summary has been saved to history.',
    });
  };

  const switchTopTab = (tab) => {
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
        description="Simulate realistic technical, HR, and mixed interviews with instant scoring on accuracy, technical knowledge, and communication."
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
          onChange={setConfig}
          onStart={() => launchInterview(config)}
          recentSessionCount={sessions.length}
          onViewHistory={() => switchTopTab('history')}
        />
      )}

      {stage === 'active' && (
        <InterviewSession
          config={config}
          questions={activeQuestions}
          onComplete={handleCompleteSession}
          onAbort={() => setStage('setup')}
        />
      )}

      {stage === 'summary' && completedSession && (
        <InterviewSummary
          session={completedSession}
          onPracticeAgain={() => launchInterview(config)}
          onNewSetup={() => setStage('setup')}
          onViewHistory={() => navigate('/interview/history')}
        />
      )}

      {stage === 'history' && (
        <InterviewHistoryView
          sessions={sessions}
          onSessionsChange={setSessions}
          onStartNew={() => switchTopTab('setup')}
          onRetakeConfig={(cfg) => launchInterview(cfg)}
        />
      )}
    </div>
  );
}
