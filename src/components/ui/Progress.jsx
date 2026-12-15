import { cn, toneVar } from '@/lib/utils';

export function Progress({ value = 0, tone = 'brand', size = 'md', className, label, showValue = false }) {
  const h = { sm: 'h-1', md: 'h-1.5', lg: 'h-2.5' }[size];
  return (
    <div className={className}>
      {(label || showValue) && (
        <div className="mb-1.5 flex items-center justify-between text-[13px]">
          <span className="text-muted">{label}</span>
          {showValue && <span className="font-medium tabular-nums text-fg">{Math.round(value)}%</span>}
        </div>
      )}
      <div className={cn('w-full overflow-hidden rounded-full bg-surface-3', h)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
        <div
          className="h-full rounded-full transition-[width] duration-700 ease-out"
          style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: toneVar[tone] || tone }}
        />
      </div>
    </div>
  );
}
