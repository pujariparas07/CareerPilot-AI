import { useEffect, useState } from 'react';
import { cn, scoreTone, toneVar } from '@/lib/utils';

/**
 * ScoreRing — animated radial score (SVG). Color follows the platform score scale
 * unless `tone` is given.
 */
export function ScoreRing({ value = 0, size = 120, stroke = 10, tone, label, sublabel, className, children }) {
  const [display, setDisplay] = useState(0);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const color = toneVar[tone || scoreTone(value)];

  useEffect(() => {
    let raf;
    const start = performance.now();
    const dur = 900;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(value * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <div className={cn('relative inline-grid place-items-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (display / 100) * c}
          style={{ transition: 'stroke 0.3s' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children ?? (
          <>
            <span className="font-display font-semibold tabular-nums tracking-tight" style={{ fontSize: size * 0.26 }}>
              {display}
            </span>
            {label && <span className="text-[11px] font-medium text-subtle">{label}</span>}
            {sublabel && <span className="text-[11px] text-subtle">{sublabel}</span>}
          </>
        )}
      </div>
    </div>
  );
}
