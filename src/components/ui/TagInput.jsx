import { useState } from 'react';
import { X, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * TagInput — add tags with Enter/comma, remove with × or Backspace.
 * `suggestions` renders quick-add chips below the input.
 */
export function TagInput({ value = [], onChange, placeholder = 'Type and press Enter', suggestions = [], max = 40, className }) {
  const [draft, setDraft] = useState('');

  const add = (raw) => {
    const tag = raw.trim().replace(/,$/, '');
    if (!tag || value.some((v) => v.toLowerCase() === tag.toLowerCase()) || value.length >= max) return;
    onChange([...value, tag]);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      add(draft);
      setDraft('');
    } else if (e.key === 'Backspace' && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  };

  const remaining = suggestions.filter((s) => !value.some((v) => v.toLowerCase() === s.toLowerCase()));

  return (
    <div className={className}>
      <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-line bg-surface p-1.5 shadow-[var(--shadow-xs)] transition-colors focus-within:border-brand focus-within:ring-4 focus-within:ring-[var(--ring)]">
        {value.map((tag) => (
          <span key={tag} className="inline-flex h-7 items-center gap-1 rounded-md bg-brand-soft pl-2 pr-1 text-[13px] font-medium text-brand-soft-fg animate-scale-in">
            {tag}
            <button type="button" onClick={() => onChange(value.filter((v) => v !== tag))} className="rounded p-0.5 hover:bg-black/5 dark:hover:bg-white/10" aria-label={`Remove ${tag}`}>
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => {
            if (draft) {
              add(draft);
              setDraft('');
            }
          }}
          placeholder={value.length ? '' : placeholder}
          className="h-7 min-w-32 flex-1 bg-transparent px-1.5 text-sm outline-none"
        />
      </div>
      {remaining.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {remaining.slice(0, 12).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => add(s)}
              className={cn('inline-flex h-7 items-center gap-1 rounded-md border border-dashed border-line-strong px-2 text-[12.5px] text-muted transition-colors hover:border-brand hover:text-brand')}
            >
              <Plus size={12} />
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
