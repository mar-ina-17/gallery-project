import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { Album, User } from "../types";
import { enrichAlbum, validateAlbumName } from "./album-details";

const album: Album = {
  id: "album-1",
  collection_id: "Current name",
  description: "A shared album",
  visibility: "shared",
  collaborators: [1, "3", 404],
  created_at: "2026-12-16T10:00:00.000Z",
  owner: 2,
  size: 1024,
  photos: [],
};

const users: User[] = [
  { id: "1", username: "alice", password: "secret-a", role: "user" },
  {
    id: "2",
    username: "owner",
    password: "secret-owner",
    role: "user",
    avatar: "/owner.jpg",
  },
  {
    id: 3,
    username: "bob",
    password: "secret-b",
    role: "user",
    avatar: null,
  },
];

describe("validateAlbumName", () => {
  test("trims a valid album name", () => {
    assert.deepEqual(validateAlbumName("  Holiday photos  "), {
      name: "Holiday photos",
    });
  });

  test("rejects blank, non-string, and overlong album names", () => {
    const error = { error: "Album name must be between 1 and 80 characters" };

    assert.deepEqual(validateAlbumName("   "), error);
    assert.deepEqual(validateAlbumName(42), error);
    assert.deepEqual(validateAlbumName("a".repeat(81)), error);
  });
});

describe("enrichAlbum", () => {
  test("resolves mixed ID types and exposes only safe profile fields", () => {
    const result = enrichAlbum(album, users);

    assert.deepEqual(result.ownerProfile, {
      id: "2",
      username: "owner",
      avatar: "/owner.jpg",
    });
    assert.deepEqual(result.collaboratorProfiles, [
      { id: "1", username: "alice", avatar: null },
      { id: 3, username: "bob", avatar: null },
    ]);
    assert.equal("password" in result.ownerProfile!, false);
    assert.equal("role" in result.collaboratorProfiles[0], false);
    assert.deepEqual(result.photos, []);
  });

  test("omits missing profiles without mutating its inputs", () => {
    const originalAlbum = structuredClone(album);
    const originalUsers = structuredClone(users);
    const result = enrichAlbum({ ...album, owner: "missing" }, users);

    assert.equal(result.ownerProfile, null);
    assert.equal(result.collaboratorProfiles.length, 2);
    assert.deepEqual(album, originalAlbum);
    assert.deepEqual(users, originalUsers);
  });

  test("never exposes stale collaborators on a public or private album", () => {
    const publicResult = enrichAlbum({ ...album, visibility: "public" }, users);
    const privateResult = enrichAlbum({ ...album, visibility: "private" }, users);

    assert.deepEqual(publicResult.collaboratorProfiles, []);
    assert.deepEqual(privateResult.collaboratorProfiles, []);
  });

  test("handles an album whose collaborator list is missing", () => {
    const malformedAlbum = { ...album } as Partial<Album>;
    Reflect.deleteProperty(malformedAlbum, "collaborators");

    const result = enrichAlbum(malformedAlbum as Album, users);

    assert.deepEqual(result.collaboratorProfiles, []);
    assert.equal(result.ownerProfile?.username, "owner");
  });

  test("ignores malformed collaborator entries during enrichment", () => {
    const malformedAlbum = {
      ...album,
      collaborators: [
        { toString: 0 },
        "3",
      ] as unknown as Album["collaborators"],
    };

    const result = enrichAlbum(malformedAlbum, users);

    assert.deepEqual(result.collaboratorProfiles, [
      { id: 3, username: "bob", avatar: null },
    ]);
  });
});
