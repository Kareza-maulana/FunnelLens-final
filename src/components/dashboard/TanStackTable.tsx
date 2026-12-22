import { useMemo, useState } from 'react';
import {
  type ColumnDef,
  type PaginationState,
  type SortingState,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';

export const dashboardTableFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

export type DashboardColumnDef<TData extends Record<string, any>> = ColumnDef<
  typeof dashboardTableFeatures,
  TData
>;

interface TanStackTableProps<TData extends Record<string, any>> {
  data: TData[];
  columns: DashboardColumnDef<TData>[];
  pageSize?: number;
  searchPlaceholder?: string;
  searchKeys?: Array<keyof TData>;
  emptyText?: string;
  onRowClick?: (row: TData) => void;
}

export default function TanStackTable<TData extends Record<string, any>>({
  data,
  columns,
  pageSize = 10,
  searchPlaceholder = 'Cari data...',
  searchKeys,
  emptyText = 'Tidak ada data yang cocok.',
  onRowClick,
}: TanStackTableProps<TData>) {
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize,
  });

  const filteredData = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data;
    return data.filter((row) => {
      const keys = searchKeys || (Object.keys(row) as Array<keyof TData>);
      return keys.some((k) => String(row[k] ?? '').toLowerCase().includes(q));
    });
  }, [data, search, searchKeys]);

  const table = useTable({
    features: dashboardTableFeatures,
    data: filteredData,
    columns,
    state: {
      sorting,
      pagination,
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
  });

  const rows = table.getRowModel().rows;
  const pageCount = Math.max(1, table.getPageCount());

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div className="table-controls" style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          type="search"
          className="search-input"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPagination((p) => ({ ...p, pageIndex: 0 }));
          }}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          style={{
            border: '1px solid var(--border)',
            borderRadius: 9,
            padding: '8px 12px',
            background: '#fff',
            minWidth: 220,
          }}
        />
        <span style={{ fontSize: '.82rem', color: 'var(--muted)' }}>
          {filteredData.length} baris
        </span>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const dir = header.column.getIsSorted();
                  return (
                    <th key={header.id}>
                      {canSort ? (
                        <button
                          type="button"
                          className="sort-btn"
                          onClick={header.column.getToggleSortingHandler()}
                          style={{
                            border: 0,
                            background: 'transparent',
                            font: 'inherit',
                            fontWeight: 600,
                            color: 'inherit',
                            padding: 0,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <table.FlexRender header={header} />
                          <span>{dir === 'asc' ? '↑' : dir === 'desc' ? '↓' : ''}</span>
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} style={{ textAlign: 'center', color: 'var(--muted)', padding: '24px 12px' }}>
                  {emptyText}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                  style={onRowClick ? { cursor: 'pointer' } : undefined}
                >
                  {row.getAllCells().map((cell) => (
                    <td key={cell.id}>
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pageCount > 1 && (
        <div className="pager" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          {table.getCanPreviousPage() && (
            <button
              type="button"
              className="button"
              onClick={() => table.previousPage()}
            >
              Sebelumnya
            </button>
          )}
          <span style={{ fontSize: '.82rem', color: 'var(--muted)' }}>
            Halaman {pagination.pageIndex + 1} dari {pageCount}
          </span>
          <button
            type="button"
            className="button"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            Berikutnya
          </button>
        </div>
      )}
    </div>
  );
}
