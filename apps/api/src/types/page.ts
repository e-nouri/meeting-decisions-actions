import { z } from "zod";
import type { EnumOf } from "./enum.ts";

export const SortDirection = { Ascending: "asc", Descending: "desc" } as const;
export type SortDirection = EnumOf<typeof SortDirection>;

/** The part of a list that the browser asks for. The first page is 1. */
export const PageQuery = z.object({
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type PageQuery = z.infer<typeof PageQuery>;

/** The total counts the rows of all the pages. */
export type Page<T> = { items: T[]; total: number };

export const toRange = ({ page, pageSize }: PageQuery) => ({ skip: (page - 1) * pageSize, take: pageSize });
