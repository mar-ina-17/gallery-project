import type { ActiveUser, Album } from "../types";
import { enrichAlbum, isUserCollection, validateAlbumName } from "./album-details";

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
  let albumResponse: Response;
  try {
    albumResponse = await dependencies.fetch(albumUrl, { cache: "no-store" });
  } catch {
    return Response.json({ error: "Failed to retrieve album" }, { status: 502 });
  }
  if (albumResponse.status === 404) {
    return Response.json({ error: "Album not found" }, { status: 404 });
  }
  if (!albumResponse.ok) {
    return Response.json({ error: "Failed to retrieve album" }, { status: 502 });
  }

  const album: Album | null = await albumResponse.json().catch(() => null);
  if (!album || typeof album !== "object" || Array.isArray(album)) {
    return Response.json({ error: "Failed to retrieve album" }, { status: 502 });
  }
  if (String(album.owner) !== String(user.id)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  let usersResponse: Response;
  try {
    usersResponse = await dependencies.fetch(`${dependencies.dbUrl}/users`, {
      cache: "no-store",
    });
  } catch {
    return Response.json({ error: "Failed to retrieve users" }, { status: 502 });
  }
  if (!usersResponse.ok) {
    return Response.json({ error: "Failed to retrieve users" }, { status: 502 });
  }
  const users: unknown = await usersResponse.json().catch(() => null);
  if (!isUserCollection(users)) {
    return Response.json({ error: "Failed to retrieve users" }, { status: 502 });
  }

  let updateResponse: Response;
  try {
    updateResponse = await dependencies.fetch(albumUrl, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collection_id: validation.name }),
    });
  } catch {
    return Response.json({ error: "Failed to rename album" }, { status: 502 });
  }
  if (updateResponse.status === 404) {
    return Response.json({ error: "Album not found" }, { status: 404 });
  }
  if (!updateResponse.ok) {
    return Response.json({ error: "Failed to rename album" }, { status: 502 });
  }

  const updatedAlbum: Album | null = await updateResponse.json().catch(() => null);
  if (!updatedAlbum || typeof updatedAlbum !== "object" || Array.isArray(updatedAlbum)) {
    return Response.json({ error: "Failed to rename album" }, { status: 502 });
  }
  return Response.json(enrichAlbum(updatedAlbum, users));
}
