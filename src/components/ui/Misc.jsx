import { cn } from '@/lib/utils';

export function Skeleton({ className }) {
  return <div className={cn('skeleton', className)} />;
}

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
      {Icon && (
        <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl border border-line bg-surface-2 text-muted">
          <Icon size={22} />
        </div>
      )}
      <h3 className="text-[15px] font-semibold">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-[13px] text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Kbd({ children, className }) {
  return (
    <kbd className={cn('inline-flex h-5 min-w-5 items-center justify-center rounded border border-line bg-surface-2 px-1 font-mono text-[10.5px] text-subtle', className)}>
      {children}
    </kbd>
  );
}

export function Divider({ label, className }) {
  if (!label) return <div className={cn('h-px w-full bg-line', className)} />;
  return (
    <div className={cn('flex items-center gap-3 text-xs text-subtle', className)}>
      <span className="h-px flex-1 bg-line" />
      {label}
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

/** Small "AI generated" marker used on all AI outputs. */
export function AiTag({ className, children = 'AI' }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-md bg-brand-soft px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-brand-soft-fg', className)}>
      <svg viewBox="0 0 16 16" className="h-2.5 w-2.5" fill="currentColor">
        <path d="M8 0l1.8 5.2L15 7l-5.2 1.8L8 14l-1.8-5.2L1 7l5.2-1.8z" />
      </svg>
      {children}
    </span>
  );
}
