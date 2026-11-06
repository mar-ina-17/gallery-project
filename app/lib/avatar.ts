import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const extensions: Record<string, string> = {
  "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp",
};

export function avatarError(file: File): string | null {
  if (!extensions[file.type]) return "Only JPG, PNG and WebP images are allowed";
  if (file.size > 5 * 1024 * 1024) return "Avatar must be smaller than 5 MB";
  return null;
}

export async function saveAvatar(file: File): Promise<string> {
  const directory = path.join(process.cwd(), "public", "uploads", "avatars");
  await mkdir(directory, { recursive: true });
  const name = `${randomUUID()}${extensions[file.type]}`;
  await writeFile(path.join(directory, name), Buffer.from(await file.arrayBuffer()));
  return `/uploads/avatars/${name}`;
}

export async function removeAvatar(location?: string | null): Promise<void> {
  if (!location || !/^\/uploads\/avatars\/[0-9a-f-]+\.(jpg|png|webp)$/.test(location)) return;
  await unlink(path.join(process.cwd(), "public", location.slice(1))).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
  });
}
