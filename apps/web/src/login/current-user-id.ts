const STORAGE_KEY = "user-id";

/** The browser keeps only the id of the chosen user. */
export const readUserId = () => localStorage.getItem(STORAGE_KEY);
export const saveUserId = (id: string) => localStorage.setItem(STORAGE_KEY, id);
export const removeUserId = () => localStorage.removeItem(STORAGE_KEY);
