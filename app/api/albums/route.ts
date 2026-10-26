import { Album } from "@/app/types";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const owner = request.nextUrl.searchParams.get("owner");

  const url = new URL("http://localhost:3001/album");

  if (owner) {
    url.searchParams.set("owner", owner);
  }

  const response = await fetch(url, {
    cache: "no-store",
  });

  if (!response.ok) {
    return NextResponse.json(
      { error: "Failed to retrieve albums" },
      { status: 502 },
    );
  }

  const albums = await response.json();

  return NextResponse.json(albums);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (!body.collection_id || !body.owner) {
      return NextResponse.json(
        { error: "Collection ID and owner are required" },
        { status: 400 },
      );
    }

    const album = {
      collection_id: body.collection_id,
      description: body.description ?? "",
      visibility: body.visibility ?? "private",
      collaborators:
        body.visibility === "shared" ? (body.collaborators ?? []) : [],
      created_at: new Date().toISOString(),
      owner: body.owner,
      size: 0,
      photos: [],
    };

    const response = await fetch("http://localhost:3001/album", {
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

    return NextResponse.json(createdAlbum, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create album" },
      { status: 500 },
    );
  }
}
