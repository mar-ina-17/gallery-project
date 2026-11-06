import { Album } from "@/app/types";
import { getCurrentUser } from "@/app/lib/session";
import { DB_URL } from "@/app/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const response = await fetch(`${DB_URL}/album`, {
    cache: "no-store",
  });

  if (!response.ok) {
    return NextResponse.json(
      { error: "Failed to retrieve albums" },
      { status: 502 },
    );
  }

  const allAlbums: Album[] = await response.json();
  const albums = allAlbums.filter((album) =>
    String(album.owner) === String(user.id) ||
    (album.visibility === "shared" && Array.isArray(album.collaborators) &&
      album.collaborators.some((id) => String(id) === String(user.id))),
  );

  return NextResponse.json(albums);
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();

    if (typeof body.collection_id !== "string" || !body.collection_id.trim()) {
      return NextResponse.json(
        { error: "Collection ID is required" },
        { status: 400 },
      );
    }
    if (!["public", "private", "shared"].includes(body.visibility ?? "private") ||
        (body.visibility === "shared" && (!Array.isArray(body.collaborators) ||
          body.collaborators.some((id: unknown) => !Number.isSafeInteger(Number(id)) || Number(id) <= 0)))) {
      return NextResponse.json({ error: "Invalid visibility or collaborators" }, { status: 400 });
    }

    const album = {
      collection_id: body.collection_id,
      description: body.description ?? "",
      visibility: body.visibility ?? "private",
      collaborators:
        body.visibility === "shared" ? (body.collaborators ?? []) : [],
      created_at: new Date().toISOString(),
      owner: user.id,
      size: 0,
      photos: [],
    };

    const response = await fetch(`${DB_URL}/album`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(album),
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "Failed to create album" },
        { status: 502 },
      );
    }

    const createdAlbum: Album = await response.json();

    return NextResponse.json(createdAlbum, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create album" },
      { status: 500 },
    );
  }
}
