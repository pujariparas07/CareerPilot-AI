import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Play } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { PageHeader } from '@/components/layout';
import { Button } from '@/components/ui';
import { InterviewHistoryView } from '@/features/interview/InterviewHistoryView';
import { interviewService } from '@/services/interviewService';

export default function InterviewHistoryPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState(() => interviewService.loadSessions());
  const [storageConfigured, setStorageConfigured] = useState(false);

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

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Practice · History"
        title="Interview History"
        description="Review past mock interviews, track accuracy, concept understanding, completeness, and communication trends, and compare previous attempts."
        actions={
          <>
            <Button to="/interview" variant="secondary" icon={ArrowLeft}>
              Back to Coach
            </Button>
            <Button to="/interview" variant="gradient" icon={Play}>
              Start mock interview
            </Button>
          </>
        }
      />

      <InterviewHistoryView
        sessions={sessions}
        storageConfigured={storageConfigured}
        onSessionsChange={setSessions}
        onStartNew={() => navigate('/interview')}
        onRetakeConfig={(cfg) => navigate('/interview', { state: { retakeConfig: cfg } })}
      />
    </div>
  );
}
