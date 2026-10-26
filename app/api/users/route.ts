import type { User } from "@/app/types";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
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

    const response = await fetch("http://localhost:3001/users", {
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
    console.error("GET /api/users error:", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
