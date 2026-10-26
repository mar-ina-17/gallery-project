import type { Album, Photo } from "@/app/types";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const ownerParam = request.nextUrl.searchParams.get("owner");

    if (!ownerParam) {
      return NextResponse.json(
        { error: "Owner ID is required" },
        { status: 400 },
      );
    }

    const ownerId = Number(ownerParam);

    if (!Number.isSafeInteger(ownerId) || ownerId <= 0) {
      return NextResponse.json({ error: "Invalid owner ID" }, { status: 400 });
    }

    const response = await fetch("http://localhost:3001/album", {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Failed to retrieve albums");
    }

    const albums: Album[] = await response.json();

    const photos: Photo[] = albums.flatMap((album) =>
      album.photos.filter((photo) => photo.owner === ownerId),
    );

    return NextResponse.json(photos, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Failed to retrieve photos" },
      { status: 500 },
    );
  }
}
