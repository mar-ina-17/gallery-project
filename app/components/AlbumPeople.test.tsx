import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";

import type { AlbumDetails } from "../types/index.ts";
import AlbumPeople from "./AlbumPeople.tsx";

const sharedAlbum: AlbumDetails = {
  id: "album-1",
  collection_id: "Animals",
  description: "Shared album",
  visibility: "shared",
  collaborators: [2],
  created_at: "2026-12-16T10:00:00.000Z",
  owner: 1,
  size: 0,
  photos: [],
  ownerProfile: { id: 1, username: "marina", avatar: "/marina.jpg" },
  collaboratorProfiles: [{ id: 2, username: "alex", avatar: null }],
};

describe("AlbumPeople", () => {
  test("renders the owner's username and avatar", () => {
    const markup = renderToStaticMarkup(<AlbumPeople album={sharedAlbum} />);

    assert.match(markup, /Owner/);
    assert.match(markup, /marina/);
    assert.match(markup, /src="\/marina\.jpg"/);
    assert.match(markup, /alt="marina"/);
  });

  test("renders collaborators for shared albums", () => {
    const markup = renderToStaticMarkup(<AlbumPeople album={sharedAlbum} />);

    assert.match(markup, /Shared with/);
    assert.match(markup, /alex/);
    assert.match(markup, />A</);
  });

  test("does not render a collaborator section for non-shared albums", () => {
    const markup = renderToStaticMarkup(
      <AlbumPeople
        album={{
          ...sharedAlbum,
          visibility: "private",
          collaborators: [],
          collaboratorProfiles: [],
        }}
      />,
    );

    assert.doesNotMatch(markup, /Shared with/);
  });

  test("renders gracefully when profiles are missing", () => {
    const markup = renderToStaticMarkup(
      <AlbumPeople
        album={{
          ...sharedAlbum,
          ownerProfile: null,
          collaboratorProfiles: [],
        }}
      />,
    );

    assert.match(markup, /Owner unavailable/);
    assert.doesNotMatch(markup, /Shared with/);
  });
});
