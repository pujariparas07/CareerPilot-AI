import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CornerDownLeft, FilePlus2, Moon, PlayCircle, Search, Target, Briefcase } from 'lucide-react';
import { allNavItems } from '@/lib/navigation';
import { jobs } from '@/data/mock';
import { useTheme } from '@/app/providers/ThemeProvider';
import { Kbd, CompanyLogo } from '@/components/ui';
import { cn } from '@/lib/utils';

/** CommandPalette — Ctrl/⌘+K global search across pages, quick actions and jobs. */
export function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const { toggle } = useTheme();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (s) => !q || s.toLowerCase().includes(q);
    const actions = [
      { id: 'a-resume', label: 'Create a new resume', icon: FilePlus2, run: () => navigate('/resume?new=1'), keywords: 'build cv' },
      { id: 'a-interview', label: 'Start a mock interview', icon: PlayCircle, run: () => navigate('/interview'), keywords: 'practice' },
      { id: 'a-gap', label: 'Run career gap analysis', icon: Target, run: () => navigate('/gap-analyzer'), keywords: 'skills' },
      { id: 'a-theme', label: 'Toggle dark mode', icon: Moon, run: toggle, keywords: 'theme light' },
    ].filter((a) => match(a.label + ' ' + a.keywords));
    const pages = allNavItems
      .filter((p) => match(p.label + ' ' + (p.keywords || '')))
      .map((p) => ({ id: p.to, label: p.label, icon: p.icon, hint: 'Page', run: () => navigate(p.to) }));
    const jobItems = q
      ? jobs
          .filter((j) => match(`${j.title} ${j.company.name} ${j.skills.join(' ')}`))
          .slice(0, 4)
          .map((j) => ({ id: j.id, label: `${j.title} · ${j.company.name}`, company: j.company, hint: `${j.match}% match`, run: () => navigate(`/jobs?job=${j.id}`) }))
      : [];
    return [
      { title: 'Quick actions', items: actions },
      { title: 'Pages', items: pages },
      { title: 'Jobs', items: jobItems },
    ].filter((s) => s.items.length);
  }, [query, navigate, toggle]);

  const flat = sections.flatMap((s) => s.items);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => setActive(0), [query]);

  if (!open) return null;

  const run = (item) => {
    onClose();
    item?.run();
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(flat.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(flat[active]);
    } else if (e.key === 'Escape') onClose();
  };

  let idx = -1;
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Command palette">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] animate-fade-in" onClick={onClose} />
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-pop)] animate-scale-in">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={17} className="text-subtle" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search pages, jobs, or type a command…"
            className="h-13 flex-1 bg-transparent py-4 text-[15px] outline-none"
          />
          <Kbd>Esc</Kbd>
        </div>
        <div className="max-h-[50vh] overflow-y-auto p-2 scrollbar-thin">
          {flat.length === 0 && (
            <div className="px-4 py-10 text-center text-sm text-muted">
              No results for “{query}”.
              <button onClick={() => run({ run: () => navigate(`/jobs?q=${encodeURIComponent(query)}`) })} className="mt-2 flex w-full items-center justify-center gap-1.5 text-brand hover:underline">
                <Briefcase size={14} /> Search jobs for “{query}”
              </button>
            </div>
          )}
          {sections.map((section) => (
            <div key={section.title} className="mb-1">
              <div className="px-2.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-subtle">{section.title}</div>
              {section.items.map((item) => {
                idx += 1;
                const i = idx;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onMouseMove={() => setActive(i)}
                    onClick={() => run(item)}
                    className={cn('flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm', active === i ? 'bg-surface-2 text-fg' : 'text-muted')}
                  >
                    {item.company ? <CompanyLogo name={item.company.name} color={item.company.color} size="sm" className="h-6 w-6 rounded-md text-[10px]" /> : <Icon size={16} />}
                    <span className="flex-1 truncate text-fg">{item.label}</span>
                    {item.hint && <span className="text-xs text-subtle">{item.hint}</span>}
                    {active === i && <ArrowRight size={14} className="text-subtle" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-4 border-t border-line bg-surface-2/50 px-4 py-2 text-[11.5px] text-subtle">
          <span className="flex items-center gap-1"><Kbd>↑</Kbd><Kbd>↓</Kbd> Navigate</span>
          <span className="flex items-center gap-1"><Kbd><CornerDownLeft size={10} /></Kbd> Open</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
