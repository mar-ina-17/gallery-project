"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Navbar from "../components/ui/Navbar";
import { SessionProvider } from "../components/SessionContext";
import type { ActiveUser } from "@/app/types";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [user, setUser] = useState<ActiveUser | null>(null);

  useEffect(() => {
    fetch("/api/session", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) {
          router.replace("/");
          return;
        }
        const result = await response.json();
        setUser(result.user);
      })
      .catch(() => router.replace("/"));
  }, [router]);

  useEffect(() => {
    const updateProfile = (event: Event) => {
      const updated = (event as CustomEvent<ActiveUser>).detail;
      if (updated) setUser(updated);
    };
    window.addEventListener("profile-updated", updateProfile);
    return () => window.removeEventListener("profile-updated", updateProfile);
  }, []);

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <span className="loading loading-spinner loading-lg text-primary" />
      </main>
    );
  }

  return (
    <SessionProvider user={user}>
      <Navbar />
      {children}
    </SessionProvider>
  );
}
