import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const types: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params;
  const match = /^([0-9a-f-]+)\.(jpg|png|webp)$/.exec(filename);
  if (!match) return new NextResponse(null, { status: 404 });
  try {
    const bytes = await readFile(path.join(process.cwd(), "public", "uploads", "photos", filename));
    return new NextResponse(bytes, {
      headers: { "Content-Type": types[match[2]], "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return new NextResponse(null, { status: 404 });
    return NextResponse.json({ error: "Failed to load photo" }, { status: 500 });
  }
}
