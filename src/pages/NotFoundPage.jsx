import { Compass, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui';

export default function NotFoundPage({ inApp = false }) {
  return (
    <div className={inApp ? 'grid place-items-center py-24' : 'grid min-h-screen place-items-center bg-bg p-6'}>
      <div className="max-w-md text-center animate-fade-up">
        <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl border border-line bg-surface text-brand shadow-[var(--shadow-card)]">
          <Compass size={26} />
        </div>
        <p className="font-mono text-xs font-medium text-subtle">404</p>
        <h1 className="mt-1 text-2xl font-semibold">This page went off course</h1>
        <p className="mt-2 text-sm text-muted">The page you're looking for doesn't exist or has moved. Let's get you back on track.</p>
        <div className="mt-6 flex justify-center gap-2">
          <Button variant="secondary" icon={ArrowLeft} onClick={() => window.history.back()}>
            Go back
          </Button>
          <Button to={inApp ? '/dashboard' : '/'}>{inApp ? 'Dashboard' : 'Home'}</Button>
        </div>
      </div>
    </div>
  );
}
