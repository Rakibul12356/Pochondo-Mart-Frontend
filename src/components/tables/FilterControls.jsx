import { useState } from 'react';
import { Calendar, RotateCcw } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Input, SearchInput, Select } from '@/components/common/Inputs';

export function FilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters = [],
  onReset,
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-[var(--bm-shadow-card)]">
      {onSearchChange ? (
        <SearchInput
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          onClear={() => onSearchChange('')}
          placeholder={searchPlaceholder}
          className="w-full sm:w-64"
        />
      ) : null}
      {filters.map((f) => (
        <Select
          key={f.key}
          value={f.value}
          onChange={(e) => f.onChange(e.target.value)}
          className="w-full sm:w-44"
          aria-label={f.label}
        >
          <option value="">{f.placeholder || `All ${f.label}`}</option>
          {f.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>
      ))}
      {onReset ? (
        <Button variant="ghost" size="sm" leftIcon={RotateCcw} onClick={onReset}>
          Reset
        </Button>
      ) : null}
    </div>
  );
}

const DATE_PRESETS = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'this_year', label: 'This Year' },
  { value: 'custom', label: 'Custom Range' },
];

export function DateRangeFilter({ value, onChange }) {
  const { preset = 'all', startDate = '', endDate = '' } = value || {};

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-600">
        <Calendar className="h-3.5 w-3.5 text-indigo-600" />
        <select
          value={preset}
          onChange={(e) => onChange({ preset: e.target.value, startDate, endDate })}
          className="bg-transparent font-medium text-slate-800 focus:outline-none cursor-pointer"
          aria-label="Date range filter"
        >
          {DATE_PRESETS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      {preset === 'custom' ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <Input
            type="date"
            value={startDate}
            onChange={(e) => onChange({ preset, startDate: e.target.value, endDate })}
            className="h-8 w-36 text-xs"
          />
          <span className="text-xs text-slate-400">to</span>
          <Input
            type="date"
            value={endDate}
            onChange={(e) => onChange({ preset, startDate, endDate: e.target.value })}
            className="h-8 w-36 text-xs"
          />
        </div>
      ) : null}
    </div>
  );
}

export function SearchableSelect({ options = [], value, onChange, placeholder = 'Select option...' }) {
  const [query, setQuery] = useState('');
  const filtered = options.filter((o) =>
    o.label.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-1.5">
      <SearchInput
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onClear={() => setQuery('')}
        placeholder="Filter choices..."
      />
      <Select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{placeholder}</option>
        {filtered.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </Select>
    </div>
  );
}
