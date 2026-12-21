import { z } from "zod";
import type { MeetingContext } from "../types/extraction.ts";

// All the dates are ISO 8601 calendar dates, such as 2026-10-27, in the time zone of the meeting.

const timeZone = "Europe/Paris";
const DAY = 24 * 60 * 60 * 1000;
const MAXIMUM_DAYS = 366;

const isoFormat = new Intl.DateTimeFormat("sv-SE", { timeZone });
const firstDay = ({ startedAt }: MeetingContext) => new Date(isoFormat.format(startedAt));

const longFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeZone });

/** Such as "Monday, 5 October 2026 (2026-10-05)". A small model needs the weekday to understand "Friday". */
export const dayOf = ({ startedAt }: MeetingContext) => `${longFormat.format(startedAt)} (${isoFormat.format(startedAt)})`;

/** A real day, on the weekday that the words say, not before the meeting and not more than a year after. */
export function checkDate(day: string | null, words: string, context: MeetingContext): string | null {
  const parsed = z.iso.date().safeParse(day);
  if (!parsed.success) return null;
  const date = new Date(parsed.data);
  const days = (date.getTime() - firstDay(context).getTime()) / DAY;
  if (days < 0 || days > MAXIMUM_DAYS) return null;
  const said = weekdayIn(words, context.languages);
  return said === undefined || said === date.getUTCDay() ? parsed.data : null;
}

/** The weekday in the words: 0 is Sunday. Undefined if there is none. */
function weekdayIn(words: string, languages: string[]): number | undefined {
  const parts = words.toLowerCase().split(/[^\p{L}]+/u);
  for (const language of languages) {
    const format = new Intl.DateTimeFormat(language, { weekday: "long", timeZone: "UTC" });
    // 4 January 1970 was a Sunday.
    const found = [0, 1, 2, 3, 4, 5, 6].find((index) => parts.includes(format.format(new Date((3 + index) * DAY)).toLowerCase()));
    if (found !== undefined) return found;
  }
  return undefined;
}
