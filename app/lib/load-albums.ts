import type { AlbumDetails } from "@/app/types";

let inFlight: Promise<AlbumDetails[]> | null = null;

export function loadAlbums(): Promise<AlbumDetails[]> {
  if (!inFlight) {
    inFlight = fetch("/api/albums")
      .then(async (response) => {
        if (!response.ok) throw new Error("Failed to load albums");
        return response.json() as Promise<AlbumDetails[]>;
      })
      .finally(() => {
        inFlight = null;
      });
  }
  return inFlight;
}
