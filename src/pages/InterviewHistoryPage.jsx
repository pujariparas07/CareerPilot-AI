import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Play } from 'lucide-react';
import { PageHeader } from '@/components/layout';
import { Button } from '@/components/ui';
import { InterviewHistoryView } from '@/features/interview/InterviewHistoryView';
import { interviewService } from '@/services/interviewService';

export default function InterviewHistoryPage() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState(() => interviewService.loadSessions());

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Practice · History"
        title="Interview History"
        description="Review past mock interviews, track accuracy, technical knowledge, and communication trends, and study ideal sample answers."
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
        onSessionsChange={setSessions}
        onStartNew={() => navigate('/interview')}
        onRetakeConfig={(cfg) => navigate('/interview', { state: { retakeConfig: cfg } })}
      />
    </div>
  );
}
