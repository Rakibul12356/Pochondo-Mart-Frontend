import { forwardRef } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/utils/cn';

const inputBaseClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-100 disabled:text-slate-500';

export const Input = forwardRef(function Input({ className = '', error, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={cn(inputBaseClass, error && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20', className)}
      {...props}
    />
  );
});

export const Textarea = forwardRef(function Textarea({ className = '', error, rows = 3, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={cn(inputBaseClass, error && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20', className)}
      {...props}
    />
  );
});

export const Select = forwardRef(function Select({ className = '', error, children, ...props }, ref) {
  return (
    <select
      ref={ref}
      className={cn(inputBaseClass, 'pr-8', error && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20', className)}
      {...props}
    >
      {children}
    </select>
  );
});

export function SearchInput({ value, onChange, onClear, placeholder = 'Search...', className = '' }) {
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={cn(inputBaseClass, 'pl-9 pr-8')}
      />
      {value ? (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}

export const Checkbox = forwardRef(function Checkbox({ label, className = '', ...props }, ref) {
  return (
    <label className={cn('inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none', className)}>
      <input
        ref={ref}
        type="checkbox"
        className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
        {...props}
      />
      {label ? <span>{label}</span> : null}
    </label>
  );
});

export const Radio = forwardRef(function Radio({ label, className = '', ...props }, ref) {
  return (
    <label className={cn('inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none', className)}>
      <input
        ref={ref}
        type="radio"
        className="h-4 w-4 border-slate-300 text-indigo-600 focus:ring-indigo-500"
        {...props}
      />
      {label ? <span>{label}</span> : null}
    </label>
  );
});

export function Switch({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2.5 cursor-pointer disabled:opacity-50"
    >
      <span
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors duration-150',
          checked ? 'bg-indigo-600' : 'bg-slate-300'
        )}
      >
        <span
          className={cn(
            'pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150',
            checked ? 'translate-x-4' : 'translate-x-0'
          )}
        />
      </span>
      {label ? <span className="text-sm font-medium text-slate-700">{label}</span> : null}
    </button>
  );
}
