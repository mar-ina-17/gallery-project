import { DB_URL } from "@/app/lib/db";
import { withAlbumLock } from "@/app/lib/album-lock";
import { backupPhotoFile, removePhotoFile, restorePhotoFile } from "@/app/lib/photo-files";
import { getCurrentUser } from "@/app/lib/session";
import type { Album } from "@/app/types";
import { NextRequest, NextResponse } from "next/server";

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string; photoId: string }> }) {
  try {
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id, photoId } = await params;
    return await withAlbumLock(id, async () => {
    const found = await fetch(`${DB_URL}/album/${encodeURIComponent(id)}`, { cache: "no-store" });
    if (found.status === 404) return NextResponse.json({ error: "Album not found" }, { status: 404 });
    if (!found.ok) return NextResponse.json({ error: "Failed to load album" }, { status: 502 });
    const album: Album = await found.json();
    const photo = album.photos?.find((item) => String(item.id) === photoId);
    if (!photo) return NextResponse.json({ error: "Photo not found" }, { status: 404 });
    if (String(photo.owner) !== String(user.id)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const backup = await backupPhotoFile(photo.location);
    await removePhotoFile(photo.location);
    const photos = album.photos.filter((item) => String(item.id) !== photoId);
    let updated: Response;
    try {
      updated = await fetch(`${DB_URL}/album/${encodeURIComponent(id)}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photos, size: photos.reduce((total, item) => total + item.size, 0) }),
      });
      if (!updated.ok) throw new Error("Failed to update album");
    } catch {
      await restorePhotoFile(photo.location, backup);
      throw new Error("Failed to update album");
    }
    return NextResponse.json({ album: await updated.json() });
    });
  } catch {
    return NextResponse.json({ error: "Failed to remove photo" }, { status: 502 });
  }
}
