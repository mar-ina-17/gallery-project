import type { User } from "@/app/types";
import { getCurrentUser } from "@/app/lib/session";
import { DB_URL } from "@/app/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";

export async function GET(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const idsParam = request.nextUrl.searchParams.get("ids");

    if (!idsParam) {
      return NextResponse.json(
        { error: "User IDs are required" },
        { status: 400 },
      );
    }

    const ids = [...new Set(idsParam.split(",").map(Number))];

    if (ids.some((id) => !Number.isSafeInteger(id) || id <= 0)) {
      return NextResponse.json({ error: "Invalid user IDs" }, { status: 400 });
    }

    const response = await fetch(`${DB_URL}/users`, {
      cache: "no-store",
    });

    if (!response.ok) {
      console.error("JSON Server returned:", response.status);

      return NextResponse.json(
        { error: "Failed to fetch users from JSON Server" },
        { status: 502 },
      );
    }

    const users: User[] = await response.json();

    const filteredUsers = users
      .filter((user) => ids.includes(Number(user.id)))
      .map((user) => ({
        id: user.id,
        username: user.username,
      }));

    return NextResponse.json(filteredUsers, { status: 200 });
  } catch (error) {
    unstable_rethrow(error);
    console.error("GET /api/users error:", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
