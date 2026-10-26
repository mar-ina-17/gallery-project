import { Album } from "@/app/types";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const response = await fetch(`http://localhost:3001/album/${id}`, {
    cache: "no-store",
  });

  if (response.status === 404) {
    return NextResponse.json({ error: "Album not found" }, { status: 404 });
  }

  if (!response.ok) {
    return NextResponse.json(
      { error: "Failed to retrieve album" },
      { status: 502 },
    );
  }

  const album: Album = await response.json();

  return NextResponse.json(album);
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    const response = await fetch(
      `http://localhost:3001/album/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
      },
    );

    if (response.status === 404) {
      return NextResponse.json({ error: "Album not found" }, { status: 404 });
    }

    if (!response.ok) {
      return NextResponse.json(
        { error: "Failed to delete album" },
        { status: 502 },
      );
    }

    return NextResponse.json(
      { message: "Album deleted successfully" },
      { status: 200 },
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to delete album" },
      { status: 500 },
    );
  }
}
