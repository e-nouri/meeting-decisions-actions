const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });
const languageNames = new Intl.DisplayNames("en", { type: "language" });

export const formatDate = (date: string) => dateFormat.format(new Date(date));
export const formatMinutes = (minutes: number) => `${minutes} min`;
export const formatLanguages = (codes: string[]) => codes.map((code) => languageNames.of(code) ?? code).join(", ");
