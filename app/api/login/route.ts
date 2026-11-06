import type { User } from "@/app/types";
import { createSession, publicUser } from "@/app/lib/session";
import { DB_URL } from "@/app/lib/db";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();

    const username = formData.get("username");
    const password = formData.get("password");

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !password
    ) {
      return NextResponse.json(
        { error: "Username and password are required" },
        { status: 400 },
      );
    }

    const response = await fetch(
      `${DB_URL}/users?username=${encodeURIComponent(username)}`,
      {
        method: "GET",
        cache: "no-store",
      },
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "Failed to retrieve user" },
        { status: 502 },
      );
    }

    const users: User[] = await response.json();

    const user = users.find((u) => u.username === username);

    if (!user) {
      return NextResponse.json(
        { error: "Invalid username or password" },
        { status: 401 },
      );
    }

    // Compare entered password against stored hash
    const passwordMatches = await bcrypt.compare(password, user.password);

    if (!passwordMatches) {
      return NextResponse.json(
        { error: "Invalid username or password" },
        { status: 401 },
      );
    }
    const result = NextResponse.json(
      {
        message: "Login successful",
        user: publicUser(user),
      },
      { status: 200 },
    );
    await createSession(user, result);
    return result;
  } catch (error) {
    console.error("Login error:", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
