import {
  type ColumnDef,
  functionalUpdate,
  type RowData,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { ArrowDownIcon, ArrowUpIcon, ChevronLeftIcon, ChevronRightIcon, ChevronsUpDownIcon } from "lucide-react";
import type { GridState, Page } from "@/components/data-grid/grid-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const features = tableFeatures({ rowPaginationFeature, rowSortingFeature });
export type GridFeatures = typeof features;

type DataGridProps<Row extends RowData> = {
  label: string;
  columns: ColumnDef<GridFeatures, Row, any>[];
  state: GridState;
  /** Undefined until the first page arrives. */
  page: Page<Row> | undefined;
  isError: boolean;
  onRetry: () => void;
  emptyText: string;
  hasSearch?: boolean;
};

const noRows: never[] = [];
const ariaSort = { asc: "ascending", desc: "descending" } as const;

/** TanStack Table with the table of shadcn. The API gives one page at a time, already sorted. */
export function DataGrid<Row extends RowData>(props: DataGridProps<Row>) {
  const { label, columns, state, page, isError, onRetry, emptyText, hasSearch = true } = props;
  const table = useTable({
    features,
    columns,
    data: page?.items ?? (noRows as Row[]),
    rowCount: page?.total ?? 0,
    manualPagination: true,
    manualSorting: true,
    enableSortingRemoval: false,
    state: { pagination: state.pagination, sorting: state.sorting },
    onPaginationChange: (updater) => state.setPagination(functionalUpdate(updater, state.pagination)),
    onSortingChange: (updater) => state.setSorting(functionalUpdate(updater, state.sorting)),
  });
  const message = isError ? "The API does not answer." : page?.total === 0 ? emptyText : undefined;

  return (
    <div className="flex flex-col gap-4">
      {hasSearch && (
        <Input
          type="search"
          className="max-w-xs"
          placeholder="Search"
          aria-label={`Search: ${label}`}
          value={state.search}
          onChange={(event) => state.setSearch(event.target.value)}
        />
      )}
      <div className="overflow-hidden rounded-md border">
        <Table aria-label={label} aria-busy={!page && !isError}>
          <TableHeader className="bg-muted">
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  const Icon = sorted === "asc" ? ArrowUpIcon : sorted === "desc" ? ArrowDownIcon : ChevronsUpDownIcon;
                  return (
                    <TableHead key={header.id} aria-sort={sorted ? ariaSort[sorted] : undefined}>
                      {header.column.getCanSort() ? (
                        <Button variant="ghost" size="sm" className="-ml-2" onClick={() => header.column.toggleSorting()}>
                          <table.FlexRender header={header} />
                          <Icon className="text-muted-foreground" />
                        </Button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {message ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-32 text-center text-muted-foreground">
                  {message}{" "}
                  {isError && (
                    <Button variant="outline" size="sm" onClick={onRetry}>
                      Try again
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ) : page ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getAllCells().map((cell) => (
                    <TableCell key={cell.id}>
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              Array.from({ length: 5 }, (_, row) => (
                <TableRow key={row}>
                  {columns.map((_, cell) => (
                    <TableCell key={cell}>
                      <Skeleton className="h-5" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      {page && page.total > 0 && (
        <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
          <span className="mr-auto">Total: {page.total}</span>
          Page {state.pagination.pageIndex + 1} of {table.getPageCount()}
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous page"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next page"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      )}
    </div>
  );
}
