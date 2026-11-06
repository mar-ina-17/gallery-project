import { DB_URL } from "@/app/lib/db";
import { withAlbumLock } from "@/app/lib/album-lock";
import { photoFileError, removePhotoFile, savePhotoFile } from "@/app/lib/photo-files";
import { getCurrentUser } from "@/app/lib/session";
import type { Album, Photo } from "@/app/types";
import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  let uploaded: string | null = null;
  try {
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    return await withAlbumLock(id, async () => {
    const found = await fetch(`${DB_URL}/album/${encodeURIComponent(id)}`, { cache: "no-store" });
    if (found.status === 404) return NextResponse.json({ error: "Album not found" }, { status: 404 });
    if (!found.ok) return NextResponse.json({ error: "Failed to load album" }, { status: 502 });
    const album: Album = await found.json();
    const owns = String(album.owner) === String(user.id);
    const collaborates = album.visibility === "shared" && Array.isArray(album.collaborators) && album.collaborators.some((value) => String(value) === String(user.id));
    if (!owns && !collaborates) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const input = (await request.formData()).get("photo");
    if (!(input instanceof File)) return NextResponse.json({ error: "Choose an image to upload" }, { status: 400 });
    const error = photoFileError(input);
    if (error) return NextResponse.json({ error }, { status: 400 });
    try {
      uploaded = await savePhotoFile(input);
    } catch (cause) {
      if (cause instanceof Error && cause.message === "File content does not match its image type") {
        return NextResponse.json({ error: cause.message }, { status: 400 });
      }
      throw cause;
    }
    const photo: Photo = {
      id: randomUUID(), owner: user.id, visibility: album.visibility,
      added_at: new Date().toISOString(), size: input.size,
      format: input.type === "image/jpeg" ? "jpg" : input.type.split("/")[1],
      location: uploaded,
    };
    const photos = [...(album.photos ?? []), photo];
    const updated = await fetch(`${DB_URL}/album/${encodeURIComponent(id)}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photos, size: photos.reduce((total, item) => total + item.size, 0) }),
    });
    if (!updated.ok) throw new Error("Failed to save photo");
    return NextResponse.json({ photo, album: await updated.json() }, { status: 201 });
    });
  } catch {
    if (uploaded) await removePhotoFile(uploaded).catch(console.error);
    return NextResponse.json({ error: "Failed to add photo" }, { status: 502 });
  }
}
