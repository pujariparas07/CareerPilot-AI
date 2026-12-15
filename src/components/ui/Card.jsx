import { cn } from '@/lib/utils';

export function Card({ as: Tag = 'div', className, interactive = false, children, ...props }) {
  return (
    <Tag
      className={cn(
        'card',
        interactive && 'transition-all duration-200 hover:border-line-strong hover:shadow-[var(--shadow-pop)] hover:-translate-y-0.5',
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

export function CardHeader({ title, description, icon: Icon, action, className }) {
  return (
    <div className={cn('flex items-start justify-between gap-4 px-5 pt-5', className)}>
      <div className="flex items-start gap-3 min-w-0">
        {Icon && (
          <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-muted border border-line">
            <Icon size={16} />
          </span>
        )}
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-fg leading-6">{title}</h3>
          {description && <p className="text-[13px] text-muted mt-0.5">{description}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CardBody({ className, children }) {
  return <div className={cn('p-5', className)}>{children}</div>;
}

export function CardFooter({ className, children }) {
  return <div className={cn('flex items-center gap-3 border-t border-line px-5 py-3', className)}>{children}</div>;
}
