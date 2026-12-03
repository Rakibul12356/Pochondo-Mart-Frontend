import { cn } from '@/utils/cn';

const TONE_MAP = {
  indigo: 'bg-indigo-50 text-indigo-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  rose: 'bg-rose-50 text-rose-600',
  sky: 'bg-sky-50 text-sky-600',
  slate: 'bg-slate-100 text-slate-700',
};

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'indigo',
  trend,
  className = '',
}) {
  return (
    <div
      className={cn(
        'rounded-xl border border-slate-200 bg-white p-4 shadow-[var(--bm-shadow-card)] transition-shadow hover:shadow-md',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 truncate">{title}</p>
          <p className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            {value}
          </p>
        </div>
        {Icon ? (
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
              TONE_MAP[tone] || TONE_MAP.indigo
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        ) : null}
      </div>
      {(subtitle || trend) ? (
        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
          {subtitle ? <span className="text-slate-500 truncate">{subtitle}</span> : <span />}
          {trend ? (
            <span className="font-medium text-emerald-600 whitespace-nowrap">{trend}</span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function StatCardGrid({ children, cols = 4, className = '' }) {
  const colMap = {
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
    5: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5',
  };
  return (
    <div className={cn('grid gap-4', colMap[cols] || colMap[4], className)}>
      {children}
    </div>
  );
}
