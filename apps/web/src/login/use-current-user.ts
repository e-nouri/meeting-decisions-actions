import { useState } from "react";
import type { User } from "@/login/users";

const STORAGE_KEY = "user-id";

/** The chosen user. The browser keeps only the id, so a reload keeps the user. The rest comes from the API. */
export function useCurrentUser(users: User[] | undefined) {
  const [id, setId] = useState(() => localStorage.getItem(STORAGE_KEY));

  return {
    user: users?.find((user) => user.id === id),
    login(next: User) {
      localStorage.setItem(STORAGE_KEY, next.id);
      setId(next.id);
    },
    logout() {
      localStorage.removeItem(STORAGE_KEY);
      setId(null);
    },
  };
}
