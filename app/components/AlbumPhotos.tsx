"use client";

import ConfirmDialog from "@/app/components/ui/ConfirmDialog";
import PhotoGallery from "@/app/components/ui/PhotoGallery";
import { readApiError } from "@/app/lib/api-error";
import type { Album, PendingPhoto, Photo } from "@/app/types";
import { ImagePlus, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";

export default function AlbumPhotos({
  album,
  currentUserId,
}: {
  album: Album;
  currentUserId: number | string;
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const previewUrls = useRef(new Set<string>());
  const [photos, setPhotos] = useState(album.photos);
  const [pendingPhotos, setPendingPhotos] = useState<PendingPhoto[]>([]);
  const [removing, setRemoving] = useState<Photo[] | null>(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedPhotoIds, setSelectedPhotoIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const canAdd =
    String(album.owner) === String(currentUserId) ||
    (album.visibility === "shared" &&
      album.collaborators?.some((id) => String(id) === String(currentUserId)));
  const canRemove = (photo: Photo) =>
    String(photo.owner) === String(currentUserId);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    const urls = previewUrls.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    if (selected.length === 0) return;
    const existing = new Set(
      pendingPhotos.map(
        ({ file }) => `${file.name}:${file.size}:${file.lastModified}`,
      ),
    );
    const additions = selected
      .filter(
        (file) =>
          !existing.has(`${file.name}:${file.size}:${file.lastModified}`),
      )
      .map((file) => {
        const preview = URL.createObjectURL(file);
        previewUrls.current.add(preview);
        return { id: crypto.randomUUID(), file, preview };
      });
    setPendingPhotos((current) => [...current, ...additions]);
    event.target.value = "";
  };

  const discardPending = (id: string) => {
    setPendingPhotos((current) => {
      const item = current.find((photo) => photo.id === id);
      if (item) {
        URL.revokeObjectURL(item.preview);
        previewUrls.current.delete(item.preview);
      }
      return current.filter((photo) => photo.id !== id);
    });
  };

  const upload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pendingPhotos.length === 0 || busy) return;
    setBusy(true);
    let uploaded = 0;
    try {
      for (const pending of [...pendingPhotos]) {
        const data = new FormData();
        data.set("photo", pending.file);
        const response = await fetch(
          `/api/albums/${encodeURIComponent(album.id)}/photos`,
          { method: "POST", body: data },
        );
        if (!response.ok)
          throw new Error(
            await readApiError(response, `Could not add ${pending.file.name}`),
          );
        const result: { album: Album } = await response.json();
        setPhotos(result.album.photos);
        discardPending(pending.id);
        uploaded += 1;
      }
      if (fileInput.current) fileInput.current.value = "";
      setNotice({
        kind: "success",
        text: `${uploaded} ${uploaded === 1 ? "photo" : "photos"} added`,
      });
      router.refresh();
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "Could not add photos";
      setNotice({
        kind: "error",
        text: uploaded > 0 ? `${uploaded} added. ${message}` : message,
      });
      if (uploaded > 0) router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!removing?.length || busy) return;
    setBusy(true);
    let removed = 0;
    let remainingPhotos = photos;
    try {
      for (const photo of removing) {
        const response = await fetch(
          `/api/albums/${encodeURIComponent(album.id)}/photos/${encodeURIComponent(photo.id)}`,
          { method: "DELETE" },
        );
        if (!response.ok)
          throw new Error(
            await readApiError(response, "Could not remove selected photos"),
          );
        const result: { album: Album } = await response.json();
        remainingPhotos = result.album.photos;
        setPhotos(remainingPhotos);
        removed += 1;
      }
      setRemoving(null);
      setSelectedPhotoIds([]);
      setSelectionMode(false);
      setNotice({
        kind: "success",
        text: `${removed} ${removed === 1 ? "photo" : "photos"} removed`,
      });
      router.refresh();
    } catch (cause) {
      const message =
        cause instanceof Error
          ? cause.message
          : "Could not remove selected photos";
      const stillPending = removing.filter((photo) =>
        remainingPhotos.some((item) => String(item.id) === String(photo.id)),
      );
      setRemoving(stillPending.length > 0 ? stillPending : null);
      setSelectedPhotoIds(stillPending.map((photo) => String(photo.id)));
      setNotice({
        kind: "error",
        text: removed > 0 ? `${removed} removed. ${message}` : message,
      });
      if (removed > 0) router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const removablePhotos = photos.filter(canRemove);
  const selectedPhotos = removablePhotos.filter((photo) =>
    selectedPhotoIds.includes(String(photo.id)),
  );
  const toggleSelection = (photo: Photo) => {
    const id = String(photo.id);
    setSelectedPhotoIds((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  };

  const toast = notice && (
    <div className="fixed right-4 top-4 z-[200] w-[min(24rem,calc(100vw-2rem))]">
      <div
        role={notice.kind === "error" ? "alert" : "status"}
        className={`relative flex min-h-14 items-center rounded-xl border-2 px-4 py-3 pr-12 text-sm font-semibold leading-5 shadow-xl ${notice.kind === "error" ? "border-error text-error" : "border-success text-success"}`}
        style={{
          backgroundColor: `color-mix(in srgb, var(--color-${notice.kind}) 12%, white)`,
        }}
      >
        {notice.text}
        <button
          type="button"
          aria-label="Dismiss notification"
          onClick={() => setNotice(null)}
          className="absolute right-2 top-2 inline-flex size-7 items-center justify-center rounded-full hover:bg-base-content/10"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {canAdd && (
        <form
          onSubmit={upload}
          className="mb-6 rounded-xl border border-base-300 bg-base-100 p-3"
        >
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-sm font-semibold">Add photos</span>
              <input
                ref={fileInput}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={onFileChange}
                className="file-input file-input-sm w-full"
                aria-label="Choose photos"
              />
            </label>
            <button
              type="submit"
              className="btn btn-primary btn-sm mt-5"
              disabled={pendingPhotos.length === 0 || busy}
            >
              {busy && !removing ? (
                <span className="loading loading-spinner loading-sm" />
              ) : (
                <ImagePlus size={18} />
              )}
              {pendingPhotos.length > 0
                ? `Add ${pendingPhotos.length} ${pendingPhotos.length === 1 ? "photo" : "photos"}`
                : "Add photos"}
            </button>
          </div>
          {pendingPhotos.length > 0 && (
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-base-content/60">
                  Preview
                </p>
                <span className="text-xs text-base-content/50">
                  JPG, PNG or WebP · 10 MB max
                </span>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {pendingPhotos.map((pending) => (
                  <div
                    key={pending.id}
                    className="relative w-24 shrink-0 overflow-hidden rounded-lg border border-base-300 bg-base-200"
                  >
                    <img
                      src={pending.preview}
                      alt={`Preview of ${pending.file.name}`}
                      className="h-20 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => discardPending(pending.id)}
                      disabled={busy}
                      className="btn btn-circle btn-error btn-xs absolute right-1 top-1"
                      aria-label={`Remove ${pending.file.name} from upload`}
                    >
                      <X size={13} />
                    </button>
                    <p
                      className="truncate px-1.5 py-1 text-[11px]"
                      title={pending.file.name}
                    >
                      {pending.file.name}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>
      )}
      {photos.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
          {selectionMode && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() =>
                setSelectedPhotoIds(
                  selectedPhotoIds.length === removablePhotos.length
                    ? []
                    : removablePhotos.map((photo) => String(photo.id)),
                )
              }
              disabled={removablePhotos.length === 0}
            >
              {selectedPhotoIds.length === removablePhotos.length &&
              removablePhotos.length > 0
                ? "Clear selection"
                : "Select my photos"}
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
              setSelectionMode((value) => !value);
              setSelectedPhotoIds([]);
            }}
          >
            {selectionMode ? "Cancel selection" : "Select photos"}
          </button>
        </div>
      )}
      <PhotoGallery
        photos={photos}
        currentUserId={currentUserId}
        areOwnedByUser={album.visibility !== "shared"}
        onRemovePhoto={(photo) => setRemoving([photo])}
        canRemovePhoto={canRemove}
        selectionMode={selectionMode}
        selectedPhotoIds={selectedPhotoIds}
        onTogglePhotoSelection={toggleSelection}
      />
      {!removing && toast}
      <ConfirmDialog
        open={!!removing}
        title={`Remove ${removing?.length === 1 ? "this photo" : `${removing?.length ?? 0} photos`}?`}
        description={`${removing?.length === 1 ? "This photo" : "These photos"} will be removed from the album permanently.`}
        confirmLabel={removing?.length === 1 ? "Remove photo" : "Remove photos"}
        icon={<Trash2 size={24} />}
        tone="error"
        busy={busy}
        onConfirm={remove}
        onClose={() => {
          if (!busy) setRemoving(null);
        }}
        toast={removing ? toast : null}
      />
    </>
  );
}
