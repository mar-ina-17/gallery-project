import { getCurrentUser, revokeUserSessions, clearSessionCookie } from "@/app/lib/session";
import { DB_URL } from "@/app/lib/db";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export async function PATCH(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json().catch(() => null);
    if (typeof body?.currentPassword !== "string" || typeof body?.newPassword !== "string") {
      return NextResponse.json({ error: "Both passwords are required" }, { status: 400 });
    }
    if (!(await bcrypt.compare(body.currentPassword, user.password))) {
      return NextResponse.json({ error: "Current password is incorrect" }, { status: 403 });
    }
    if (body.newPassword.length < 8 || bcrypt.truncates(body.newPassword)) {
      return NextResponse.json({ error: "New password must be at least 8 characters and within bcrypt's length limit" }, { status: 400 });
    }
    const password = await bcrypt.hash(body.newPassword, 12);
    const updated = await fetch(`${DB_URL}/users/${encodeURIComponent(user.id)}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password, sessionVersion: randomUUID() }),
    });
    if (!updated.ok) throw new Error("Failed to update password");
    await revokeUserSessions(user.id);
    const response = NextResponse.json({ message: "Password updated. Please log in again." });
    clearSessionCookie(response);
    return response;
  } catch {
    return NextResponse.json({ error: "Failed to update password" }, { status: 502 });
  }
}
