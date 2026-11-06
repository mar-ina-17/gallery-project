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
    const searchParam = request.nextUrl.searchParams.get("search");

    if (idsParam === null && searchParam === null) {
      return NextResponse.json(
        { error: "User IDs or a username search are required" },
        { status: 400 },
      );
    }

    const ids = idsParam === null
      ? []
      : [...new Set(idsParam.split(",").map((id) => id.trim()).filter(Boolean))];
    if (idsParam !== null && (ids.length === 0 || ids.length > 50)) {
      return NextResponse.json({ error: "Invalid user IDs" }, { status: 400 });
    }
    const search = searchParam?.trim().toLowerCase() ?? "";
    if (search.length > 50) return NextResponse.json({ error: "Search is too long" }, { status: 400 });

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
      .filter((user) => searchParam !== null
        ? String(user.id) !== String(currentUser.id) && user.username.toLowerCase().includes(search)
        : ids.includes(String(user.id)))
      .slice(0, searchParam !== null ? 8 : 50)
      .map((user) => ({
        id: user.id,
        username: user.username,
        avatar: user.avatar ?? null,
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
