"use client";

import ConfirmDialog from "@/app/components/ui/ConfirmDialog";
import PhotoGallery from "@/app/components/ui/PhotoGallery";
import { readApiError } from "@/app/lib/api-error";
import type { AlbumPhoto } from "@/app/types";
import { Images, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";

export default function MyPhotosPage() {
  const [photos, setPhotos] = useState<AlbumPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<AlbumPhoto[] | null>(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedPhotoIds, setSelectedPhotoIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const getPhotos = async () => {
      try {
        const response = await fetch("/api/photos", {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to fetch photos");
        }

        const data: AlbumPhoto[] = await response.json();
        setPhotos(data);
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error ? error.message : "Failed to fetch photos",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    getPhotos();

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const removePhoto = async () => {
    if (!removing?.length || busy) return;
    setBusy(true);
    let removed = 0;
    let remainingPhotos = photos;
    try {
      for (const photo of removing) {
        const response = await fetch(
          `/api/albums/${encodeURIComponent(photo.album_id)}/photos/${encodeURIComponent(photo.id)}`,
          { method: "DELETE" },
        );
        if (!response.ok)
          throw new Error(
            await readApiError(response, "Could not delete selected photos"),
          );
        remainingPhotos = remainingPhotos.filter(
          (item) => photoKey(item) !== photoKey(photo),
        );
        setPhotos(remainingPhotos);
        removed += 1;
      }
      setRemoving(null);
      setSelectedPhotoIds([]);
      setSelectionMode(false);
      setToast({
        kind: "success",
        text: `${removed} ${removed === 1 ? "photo" : "photos"} deleted`,
      });
    } catch (cause) {
      const message =
        cause instanceof Error
          ? cause.message
          : "Could not delete selected photos";
      const stillPending = removing.filter((photo) =>
        remainingPhotos.some((item) => photoKey(item) === photoKey(photo)),
      );
      setRemoving(stillPending.length > 0 ? stillPending : null);
      setSelectedPhotoIds(stillPending.map(photoKey));
      setToast({
        kind: "error",
        text: removed > 0 ? `${removed} deleted. ${message}` : message,
      });
    } finally {
      setBusy(false);
    }
  };

  const photoKey = (photo: AlbumPhoto) => `${photo.album_id}:${photo.id}`;
  const selectedPhotos = photos.filter((photo) =>
    selectedPhotoIds.includes(photoKey(photo)),
  );
  const toggleSelection = (photo: AlbumPhoto) => {
    const key = photoKey(photo);
    setSelectedPhotoIds((current) =>
      current.includes(key)
        ? current.filter((id) => id !== key)
        : [...current, key],
    );
  };

  const toastView = toast && (
    <div className="fixed right-4 top-4 z-[200] w-[min(24rem,calc(100vw-2rem))]">
      <div
        role={toast.kind === "error" ? "alert" : "status"}
        className={`relative flex min-h-14 items-center rounded-xl border-2 px-4 py-3 pr-12 text-sm font-semibold shadow-xl ${toast.kind === "error" ? "border-error text-error" : "border-success text-success"}`}
        style={{
          backgroundColor: `color-mix(in srgb, var(--color-${toast.kind}) 12%, white)`,
        }}
      >
        {toast.text}
        <button
          type="button"
          className="absolute right-2 top-2 inline-flex size-7 items-center justify-center rounded-full hover:bg-base-content/10"
          aria-label="Dismiss notification"
          onClick={() => setToast(null)}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );

  if (loading) {
    return <span className="loading loading-spinner loading-lg" />;
  }

  return (
    <main className="mx-auto max-w-7xl px-5 py-10">
      {!removing && toastView}
      <header className="mb-8">
        <div className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-primary">
          <Images size={16} />
          Album uploads
        </div>
        <h1 className="text-4xl font-bold">My Photos</h1>
        <p className="mt-2 text-base-content/60">
          Only photos you uploaded to albums appear here. Deleting one also
          removes it from its album.
        </p>
      </header>

      {!error && photos.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
          {selectionMode && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() =>
                setSelectedPhotoIds(
                  selectedPhotoIds.length === photos.length
                    ? []
                    : photos.map(photoKey),
                )
              }
            >
              {selectedPhotoIds.length === photos.length
                ? "Clear selection"
                : "Select all"}
            </button>
          )}
          {selectionMode && (
            <button
              type="button"
              className="btn btn-error btn-sm"
              disabled={selectedPhotos.length === 0 || busy}
              onClick={() => setRemoving(selectedPhotos)}
            >
              <Trash2 size={16} />
              Delete selected ({selectedPhotos.length})
            </button>
          )}
          <button
            type="button"
            className={`btn btn-sm ${selectionMode ? "btn-ghost" : "btn-outline"}`}
            onClick={() => {
              setSelectionMode((current) => !current);
              setSelectedPhotoIds([]);
            }}
          >
            {selectionMode ? "Cancel selection" : "Select photos"}
          </button>
        </div>
      )}

      {error ? (
        <div role="alert" className="alert alert-error">
          {error}
        </div>
      ) : (
        <PhotoGallery
          photos={photos}
          areOwnedByUser
          onRemovePhoto={(photo) => setRemoving([photo as AlbumPhoto])}
          canRemovePhoto={() => true}
          selectionMode={selectionMode}
          selectedPhotoIds={selectedPhotoIds}
          onTogglePhotoSelection={(photo) =>
            toggleSelection(photo as AlbumPhoto)
          }
          getPhotoSelectionId={(photo) => photoKey(photo as AlbumPhoto)}
          emptyMessage="You have not uploaded any photos to albums yet."
        />
      )}
      <ConfirmDialog
        open={!!removing}
        title={`Delete ${removing?.length === 1 ? "this photo" : `${removing?.length ?? 0} photos`}?`}
        description={`${removing?.length === 1 ? "This photo" : "These photos"} will be permanently removed from My Photos and from ${removing?.length === 1 ? "its album" : "their albums"}.`}
        confirmLabel={removing?.length === 1 ? "Delete photo" : "Delete photos"}
        icon={<Trash2 size={24} />}
        tone="error"
        busy={busy}
        onConfirm={removePhoto}
        onClose={() => {
          if (!busy) setRemoving(null);
        }}
        toast={removing ? toastView : null}
      />
    </main>
  );
}
