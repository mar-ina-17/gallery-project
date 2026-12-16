import { Album } from "@/app/types";
import { getCurrentUser } from "@/app/lib/session";
import { DB_URL } from "@/app/lib/db";
import { withAlbumLock } from "@/app/lib/album-lock";
import { enrichAlbum, isUserCollection } from "@/app/lib/album-details";
import { renameAlbum } from "@/app/lib/album-route";
import { backupPhotoFile, removePhotoFile, restorePhotoFile } from "@/app/lib/photo-files";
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
  if (album.visibility !== "public") {
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (String(album.owner) !== String(user.id) &&
        !(album.visibility === "shared" && Array.isArray(album.collaborators) && album.collaborators.some((collaborator) => String(collaborator) === String(user.id)))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const usersResponse = await fetch(`${DB_URL}/users`, { cache: "no-store" });
  if (!usersResponse.ok) {
    return NextResponse.json(
      { error: "Failed to retrieve users" },
      { status: 502 },
    );
  }
  const users: unknown = await usersResponse.json().catch(() => null);
  if (!isUserCollection(users)) {
    return NextResponse.json(
      { error: "Failed to retrieve users" },
      { status: 502 },
    );
  }

  return NextResponse.json(enrichAlbum(album, users));
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return renameAlbum(request, id, {
    getCurrentUser: (routeRequest) => getCurrentUser(routeRequest as NextRequest),
    fetch,
    dbUrl: DB_URL,
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return await withAlbumLock(id, async () => {
    const albumResponse = await fetch(`${DB_URL}/album/${encodeURIComponent(id)}`, { cache: "no-store" });
    if (albumResponse.status === 404) return NextResponse.json({ error: "Album not found" }, { status: 404 });
    if (!albumResponse.ok) return NextResponse.json({ error: "Failed to retrieve album" }, { status: 502 });
    const album: Album = await albumResponse.json();
    if (String(album.owner) !== String(user.id)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const files = await Promise.all((album.photos ?? []).map(async (photo) => ({
      location: photo.location, bytes: await backupPhotoFile(photo.location),
    })));
    try {
      for (const file of files) await removePhotoFile(file.location);
      const response = await fetch(`${DB_URL}/album/${encodeURIComponent(id)}`, { method: "DELETE" });

    if (!response.ok) {
      await Promise.all(files.map((file) => restorePhotoFile(file.location, file.bytes)));
      return NextResponse.json(
        { error: response.status === 404 ? "Album not found" : "Failed to delete album" },
        { status: response.status === 404 ? 404 : 502 },
      );
    }

    return NextResponse.json(
      { message: "Album deleted successfully" },
      { status: 200 },
    );
    } catch (error) {
      await Promise.all(files.map((file) => restorePhotoFile(file.location, file.bytes)));
      throw error;
    }
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete album" },
      { status: 500 },
    );
  }
}
