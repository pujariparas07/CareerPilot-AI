import { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const variants = {
  primary:
    'bg-brand text-brand-fg hover:bg-brand-hover shadow-[0_1px_0_rgb(255_255_255/0.15)_inset,0_1px_2px_rgb(0_0_0/0.1)]',
  gradient: 'bg-brand-gradient text-white shadow-[var(--shadow-glow)] hover:brightness-110',
  secondary: 'bg-surface text-fg border border-line hover:bg-surface-2 hover:border-line-strong shadow-[var(--shadow-xs)]',
  soft: 'bg-brand-soft text-brand-soft-fg hover:brightness-95 dark:hover:brightness-125',
  ghost: 'text-muted hover:text-fg hover:bg-surface-2',
  danger: 'bg-danger text-white hover:brightness-110',
  'danger-soft': 'bg-danger-soft text-danger hover:brightness-95 dark:hover:brightness-125',
  link: 'text-brand hover:underline underline-offset-4 px-0 h-auto',
};

const sizes = {
  xs: 'h-7 px-2.5 text-xs gap-1.5 rounded-md',
  sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-lg',
  md: 'h-9 px-4 text-sm gap-2 rounded-lg',
  lg: 'h-11 px-5 text-[15px] gap-2 rounded-xl',
  icon: 'h-9 w-9 rounded-lg',
  'icon-sm': 'h-8 w-8 rounded-lg',
};

/**
 * Button — renders a <button>, a router <Link> (when `to` is set) or an <a> (when `href` is set).
 */
export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', loading = false, icon: Icon, iconRight: IconRight, to, href, className, children, disabled, ...props },
  ref,
) {
  const classes = cn(
    'inline-flex items-center justify-center font-medium whitespace-nowrap select-none transition-all duration-150',
    'active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none',
    variants[variant],
    sizes[size],
    className,
  );
  const iconSize = size === 'lg' ? 18 : size === 'xs' ? 14 : 16;
  const content = (
    <>
      {loading ? <Loader2 size={iconSize} className="animate-spin" /> : Icon && <Icon size={iconSize} strokeWidth={2} />}
      {children}
      {IconRight && !loading && <IconRight size={iconSize} strokeWidth={2} />}
    </>
  );

  if (to) {
    return (
      <Link ref={ref} to={to} className={classes} {...props}>
        {content}
      </Link>
    );
  }
  if (href) {
    return (
      <a ref={ref} href={href} className={classes} {...props}>
        {content}
      </a>
    );
  }
  return (
    <button ref={ref} type="button" className={classes} disabled={disabled || loading} {...props}>
      {content}
    </button>
  );
});
