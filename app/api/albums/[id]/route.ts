import { Album } from "@/app/types";
import { getCurrentUser } from "@/app/lib/session";
import { DB_URL } from "@/app/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const response = await fetch(`${DB_URL}/album/${encodeURIComponent(id)}`, {
    cache: "no-store",
  });

  if (response.status === 404) {
    return NextResponse.json({ error: "Album not found" }, { status: 404 });
  }

  if (!response.ok) {
    return NextResponse.json(
      { error: "Failed to retrieve album" },
      { status: 502 },
    );
  }

  const album: Album = await response.json();
  if (album.visibility === "public") return NextResponse.json(album);
  const user = await getCurrentUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (String(album.owner) !== String(user.id) &&
      !(album.visibility === "shared" && Array.isArray(album.collaborators) && album.collaborators.some((collaborator) => String(collaborator) === String(user.id)))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(album);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const albumResponse = await fetch(`${DB_URL}/album/${encodeURIComponent(id)}`, { cache: "no-store" });
    if (albumResponse.status === 404) return NextResponse.json({ error: "Album not found" }, { status: 404 });
    if (!albumResponse.ok) return NextResponse.json({ error: "Failed to retrieve album" }, { status: 502 });
    const album: Album = await albumResponse.json();
    if (String(album.owner) !== String(user.id)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const response = await fetch(
      `${DB_URL}/album/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
      },
    );

    if (response.status === 404) {
      return NextResponse.json({ error: "Album not found" }, { status: 404 });
    }

    if (!response.ok) {
      return NextResponse.json(
        { error: "Failed to delete album" },
        { status: 502 },
      );
    }

    return NextResponse.json(
      { message: "Album deleted successfully" },
      { status: 200 },
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to delete album" },
      { status: 500 },
    );
  }
}
