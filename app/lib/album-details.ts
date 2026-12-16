import type { Album, AlbumDetails, AlbumPerson, User } from "../types/index.ts";

const INVALID_ALBUM_NAME = "Album name must be between 1 and 80 characters";

export function validateAlbumName(
  value: unknown,
): { name: string } | { error: string } {
  if (typeof value !== "string") return { error: INVALID_ALBUM_NAME };

  const name = value.trim();
  if (!name || name.length > 80) return { error: INVALID_ALBUM_NAME };

  return { name };
}

function safeProfile(user: User): AlbumPerson {
  return {
    id: user.id,
    username: user.username,
    avatar: user.avatar ?? null,
  };
}

export function enrichAlbum(album: Album, users: User[]): AlbumDetails {
  const owner = users.find((user) => String(user.id) === String(album.owner));
  const collaboratorIds = new Set(album.collaborators.map(String));

  return {
    ...album,
    ownerProfile: owner ? safeProfile(owner) : null,
    collaboratorProfiles: users
      .filter((user) => collaboratorIds.has(String(user.id)))
      .map(safeProfile),
  };
}
