"use client";

import { useEffect, useState } from "react";
import PhotoGallery from "../components/ui/PhotoGallery";
import type { Photo } from "../types";

export default function MyPhotosPage() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);

  // Replace with the authenticated user's ID.
  const currentUserId = 2;

  useEffect(() => {
    const controller = new AbortController();

    const getPhotos = async () => {
      try {
        const response = await fetch(`/api/photos?owner=${currentUserId}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to fetch photos");
        }

        const data: Photo[] = await response.json();
        setPhotos(data);
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error(error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    getPhotos();

    return () => controller.abort();
  }, [currentUserId]);

  if (loading) {
    return <span className="loading loading-spinner loading-lg" />;
  }

  return (
    <main className="mx-auto max-w-7xl px-5 py-10">
      <h1 className="mb-8 text-4xl font-bold">My Photos</h1>

      <PhotoGallery photos={photos} areOwnedByUser />
    </main>
  );
}
