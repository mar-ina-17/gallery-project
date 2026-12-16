import { Album } from "@/app/types";
import { getCurrentUser } from "@/app/lib/session";
import { DB_URL } from "@/app/lib/db";
import { enrichAlbum, isUserCollection } from "@/app/lib/album-details";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [response, usersResponse] = await Promise.all([
    fetch(`${DB_URL}/album`, { cache: "no-store" }),
    fetch(`${DB_URL}/users`, { cache: "no-store" }),
  ]);

  if (!response.ok) {
    return NextResponse.json(
      { error: "Failed to retrieve albums" },
      { status: 502 },
    );
  }
  if (!usersResponse.ok) {
    return NextResponse.json(
      { error: "Failed to retrieve users" },
      { status: 502 },
    );
  }

  const allAlbums: Album[] = await response.json();
  const users: unknown = await usersResponse.json().catch(() => null);
  if (!isUserCollection(users)) {
    return NextResponse.json(
      { error: "Failed to retrieve users" },
      { status: 502 },
    );
  }
  const albums = allAlbums.filter((album) =>
    String(album.owner) === String(user.id) ||
    (album.visibility === "shared" && Array.isArray(album.collaborators) &&
      album.collaborators.some((id) => String(id) === String(user.id))),
  );

  return NextResponse.json(albums.map((album) => enrichAlbum(album, users)));
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid album details" }, { status: 400 });
    }
    const input = body as Record<string, unknown>;

    if (typeof input.collection_id !== "string" || !input.collection_id.trim() || input.collection_id.trim().length > 80) {
      return NextResponse.json(
        { error: "Album name must be between 1 and 80 characters" },
        { status: 400 },
      );
    }
    if (input.description !== undefined && (typeof input.description !== "string" || input.description.length > 500)) {
      return NextResponse.json({ error: "Description must be 500 characters or fewer" }, { status: 400 });
    }
    const visibility = input.visibility ?? "private";
    if (visibility !== "public" && visibility !== "private" && visibility !== "shared") {
      return NextResponse.json({ error: "Invalid visibility or collaborators" }, { status: 400 });
    }
    const usersResponse = await fetch(`${DB_URL}/users`, { cache: "no-store" });
    if (!usersResponse.ok) {
      return NextResponse.json(
        { error: "Could not verify collaborators" },
        { status: 502 },
      );
    }
    const users: unknown = await usersResponse.json().catch(() => null);
    if (!isUserCollection(users)) {
      return NextResponse.json(
        { error: "Could not verify collaborators" },
        { status: 502 },
      );
    }

    let collaborators: (number | string)[] = [];
    if (visibility === "shared") {
      if (input.collaborators !== undefined) {
        if (!Array.isArray(input.collaborators) || input.collaborators.some((id) =>
          !((typeof id === "string" && id.trim().length > 0) ||
            (typeof id === "number" && Number.isSafeInteger(id) && id > 0)))) {
          return NextResponse.json({ error: "Invalid collaborators" }, { status: 400 });
        }
        collaborators = input.collaborators;
      }
      if (input.collaboratorUsernames !== undefined) {
        if (!Array.isArray(input.collaboratorUsernames) || input.collaboratorUsernames.some((name) => typeof name !== "string" || !name.trim())) {
          return NextResponse.json({ error: "Invalid collaborator usernames" }, { status: 400 });
        }
        const names = [...new Set((input.collaboratorUsernames as string[]).map((name) => name.trim()))];
        const found = names.map((name) => users.find((person) => person.username === name));
        if (found.some((person) => !person)) {
          return NextResponse.json({ error: "One or more collaborator usernames were not found" }, { status: 400 });
        }
        collaborators.push(...found.map((person) => person!.id));
      }
      collaborators = [...new Set(collaborators.filter((id) => String(id) !== String(user.id)).map(String))];
    }

    const album = {
      collection_id: input.collection_id.trim(),
      description: typeof input.description === "string" ? input.description.trim() : "",
      visibility,
      collaborators,
      created_at: new Date().toISOString(),
      owner: user.id,
      size: 0,
      photos: [],
    };

    const response = await fetch(`${DB_URL}/album`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(album),
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "Failed to create album" },
        { status: 502 },
      );
    }

    const createdAlbum: Album = await response.json();

    return NextResponse.json(enrichAlbum(createdAlbum, users), { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create album" },
      { status: 500 },
    );
  }
}
