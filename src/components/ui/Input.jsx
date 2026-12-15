import { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const base =
  'w-full rounded-lg border border-line bg-surface text-sm text-fg shadow-[var(--shadow-xs)] transition-colors ' +
  'hover:border-line-strong focus:border-brand focus:outline-none focus:ring-4 focus:ring-[var(--ring)] ' +
  'disabled:opacity-60 disabled:cursor-not-allowed';

export const Input = forwardRef(function Input({ icon: Icon, className, invalid, rightSlot, ...props }, ref) {
  return (
    <div className="relative">
      {Icon && <Icon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" />}
      <input
        ref={ref}
        className={cn(base, 'h-10 px-3', Icon && 'pl-9', rightSlot && 'pr-10', invalid && 'border-danger focus:border-danger', className)}
        aria-invalid={invalid || undefined}
        {...props}
      />
      {rightSlot && <div className="absolute right-1.5 top-1/2 -translate-y-1/2">{rightSlot}</div>}
    </div>
  );
});

export const Textarea = forwardRef(function Textarea({ className, invalid, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(base, 'min-h-24 px-3 py-2.5 leading-relaxed resize-y', invalid && 'border-danger', className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
});

export const Select = forwardRef(function Select({ className, children, ...props }, ref) {
  return (
    <div className="relative">
      <select ref={ref} className={cn(base, 'h-10 appearance-none pl-3 pr-9', className)} {...props}>
        {children}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-subtle" />
    </div>
  );
});

/** Field — label + control + hint/error, wired with ids for accessibility. */
export function Field({ label, hint, error, optional, className, children }) {
  const id = useId();
  const control = typeof children === 'function' ? children({ id, invalid: !!error }) : children;
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label htmlFor={id} className="flex items-center justify-between text-[13px] font-medium text-fg">
          {label}
          {optional && <span className="text-xs font-normal text-subtle">Optional</span>}
        </label>
      )}
      {control}
      {error ? <p className="text-xs text-danger">{error}</p> : hint && <p className="text-xs text-subtle">{hint}</p>}
    </div>
  );
}
