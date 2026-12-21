import { useSyncExternalStore } from "react";

export const Theme = { Light: "light", Dark: "dark" } as const;
export type Theme = (typeof Theme)[keyof typeof Theme];

const STORAGE_KEY = "theme";
const listeners = new Set<() => void>();

// The saved choice first, then the setting of the computer.
let theme: Theme = readTheme();

function readTheme(): Theme {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === Theme.Light || saved === Theme.Dark) return saved;
  return matchMedia("(prefers-color-scheme: dark)").matches ? Theme.Dark : Theme.Light;
}

// shadcn reads the class "dark" on <html>.
function applyTheme() {
  document.documentElement.classList.toggle("dark", theme === Theme.Dark);
}
applyTheme();

export function setTheme(next: Theme) {
  theme = next;
  localStorage.setItem(STORAGE_KEY, next);
  applyTheme();
  listeners.forEach((notify) => notify());
}

/** The current theme. React draws the components that use it again when it changes. */
export function useTheme(): Theme {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => theme,
  );
}
