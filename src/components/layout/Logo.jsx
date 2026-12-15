import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export function LogoMark({ size = 28, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={cn('shrink-0', className)} aria-hidden="true">
      <defs>
        <linearGradient id="cp-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6366f1" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#cp-logo)" />
      <path d="M9 21.5 22.5 9.5l-3.2 13.2-4-3.6-2.6 3.1-.4-4.6z" fill="#fff" />
    </svg>
  );
}

export function Logo({ to = '/', collapsed = false, className }) {
  return (
    <Link to={to} className={cn('flex items-center gap-2.5 rounded-lg', className)} aria-label="CareerPilot AI home">
      <LogoMark />
      {!collapsed && (
        <span className="font-display text-[15px] font-bold tracking-tight text-fg">
          CareerPilot<span className="text-brand"> AI</span>
        </span>
      )}
    </Link>
  );
}
