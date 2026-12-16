import {
  LayoutDashboard,
  FileText,
  MessagesSquare,
  History,
  Briefcase,
  BookOpenCheck,
  Sparkles,
  Target,
  KanbanSquare,
  UserRound,
  Settings,
} from 'lucide-react';

/** Single source of truth for app navigation (sidebar, mobile nav, command palette). */
export const navGroups = [
  {
    label: 'Overview',
    items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, keywords: 'home overview' }],
  },
  {
    label: 'Build',
    items: [
      { to: '/resume', label: 'Resume Studio', icon: FileText, keywords: 'cv ats template pdf' },
      { to: '/gap-analyzer', label: 'Gap Analyzer', icon: Target, keywords: 'skills roadmap readiness learning' },
    ],
  },
  {
    label: 'Practice',
    items: [
      { to: '/interview', end: true, label: 'Interview AI', icon: MessagesSquare, keywords: 'mock interview hr coding technical' },
      { to: '/interview/history', label: 'Interview History', icon: History, keywords: 'past mock sessions feedback scores' },
      { to: '/prep', label: 'Preparation Hub', icon: BookOpenCheck, keywords: 'questions roadmap sheet' },
      { to: '/coach', label: 'Confidence Coach', icon: Sparkles, keywords: 'videos body language communication' },
    ],
  },
  {
    label: 'Apply',
    items: [
      { to: '/jobs', label: 'Job Finder', icon: Briefcase, keywords: 'search internship openings' },
      { to: '/applications', label: 'Applications', icon: KanbanSquare, keywords: 'tracker pipeline status apply' },
    ],
  },
];

export const accountNav = [
  { to: '/profile', label: 'Profile', icon: UserRound, keywords: 'education experience projects' },
  { to: '/settings', label: 'Settings', icon: Settings, keywords: 'theme account notifications' },
];

export const allNavItems = [...navGroups.flatMap((g) => g.items), ...accountNav];

/** Primary items shown in the mobile bottom bar. */
export const mobileNav = ['/dashboard', '/resume', '/interview', '/jobs'];
