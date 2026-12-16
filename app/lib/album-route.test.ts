import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { ActiveUser, Album, User } from "../types";
import { renameAlbum } from "./album-route";

const currentUser: ActiveUser = { id: "owner-1", username: "owner" };
const album: Album = {
  id: "album/1",
  collection_id: "Old name",
  description: "Description",
  visibility: "shared",
  collaborators: ["collaborator-1"],
  created_at: "2026-12-16T10:00:00.000Z",
  owner: "owner-1",
  size: 0,
  photos: [],
};
const users: User[] = [
  { id: "owner-1", username: "owner", password: "hidden", role: "user" },
  {
    id: "collaborator-1",
    username: "friend",
    password: "hidden-too",
    role: "user",
  },
];

function requestWithName(collection_id: unknown) {
  return new Request("http://localhost/api/albums/album%2F1", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ collection_id }),
  });
}

function jsonResponse(body: unknown, status = 200) {
  return Response.json(body, { status });
}

describe("renameAlbum", () => {
  test("returns 401 when there is no active user", async () => {
    const response = await renameAlbum(requestWithName("New name"), "album/1", {
      getCurrentUser: async () => null,
      fetch: async () => {
        throw new Error("fetch must not run");
      },
      dbUrl: "http://database",
    });

    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: "Unauthorized" });
  });

  test("returns 400 for every invalid album name without reading the album", async (t) => {
    for (const [label, value] of [
      ["blank", "   "],
      ["non-string", 42],
      ["overlong", "a".repeat(81)],
    ] as const) {
      await t.test(label, async () => {
        const response = await renameAlbum(requestWithName(value), "album/1", {
          getCurrentUser: async () => currentUser,
          fetch: async () => {
            throw new Error("fetch must not run");
          },
          dbUrl: "http://database",
        });

        assert.equal(response.status, 400);
        assert.deepEqual(await response.json(), {
          error: "Album name must be between 1 and 80 characters",
        });
      });
    }
  });

  test("returns 404 when the album does not exist", async () => {
    const response = await renameAlbum(requestWithName("New name"), "missing", {
      getCurrentUser: async () => currentUser,
      fetch: async () => jsonResponse({}, 404),
      dbUrl: "http://database",
    });

    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { error: "Album not found" });
  });

  test("returns 403 when a collaborator is not the owner", async () => {
    const response = await renameAlbum(requestWithName("New name"), "album/1", {
      getCurrentUser: async () => ({ id: "collaborator-1", username: "friend" }),
      fetch: async () => jsonResponse(album),
      dbUrl: "http://database",
    });

    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: "Forbidden" });
  });

  test("returns 502 when the album cannot be read", async () => {
    const response = await renameAlbum(requestWithName("New name"), "album/1", {
      getCurrentUser: async () => currentUser,
      fetch: async () => jsonResponse({}, 500),
      dbUrl: "http://database",
    });

    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { error: "Failed to retrieve album" });
  });

  test("returns 502 without updating when users cannot be resolved", async () => {
    let calls = 0;
    const response = await renameAlbum(requestWithName("New name"), "album/1", {
      getCurrentUser: async () => currentUser,
      fetch: async () => {
        calls += 1;
        return calls === 1 ? jsonResponse(album) : jsonResponse({}, 500);
      },
      dbUrl: "http://database",
    });

    assert.equal(response.status, 502);
    assert.equal(calls, 2);
    assert.deepEqual(await response.json(), { error: "Failed to retrieve users" });
  });

  test("returns 502 without updating when the user collection is malformed", async () => {
    let calls = 0;
    const response = await renameAlbum(requestWithName("New name"), "album/1", {
      getCurrentUser: async () => currentUser,
      fetch: async () => {
        calls += 1;
        return calls === 1 ? jsonResponse(album) : jsonResponse({ users: [] });
      },
      dbUrl: "http://database",
    });

    assert.equal(response.status, 502);
    assert.equal(calls, 2);
    assert.deepEqual(await response.json(), { error: "Failed to retrieve users" });
  });

  test("returns JSON 502 when an upstream request rejects", async () => {
    const response = await renameAlbum(requestWithName("New name"), "album/1", {
      getCurrentUser: async () => currentUser,
      fetch: async () => {
        throw new Error("connection refused");
      },
      dbUrl: "http://database",
    });

    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { error: "Failed to retrieve album" });
  });

  test("returns 404 when the album disappears during the rename write", async () => {
    let calls = 0;
    const response = await renameAlbum(requestWithName("New name"), "album/1", {
      getCurrentUser: async () => currentUser,
      fetch: async () => {
        calls += 1;
        if (calls === 1) return jsonResponse(album);
        if (calls === 2) return jsonResponse(users);
        return jsonResponse({}, 404);
      },
      dbUrl: "http://database",
    });

    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { error: "Album not found" });
  });

  test("returns 502 when the rename write fails", async () => {
    let calls = 0;
    const response = await renameAlbum(requestWithName("New name"), "album/1", {
      getCurrentUser: async () => currentUser,
      fetch: async () => {
        calls += 1;
        if (calls === 1) return jsonResponse(album);
        if (calls === 2) return jsonResponse(users);
        return jsonResponse({}, 500);
      },
      dbUrl: "http://database",
    });

    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { error: "Failed to rename album" });
  });

  test("trims, persists, and returns an enriched album for the owner", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const renamed = { ...album, collection_id: "New name" };
    const response = await renameAlbum(requestWithName("  New name  "), "album/1", {
      getCurrentUser: async () => currentUser,
      fetch: async (url, init) => {
        calls.push({ url: String(url), init });
        if (calls.length === 1) return jsonResponse(album);
        if (calls.length === 2) return jsonResponse(users);
        return jsonResponse(renamed);
      },
      dbUrl: "http://database",
    });

    assert.equal(response.status, 200);
    assert.deepEqual(calls.map((call) => call.url), [
      "http://database/album/album%2F1",
      "http://database/users",
      "http://database/album/album%2F1",
    ]);
    assert.equal(calls[2].init?.method, "PATCH");
    assert.deepEqual(JSON.parse(String(calls[2].init?.body)), {
      collection_id: "New name",
    });
    assert.deepEqual(await response.json(), {
      ...renamed,
      ownerProfile: { id: "owner-1", username: "owner", avatar: null },
      collaboratorProfiles: [
        { id: "collaborator-1", username: "friend", avatar: null },
      ],
    });
  });
});
