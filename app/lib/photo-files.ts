import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const extensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const uploadPattern = /^\/uploads\/photos\/[0-9a-f-]+\.(jpg|png|webp)$/;

export function photoFileError(file: File): string | null {
  if (!extensions[file.type]) return "Only JPG, PNG and WebP images are allowed";
  if (!file.size) return "Choose an image to upload";
  if (file.size > 10 * 1024 * 1024) return "Photo must be 10 MB or smaller";
  return null;
}

export async function savePhotoFile(file: File): Promise<string> {
  const bytes = Buffer.from(await file.arrayBuffer());
  const valid = file.type === "image/png" ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    : file.type === "image/jpeg" ? bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))
    : bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  if (!valid) throw new Error("File content does not match its image type");
  const directory = path.join(process.cwd(), "public", "uploads", "photos");
  await mkdir(directory, { recursive: true });
  const filename = `${randomUUID()}.${extensions[file.type]}`;
  await writeFile(path.join(directory, filename), bytes);
  return `/uploads/photos/${filename}`;
}

export function localPhotoPath(location: string): string | null {
  return uploadPattern.test(location) ? path.join(process.cwd(), "public", location.slice(1)) : null;
}

export async function removePhotoFile(location: string): Promise<void> {
  const file = localPhotoPath(location);
  if (!file) return;
  await unlink(file).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
  });
}

export async function removePhotoFiles(locations: string[]): Promise<void> {
  for (const location of locations) await removePhotoFile(location);
}

export async function backupPhotoFile(location: string): Promise<Buffer | null> {
  const file = localPhotoPath(location);
  if (!file) return null;
  return readFile(file).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
}

export async function restorePhotoFile(location: string, bytes: Buffer | null): Promise<void> {
  const file = localPhotoPath(location);
  if (file && bytes) await writeFile(file, bytes);
}
