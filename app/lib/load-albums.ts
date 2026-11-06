import type { Album } from "@/app/types";

let inFlight: Promise<Album[]> | null = null;

export function loadAlbums(): Promise<Album[]> {
  if (!inFlight) {
    inFlight = fetch("/api/albums")
      .then(async (response) => {
        if (!response.ok) throw new Error("Failed to load albums");
        return response.json() as Promise<Album[]>;
      })
      .finally(() => {
        inFlight = null;
      });
  }
  return inFlight;
}
