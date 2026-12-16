"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import type { User } from "./types";

interface UsersState {
  status: "loading" | "ready" | "error";
  users: User[];
}

export function useUsers() {
  const [state, setState] = useState<UsersState>({ status: "loading", users: [] });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    api
      .get<User[]>("/users")
      .then((users) => {
        if (active) setState({ status: "ready", users });
      })
      .catch(() => {
        if (active) setState({ status: "error", users: [] });
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const reload = useCallback(() => {
    setState({ status: "loading", users: [] });
    setAttempt((current) => current + 1);
  }, []);

  return { ...state, reload };
}
