import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { MoreHorizontal } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { CommandPalette } from './CommandPalette';
import { allNavItems, mobileNav } from '@/lib/navigation';
import { cn } from '@/lib/utils';

function MobileTabBar({ onMore }) {
  const items = mobileNav.map((to) => allNavItems.find((i) => i.to === to));
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-bg/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden" aria-label="Primary">
      {items.map((it) => (
        <NavLink
          key={it.to}
          to={it.to}
          className={({ isActive }) => cn('flex h-14 flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium', isActive ? 'text-brand' : 'text-subtle')}
        >
          <it.icon size={19} />
          {it.label.split(' ')[0]}
        </NavLink>
      ))}
      <button onClick={onMore} className="flex h-14 flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium text-subtle">
        <MoreHorizontal size={19} />
        More
      </button>
    </nav>
  );
}

/** AppShell — authenticated layout: sidebar, topbar, content outlet, command palette. */
export function AppShell() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('cp-sidebar') === 'collapsed');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { pathname } = useLocation();

  const toggleCollapse = useCallback(() => {
    setCollapsed((c) => {
      localStorage.setItem('cp-sidebar', c ? 'expanded' : 'collapsed');
      return !c;
    });
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-bg">
      <Sidebar collapsed={collapsed} onToggleCollapse={toggleCollapse} mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className={cn('transition-[padding] duration-200', collapsed ? 'lg:pl-[68px]' : 'lg:pl-[248px]')}>
        <Topbar onOpenMobile={() => setMobileOpen(true)} onOpenSearch={() => setPaletteOpen(true)} />
        <main className="mx-auto w-full max-w-[1320px] px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
          <Outlet />
        </main>
      </div>
      <MobileTabBar onMore={() => setMobileOpen(true)} />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
