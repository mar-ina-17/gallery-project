import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { Album } from "../types";
import { canUserAccessAlbum } from "./album-access";

function makeAlbum(overrides: Partial<Album> = {}): Album {
  return {
    id: "album-1",
    collection_id: "Album",
    description: "Description",
    visibility: "private",
    collaborators: [],
    created_at: "2026-12-16T10:00:00.000Z",
    owner: "owner-1",
    size: 0,
    photos: [],
    ...overrides,
  };
}

describe("canUserAccessAlbum", () => {
  test("allows an unrelated signed-in user to see a public album", () => {
    const album = makeAlbum({ visibility: "public" });

    assert.equal(canUserAccessAlbum(album, "viewer-1"), true);
  });

  test("allows the owner to see a private album", () => {
    const album = makeAlbum({ visibility: "private" });

    assert.equal(canUserAccessAlbum(album, "owner-1"), true);
  });

  test("hides another user's private album", () => {
    const album = makeAlbum({ visibility: "private" });

    assert.equal(canUserAccessAlbum(album, "viewer-1"), false);
  });

  test("allows a shared album's owner and collaborators", () => {
    const album = makeAlbum({
      visibility: "shared",
      collaborators: ["collaborator-1"],
    });

    assert.equal(canUserAccessAlbum(album, "owner-1"), true);
    assert.equal(canUserAccessAlbum(album, "collaborator-1"), true);
  });

  test("hides a shared album from an unrelated user", () => {
    const album = makeAlbum({
      visibility: "shared",
      collaborators: ["collaborator-1"],
    });

    assert.equal(canUserAccessAlbum(album, "viewer-1"), false);
  });

  test("handles a missing collaborator list without throwing", () => {
    const album = makeAlbum({ visibility: "shared" }) as Partial<Album>;
    Reflect.deleteProperty(album, "collaborators");

    assert.equal(canUserAccessAlbum(album as Album, "viewer-1"), false);
  });

  test("ignores malformed collaborator entries without granting access or throwing", () => {
    const album = makeAlbum({
      visibility: "shared",
      collaborators: [
        ["viewer-1"],
        { toString: 0 },
      ] as unknown as Album["collaborators"],
    });

    assert.equal(canUserAccessAlbum(album, "viewer-1"), false);
  });

  test("still recognizes a valid collaborator beside malformed entries", () => {
    const album = makeAlbum({
      visibility: "shared",
      collaborators: [
        { toString: 0 },
        "viewer-1",
      ] as unknown as Album["collaborators"],
    });

    assert.equal(canUserAccessAlbum(album, "viewer-1"), true);
  });

  test("compares numeric and string user IDs as equal", () => {
    const ownedAlbum = makeAlbum({ owner: 2 });
    const sharedAlbum = makeAlbum({
      visibility: "shared",
      collaborators: [3],
    });

    assert.equal(canUserAccessAlbum(ownedAlbum, "2"), true);
    assert.equal(canUserAccessAlbum(sharedAlbum, "3"), true);
  });
});
