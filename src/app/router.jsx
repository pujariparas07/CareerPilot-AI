import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from '@/components/layout';
import { ProtectedRoute, GuestRoute } from './guards';
import { RouteFallback, RouteError } from './RouteStates';

const Landing = lazy(() => import('@/pages/LandingPage'));
const Login = lazy(() => import('@/pages/auth/LoginPage'));
const Signup = lazy(() => import('@/pages/auth/SignupPage'));
const ForgotPassword = lazy(() => import('@/pages/auth/ForgotPasswordPage'));
const Onboarding = lazy(() => import('@/pages/OnboardingPage'));
const Dashboard = lazy(() => import('@/pages/DashboardPage'));
const ResumeStudio = lazy(() => import('@/pages/ResumeStudioPage'));
const InterviewCoach = lazy(() => import('@/pages/InterviewCoachPage'));
const InterviewHistory = lazy(() => import('@/pages/InterviewHistoryPage'));
const JobFinder = lazy(() => import('@/pages/JobFinderPage'));
const NotFound = lazy(() => import('@/pages/NotFoundPage'));

const s = (el) => <Suspense fallback={<RouteFallback />}>{el}</Suspense>;

export const router = createBrowserRouter([
  { path: '/', element: s(<Landing />), errorElement: <RouteError /> },
  {
    element: <GuestRoute />,
    errorElement: <RouteError />,
    children: [
      { path: '/login', element: s(<Login />) },
      { path: '/signup', element: s(<Signup />) },
    ],
  },
  { path: '/forgot-password', element: s(<ForgotPassword />) },
  {
    element: <ProtectedRoute requireOnboarding={false} />,
    children: [{ path: '/onboarding', element: s(<Onboarding />) }],
  },
  {
    element: <ProtectedRoute />,
    errorElement: <RouteError />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/app', element: <Navigate to="/dashboard" replace /> },
          { path: '/dashboard', element: s(<Dashboard />) },
          { path: '/resume', element: s(<ResumeStudio />) },
          { path: '/interview', element: s(<InterviewCoach />) },
          { path: '/interview/history', element: s(<InterviewHistory />) },
          { path: '/jobs', element: s(<JobFinder />) },
          { path: '*', element: s(<NotFound inApp />) },
        ],
      },
    ],
  },
]);
