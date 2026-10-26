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
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Album } from "../types";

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

  // Replace this with the user ID from your authentication system.
  const currentUserId = 2;

  useEffect(() => {
    const controller = new AbortController();

    const getAlbums = async () => {
      try {
        const response = await fetch("/api/albums", {
          signal: controller.signal,
        });

        if (!response.ok) throw new Error("Failed to load albums");

        const data: Album[] = await response.json();

        setAlbums(data);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    getAlbums();

    return () => controller.abort();
  }, []);

  // Temporary client-side filtering until authentication is added.
  const myAlbums = useMemo(
    () =>
      albums.filter(
        (album) =>
          Number(album.owner) === currentUserId ||
          (album.visibility === "shared" &&
            album.collaborators.some((id) => Number(id) === currentUserId)),
      ),
    [albums],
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

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this album?")) return;

    try {
      const response = await fetch(`/api/albums/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Failed to delete album");

      setAlbums((prev) => prev.filter((album) => String(album.id) !== id));
    } catch (err) {
      console.error(err);
      alert("Could not delete the album.");
    }
  };

  const totalPhotos = myAlbums.reduce(
    (total, album) => total + album.photos.length,
    0,
  );

  const totalSize = myAlbums.reduce((total, album) => total + album.size, 0);

  return (
    <main className="gallery-page">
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

          <Link
            href="/albums/new"
            className="btn btn-primary gallery-create-btn"
          >
            <Plus size={18} />
            New Album
          </Link>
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
              <Link href="/albums/new" className="btn btn-primary mt-3">
                <Plus size={18} />
                Create Album
              </Link>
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

                          {Number(album.owner) === currentUserId && (
                            <li>
                              <button
                                type="button"
                                className="text-error"
                                onClick={() => handleDelete(String(album.id))}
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
    </main>
  );
}
