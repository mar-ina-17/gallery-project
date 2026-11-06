import type { ActiveUser, User } from "@/app/types";
import { NextRequest, NextResponse } from "next/server";
import { createToken, hashToken } from "./session-token";
import { DB_URL } from "./db";

const COOKIE_NAME = "gallery_session";
const SESSION_AGE = 7 * 24 * 60 * 60;

type Session = { id: string; userId: number | string; tokenHash: string; expiresAt: string; sessionVersion?: string | null };

export function publicUser(user: User): ActiveUser {
  return { id: user.id, username: user.username, avatar: user.avatar ?? null, role: user.role };
}

export async function getUserById(id: number | string): Promise<User | null> {
  const response = await fetch(`${DB_URL}/users/${encodeURIComponent(id)}`, { cache: "no-store" });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Failed to fetch user");
  return response.json();
}

export async function getCurrentUser(request: NextRequest): Promise<User | null> {
  return getUserByToken(request.cookies.get(COOKIE_NAME)?.value);
}

export async function getUserByToken(token?: string): Promise<User | null> {
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  const response = await fetch(`${DB_URL}/sessions?tokenHash=${hashToken(token)}`, { cache: "no-store" });
  if (!response.ok) throw new Error("Failed to fetch session");
  const sessions: Session[] = await response.json();
  const session = sessions.find((item) => item.tokenHash === hashToken(token));
  if (!session || Date.parse(session.expiresAt) <= Date.now()) return null;
  const user = await getUserById(session.userId);
  if (!user || (session.sessionVersion ?? null) !== (user.sessionVersion ?? null)) return null;
  return user;
}

export async function createSession(user: User, response: NextResponse): Promise<void> {
  const token = createToken();
  const expiresAt = new Date(Date.now() + SESSION_AGE * 1000);
  const stored = await fetch(`${DB_URL}/sessions`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: user.id, tokenHash: hashToken(token), expiresAt: expiresAt.toISOString(), sessionVersion: user.sessionVersion ?? null }),
  });
  if (!stored.ok) throw new Error("Failed to create session");
  response.cookies.set(COOKIE_NAME, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", expires: expiresAt });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(COOKIE_NAME, "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
}

export async function revokeSession(token?: string): Promise<void> {
  if (!token) return;
  const response = await fetch(`${DB_URL}/sessions?tokenHash=${hashToken(token)}`, { cache: "no-store" });
  if (!response.ok) throw new Error("Failed to fetch session");
  const sessions: Session[] = await response.json();
  for (const session of sessions) {
    const deleted = await fetch(`${DB_URL}/sessions/${encodeURIComponent(session.id)}`, { method: "DELETE" });
    if (!deleted.ok && deleted.status !== 404) throw new Error("Failed to revoke session");
  }
}

export async function revokeUserSessions(userId: number | string): Promise<void> {
  const response = await fetch(`${DB_URL}/sessions?userId=${encodeURIComponent(userId)}`, { cache: "no-store" });
  if (!response.ok) throw new Error("Failed to fetch sessions");
  const sessions: Session[] = await response.json();
  for (const session of sessions) {
    const deleted = await fetch(`${DB_URL}/sessions/${encodeURIComponent(session.id)}`, { method: "DELETE" });
    if (!deleted.ok && deleted.status !== 404) throw new Error("Failed to revoke session");
  }
}

export function sessionCookie(request: NextRequest): string | undefined {
  return request.cookies.get(COOKIE_NAME)?.value;
}
