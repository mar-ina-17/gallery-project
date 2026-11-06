"use client";

import {
  ArrowUpRight,
  CalendarDays,
  Ellipsis,
  Globe2,
  HardDrive,
  ImageOff,
  Images,
  LockKeyhole,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import type { Album, Visibility } from "@/app/types";
import { useActiveUser } from "@/app/components/SessionContext";
import ConfirmDialog from "@/app/components/ui/ConfirmDialog";
import { readApiError } from "@/app/lib/api-error";
import { loadAlbums } from "@/app/lib/load-albums";

type VisibilityFilter = "all" | "public" | "private" | "shared";

const filters: { label: string; value: VisibilityFilter }[] = [
  { label: "All Albums", value: "all" },
  { label: "Public", value: "public" },
  { label: "Private", value: "private" },
  { label: "Shared", value: "shared" },
];

const visibilityConfig = {
  public: {
    label: "Public",
    icon: Globe2,
    className: "badge-success",
  },
  private: {
    label: "Private",
    icon: LockKeyhole,
    className: "badge-warning",
  },
  shared: {
    label: "Shared",
    icon: Users,
    className: "badge-info",
  },
};

function formatSize(bytes: number) {
  if (bytes === 0) return "0 MB";
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function Albums() {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<VisibilityFilter>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const createDialogRef = useRef<HTMLDialogElement>(null);
  const [albumName, setAlbumName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("private");
  const [collaboratorNames, setCollaboratorNames] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Album | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const currentUserId = useActiveUser().id;

  useEffect(() => {
    const dialog = createDialogRef.current;
    if (!dialog) return;
    if (createOpen && !dialog.open) dialog.showModal();
    if (!createOpen && dialog.open) dialog.close();
  }, [createOpen]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    let active = true;
    loadAlbums()
      .then((data) => {
        if (active) setAlbums(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Something went wrong");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const myAlbums = useMemo(
    () =>
      albums.filter(
        (album) =>
          String(album.owner) === String(currentUserId) ||
          (album.visibility === "shared" &&
            Array.isArray(album.collaborators) && album.collaborators.some((id) => String(id) === String(currentUserId))),
      ),
    [albums, currentUserId],
  );

  const filteredAlbums = useMemo(() => {
    return myAlbums
      .filter((album) => {
        const matchesSearch =
          album.collection_id.toLowerCase().includes(search.toLowerCase()) ||
          album.description.toLowerCase().includes(search.toLowerCase());

        const matchesVisibility =
          activeFilter === "all" || album.visibility === activeFilter;

        return matchesSearch && matchesVisibility;
      })
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
  }, [myAlbums, search, activeFilter]);

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/albums", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collection_id: albumName,
          description,
          visibility,
          collaboratorUsernames: visibility === "shared"
            ? collaboratorNames.split(",").map((name) => name.trim()).filter(Boolean)
            : [],
        }),
      });
      if (!response.ok) throw new Error(await readApiError(response, "Could not create album"));
      const album: Album = await response.json();
      setAlbums((previous) => [album, ...previous]);
      setError(null);
      setAlbumName("");
      setDescription("");
      setVisibility("private");
      setCollaboratorNames("");
      setSearch("");
      setActiveFilter("all");
      setCreateOpen(false);
      setToast({ kind: "success", text: "Album created" });
    } catch (cause) {
      setToast({ kind: "error", text: cause instanceof Error ? cause.message : "Could not create album" });
    } finally { setBusy(false); }
  };

  const handleDelete = async () => {
    if (!deleteTarget || busy || String(deleteTarget.owner) !== String(currentUserId)) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/albums/${encodeURIComponent(deleteTarget.id)}`, { method: "DELETE" });
      if (!response.ok) throw new Error(await readApiError(response, "Could not delete album"));

      setAlbums((previous) => previous.filter((album) => String(album.id) !== String(deleteTarget.id)));
      setDeleteTarget(null);
      setToast({ kind: "success", text: "Album deleted" });
    } catch (cause) {
      setToast({ kind: "error", text: cause instanceof Error ? cause.message : "Could not delete album" });
    } finally { setBusy(false); }
  };

  const toastView = toast && (
    <div className="fixed right-4 top-4 z-[200] w-[min(24rem,calc(100vw-2rem))]">
      <div role={toast.kind === "error" ? "alert" : "status"}
        className={`relative flex min-h-14 items-center rounded-xl border-2 px-4 py-3 pr-12 text-sm font-semibold leading-5 shadow-xl ${toast.kind === "error" ? "border-error text-error" : "border-success text-success"}`}
        style={{ backgroundColor: `color-mix(in srgb, var(--color-${toast.kind}) 12%, white)` }}>
        {toast.text}
        <button type="button" aria-label="Dismiss notification" onClick={() => setToast(null)}
          className="absolute right-2 top-2 inline-flex size-7 items-center justify-center rounded-full hover:bg-base-content/10"><X size={16} /></button>
      </div>
    </div>
  );

  const totalPhotos = myAlbums.reduce(
    (total, album) => total + album.photos.length,
    0,
  );

  const totalSize = myAlbums.reduce((total, album) => total + album.size, 0);

  return (
    <main className="gallery-page">
      {!createOpen && !deleteTarget && toastView}
      <div className="gallery-container">
        {/* Header */}
        <header className="gallery-header">
          <div>
            <div className="gallery-eyebrow">
              <Images size={15} />
              PERSONAL COLLECTION
            </div>

            <h1 className="gallery-title">My Gallery</h1>

            <p className="gallery-subtitle">
              Your memories, beautifully organized in one place.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            disabled={loading}
            className="btn btn-primary gallery-create-btn"
          >
            <Plus size={18} />
            New Album
          </button>
        </header>

        {/* Overview stats */}
        <section className="gallery-stats">
          <div className="gallery-stat">
            <div className="gallery-stat-icon">
              <Images size={20} />
            </div>
            <div>
              <p className="gallery-stat-label">Total Albums</p>
              <p className="gallery-stat-value">{myAlbums.length}</p>
            </div>
          </div>

          <div className="gallery-stat">
            <div className="gallery-stat-icon">
              <ImageOff size={20} />
            </div>
            <div>
              <p className="gallery-stat-label">Total Photos</p>
              <p className="gallery-stat-value">{totalPhotos}</p>
            </div>
          </div>

          <div className="gallery-stat">
            <div className="gallery-stat-icon">
              <HardDrive size={20} />
            </div>
            <div>
              <p className="gallery-stat-label">Storage Used</p>
              <p className="gallery-stat-value">{formatSize(totalSize)}</p>
            </div>
          </div>
        </section>

        {/* Search and filters */}
        <section className="gallery-toolbar">
          <div className="gallery-filters">
            {filters.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => setActiveFilter(filter.value)}
                className={`gallery-filter ${
                  activeFilter === filter.value ? "gallery-filter-active" : ""
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          <label className="input gallery-search">
            <Search size={18} className="opacity-50" />
            <input
              type="search"
              placeholder="Search albums..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </section>

        {/* Results heading */}
        <div className="gallery-section-header">
          <div>
            <h2 className="gallery-section-title">
              {activeFilter === "all"
                ? "Your Albums"
                : `${filters.find((f) => f.value === activeFilter)?.label} Albums`}
            </h2>
            <p className="gallery-section-caption">
              {filteredAlbums.length} collections
            </p>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="gallery-grid">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="gallery-card">
                <div className="skeleton gallery-skeleton-image" />
                <div className="gallery-card-body">
                  <div className="skeleton h-5 w-2/3" />
                  <div className="skeleton h-3 w-full mt-3" />
                  <div className="skeleton h-3 w-1/3 mt-4" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div role="alert" className="alert alert-error">
            <RefreshCw size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && filteredAlbums.length === 0 && (
          <div className="gallery-empty">
            <div className="gallery-empty-icon">
              <Images size={30} />
            </div>

            <h3 className="text-xl font-semibold">
              {myAlbums.length === 0 ? "No albums yet" : "No matching albums"}
            </h3>

            <p className="text-base-content/60 max-w-sm text-center">
              {myAlbums.length === 0
                ? "Start creating your first album and keep all your favorite moments together."
                : "Try adjusting your search or visibility filters."}
            </p>

            {myAlbums.length === 0 && (
              <button type="button" onClick={() => setCreateOpen(true)} className="btn btn-primary mt-3" disabled={loading}>
                <Plus size={18} />
                Create Album
              </button>
            )}
          </div>
        )}

        {/* Album cards */}
        {!loading && !error && filteredAlbums.length > 0 && (
          <div className="gallery-grid">
            {filteredAlbums.map((album) => {
              const visibility = visibilityConfig[album.visibility];
              const VisibilityIcon = visibility.icon;
              const cover = album.photos[0]?.location;

              return (
                <article className="gallery-card" key={album.id}>
                  {/* Cover */}
                  <Link
                    href={`/albums/${album.id}`}
                    className="gallery-card-cover"
                  >
                    {cover ? (
                      <img
                        src={cover}
                        alt={album.collection_id}
                        className="gallery-card-image"
                        loading="lazy"
                      />
                    ) : (
                      <div className="gallery-no-cover">
                        <Images size={36} />
                      </div>
                    )}

                    <div className="gallery-card-overlay">
                      <span className="gallery-open-label">
                        Open Album <ArrowUpRight size={16} />
                      </span>
                    </div>

                    <span
                      className={`badge badge-sm gallery-visibility ${visibility.className}`}
                    >
                      <VisibilityIcon size={12} />
                      {visibility.label}
                    </span>
                  </Link>

                  {/* Card content */}
                  <div className="gallery-card-body">
                    <div className="gallery-card-heading">
                      <div className="min-w-0 flex-1">
                        <Link href={`/albums/${album.id}`}>
                          <h3 className="gallery-card-title">
                            {album.collection_id.replace(/-/g, " ")}
                          </h3>
                        </Link>

                        <p className="gallery-card-description">
                          {album.description}
                        </p>
                      </div>

                      <div className="dropdown dropdown-end">
                        <button
                          type="button"
                          tabIndex={0}
                          aria-label="Album actions"
                          className="btn btn-ghost btn-square btn-sm"
                        >
                          <Ellipsis size={19} />
                        </button>

                        <ul
                          tabIndex={0}
                          className="dropdown-content menu bg-base-100 rounded-box z-20 w-44 p-2 shadow-xl border border-base-300"
                        >
                          <li>
                            <Link href={`/albums/${album.id}`}>
                              <ArrowUpRight size={15} />
                              Open Album
                            </Link>
                          </li>

                          {String(album.owner) === String(currentUserId) && (
                            <li>
                              <button
                                type="button"
                                className="text-error"
                                onClick={() => setDeleteTarget(album)}
                              >
                                <Trash2 size={15} />
                                Delete Album
                              </button>
                            </li>
                          )}
                        </ul>
                      </div>
                    </div>

                    <div className="gallery-card-footer">
                      <span>
                        <Images size={14} />
                        {album.photos.length} photos
                      </span>

                      <span>
                        <CalendarDays size={14} />
                        {formatDate(album.created_at)}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
      <dialog ref={createDialogRef} className="modal" aria-labelledby="create-album-title"
        onClose={() => { if (!busy) setCreateOpen(false); }}
        onCancel={(event) => { if (busy) event.preventDefault(); }}
        onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setCreateOpen(false); }}>
        <div className="modal-box max-w-lg border border-base-300 bg-base-100 shadow-2xl">
          <div className="flex items-start justify-between gap-4">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Plus size={24} /></div>
            <button type="button" className="btn btn-ghost btn-sm btn-circle" aria-label="Close dialog" onClick={() => setCreateOpen(false)} disabled={busy}><X size={18} /></button>
          </div>
          <h2 id="create-album-title" className="mt-5 text-xl font-semibold">Create a new album</h2>
          <p className="mt-2 text-sm text-base-content/70">Organize your photos and choose who can see them.</p>
          <form onSubmit={handleCreate} className="mt-5 space-y-4">
            <label className="fieldset"><span className="fieldset-legend">Album name</span>
              <input className="input w-full" value={albumName} onChange={(event) => setAlbumName(event.target.value)} maxLength={80} required autoFocus placeholder="Summer memories" />
            </label>
            <label className="fieldset"><span className="fieldset-legend">Description</span>
              <textarea className="textarea w-full" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={500} rows={3} placeholder="What is this album about?" />
            </label>
            <label className="fieldset"><span className="fieldset-legend">Visibility</span>
              <select className="select w-full" value={visibility} onChange={(event) => setVisibility(event.target.value as Visibility)}>
                <option value="private">Private — only you</option>
                <option value="shared">Shared — you and collaborators</option>
                <option value="public">Public — anyone with access</option>
              </select>
            </label>
            {visibility === "shared" && <label className="fieldset"><span className="fieldset-legend">Collaborator usernames</span>
              <input className="input w-full" value={collaboratorNames} onChange={(event) => setCollaboratorNames(event.target.value)} placeholder="alex, sam" />
              <span className="text-xs text-base-content/60">Separate usernames with commas.</span>
            </label>}
            <div className="modal-action mt-7">
              <button type="button" className="btn btn-ghost" onClick={() => setCreateOpen(false)} disabled={busy}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={busy || !albumName.trim()}>
                {busy && <span className="loading loading-spinner loading-sm" />}
                Create album
              </button>
            </div>
          </form>
        </div>
        {createOpen && toastView}
      </dialog>
      <ConfirmDialog open={!!deleteTarget} title="Delete this album?"
        description={`Deleting “${deleteTarget?.collection_id ?? "this album"}” means all users will loose access to this album. Its photos will be removed permanently.`}
        confirmLabel="Delete album" icon={<Trash2 size={24} />} tone="error" busy={busy}
        onConfirm={handleDelete} onClose={() => { if (!busy) setDeleteTarget(null); }}
        toast={deleteTarget ? toastView : null} />
    </main>
  );
}
