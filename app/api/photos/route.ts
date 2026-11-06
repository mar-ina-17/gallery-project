import type { Album } from "@/app/types";
import { getCurrentUser } from "@/app/lib/session";
import { DB_URL } from "@/app/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const albumsResponse = await fetch(`${DB_URL}/album`, { cache: "no-store" });

    if (!albumsResponse.ok) {
      throw new Error("Failed to retrieve photos");
    }

    const albums: Album[] = await albumsResponse.json();

    const albumPhotos = albums.flatMap((album) =>
      album.photos
        .filter((photo) => String(photo.owner) === String(user.id))
        .map((photo) => ({ ...photo, album_id: album.id })),
    );

    return NextResponse.json(albumPhotos, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Failed to retrieve photos" },
      { status: 500 },
    );
  }
}
