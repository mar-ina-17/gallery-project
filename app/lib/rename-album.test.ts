import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";

import type { AlbumDetails } from "../types/index.ts";
import { requestAlbumRename } from "./rename-album.ts";

const originalFetch = globalThis.fetch;

const renamedAlbum: AlbumDetails = {
  id: "album/1",
  collection_id: "Renamed album",
  description: "Description",
  visibility: "private",
  collaborators: [],
  created_at: "2026-12-16T10:00:00.000Z",
  owner: 1,
  size: 0,
  photos: [],
  ownerProfile: { id: 1, username: "owner", avatar: null },
  collaboratorProfiles: [],
};

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("requestAlbumRename", () => {
  test("URL-encodes the ID, sends PATCH JSON, and returns the enriched album", async () => {
    let capturedInput: string | URL | Request | undefined;
    let capturedInit: RequestInit | undefined;
    globalThis.fetch = async (input, init) => {
      capturedInput = input;
      capturedInit = init;
      return Response.json(renamedAlbum);
    };

    const result = await requestAlbumRename("album/1", "Renamed album");

    assert.equal(capturedInput, "/api/albums/album%2F1");
    assert.equal(capturedInit?.method, "PATCH");
    assert.deepEqual(capturedInit?.headers, { "Content-Type": "application/json" });
    assert.deepEqual(JSON.parse(String(capturedInit?.body)), {
      collection_id: "Renamed album",
    });
    assert.deepEqual(result, renamedAlbum);
  });

  test("surfaces the API error message", async () => {
    globalThis.fetch = async () =>
      Response.json({ error: "Only the owner can rename this album" }, { status: 403 });

    await assert.rejects(
      requestAlbumRename("album-1", "New name"),
      /Only the owner can rename this album/,
    );
  });
});
