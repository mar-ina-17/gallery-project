"use client";

import PhotoGallery from "@/app/components/ui/PhotoGallery";
import { Photo } from "@/app/types";
import { useEffect, useState } from "react";


export default function MyPhotosPage() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);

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
  }, []);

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
