import { cn } from '@/utils/cn';

export function Card({ children, className = '', ...props }) {
  return (
    <div
      className={cn(
        'rounded-xl border border-slate-200 bg-white shadow-[var(--bm-shadow-card)]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4', className)}>
      {children}
    </div>
  );
}

export function CardTitle({ children, subtitle, className = '' }) {
  return (
    <div className={className}>
      <h3 className="text-base font-semibold text-slate-900">{children}</h3>
      {subtitle ? <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p> : null}
    </div>
  );
}

export function CardContent({ children, className = '' }) {
  return <div className={cn('p-5', className)}>{children}</div>;
}

export function CardFooter({ children, className = '' }) {
  return (
    <div className={cn('border-t border-slate-100 bg-slate-50/60 px-5 py-3 rounded-b-xl', className)}>
      {children}
    </div>
  );
}
