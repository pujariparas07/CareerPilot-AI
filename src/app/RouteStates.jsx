import { useRouteError, Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { Skeleton } from '@/components/ui';

/** Skeleton shown while a lazy route chunk loads. */
export function RouteFallback() {
  return (
    <div className="space-y-6 p-1" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-xl" />
    </div>
  );
}

export function RouteError() {
  const error = useRouteError();
  return (
    <div className="grid min-h-screen place-items-center bg-bg p-6">
      <div className="card max-w-md p-8 text-center">
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-danger-soft text-danger">
          <AlertTriangle size={22} />
        </div>
        <h1 className="text-lg font-semibold">Something went wrong</h1>
        <p className="mt-1 text-sm text-muted">{error?.statusText || error?.message || 'An unexpected error occurred.'}</p>
        <div className="mt-6 flex justify-center gap-2">
          <button onClick={() => window.location.reload()} className="h-9 rounded-lg border border-line px-4 text-sm font-medium hover:bg-surface-2">
            Reload
          </button>
          <Link to="/dashboard" className="inline-flex h-9 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white">
            Go to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
