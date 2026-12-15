import { cn } from '@/lib/utils';

const tones = {
  neutral: 'bg-surface-2 text-muted border-line',
  brand: 'bg-brand-soft text-brand-soft-fg border-transparent',
  success: 'bg-success-soft text-success border-transparent',
  warning: 'bg-warning-soft text-warning border-transparent',
  danger: 'bg-danger-soft text-danger border-transparent',
  info: 'bg-info-soft text-info border-transparent',
  teal: 'bg-teal-soft text-teal border-transparent',
  outline: 'bg-transparent text-muted border-line',
};

export function Badge({ tone = 'neutral', icon: Icon, dot = false, size = 'sm', className, children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border font-medium whitespace-nowrap',
        size === 'sm' ? 'h-[22px] px-2 text-[11.5px]' : 'h-6 px-2.5 text-xs',
        tones[tone],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {Icon && <Icon size={12} strokeWidth={2.25} />}
      {children}
    </span>
  );
}
