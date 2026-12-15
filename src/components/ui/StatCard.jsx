import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

/** StatCard — compact KPI tile with optional delta and trailing visual. */
export function StatCard({ label, value, suffix, delta, deltaLabel, icon: Icon, children, className }) {
  const up = delta > 0;
  return (
    <div className={cn('card p-4', className)}>
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-muted">{label}</span>
        {Icon && <Icon size={16} className="text-subtle" />}
      </div>
      <div className="mt-2 flex items-end justify-between gap-3">
        <div>
          <div className="font-display text-2xl font-semibold tabular-nums tracking-tight">
            {value}
            {suffix && <span className="ml-0.5 text-base font-medium text-subtle">{suffix}</span>}
          </div>
          {delta != null && (
            <div className={cn('mt-1 inline-flex items-center gap-0.5 text-xs font-medium', up ? 'text-success' : 'text-danger')}>
              {up ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
              {Math.abs(delta)}
              {deltaLabel && <span className="ml-1 font-normal text-subtle">{deltaLabel}</span>}
            </div>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}

/** Tooltip — CSS-only hover/focus tooltip. */
export function Tooltip({ content, side = 'top', children, className }) {
  return (
    <span className={cn('group/tt relative inline-flex', className)}>
      {children}
      <span
        role="tooltip"
        className={cn(
          'pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-md bg-fg px-2 py-1 text-[11.5px] font-medium text-bg opacity-0 shadow-lg transition-opacity duration-150 group-hover/tt:opacity-100 group-focus-within/tt:opacity-100',
          side === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
        )}
      >
        {content}
      </span>
    </span>
  );
}

/** Stepper — horizontal progress steps. */
export function Stepper({ steps, current, className }) {
  return (
    <ol className={cn('flex items-center gap-2', className)}>
      {steps.map((s, i) => {
        const state = i < current ? 'done' : i === current ? 'active' : 'todo';
        return (
          <li key={s} className="flex flex-1 items-center gap-2">
            <span
              className={cn(
                'grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold transition-all duration-300',
                state === 'done' && 'bg-brand text-white',
                state === 'active' && 'bg-brand-soft text-brand-soft-fg ring-2 ring-brand',
                state === 'todo' && 'bg-surface-2 text-subtle border border-line',
              )}
            >
              {state === 'done' ? '✓' : i + 1}
            </span>
            <span className={cn('hidden text-[13px] font-medium sm:block', state === 'todo' ? 'text-subtle' : 'text-fg')}>{s}</span>
            {i < steps.length - 1 && (
              <span className="h-px flex-1 bg-line">
                <span className="block h-px bg-brand transition-all duration-500" style={{ width: i < current ? '100%' : '0%' }} />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
