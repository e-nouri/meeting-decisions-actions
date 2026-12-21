import { CalendarDaysIcon, GavelIcon, ListChecksIcon, type LucideIcon } from "lucide-react";
import { matchPath, useLocation } from "react-router";

export const Path = { Actions: "/", Decisions: "/decisions", Meetings: "/meetings" } as const;
export type Path = (typeof Path)[keyof typeof Path];

export type Page = { title: string; path: Path; icon: LucideIcon };

/** The one list of pages. The menu and the title of the page read it. */
export const pages: Page[] = [
  { title: "My actions", path: Path.Actions, icon: ListChecksIcon },
  { title: "Decisions", path: Path.Decisions, icon: GavelIcon },
  { title: "Meetings", path: Path.Meetings, icon: CalendarDaysIcon },
];

/** The page of the current address. /meetings/m-001 is below the page /meetings. */
export function useCurrentPage(): Page | undefined {
  const { pathname } = useLocation();
  return pages.find(({ path }) => matchPath({ path, end: path === Path.Actions }, pathname));
}
