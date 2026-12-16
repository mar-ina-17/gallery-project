import type { Album } from "../types";

export function canUserAccessAlbum(
  album: Album,
  userId: string | number,
): boolean {
  if (album.visibility === "public") return true;
  if (String(album.owner) === String(userId)) return true;

  return (
    album.visibility === "shared" &&
    Array.isArray(album.collaborators) &&
    album.collaborators.some((id) => String(id) === String(userId))
  );
}
