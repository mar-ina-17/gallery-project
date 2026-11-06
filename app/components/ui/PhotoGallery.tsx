"use client";

import type { Photo } from "@/app/types";
import { ArrowDown, ArrowUp, Grid3X3, List, LockKeyhole, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import PhotoCarousel from "./PhotoCarrousel";

type SortBy = "date" | "size";
type ViewMode = "grid" | "list";

interface PhotoGalleryProps {
  photos: Photo[];
  areOwnedByUser?: boolean;
  currentUserId?: number | string;
  onRemovePhoto?: (photo: Photo) => void;
  canRemovePhoto?: (photo: Photo) => boolean;
  selectionMode?: boolean;
  selectedPhotoIds?: string[];
  onTogglePhotoSelection?: (photo: Photo) => void;
  emptyMessage?: string;
  getPhotoSelectionId?: (photo: Photo) => string;
}

export default function PhotoGallery({
  photos,
  areOwnedByUser = false,
  currentUserId,
  onRemovePhoto,
  canRemovePhoto,
  selectionMode = false,
  selectedPhotoIds = [],
  onTogglePhotoSelection,
  emptyMessage = "No photos in this album yet.",
  getPhotoSelectionId = (photo) => String(photo.id),
}: PhotoGalleryProps) {
  const [sortBy, setSortBy] = useState<SortBy>("date");
  const [ascending, setAscending] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const openPhoto = (index: number) => {
    setSelectedIndex(index);
  };

  const closePhoto = () => {
    setSelectedIndex(null);
  };

  const sortedPhotos = useMemo(() => {
    return [...photos].sort((a, b) => {
      const difference =
        sortBy === "date"
          ? new Date(a.added_at).getTime() - new Date(b.added_at).getTime()
          : a.size - b.size;

      return ascending ? difference : -difference;
    });
  }, [photos, sortBy, ascending]);

  const formatSize = (bytes: number) =>
    `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  const ownerIds = useMemo(
    () => [...new Set(photos.map((photo) => photo.owner))],
    [photos],
  );

  const [usernames, setUsernames] = useState<Record<string, string>>({});

  useEffect(() => {
    if (ownerIds.length === 0) return;

    const controller = new AbortController();

    const fetchOwners = async () => {
      try {
        const response = await fetch(`/api/users?ids=${ownerIds.join(",")}`, {
          signal: controller.signal,
        });

        if (!response.ok) throw new Error("Failed to fetch owners");

        const users: { id: number | string; username: string }[] = await response.json();

        setUsernames(
          Object.fromEntries(
            users.map((user) => [String(user.id), user.username]),
          ),
        );
      } catch (error) {
        if (!controller.signal.aborted) console.error(error);
      }
    };

    fetchOwners();

    return () => controller.abort();
  }, [ownerIds]);

  return (
    <section>
      {/* Toolbar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">
          Photos <span className="text-base-content/50">({photos.length})</span>
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <select
            className="select select-bordered"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortBy)}
          >
            <option value="date">Date added</option>
            <option value="size">File size</option>
          </select>

          <button
            type="button"
            className="btn btn-square btn-ghost"
            aria-label="Reverse sort"
            onClick={() => setAscending(!ascending)}
          >
            {ascending ? <ArrowUp size={18} /> : <ArrowDown size={18} />}
          </button>

          <div className="join">
            <button
              type="button"
              className={`btn join-item ${
                viewMode === "grid" ? "btn-primary" : "btn-ghost"
              }`}
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
            >
              <Grid3X3 size={18} />
            </button>

            <button
              type="button"
              className={`btn join-item ${
                viewMode === "list" ? "btn-primary" : "btn-ghost"
              }`}
              onClick={() => setViewMode("list")}
              aria-label="List view"
            >
              <List size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Grid */}
      {viewMode === "grid" ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {sortedPhotos.map((photo, index) => (
            <div key={getPhotoSelectionId(photo)} className={`group relative aspect-square overflow-hidden rounded-xl bg-base-200 ${selectedPhotoIds.includes(getPhotoSelectionId(photo)) ? "ring-4 ring-primary ring-offset-2" : ""}`}>
            <button
              type="button"
              onClick={() => openPhoto(index)}
              className="relative h-full w-full cursor-zoom-in"
              aria-label={`Open photo ${index + 1}`}
            >
              <img
                src={photo.location}
                alt={`Photo ${photo.id}`}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />

              <div className="absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/20" />
            </button>
            {selectionMode && canRemovePhoto?.(photo) && onTogglePhotoSelection && <label className="absolute left-2 top-2 z-10 flex cursor-pointer items-center gap-2 rounded-lg bg-base-100/90 px-2 py-1 text-xs font-semibold shadow">
              <input type="checkbox" className="checkbox checkbox-primary checkbox-sm" checked={selectedPhotoIds.includes(getPhotoSelectionId(photo))}
                onChange={() => onTogglePhotoSelection(photo)} aria-label={`Select photo ${photo.id}`} />Select
            </label>}
            {selectionMode && !canRemovePhoto?.(photo) && <span className="absolute left-2 top-2 z-10 flex items-center gap-1 rounded-lg bg-base-100/90 px-2 py-1 text-xs font-semibold shadow">
              <LockKeyhole size={13} />Not yours
            </span>}
            {!selectionMode && onRemovePhoto && canRemovePhoto?.(photo) && <button type="button" onClick={() => onRemovePhoto(photo)}
              className="btn btn-error btn-square btn-sm absolute right-2 top-2 z-10" aria-label={`Remove photo ${photo.id}`}><Trash2 size={16} /></button>}
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-base-300">
          <table className="table">
            <thead>
              <tr>
                {selectionMode && <th>Select</th>}
                <th>Photo</th>
                <th>Date added</th>
                <th>Size</th>
                <th>Format</th>
                {!areOwnedByUser && <th>Owner</th>}
                {onRemovePhoto && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>
              {sortedPhotos.map((photo, index) => (
                <tr key={getPhotoSelectionId(photo)}>
                  {selectionMode && <td>{canRemovePhoto?.(photo) && onTogglePhotoSelection
                    ? <input type="checkbox" className="checkbox checkbox-primary" checked={selectedPhotoIds.includes(getPhotoSelectionId(photo))}
                        onChange={() => onTogglePhotoSelection(photo)} aria-label={`Select photo ${photo.id}`} />
                    : <span className="inline-flex items-center gap-1 text-xs text-base-content/50"><LockKeyhole size={13} />Not yours</span>}</td>}
                  <td>
                    <button
                      type="button"
                      onClick={() => openPhoto(index)}
                      className="cursor-zoom-in"
                      aria-label={`Open photo ${index + 1}`}
                    >
                      <img
                        src={photo.location}
                        alt={`Photo ${photo.id}`}
                        className="h-14 w-14 rounded-lg object-cover transition-transform hover:scale-105"
                      />
                    </button>
                  </td>
                  <td>{new Date(photo.added_at).toLocaleDateString()}</td>
                  <td>{formatSize(photo.size)}</td>
                  <td>{photo.format?.toUpperCase() ?? "Unknown"}</td>
                  {!areOwnedByUser && (
                    <td>
                      {String(photo.owner) === String(currentUserId) ? (
                        "You"
                      ) : (
                        <div className="badge badge-dash badge-secondary">
                          {usernames[photo.owner] ?? `User #${photo.owner}`}
                        </div>
                      )}
                    </td>
                  )}
                  {onRemovePhoto && <td>{!selectionMode && canRemovePhoto?.(photo) && <button type="button" className="btn btn-error btn-outline btn-sm" onClick={() => onRemovePhoto(photo)} aria-label={`Remove photo ${photo.id}`}><Trash2 size={16} />Remove</button>}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {photos.length === 0 && (
        <div className="rounded-xl border border-dashed border-base-300 p-12 text-center text-base-content/60">
          {emptyMessage}
        </div>
      )}
      <PhotoCarousel
        photos={sortedPhotos}
        selectedIndex={selectedIndex}
        onSelect={setSelectedIndex}
        onClose={closePhoto}
      />
    </section>
  );
}
