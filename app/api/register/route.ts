import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { mkdir, unlink, writeFile } from "fs/promises";
import { NextResponse } from "next/server";
import path from "path";
import { DB_URL } from "@/app/lib/db";
import { publicUser } from "@/app/lib/session";

const MAX_AVATAR_SIZE = 5 * 1024 * 1024; // 5 MB

const allowedImageTypes: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export async function POST(request: Request) {
  let savedAvatarPath: string | null = null;

  try {
    // 1. Read form data
    const formData = await request.formData();

    const username = formData.get("username");
    const password = formData.get("password");
    const passwordConfirmation = formData.get("password_confirmation");
    const avatar = formData.get("avatar");

    // 2. Validate required fields
    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      typeof passwordConfirmation !== "string" ||
      !username.trim() ||
      !password
    ) {
      return NextResponse.json(
        { error: "All required fields must be provided" },
        { status: 400 },
      );
    }

    const normalizedUsername = username.trim();

    if (normalizedUsername.length < 3 || normalizedUsername.length > 30) {
      return NextResponse.json(
        { error: "Username must be 3-30 characters long" },
        { status: 400 },
      );
    }

    if (password.length < 5) {
      return NextResponse.json(
        { error: "Password must be at least 5 characters long" },
        { status: 400 },
      );
    }

    if (bcrypt.truncates(password)) {
      return NextResponse.json(
        { error: "Password is too long for bcrypt" },
        { status: 400 },
      );
    }

    // 3. Check passwords match
    if (password !== passwordConfirmation) {
      return NextResponse.json(
        { error: "Passwords do not match" },
        { status: 400 },
      );
    }

    // 4. Validate avatar
    const avatarFile =
      avatar instanceof File && avatar.size > 0 ? avatar : null;

    if (avatarFile) {
      if (!allowedImageTypes[avatarFile.type]) {
        return NextResponse.json(
          { error: "Only JPG, PNG and WebP images are allowed" },
          { status: 400 },
        );
      }

      if (avatarFile.size > MAX_AVATAR_SIZE) {
        return NextResponse.json(
          { error: "Avatar must be smaller than 5 MB" },
          { status: 400 },
        );
      }
    }

    // 5. Check if username already exists
    const userResponse = await fetch(
      `${DB_URL}/users?username=${encodeURIComponent(normalizedUsername)}`,
      { cache: "no-store" },
    );

    if (!userResponse.ok) {
      throw new Error("Failed to check username");
    }

    const existingUsers = await userResponse.json();

    if (existingUsers.length > 0) {
      return NextResponse.json(
        { error: "Username is already taken" },
        { status: 409 },
      );
    }

    // 6. Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // 7. Save avatar
    let avatarLocation: string | null = null;

    if (avatarFile) {
      const uploadDirectory = path.join(
        process.cwd(),
        "public",
        "uploads",
        "avatars",
      );

      await mkdir(uploadDirectory, { recursive: true });

      const extension = allowedImageTypes[avatarFile.type];
      const filename = `${randomUUID()}${extension}`;

      savedAvatarPath = path.join(uploadDirectory, filename);

      const buffer = Buffer.from(await avatarFile.arrayBuffer());

      await writeFile(savedAvatarPath, buffer);

      avatarLocation = `/uploads/avatars/${filename}`;
    }

    // 8. Create user
    const newUser = {
      username: normalizedUsername,
      password: hashedPassword,
      role: "user",
      avatar: avatarLocation,
    };

    const response = await fetch(`${DB_URL}/users`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(newUser),
    });

    if (!response.ok) {
      throw new Error("Failed to create user");
    }

    const createdUser = await response.json();

    // 9. Return user without password hash
    return NextResponse.json(
      {
        message: "Registration successful",
        user: publicUser(createdUser),
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Registration error:", error);

    // Remove uploaded avatar if registration failed
    if (savedAvatarPath) {
      await unlink(savedAvatarPath).catch(console.error);
    }

    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
