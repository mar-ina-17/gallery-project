import type { Album } from "../types";

export function isAlbumUserId(value: unknown): value is string | number {
  return (
    (typeof value === "string" && value.trim().length > 0) ||
    (typeof value === "number" && Number.isSafeInteger(value) && value > 0)
  );
}

export function canUserAccessAlbum(
  album: Album,
  userId: string | number,
): boolean {
  if (album.visibility === "public") return true;
  if (String(album.owner) === String(userId)) return true;

  return (
    album.visibility === "shared" &&
    Array.isArray(album.collaborators) &&
    album.collaborators.some(
      (id) => isAlbumUserId(id) && String(id) === String(userId),
    )
  );
}
