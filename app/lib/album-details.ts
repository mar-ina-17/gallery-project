import type { Album, AlbumDetails, AlbumPerson, User } from "../types";
import { isAlbumUserId } from "./album-access";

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

function isProfileUser(value: unknown): value is User {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const user = value as Partial<User>;
  return (
    (typeof user.id === "string" || typeof user.id === "number") &&
    typeof user.username === "string" &&
    (user.avatar === undefined || user.avatar === null || typeof user.avatar === "string")
  );
}

export function isUserCollection(value: unknown): value is User[] {
  return Array.isArray(value) && value.every(isProfileUser);
}

export function enrichAlbum(album: Album, users: User[]): AlbumDetails {
  const profileUsers = Array.isArray(users) ? users.filter(isProfileUser) : [];
  const owner = profileUsers.find((user) => String(user.id) === String(album.owner));
  const collaboratorIds = new Set(
    album.visibility === "shared" && Array.isArray(album.collaborators)
      ? album.collaborators.filter(isAlbumUserId).map(String)
      : [],
  );

  return {
    ...album,
    ownerProfile: owner ? safeProfile(owner) : null,
    collaboratorProfiles: profileUsers
      .filter((user) => collaboratorIds.has(String(user.id)))
      .map(safeProfile),
  };
}
