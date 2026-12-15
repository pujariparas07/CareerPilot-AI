import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Dropdown — lightweight menu. `trigger` is a render fn receiving { open, toggle }.
 * `items`: [{ label, icon, onClick, danger, divider, hint }] or pass custom `children`.
 */
export function Dropdown({ trigger, items, children, align = 'end', width = 'w-56', className }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div ref={ref} className={cn('relative', className)}>
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open && (
        <div
          role="menu"
          className={cn(
            'absolute z-50 mt-2 origin-top rounded-xl border border-line bg-surface p-1 shadow-[var(--shadow-pop)] animate-scale-in',
            align === 'end' ? 'right-0' : 'left-0',
            width,
          )}
        >
          {children
            ? typeof children === 'function'
              ? children({ close })
              : children
            : items.map((it, i) =>
                it.divider ? (
                  <div key={i} className="my-1 h-px bg-line" />
                ) : it.heading ? (
                  <div key={i} className="px-2.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-subtle">
                    {it.heading}
                  </div>
                ) : (
                  <button
                    key={i}
                    role="menuitem"
                    onClick={() => {
                      it.onClick?.();
                      close();
                    }}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors',
                      it.danger ? 'text-danger hover:bg-danger-soft' : 'text-fg hover:bg-surface-2',
                    )}
                  >
                    {it.icon && <it.icon size={15} className={it.danger ? '' : 'text-muted'} />}
                    <span className="flex-1">{it.label}</span>
                    {it.hint && <span className="text-xs text-subtle">{it.hint}</span>}
                  </button>
                ),
              )}
        </div>
      )}
    </div>
  );
}
