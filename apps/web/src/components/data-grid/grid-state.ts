import type { PaginationState, SortingState } from "@tanstack/react-table";
import { useDeferredValue, useState } from "react";

export const SortDirection = { Ascending: "asc", Descending: "desc" } as const;
export type SortDirection = (typeof SortDirection)[keyof typeof SortDirection];

/** One page of a list, as the API gives it. The total counts the rows of all the pages. */
export type Page<T> = { items: T[]; total: number };

/** The page, the sort and the search of a grid. The API does the work: "query" is what to send. */
export function useGridState(firstSort: { id: string; desc: boolean }, pageSize = 20, firstPage = 0) {
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: firstPage, pageSize });
  const [sorting, setSorting] = useState<SortingState>([firstSort]);
  const [search, setSearch] = useState("");
  const sort = sorting[0] ?? firstSort;
  const toFirstPage = () => setPagination((current) => ({ ...current, pageIndex: 0 }));

  return {
    pagination,
    setPagination,
    sorting,
    setSorting: (next: SortingState) => {
      setSorting(next);
      toFirstPage();
    },
    search,
    setSearch: (next: string) => {
      setSearch(next);
      toFirstPage();
    },
    query: {
      page: pagination.pageIndex + 1,
      pageSize: pagination.pageSize,
      sort: sort.id,
      direction: sort.desc ? SortDirection.Descending : SortDirection.Ascending,
      search: useDeferredValue(search),
    },
  };
}
export type GridState = ReturnType<typeof useGridState>;
