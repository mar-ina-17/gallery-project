import type { ActiveUser, Album, User } from "../types/index.ts";
import { enrichAlbum, validateAlbumName } from "./album-details.ts";

type Fetch = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

type RenameAlbumDependencies = {
  getCurrentUser: (request: Request) => Promise<ActiveUser | null>;
  fetch: Fetch;
  dbUrl: string;
};

export async function renameAlbum(
  request: Request,
  id: string,
  dependencies: RenameAlbumDependencies,
): Promise<Response> {
  const user = await dependencies.getCurrentUser(request);
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const collectionId =
    body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>).collection_id
      : undefined;
  const validation = validateAlbumName(collectionId);
  if ("error" in validation) {
    return Response.json({ error: validation.error }, { status: 400 });
  }

  const albumUrl = `${dependencies.dbUrl}/album/${encodeURIComponent(id)}`;
  const albumResponse = await dependencies.fetch(albumUrl, { cache: "no-store" });
  if (albumResponse.status === 404) {
    return Response.json({ error: "Album not found" }, { status: 404 });
  }
  if (!albumResponse.ok) {
    return Response.json({ error: "Failed to retrieve album" }, { status: 502 });
  }

  const album: Album = await albumResponse.json();
  if (String(album.owner) !== String(user.id)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const usersResponse = await dependencies.fetch(`${dependencies.dbUrl}/users`, {
    cache: "no-store",
  });
  if (!usersResponse.ok) {
    return Response.json({ error: "Failed to retrieve users" }, { status: 502 });
  }
  const users: User[] = await usersResponse.json();

  const updateResponse = await dependencies.fetch(albumUrl, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ collection_id: validation.name }),
  });
  if (!updateResponse.ok) {
    return Response.json({ error: "Failed to rename album" }, { status: 502 });
  }

  const updatedAlbum: Album = await updateResponse.json();
  return Response.json(enrichAlbum(updatedAlbum, users));
}
