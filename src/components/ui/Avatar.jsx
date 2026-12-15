import { cn, initials } from '@/lib/utils';

const palette = [
  'from-indigo-500 to-violet-500',
  'from-sky-500 to-indigo-500',
  'from-emerald-500 to-teal-500',
  'from-amber-500 to-orange-500',
  'from-rose-500 to-pink-500',
  'from-fuchsia-500 to-purple-500',
];

function hash(str = '') {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

const sizes = { xs: 'h-6 w-6 text-[10px]', sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-14 w-14 text-lg', xl: 'h-20 w-20 text-2xl' };

export function Avatar({ name, src, size = 'sm', className }) {
  if (src) return <img src={src} alt={name} className={cn('rounded-full object-cover', sizes[size], className)} />;
  return (
    <span
      className={cn(
        'inline-grid shrink-0 place-items-center rounded-full bg-gradient-to-br font-semibold text-white ring-2 ring-surface',
        palette[hash(name) % palette.length],
        sizes[size],
        className,
      )}
      aria-label={name}
    >
      {initials(name)}
    </span>
  );
}

/** Company logo tile — monogram with a deterministic tint. */
export function CompanyLogo({ name, color, size = 'md', className }) {
  const s = { sm: 'h-8 w-8 text-xs rounded-lg', md: 'h-10 w-10 text-sm rounded-xl', lg: 'h-14 w-14 text-lg rounded-2xl' }[size];
  return (
    <span
      className={cn('inline-grid shrink-0 place-items-center border border-line font-display font-bold', s, className)}
      style={{ background: `color-mix(in srgb, ${color || '#6366f1'} 14%, var(--surface))`, color: color || '#6366f1' }}
    >
      {name?.[0]}
    </span>
  );
}
