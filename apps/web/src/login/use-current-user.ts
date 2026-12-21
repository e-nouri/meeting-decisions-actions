import { useState } from "react";
import { readUserId, removeUserId, saveUserId } from "@/login/current-user-id";
import type { User } from "@/login/users";

/** The chosen user. A reload keeps the user. The name and the rest come from the API. */
export function useCurrentUser(users: User[] | undefined) {
  const [id, setId] = useState(readUserId);

  return {
    user: users?.find((user) => user.id === id),
    login(next: User) {
      saveUserId(next.id);
      setId(next.id);
    },
    logout() {
      removeUserId();
      setId(null);
    },
  };
}
