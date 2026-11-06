"use client";

import type { ActiveUser } from "@/app/types";
import { createContext, useContext } from "react";

const SessionContext = createContext<ActiveUser | null>(null);

export function SessionProvider({ user, children }: { user: ActiveUser; children: React.ReactNode }) {
  return <SessionContext.Provider value={user}>{children}</SessionContext.Provider>;
}

export function useActiveUser(): ActiveUser {
  const user = useContext(SessionContext);
  if (!user) throw new Error("SessionProvider is missing");
  return user;
}
