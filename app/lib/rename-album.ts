import type { Album, AlbumDetails } from "../types/index.ts";
import { readApiError } from "./api-error.ts";

export async function requestAlbumRename(
  albumId: Album["id"],
  name: string,
): Promise<AlbumDetails> {
  const response = await fetch(`/api/albums/${encodeURIComponent(albumId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ collection_id: name }),
  });

  if (!response.ok) {
    throw new Error(await readApiError(response, "Could not rename album"));
  }

  return response.json() as Promise<AlbumDetails>;
}
