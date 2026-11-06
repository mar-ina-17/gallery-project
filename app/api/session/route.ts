import { getCurrentUser, publicUser } from "@/app/lib/session";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ user: publicUser(user) });
  } catch {
    return NextResponse.json({ error: "Failed to load session" }, { status: 502 });
  }
}
