import { NavLink } from 'react-router-dom';
import { ChevronsLeft, X } from 'lucide-react';
import { navGroups, accountNav } from '@/lib/navigation';
import { readiness } from '@/data/mock';
import { cn } from '@/lib/utils';
import { Logo } from './Logo';
import { Progress } from '@/components/ui';

function NavItem({ item, collapsed, onNavigate }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          'group relative flex h-9 items-center gap-3 rounded-lg px-2.5 text-[13.5px] font-medium transition-colors',
          isActive ? 'bg-surface text-fg shadow-[var(--shadow-card)] ring-1 ring-line' : 'text-muted hover:bg-surface-2 hover:text-fg',
          collapsed && 'justify-center px-0',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon size={17} strokeWidth={isActive ? 2.25 : 1.9} className={cn('shrink-0', isActive ? 'text-brand' : 'text-subtle group-hover:text-muted')} />
          {!collapsed && <span className="truncate">{item.label}</span>}
          {!collapsed && item.to === '/applications' && (
            <span className="ml-auto rounded-full bg-warning-soft px-1.5 text-[10.5px] font-semibold text-warning">1</span>
          )}
        </>
      )}
    </NavLink>
  );
}

function SidebarContent({ collapsed, onToggleCollapse, onNavigate, mobile }) {
  return (
    <div className="flex h-full flex-col">
      <div className={cn('flex h-14 items-center px-4', collapsed ? 'justify-center px-0' : 'justify-between')}>
        <Logo to="/dashboard" collapsed={collapsed} />
        {mobile ? (
          <button onClick={onNavigate} className="rounded-md p-1.5 text-subtle hover:bg-surface-2 hover:text-fg" aria-label="Close menu">
            <X size={18} />
          </button>
        ) : (
          !collapsed && (
            <button onClick={onToggleCollapse} className="rounded-md p-1 text-subtle hover:bg-surface-2 hover:text-fg" aria-label="Collapse sidebar">
              <ChevronsLeft size={16} />
            </button>
          )
        )}
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-3 scrollbar-thin" aria-label="Main">
        {navGroups.map((group) => (
          <div key={group.label}>
            {!collapsed ? (
              <div className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-subtle">{group.label}</div>
            ) : (
              <div className="mx-auto mb-2 h-px w-6 bg-line" />
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavItem key={item.to} item={item} collapsed={collapsed} onNavigate={onNavigate} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="space-y-0.5 px-3 pb-3">
        {!collapsed && (
          <NavLink to="/gap-analyzer" onClick={onNavigate} className="mb-3 block rounded-xl border border-line bg-surface p-3 transition-colors hover:border-line-strong">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-muted">Career readiness</span>
              <span className="font-semibold tabular-nums text-fg">{readiness.score}%</span>
            </div>
            <Progress value={readiness.score} className="mt-2" size="sm" />
            <p className="mt-2 text-[11.5px] text-subtle">+{readiness.delta} pts this week · 2 skills to close</p>
          </NavLink>
        )}
        {accountNav.map((item) => (
          <NavItem key={item.to} item={item} collapsed={collapsed} onNavigate={onNavigate} />
        ))}
        {collapsed && !mobile && (
          <button onClick={onToggleCollapse} className="mt-1 flex h-9 w-full items-center justify-center rounded-lg text-subtle hover:bg-surface-2 hover:text-fg" aria-label="Expand sidebar">
            <ChevronsLeft size={16} className="rotate-180" />
          </button>
        )}
      </div>
    </div>
  );
}

/** Sidebar — collapsible on desktop, slide-over drawer on mobile. */
export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  return (
    <>
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 hidden border-r border-line bg-bg transition-[width] duration-200 lg:block',
          collapsed ? 'w-[68px]' : 'w-[248px]',
        )}
      >
        <SidebarContent collapsed={collapsed} onToggleCollapse={onToggleCollapse} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] animate-fade-in" onClick={onCloseMobile} />
          <aside className="absolute inset-y-0 left-0 w-[280px] border-r border-line bg-bg shadow-[var(--shadow-pop)] animate-slide-in-left">
            <SidebarContent mobile onNavigate={onCloseMobile} />
          </aside>
        </div>
      )}
    </>
  );
}
