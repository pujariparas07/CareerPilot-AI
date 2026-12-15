import { cn } from '@/lib/utils';

export function Switch({ checked, onChange, label, description, disabled, className }) {
  return (
    <label className={cn('flex items-start justify-between gap-4', disabled && 'opacity-60', className)}>
      {(label || description) && (
        <span className="min-w-0">
          {label && <span className="block text-sm font-medium text-fg">{label}</span>}
          {description && <span className="block text-[13px] text-muted mt-0.5">{description}</span>}
        </span>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        className={cn(
          'relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200',
          checked ? 'bg-brand' : 'bg-surface-3 border border-line-strong',
        )}
      >
        <span
          className={cn(
            'inline-block h-4 w-4 rounded-full bg-white shadow transition-transform duration-200',
            checked ? 'translate-x-[18px]' : 'translate-x-0.5',
          )}
        />
      </button>
    </label>
  );
}

export function Checkbox({ checked, onChange, label, className, strike = false }) {
  return (
    <label className={cn('group flex cursor-pointer items-start gap-2.5 text-sm', className)}>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange?.(e.target.checked)} />
      <span
        className={cn(
          'mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-[5px] border transition-all',
          'peer-focus-visible:ring-4 peer-focus-visible:ring-[var(--ring)]',
          checked ? 'border-brand bg-brand text-white' : 'border-line-strong bg-surface group-hover:border-brand',
        )}
      >
        {checked && (
          <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M2.5 6.5 5 9l4.5-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      {label && <span className={cn('text-fg transition-colors', strike && checked && 'text-subtle line-through')}>{label}</span>}
    </label>
  );
}
