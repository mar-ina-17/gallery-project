"use client";

import type { Photo } from "@/app/types";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef } from "react";

interface PhotoCarouselProps {
  photos: Photo[];
  selectedIndex: number | null;
  onSelect: (index: number) => void;
  onClose: () => void;
}

export default function PhotoCarousel({
  photos,
  selectedIndex,
  onSelect,
  onClose,
}: PhotoCarouselProps) {
  const carouselRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const isOpen = selectedIndex !== null;

  // Scroll to the selected photo whenever it changes.
  useEffect(() => {
    if (!isOpen) return;

    const carousel = carouselRef.current;
    if (!carousel) return;

    const slide = carousel.children[selectedIndex] as HTMLElement;

    slide?.scrollIntoView({
      behavior: "instant",
      block: "nearest",
      inline: "start",
    });
  }, [selectedIndex, isOpen]);

  // Lock background scrolling and support keyboard controls.
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }

      if (event.key === "ArrowRight") {
        onSelect((selectedIndex + 1) % photos.length);
      }

      if (event.key === "ArrowLeft") {
        onSelect((selectedIndex - 1 + photos.length) % photos.length);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, selectedIndex, photos.length, onClose, onSelect]);

  if (!isOpen || photos.length === 0) return null;

  const activePhoto = photos[selectedIndex];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-7xl flex-col">
        {/* Header */}
        <div className="flex items-center justify-between py-3 text-white">
          <span className="text-sm font-medium">
            {selectedIndex + 1} / {photos.length}
          </span>

          <button
            ref={closeButtonRef}
            type="button"
            className="btn btn-circle btn-ghost text-white hover:bg-white/20"
            aria-label="Close photo viewer"
            onClick={onClose}
          >
            <X size={23} />
          </button>
        </div>

        <div
          ref={carouselRef}
          className="carousel min-h-0 flex-1 w-full rounded-xl"
        >
          {photos.map((photo, index) => {
            const previousIndex = (index - 1 + photos.length) % photos.length;

            const nextIndex = (index + 1) % photos.length;

            return (
              <div
                key={photo.id}
                className="carousel-item relative h-full w-full shrink-0 items-center justify-center"
              >
                <img
                  src={photo.location}
                  alt={`Photo ${photo.id}`}
                  className="max-h-full max-w-full object-contain"
                />

                {photos.length > 1 && (
                  <div className="pointer-events-none absolute inset-x-2 top-1/2 flex -translate-y-1/2 justify-between md:inset-x-5">
                    <button
                      type="button"
                      aria-label="Previous photo"
                      className="btn btn-circle pointer-events-auto border-white/20 bg-black/50 text-white hover:bg-black/75"
                      onClick={() => onSelect(previousIndex)}
                    >
                      <ChevronLeft size={22} />
                    </button>

                    <button
                      type="button"
                      aria-label="Next photo"
                      className="btn btn-circle pointer-events-auto border-white/20 bg-black/50 text-white hover:bg-black/75"
                      onClick={() => onSelect(nextIndex)}
                    >
                      <ChevronRight size={22} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Photo information */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm text-white/70">
          <span>
            Added: {new Date(activePhoto.added_at).toLocaleDateString()}
          </span>

          <div className="flex items-center gap-4">
            <span>{activePhoto.format?.toUpperCase() ?? "Image"}</span>
            <span>{(activePhoto.size / (1024 * 1024)).toFixed(1)} MB</span>
          </div>
        </div>
      </div>
    </div>
  );
}
