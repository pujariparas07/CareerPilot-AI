import { cn } from '@/lib/utils';

/**
 * Tabs — controlled. `items`: [{ value, label, icon?, count? }]
 * variant "underline" for page sections, "pill" for compact segmented filters.
 */
export function Tabs({ items, value, onChange, variant = 'underline', className }) {
  if (variant === 'pill') {
    return (
      <div role="tablist" className={cn('inline-flex items-center gap-0.5 rounded-lg border border-line bg-surface-2 p-0.5', className)}>
        {items.map((it) => {
          const active = it.value === value;
          return (
            <button
              key={it.value}
              role="tab"
              aria-selected={active}
              onClick={() => onChange(it.value)}
              className={cn(
                'inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium transition-all',
                active ? 'bg-surface text-fg shadow-[var(--shadow-card)]' : 'text-muted hover:text-fg',
              )}
            >
              {it.icon && <it.icon size={14} />}
              {it.label}
              {it.count != null && <span className="text-subtle tabular-nums">{it.count}</span>}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div role="tablist" className={cn('flex items-center gap-1 border-b border-line overflow-x-auto no-scrollbar', className)}>
      {items.map((it) => {
        const active = it.value === value;
        return (
          <button
            key={it.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(it.value)}
            className={cn(
              'relative inline-flex h-10 shrink-0 items-center gap-2 px-3 text-sm font-medium transition-colors',
              active ? 'text-fg' : 'text-muted hover:text-fg',
            )}
          >
            {it.icon && <it.icon size={15} />}
            {it.label}
            {it.count != null && (
              <span className={cn('rounded-full px-1.5 text-[11px] tabular-nums', active ? 'bg-brand-soft text-brand-soft-fg' : 'bg-surface-2 text-subtle')}>
                {it.count}
              </span>
            )}
            {active && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand" />}
          </button>
        );
      })}
    </div>
  );
}
