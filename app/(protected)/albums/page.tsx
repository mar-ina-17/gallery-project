"use client";

import { useActiveUser } from "@/app/components/SessionContext";
import ConfirmDialog from "@/app/components/ui/ConfirmDialog";
import AlbumPeople from "@/app/components/AlbumPeople";
import { readApiError } from "@/app/lib/api-error";
import { loadAlbums } from "@/app/lib/load-albums";
import { requestAlbumRename } from "@/app/lib/rename-album";
import type {
  AlbumDetails,
  CollaboratorOption,
  Visibility,
  VisibilityFilter,
} from "@/app/types";
import {
  ArrowUpRight,
  CalendarDays,
  Ellipsis,
  Globe2,
  HardDrive,
  ImageOff,
  Images,
  LockKeyhole,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";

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

function UserAvatar({
  user,
  size = "size-8",
}: {
  user: CollaboratorOption;
  size?: string;
}) {
  return user.avatar ? (
    <img
      src={user.avatar}
      alt=""
      className={`${size} shrink-0 rounded-full object-cover`}
    />
  ) : (
    <span
      className={`${size} flex shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold uppercase text-primary`}
    >
      {user.username.slice(0, 1)}
    </span>
  );
}

export default function Albums() {
  const [albums, setAlbums] = useState<AlbumDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<VisibilityFilter>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const createDialogRef = useRef<HTMLDialogElement>(null);
  const [albumName, setAlbumName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("private");
  const [collaboratorQuery, setCollaboratorQuery] = useState("");
  const [collaboratorMatches, setCollaboratorMatches] = useState<
    CollaboratorOption[]
  >([]);
  const [selectedCollaborators, setSelectedCollaborators] = useState<
    CollaboratorOption[]
  >([]);
  const [collaboratorDropdownOpen, setCollaboratorDropdownOpen] =
    useState(false);
  const [searchingCollaborators, setSearchingCollaborators] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AlbumDetails | null>(null);
  const [renameTarget, setRenameTarget] = useState<AlbumDetails | null>(null);
  const [renameName, setRenameName] = useState("");
  const renameDialogRef = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const currentUserId = useActiveUser().id;

  useEffect(() => {
    const dialog = createDialogRef.current;
    if (!dialog) return;
    if (createOpen && !dialog.open) dialog.showModal();
    if (!createOpen && dialog.open) dialog.close();
  }, [createOpen]);

  useEffect(() => {
    const dialog = renameDialogRef.current;
    if (!dialog) return;
    if (renameTarget && !dialog.open) dialog.showModal();
    if (!renameTarget && dialog.open) dialog.close();
  }, [renameTarget]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (!createOpen || visibility !== "shared") return;
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setSearchingCollaborators(true);
      try {
        const response = await fetch(
          `/api/users?search=${encodeURIComponent(collaboratorQuery.trim())}`,
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error("Could not search users");
        setCollaboratorMatches(await response.json());
      } catch {
        if (!controller.signal.aborted) setCollaboratorMatches([]);
      } finally {
        if (!controller.signal.aborted) setSearchingCollaborators(false);
      }
    }, 180);
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [collaboratorQuery, createOpen, visibility]);

  useEffect(() => {
    let active = true;
    loadAlbums()
      .then((data) => {
        if (active) setAlbums(data);
      })
      .catch((err) => {
        if (active)
          setError(err instanceof Error ? err.message : "Something went wrong");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const myAlbums = useMemo(
    () =>
      albums.filter(
        (album) =>
          String(album.owner) === String(currentUserId) ||
          (album.visibility === "shared" &&
            Array.isArray(album.collaborators) &&
            album.collaborators.some(
              (id) => String(id) === String(currentUserId),
            )),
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
          collaboratorUsernames:
            visibility === "shared"
              ? selectedCollaborators.map((user) => user.username)
              : [],
        }),
      });
      if (!response.ok)
        throw new Error(await readApiError(response, "Could not create album"));
      const album: AlbumDetails = await response.json();
      setAlbums((previous) => [album, ...previous]);
      setError(null);
      setAlbumName("");
      setDescription("");
      setVisibility("private");
      setCollaboratorQuery("");
      setSelectedCollaborators([]);
      setCollaboratorMatches([]);
      setSearch("");
      setActiveFilter("all");
      setCreateOpen(false);
      setToast({ kind: "success", text: "Album created" });
    } catch (cause) {
      setToast({
        kind: "error",
        text: cause instanceof Error ? cause.message : "Could not create album",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (
      !deleteTarget ||
      busy ||
      String(deleteTarget.owner) !== String(currentUserId)
    )
      return;
    setBusy(true);
    try {
      const response = await fetch(
        `/api/albums/${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" },
      );
      if (!response.ok)
        throw new Error(await readApiError(response, "Could not delete album"));

      setAlbums((previous) =>
        previous.filter(
          (album) => String(album.id) !== String(deleteTarget.id),
        ),
      );
      setDeleteTarget(null);
      setToast({ kind: "success", text: "Album deleted" });
    } catch (cause) {
      setToast({
        kind: "error",
        text: cause instanceof Error ? cause.message : "Could not delete album",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRename = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (
      !renameTarget ||
      busy ||
      String(renameTarget.owner) !== String(currentUserId)
    )
      return;

    setBusy(true);
    try {
      const renamedAlbum = await requestAlbumRename(renameTarget.id, renameName);
      setAlbums((previous) =>
        previous.map((album) =>
          String(album.id) === String(renamedAlbum.id) ? renamedAlbum : album,
        ),
      );
      setRenameTarget(null);
      setRenameName("");
      setToast({ kind: "success", text: "Album renamed" });
    } catch (cause) {
      setToast({
        kind: "error",
        text: cause instanceof Error ? cause.message : "Could not rename album",
      });
    } finally {
      setBusy(false);
    }
  };

  const toastView = toast && (
    <div className="fixed right-4 top-4 z-[200] w-[min(24rem,calc(100vw-2rem))]">
      <div
        role={toast.kind === "error" ? "alert" : "status"}
        className={`relative flex min-h-14 items-center rounded-xl border-2 px-4 py-3 pr-12 text-sm font-semibold leading-5 shadow-xl ${toast.kind === "error" ? "border-error text-error" : "border-success text-success"}`}
        style={{
          backgroundColor: `color-mix(in srgb, var(--color-${toast.kind}) 12%, white)`,
        }}
      >
        {toast.text}
        <button
          type="button"
          aria-label="Dismiss notification"
          onClick={() => setToast(null)}
          className="absolute right-2 top-2 inline-flex size-7 items-center justify-center rounded-full hover:bg-base-content/10"
        >
          <X size={16} />
        </button>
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
      {!createOpen && !deleteTarget && !renameTarget && toastView}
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
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="btn btn-primary mt-3"
                disabled={loading}
              >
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

                        <div className="mt-3">
                          <AlbumPeople album={album} compact />
                        </div>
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
                            <>
                              <li>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRenameTarget(album);
                                    setRenameName(album.collection_id);
                                  }}
                                >
                                  <Pencil size={15} />
                                  Rename Album
                                </button>
                              </li>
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
                            </>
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
      <dialog
        ref={createDialogRef}
        className="modal"
        aria-labelledby="create-album-title"
        onClose={() => {
          if (!busy) setCreateOpen(false);
        }}
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget && !busy)
            setCreateOpen(false);
        }}
      >
        <div className="modal-box max-w-lg border border-base-300 bg-base-100 shadow-2xl">
          <div className="flex items-start justify-between gap-4">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Plus size={24} />
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm btn-circle"
              aria-label="Close dialog"
              onClick={() => setCreateOpen(false)}
              disabled={busy}
            >
              <X size={18} />
            </button>
          </div>
          <h2 id="create-album-title" className="mt-5 text-xl font-semibold">
            Create a new album
          </h2>
          <p className="mt-2 text-sm text-base-content/70">
            Organize your photos and choose who can see them.
          </p>
          <form onSubmit={handleCreate} className="mt-5 space-y-4">
            <label className="fieldset">
              <span className="fieldset-legend">Album name</span>
              <input
                className="input w-full"
                value={albumName}
                onChange={(event) => setAlbumName(event.target.value)}
                maxLength={80}
                required
                autoFocus
                placeholder="Summer memories"
              />
            </label>
            <label className="fieldset">
              <span className="fieldset-legend">Description</span>
              <textarea
                className="textarea w-full"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={500}
                rows={3}
                placeholder="What is this album about?"
              />
            </label>
            <label className="fieldset">
              <span className="fieldset-legend">Visibility</span>
              <select
                className="select w-full"
                value={visibility}
                onChange={(event) =>
                  setVisibility(event.target.value as Visibility)
                }
              >
                <option value="private">Private — only you</option>
                <option value="shared">Shared — you and collaborators</option>
                <option value="public">Public — anyone with access</option>
              </select>
            </label>
            {visibility === "shared" && (
              <div className="fieldset">
                <span className="fieldset-legend">Collaborators</span>
                <div
                  className="relative"
                  onBlur={(event) => {
                    if (
                      !event.currentTarget.contains(
                        event.relatedTarget as Node | null,
                      )
                    )
                      setCollaboratorDropdownOpen(false);
                  }}
                >
                  <label className="input w-full">
                    <Search size={17} className="opacity-50" />
                    <input
                      value={collaboratorQuery}
                      onFocus={() => setCollaboratorDropdownOpen(true)}
                      onChange={(event) => {
                        setCollaboratorQuery(event.target.value);
                        setCollaboratorDropdownOpen(true);
                      }}
                      placeholder="Search usernames..."
                      autoComplete="off"
                    />
                    {searchingCollaborators && (
                      <span className="loading loading-spinner loading-xs" />
                    )}
                  </label>
                  {collaboratorDropdownOpen && (
                    <div className="absolute z-40 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-base-300 bg-base-100 p-1 shadow-xl">
                      {collaboratorMatches
                        .filter(
                          (match) =>
                            !selectedCollaborators.some(
                              (selected) =>
                                String(selected.id) === String(match.id),
                            ),
                        )
                        .map((match) => (
                          <button
                            key={match.id}
                            type="button"
                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-base-200"
                            onClick={() => {
                              setSelectedCollaborators((current) => [
                                ...current,
                                match,
                              ]);
                              setCollaboratorQuery("");
                              setCollaboratorDropdownOpen(false);
                            }}
                          >
                            <UserAvatar user={match} />
                            <span className="min-w-0 truncate text-sm font-medium">
                              {match.username}
                            </span>
                          </button>
                        ))}
                      {!searchingCollaborators &&
                        collaboratorMatches.filter(
                          (match) =>
                            !selectedCollaborators.some(
                              (selected) =>
                                String(selected.id) === String(match.id),
                            ),
                        ).length === 0 && (
                          <p className="px-3 py-4 text-center text-sm text-base-content/50">
                            No matching users
                          </p>
                        )}
                    </div>
                  )}
                </div>
                {selectedCollaborators.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {selectedCollaborators.map((selected) => (
                      <span
                        key={selected.id}
                        className="flex items-center gap-2 rounded-full border border-base-300 bg-base-200 py-1 pl-1 pr-2 text-xs font-medium"
                      >
                        <UserAvatar user={selected} size="size-6" />
                        {selected.username}
                        <button
                          type="button"
                          className="rounded-full p-0.5 hover:bg-base-300"
                          aria-label={`Remove ${selected.username}`}
                          onClick={() =>
                            setSelectedCollaborators((current) =>
                              current.filter(
                                (user) =>
                                  String(user.id) !== String(selected.id),
                              ),
                            )
                          }
                        >
                          <X size={13} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <span className="text-xs text-base-content/60">
                  Search and select the users who can contribute.
                </span>
              </div>
            )}
            <div className="modal-action mt-7">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setCreateOpen(false)}
                disabled={busy}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={busy || !albumName.trim()}
              >
                {busy && (
                  <span className="loading loading-spinner loading-sm" />
                )}
                Create album
              </button>
            </div>
          </form>
        </div>
        {createOpen && toastView}
      </dialog>
      <dialog
        ref={renameDialogRef}
        className="modal"
        aria-labelledby="rename-album-title"
        onClose={() => {
          if (!busy) {
            setRenameTarget(null);
            setRenameName("");
          }
        }}
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget && !busy) {
            setRenameTarget(null);
            setRenameName("");
          }
        }}
      >
        <div className="modal-box max-w-md border border-base-300 bg-base-100 shadow-2xl">
          <div className="flex items-start justify-between gap-4">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Pencil size={22} />
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm btn-circle"
              aria-label="Close dialog"
              onClick={() => {
                setRenameTarget(null);
                setRenameName("");
              }}
              disabled={busy}
            >
              <X size={18} />
            </button>
          </div>
          <h2 id="rename-album-title" className="mt-5 text-xl font-semibold">
            Rename album
          </h2>
          <p className="mt-2 text-sm text-base-content/70">
            Choose a new name for this album.
          </p>
          <form onSubmit={handleRename} className="mt-5">
            <label className="fieldset">
              <span className="fieldset-legend">Album name</span>
              <input
                className="input w-full"
                value={renameName}
                onChange={(event) => setRenameName(event.target.value)}
                maxLength={80}
                required
                autoFocus
              />
            </label>
            <div className="modal-action mt-7">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setRenameTarget(null);
                  setRenameName("");
                }}
                disabled={busy}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={busy || !renameName.trim()}
              >
                {busy && (
                  <span className="loading loading-spinner loading-sm" />
                )}
                Save name
              </button>
            </div>
          </form>
        </div>
        {renameTarget && toastView}
      </dialog>
      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this album?"
        description={`Deleting “${deleteTarget?.collection_id ?? "this album"}” means all users will loose access to this album. Its photos will be removed permanently.`}
        confirmLabel="Delete album"
        icon={<Trash2 size={24} />}
        tone="error"
        busy={busy}
        onConfirm={handleDelete}
        onClose={() => {
          if (!busy) setDeleteTarget(null);
        }}
        toast={deleteTarget ? toastView : null}
      />
    </main>
  );
}
