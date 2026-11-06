import type { Album, Photo } from "@/app/types";
import { getCurrentUser } from "@/app/lib/session";
import { DB_URL } from "@/app/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const response = await fetch(`${DB_URL}/album`, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Failed to retrieve albums");
    }

    const albums: Album[] = await response.json();

    const photos: Photo[] = albums.flatMap((album) =>
      album.photos.filter((photo) => String(photo.owner) === String(user.id)),
    );

    return NextResponse.json(photos, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Failed to retrieve photos" },
      { status: 500 },
    );
  }
}
