import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';

/** Requires a session. Sends users who haven't finished onboarding to /onboarding. */
export function ProtectedRoute({ requireOnboarding = true }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (requireOnboarding && !user.onboardingCompleted) return <Navigate to="/onboarding" replace />;
  return <Outlet />;
}

/** Signed-in users skip login/signup. */
export function GuestRoute() {
  const { user } = useAuth();
  if (user) return <Navigate to={user.onboardingCompleted ? '/dashboard' : '/onboarding'} replace />;
  return <Outlet />;
}
