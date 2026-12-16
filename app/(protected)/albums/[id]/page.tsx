import { ArrowLeft, CalendarDays, Images } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import AlbumPhotos from "@/app/components/AlbumPhotos";
import AlbumPeople from "@/app/components/AlbumPeople";
import type { Album } from "@/app/types";
import { getUserByToken } from "@/app/lib/session";
import { DB_URL } from "@/app/lib/db";
import { enrichAlbum, isUserCollection } from "@/app/lib/album-details";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export default async function AlbumDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // this is the id of the album retrieved
  const { id } = await params;
  const user = await getUserByToken((await cookies()).get("gallery_session")?.value);
  if (!user) redirect("/");

  const [response, usersResponse] = await Promise.all([
    fetch(`${DB_URL}/album/${encodeURIComponent(id)}`, { cache: "no-store" }),
    fetch(`${DB_URL}/users`, { cache: "no-store" }),
  ]);

  if (response.status === 404) notFound();

  if (!response.ok) {
    throw new Error("Failed to load album");
  }
  if (!usersResponse.ok) {
    throw new Error("Failed to load album users");
  }

  const rawAlbum: Album = await response.json();
  const users: unknown = await usersResponse.json();
  if (!isUserCollection(users)) {
    throw new Error("Failed to load album users");
  }
  const album = enrichAlbum(rawAlbum, users);
  if (album.visibility !== "public" && String(album.owner) !== String(user.id) &&
      !(album.visibility === "shared" && Array.isArray(album.collaborators) && album.collaborators.some((collaborator) => String(collaborator) === String(user.id)))) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-7xl px-5 py-10 md:px-10">
      <Link
        href="/albums"
        className="mb-7 inline-flex items-center gap-2 text-sm text-base-content/60 hover:text-primary"
      >
        <ArrowLeft size={16} />
        Back to albums
      </Link>

      <header className="mb-10">
        <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary">
          <Images size={15} />
          Photo Album
        </div>

        <div className="flex items-center justify-between gap-6">
          <h1 className="text-4xl font-bold">
            {album.collection_id.replace(/-/g, " ")}
          </h1>

          <p className="text-base-content/60 text-right">{album.description}</p>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <span className="badge badge-primary badge-soft">
            {album.visibility}
          </span>

          <span className="flex items-center gap-2 text-sm text-base-content/60">
            <Images size={15} />
            {album.photos.length} photos
          </span>

          <span className="flex items-center gap-2 text-sm text-base-content/60">
            <CalendarDays size={15} />
            {new Date(album.created_at).toLocaleDateString("en-GB")}
          </span>
        </div>

        <div className="mt-5">
          <AlbumPeople album={album} />
        </div>
      </header>

      <div className="divider" />

      <AlbumPhotos album={album} currentUserId={user.id} />
    </main>
  );
}
