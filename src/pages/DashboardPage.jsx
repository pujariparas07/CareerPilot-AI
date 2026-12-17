import { useMemo } from 'react';
import { FileText, MessagesSquare, Briefcase, Sparkles, Target, ArrowRight } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { PageHeader } from '@/components/layout';
import { Button, StatCard } from '@/components/ui';
import { Sparkline } from '@/components/charts';
import { ReadinessCard } from '@/features/dashboard/ReadinessCard';
import { ResumeAtsCard } from '@/features/dashboard/ResumeAtsCard';
import { InterviewCard } from '@/features/dashboard/InterviewCard';
import { RecommendedJobsCard, RecentApplicationsCard } from '@/features/dashboard/JobsAndAppsSection';
import { LearningCard } from '@/features/dashboard/LearningCard';
import { applications, jobs, readiness, resumeSummary } from '@/data/mock';
import { interviewService } from '@/services/interviewService';
import { greeting } from '@/lib/utils';

export default function DashboardPage() {
  const { user } = useAuth();
  const firstName = user?.fullName?.split(' ')[0] || 'there';
  const activeApps = applications.filter((a) => !['rejected', 'draft'].includes(a.status)).length;
  const interviewSummary = useMemo(() => {
    const sessions = interviewService.loadSessions();
    const stats = interviewService.computeStats(sessions);
    const spark =
      stats.trendData.length >= 2
        ? stats.trendData.map((d) => d.overall)
        : readiness.history.map((h) => h.interview);
    return { stats, spark };
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Command center"
        title={`${greeting()}, ${firstName}`}
        description={`Targeting ${user?.targetRole || 'Frontend Developer'} · ${user?.skills?.length || 11} skills in your career profile.`}
        actions={
          <>
            <Button to="/resume" variant="secondary" icon={FileText}>
              Edit resume
            </Button>
            <Button to="/interview" variant="gradient" icon={Sparkles}>
              Start mock interview
            </Button>
          </>
        }
      />

      {/* Top KPI strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 animate-fade-up">
        <StatCard
          label="Career readiness"
          value={readiness.score}
          suffix="/100"
          delta={readiness.delta}
          deltaLabel="this week"
          icon={Target}
        >
          <Sparkline data={readiness.history.map((h) => h.readiness)} color="var(--brand)" />
        </StatCard>

        <StatCard
          label="ATS resume score"
          value={resumeSummary.atsScore}
          suffix="/100"
          delta={resumeSummary.atsDelta}
          deltaLabel="vs last edit"
          icon={FileText}
        >
          <Sparkline data={[64, 69, 73, 78, 82]} color="var(--success)" />
        </StatCard>

        <StatCard
          label="Interview average"
          value={interviewSummary.stats.averageOverall}
          suffix="%"
          deltaLabel={`${interviewSummary.stats.totalSessions} sessions`}
          icon={MessagesSquare}
        >
          <Sparkline data={interviewSummary.spark} color="var(--teal)" />
        </StatCard>

        <StatCard
          label="Active applications"
          value={activeApps}
          delta={2}
          deltaLabel="1 interview"
          icon={Briefcase}
        >
          <Button to="/jobs" variant="soft" size="xs" iconRight={ArrowRight}>
            {jobs.length} matches
          </Button>
        </StatCard>
      </div>

      {/* Readiness + Resume ATS */}
      <div className="grid gap-4 lg:grid-cols-3">
        <ReadinessCard targetRole={user?.targetRole} />
        <ResumeAtsCard />
      </div>

      {/* Interview performance + Recent applications */}
      <div className="grid gap-4 lg:grid-cols-3">
        <InterviewCard />
        <RecommendedJobsCard />
      </div>

      {/* Recent applications + Learning progress */}
      <div className="grid gap-4 lg:grid-cols-4">
        <RecentApplicationsCard />
        <LearningCard />
      </div>
    </div>
  );
}
