"use client";

import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  FolderOpen,
  Grid3X3,
  HardDrive,
  ImageIcon,
  Images,
  List,
  Search,
  UserRound,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import type { Album, Photo } from "../../types";

type SortBy = "date" | "size" | "relationship";
type SortDirection = "asc" | "desc";
type ViewMode = "grid" | "list";
type Relationship = "owner" | "collaborator";

type GalleryPhoto = Photo & {
  albumId: Album["id"];
  albumName: string;
  albumOwner: number;
  relationship: Relationship;
};

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const getPhotoName = (photo: GalleryPhoto) => {
  const filename = photo.location.split("/").pop()?.split("?")[0];

  return filename ? decodeURIComponent(filename) : `Photo ${photo.id}`;
};

export default function PhotosPage() {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("date");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  // Temporary demo user. Replace with your authenticated user ID.
  const currentUserId = 2;

  useEffect(() => {
    const controller = new AbortController();

    const fetchPhotos = async () => {
      try {
        const response = await fetch("/api/albums", {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Could not load your photos");
        }

        const data: Album[] = await response.json();
        setAlbums(data);
      } catch (error) {
        if (controller.signal.aborted) return;

        setError(
          error instanceof Error ? error.message : "Something went wrong",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchPhotos();

    return () => controller.abort();
  }, []);

  // Flatten photos from albums into a single array.
  const allPhotos = useMemo<GalleryPhoto[]>(() => {
    return albums.flatMap((album) => {
      const isOwner = Number(album.owner) === currentUserId;

      const isCollaborator =
        album.visibility === "shared" &&
        album.collaborators.some((id) => Number(id) === currentUserId);

      if (!isOwner && !isCollaborator) return [];

      return album.photos
        .filter(
          (photo) =>
            photo.visibility === "public" ||
            isOwner ||
            (isCollaborator && photo.visibility === "shared"),
        )
        .map((photo) => ({
          ...photo,
          albumId: album.id,
          albumName: album.collection_id,
          albumOwner: Number(album.owner),
          relationship: isOwner
            ? ("owner" as const)
            : ("collaborator" as const),
        }));
    });
  }, [albums]);

  const filteredPhotos = useMemo(() => {
    const term = search.trim().toLowerCase();

    return allPhotos
      .filter((photo) => {
        return (
          getPhotoName(photo).toLowerCase().includes(term) ||
          photo.albumName.toLowerCase().includes(term) ||
          photo.format?.toLowerCase().includes(term)
        );
      })
      .sort((a, b) => {
        let comparison = 0;

        switch (sortBy) {
          case "date":
            comparison =
              new Date(a.added_at).getTime() - new Date(b.added_at).getTime();
            break;

          case "size":
            comparison = a.size - b.size;
            break;

          case "relationship":
            comparison =
              (a.relationship === "owner" ? 0 : 1) -
              (b.relationship === "owner" ? 0 : 1);
            break;
        }

        return sortDirection === "asc" ? comparison : -comparison;
      });
  }, [allPhotos, search, sortBy, sortDirection]);

  const totalSize = allPhotos.reduce((sum, photo) => sum + photo.size, 0);

  return (
    <main className="min-h-screen bg-base-100">
      <div className="mx-auto max-w-7xl px-5 py-10 md:px-10">
        {/* Header */}
        <header className="mb-9 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-primary">
              <Images size={15} />
              PHOTO LIBRARY
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
              My Photos
            </h1>

            <p className="mt-3 text-sm text-base-content/60">
              Every moment, all in one place.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-base-300 bg-base-200 px-4 py-3 text-sm">
            <HardDrive size={17} className="text-primary" />
            <span className="font-semibold">{formatSize(totalSize)}</span>
            <span className="text-base-content/50">used</span>
          </div>
        </header>

        {/* Toolbar */}
        <section className="mb-7 flex flex-col gap-4 rounded-2xl border border-base-300 bg-base-200/50 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <label className="input input-bordered w-full bg-base-100 sm:w-64">
              <Search size={18} className="opacity-50" />
              <input
                type="search"
                placeholder="Search photos..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>

            <select
              aria-label="Sort photos by"
              className="select select-bordered bg-base-100"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
            >
              <option value="date">Date added</option>
              <option value="size">File size</option>
              <option value="relationship">Owner / Collaborator</option>
            </select>

            <button
              type="button"
              title={
                sortDirection === "desc"
                  ? "Switch to ascending"
                  : "Switch to descending"
              }
              aria-label="Reverse sort direction"
              className="btn btn-square border-base-300 bg-base-100"
              onClick={() =>
                setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"))
              }
            >
              {sortDirection === "desc" ? (
                <ArrowDown size={18} />
              ) : (
                <ArrowUp size={18} />
              )}
            </button>
          </div>

          {/* View switch */}
          <div className="join self-end border border-base-300 bg-base-100 lg:self-auto">
            <button
              type="button"
              aria-label="Small images view"
              title="Small images"
              aria-pressed={viewMode === "grid"}
              onClick={() => setViewMode("grid")}
              className={`btn join-item btn-square ${
                viewMode === "grid" ? "btn-primary" : "btn-ghost"
              }`}
            >
              <Grid3X3 size={19} />
            </button>

            <button
              type="button"
              aria-label="List view"
              title="List view"
              aria-pressed={viewMode === "list"}
              onClick={() => setViewMode("list")}
              className={`btn join-item btn-square ${
                viewMode === "list" ? "btn-primary" : "btn-ghost"
              }`}
            >
              <List size={20} />
            </button>
          </div>
        </section>

        {/* Results summary */}
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold">
            All Photos
            <span className="ml-2 text-sm font-normal text-base-content/50">
              ({filteredPhotos.length})
            </span>
          </h2>

          <span className="text-xs text-base-content/50">
            {viewMode === "grid" ? "Grid view" : "List view"}
          </span>
        </div>

        {/* Loading */}
        {loading && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, index) => (
              <div key={index} className="skeleton aspect-square rounded-xl" />
            ))}
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div role="alert" className="alert alert-error">
            {error}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && filteredPhotos.length === 0 && (
          <div className="flex min-h-80 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-base-300 bg-base-200/50 p-8">
            <ImageIcon size={42} className="text-primary/60" />

            <h3 className="text-xl font-bold">
              {allPhotos.length === 0 ? "No photos yet" : "No matching photos"}
            </h3>

            <p className="text-center text-sm text-base-content/60">
              {allPhotos.length === 0
                ? "Add some photos to your albums to see them here."
                : "Try a different search term."}
            </p>

            {allPhotos.length === 0 && (
              <Link href="/albums" className="btn btn-primary mt-3">
                <FolderOpen size={18} />
                Go to Albums
              </Link>
            )}
          </div>
        )}

        {/* Grid view */}
        {!loading &&
          !error &&
          filteredPhotos.length > 0 &&
          viewMode === "grid" && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {filteredPhotos.map((photo) => (
                <div
                  key={`${photo.albumId}-${photo.id}`}
                  className="group relative aspect-square overflow-hidden rounded-xl bg-base-200"
                >
                  <img
                    src={photo.location}
                    alt={getPhotoName(photo)}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                  />

                  {/* Hover details */}
                  <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/75 via-transparent to-transparent p-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
                    <p className="truncate text-sm font-semibold text-white">
                      {getPhotoName(photo)}
                    </p>

                    <div className="mt-1 flex justify-between gap-2 text-xs text-white/80">
                      <span>{formatSize(photo.size)}</span>
                      <span>{formatDate(photo.added_at)}</span>
                    </div>

                    <Link
                      href={`/albums/${photo.albumId}`}
                      className="mt-2 truncate text-xs text-white underline underline-offset-2"
                    >
                      {photo.albumName}
                    </Link>
                  </div>

                  <div className="absolute left-2 top-2 rounded-md bg-black/50 px-2 py-1 text-[10px] font-semibold uppercase text-white backdrop-blur-sm">
                    {photo.format ?? "image"}
                  </div>
                </div>
              ))}
            </div>
          )}

        {/* List view */}
        {!loading &&
          !error &&
          filteredPhotos.length > 0 &&
          viewMode === "list" && (
            <div className="overflow-x-auto rounded-2xl border border-base-300 bg-base-100">
              <table className="table">
                <thead className="bg-base-200/70">
                  <tr>
                    <th>Photo</th>
                    <th>Album</th>
                    <th>Added</th>
                    <th>Size</th>
                    <th>Role</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredPhotos.map((photo) => (
                    <tr
                      key={`${photo.albumId}-${photo.id}`}
                      className="hover:bg-base-200/50"
                    >
                      <td>
                        <div className="flex min-w-44 items-center gap-3">
                          <img
                            src={photo.location}
                            alt={getPhotoName(photo)}
                            loading="lazy"
                            className="h-14 w-14 shrink-0 rounded-lg object-cover"
                          />

                          <div className="min-w-0">
                            <p className="max-w-48 truncate font-semibold">
                              {getPhotoName(photo)}
                            </p>
                            <p className="text-xs uppercase text-base-content/50">
                              {photo.format ?? "image"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td>
                        <Link
                          href={`/albums/${photo.albumId}`}
                          className="link link-hover text-sm"
                        >
                          {photo.albumName}
                        </Link>
                      </td>

                      <td>
                        <div className="flex items-center gap-2 text-sm">
                          <CalendarDays
                            size={14}
                            className="text-base-content/40"
                          />
                          {formatDate(photo.added_at)}
                        </div>
                      </td>

                      <td>
                        <span className="text-sm">
                          {formatSize(photo.size)}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`badge badge-sm gap-1 ${
                            photo.relationship === "owner"
                              ? "badge-primary badge-soft"
                              : "badge-info badge-soft"
                          }`}
                        >
                          {photo.relationship === "owner" ? (
                            <UserRound size={12} />
                          ) : (
                            <Users size={12} />
                          )}
                          {photo.relationship === "owner"
                            ? "Owner"
                            : "Collaborator"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </div>
    </main>
  );
}
