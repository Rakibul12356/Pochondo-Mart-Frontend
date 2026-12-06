import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Eye, Pencil, Trash2 } from 'lucide-react';
import { EmptyState, Skeleton } from '@/components/common/Feedback';
import { Pagination } from '@/components/common/PaginationAndHeader';
import { SearchInput, Select } from '@/components/common/Inputs';
import { cn } from '@/utils/cn';

export const TableActions = ({
  onView,
  onEdit,
  onDelete,
  extraActions = [],
}) => {
  return (
    <div className="inline-flex items-center gap-1">
      {onView ? (
        <button
          type="button"
          onClick={onView}
          title="View details"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer"
        >
          <Eye className="h-4 w-4" />
        </button>
      ) : null}
      {onEdit ? (
        <button
          type="button"
          onClick={onEdit}
          title="Edit"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-600 cursor-pointer"
        >
          <Pencil className="h-4 w-4" />
        </button>
      ) : null}
      {onDelete ? (
        <button
          type="button"
          onClick={onDelete}
          title="Delete"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      ) : null}
      {extraActions.map((act, idx) => (
        <button
          key={idx}
          type="button"
          onClick={act.onClick}
          title={act.title}
          disabled={act.disabled}
          className={cn(
            'rounded-lg px-2 py-1 text-xs font-medium transition-colors cursor-pointer disabled:opacity-40',
            act.className || 'text-slate-600 hover:bg-slate-100'
          )}
        >
          {act.label || (act.icon ? <act.icon className="h-4 w-4" /> : null)}
        </button>
      ))}
    </div>
  );
};

const ACTION_KEYS = new Set(['actions', 'action', 'adjust']);
const STATUS_KEYS = new Set(['status', 'isBlocked', 'isActive', 'isCommissionActive']);

export const DataTable = ({
  columns = [],
  data = [],
  loading = false,
  searchable = true,
  searchPlaceholder = 'Search records...',
  searchKeys = [],
  filters = null,
  initialPageSize = 10,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  onRowClick = null,
  headerActions = null,
}) => {
  const [search, setSearch] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const filteredData = useMemo(() => {
    if (!search.trim()) return data;
    const q = search.trim().toLowerCase();
    return data.filter((row) => {
      if (searchKeys.length > 0) {
        return searchKeys.some((k) => String(row[k] ?? '').toLowerCase().includes(q));
      }
      return Object.values(row).some((val) =>
        typeof val === 'string' || typeof val === 'number'
          ? String(val).toLowerCase().includes(q)
          : false
      );
    });
  }, [data, search, searchKeys]);

  const sortedData = useMemo(() => {
    if (!sortConfig.key) return filteredData;
    const col = columns.find((c) => c.key === sortConfig.key);
    return [...filteredData].sort((a, b) => {
      const aVal = col?.sortValue ? col.sortValue(a) : a[sortConfig.key];
      const bVal = col?.sortValue ? col.sortValue(b) : b[sortConfig.key];
      if (aVal === bVal) return 0;
      if (aVal === null || aVal === undefined) return 1;
      if (bVal === null || bVal === undefined) return -1;
      const cmp =
        typeof aVal === 'number' && typeof bVal === 'number'
          ? aVal - bVal
          : String(aVal).localeCompare(String(bVal));
      return sortConfig.direction === 'asc' ? cmp : -cmp;
    });
  }, [filteredData, sortConfig, columns]);

  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedData = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, safePage, pageSize]);

  const toggleSort = (key) => {
    setSortConfig((prev) => {
      if (prev.key !== key) return { key, direction: 'asc' };
      if (prev.direction === 'asc') return { key, direction: 'desc' };
      return { key: null, direction: 'asc' };
    });
  };

  // Partition columns for clean mobile card rendering
  const primaryCol = columns[0] && !ACTION_KEYS.has(columns[0].key) ? columns[0] : null;
  const actionCol = columns.find((c) => ACTION_KEYS.has(c.key)) || null;
  const statusCol =
    columns.find((c) => STATUS_KEYS.has(c.key) && c.key !== primaryCol?.key) || null;
  const bodyCols = columns.filter(
    (c) => c.key !== primaryCol?.key && c.key !== actionCol?.key && c.key !== statusCol?.key
  );

  const renderCell = (col, row) => (col.render ? col.render(row) : row[col.key]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-[var(--bm-shadow-card)]">
      {searchable || filters || headerActions ? (
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5 min-w-0">
            {searchable ? (
              <SearchInput
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                onClear={() => {
                  setSearch('');
                  setPage(1);
                }}
                placeholder={searchPlaceholder}
                className="w-full sm:w-64"
              />
            ) : null}
            {filters}
          </div>
          <div className="flex items-center justify-between gap-2 sm:justify-end">
            {headerActions}
            <Select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="w-24 text-xs"
              aria-label="Rows per page"
            >
              <option value={8}>8 / pg</option>
              <option value={10}>10 / pg</option>
              <option value={20}>20 / pg</option>
              <option value={50}>50 / pg</option>
            </Select>
          </div>
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-3 p-5">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : paginatedData.length === 0 ? (
        <div className="p-6">
          <EmptyState title={emptyTitle} description={emptyDescription} />
        </div>
      ) : (
        <>
          {/* Mobile Card View */}
          <div className="space-y-3 bg-slate-50/60 p-3.5 md:hidden">
            {paginatedData.map((row, idx) => (
              <div
                key={row.id || idx}
                onClick={() => onRowClick?.(row)}
                className={cn(
                  'rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3',
                  onRowClick && 'cursor-pointer active:bg-slate-50'
                )}
              >
                {primaryCol || statusCol ? (
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-2.5">
                    <div className="min-w-0 flex-1 text-sm font-semibold text-slate-900">
                      {primaryCol ? renderCell(primaryCol, row) : null}
                    </div>
                    {statusCol ? (
                      <div
                        className="shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {renderCell(statusCol, row)}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {bodyCols.length > 0 ? (
                  <div className="divide-y divide-slate-100/80">
                    {bodyCols.map((col) => (
                      <div
                        key={col.key}
                        className="flex items-center justify-between gap-3 py-1.5 text-xs"
                      >
                        <span className="shrink-0 font-medium text-slate-500">
                          {col.label}
                        </span>
                        <div className="min-w-0 text-right text-slate-800">
                          {renderCell(col, row)}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}

                {actionCol ? (
                  <div
                    className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-2.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {renderCell(actionCol, row)}
                  </div>
                ) : null}
              </div>
            ))}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      className={cn(
                        'px-4 py-3 whitespace-nowrap',
                        col.align === 'right' && 'text-right',
                        col.sortable && 'cursor-pointer select-none hover:text-slate-800',
                        col.headerClassName
                      )}
                      onClick={() => col.sortable && toggleSort(col.key)}
                    >
                      <span className="inline-flex items-center gap-1">
                        {col.label}
                        {col.sortable ? (
                          sortConfig.key === col.key ? (
                            sortConfig.direction === 'asc' ? (
                              <ArrowUp className="h-3.5 w-3.5 text-indigo-600" />
                            ) : (
                              <ArrowDown className="h-3.5 w-3.5 text-indigo-600" />
                            )
                          ) : (
                            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                          )
                        ) : null}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedData.map((row, idx) => (
                  <tr
                    key={row.id || idx}
                    onClick={() => onRowClick?.(row)}
                    className={cn(
                      'transition-colors hover:bg-slate-50/80',
                      onRowClick && 'cursor-pointer'
                    )}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          'px-4 py-3.5 text-slate-700 align-middle',
                          col.align === 'right' && 'text-right',
                          col.cellClassName
                        )}
                      >
                        {renderCell(col, row)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {!loading && sortedData.length > 0 ? (
        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalItems={sortedData.length}
          pageSize={pageSize}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  );
};
