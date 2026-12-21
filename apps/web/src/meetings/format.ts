const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });
const dayFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });
const languageNames = new Intl.DisplayNames("en", { type: "language" });

export const formatDate = (date: string) => dateFormat.format(new Date(date));
/** A day without a time, for example "2026-10-08". */
export const formatDay = (day: string) => dayFormat.format(new Date(day));
export const formatMinutes = (minutes: number) => `${minutes} min`;
/** 3725 seconds give "1:02:05". */
export function formatTime(seconds: number) {
  const two = (value: number) => String(Math.floor(value)).padStart(2, "0");
  const hours = Math.floor(seconds / 3600);
  const rest = `${two((seconds % 3600) / 60)}:${two(seconds % 60)}`;
  return hours > 0 ? `${hours}:${rest}` : rest;
}

export const formatLanguages = (codes: string[]) => codes.map((code) => languageNames.of(code) ?? code).join(", ");
