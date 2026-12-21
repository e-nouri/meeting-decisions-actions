import { useState } from "react";
import { fakeUsers, type User } from "@/login/fake-users";

const STORAGE_KEY = "user-id";

/** The chosen user. The browser keeps the id, so a reload keeps the user. */
export function useCurrentUser() {
  const [user, setUser] = useState<User | undefined>(() => {
    const id = localStorage.getItem(STORAGE_KEY);
    return fakeUsers.find((candidate) => candidate.id === id);
  });

  return {
    user,
    login(next: User) {
      localStorage.setItem(STORAGE_KEY, next.id);
      setUser(next);
    },
    logout() {
      localStorage.removeItem(STORAGE_KEY);
      setUser(undefined);
    },
  };
}
