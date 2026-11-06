import { clearSessionCookie, revokeSession, sessionCookie } from "@/app/lib/session";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    await revokeSession(sessionCookie(request));
    const response = NextResponse.json({ message: "Logged out" });
    clearSessionCookie(response);
    return response;
  } catch {
    return NextResponse.json({ error: "Failed to log out" }, { status: 502 });
  }
}
