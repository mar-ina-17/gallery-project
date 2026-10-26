import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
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

  const users = await Promise.all(
    ids.map(async (id) => {
      const response = await fetch(`http://localhost:3001/users/${id}`, {
        cache: "no-store",
      });

      if (!response.ok) return null;

      const user = await response.json();

      return {
        id: user.id,
        username: user.username,
      };
    }),
  );

  return NextResponse.json(users.filter(Boolean));
}
