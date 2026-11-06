import { avatarError, removeAvatar, saveAvatar } from "@/app/lib/avatar";
import { DB_URL } from "@/app/lib/db";
import { withAlbumLock } from "@/app/lib/album-lock";
import { backupPhotoFile, removePhotoFile, restorePhotoFile } from "@/app/lib/photo-files";
import { getCurrentUser, publicUser, revokeUserSessions } from "@/app/lib/session";
import type { Album, User } from "@/app/types";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";


export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ user: publicUser(user) });
  } catch {
    return NextResponse.json({ error: "Failed to load user" }, { status: 502 });
  }
}

export async function PATCH(request: NextRequest) {
  let uploaded: string | null = null;
  try {
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const data = await request.formData();
    const name = data.get("username");
    const avatar = data.get("avatar");
    if (typeof name !== "string" || name.trim().length < 3 || name.trim().length > 30) {
      return NextResponse.json({ error: "Username must be 3-30 characters long" }, { status: 400 });
    }
    const username = name.trim();
    if (avatar !== null && !(avatar instanceof File)) {
      return NextResponse.json({ error: "Invalid avatar" }, { status: 400 });
    }
    if (avatar instanceof File && avatar.size > 0) {
      const error = avatarError(avatar);
      if (error) return NextResponse.json({ error }, { status: 400 });
    }
    if (username !== user.username) {
      const lookup = await fetch(`${DB_URL}/users?username=${encodeURIComponent(username)}`, { cache: "no-store" });
      if (!lookup.ok) throw new Error("Failed to check username");
      const matches: User[] = await lookup.json();
      if (matches.some((other) => String(other.id) !== String(user.id))) {
        return NextResponse.json({ error: "Username is already taken" }, { status: 409 });
      }
    }
    if (avatar instanceof File && avatar.size > 0) uploaded = await saveAvatar(avatar);
    const result = await fetch(`${DB_URL}/users/${encodeURIComponent(user.id)}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, ...(uploaded ? { avatar: uploaded } : {}) }),
    });
    if (!result.ok) throw new Error("Failed to update user");
    const updated: User = await result.json();
    if (uploaded) await removeAvatar(user.avatar).catch(console.error);
    return NextResponse.json({ user: publicUser(updated), message: "Profile updated" });
  } catch {
    if (uploaded) await removeAvatar(uploaded).catch(() => {});
    return NextResponse.json({ error: "Failed to update profile" }, { status: 502 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json().catch(() => null);
    if (typeof body?.password !== "string" || body.confirm !== "DELETE") {
      return NextResponse.json({ error: "Password and DELETE confirmation are required" }, { status: 400 });
    }
    if (!(await bcrypt.compare(body.password, user.password))) {
      return NextResponse.json({ error: "Current password is incorrect" }, { status: 403 });
    }
    const albumsResponse = await fetch(`${DB_URL}/album`, { cache: "no-store" });
    if (!albumsResponse.ok) throw new Error("Failed to load albums");
    const albums: Album[] = await albumsResponse.json();
    for (const album of albums) {
      await withAlbumLock(album.id, async () => {
      const fresh = await fetch(`${DB_URL}/album/${encodeURIComponent(album.id)}`, { cache: "no-store" });
      if (fresh.status === 404) return;
      if (!fresh.ok) throw new Error("Failed to load album");
      const current: Album = await fresh.json();
      let response: Response;
      let removedLocations: string[];
      if (String(current.owner) === String(user.id)) {
        removedLocations = (current.photos ?? []).map((photo) => photo.location);
      } else {
        const existingPhotos = Array.isArray(current.photos) ? current.photos : [];
        const existingCollaborators = Array.isArray(current.collaborators) ? current.collaborators : [];
        const photos = existingPhotos.filter((photo) => String(photo.owner) !== String(user.id));
        removedLocations = existingPhotos.filter((photo) => String(photo.owner) === String(user.id)).map((photo) => photo.location);
        const collaborators = existingCollaborators.filter((id) => String(id) !== String(user.id));
        if (photos.length === existingPhotos.length && collaborators.length === existingCollaborators.length) return;
      }
      const backups = await Promise.all(removedLocations.map(async (location) => ({ location, bytes: await backupPhotoFile(location) })));
      try {
        for (const item of backups) await removePhotoFile(item.location);
        if (String(current.owner) === String(user.id)) {
          response = await fetch(`${DB_URL}/album/${encodeURIComponent(current.id)}`, { method: "DELETE" });
        } else {
          const photos = current.photos.filter((photo) => String(photo.owner) !== String(user.id));
          const collaborators = current.collaborators.filter((id) => String(id) !== String(user.id));
          response = await fetch(`${DB_URL}/album/${encodeURIComponent(current.id)}`, {
            method: "PATCH", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ photos, collaborators, size: photos.reduce((total, photo) => total + photo.size, 0) }),
          });
        }
        if (!response.ok && response.status !== 404) throw new Error("Failed to clean gallery data");
      } catch (error) {
        await Promise.all(backups.map((item) => restorePhotoFile(item.location, item.bytes)));
        throw error;
      }
      });
    }
    await removeAvatar(user.avatar);
    await revokeUserSessions(user.id);
    const deletion = await fetch(`${DB_URL}/users/${encodeURIComponent(user.id)}`, { method: "DELETE" });
    if (!deletion.ok) throw new Error("Failed to delete user");
    const response = NextResponse.json({ message: "Account deleted" });
    response.cookies.set("gallery_session", "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
    return response;
  } catch {
    return NextResponse.json({ error: "Failed to delete account; please retry" }, { status: 502 });
  }
}
