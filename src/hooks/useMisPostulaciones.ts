"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { JobApplication } from "@/components/empleos/types";
import { readPagedItems } from "@/lib/paged-list";
import { loginWithCallback } from "@/lib/safe-callback-url";

export function useMisPostulaciones() {
  const { status } = useSession();
  const router = useRouter();
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push(loginWithCallback());
      return;
    }
    if (status === "loading") return;

    const fetchApplications = async () => {
      try {
        const res = await fetch("/api/applications?limit=20");
        if (res.ok) {
          const data = await res.json();
          const page = readPagedItems<JobApplication>(data);
          setApplications(page.items);
          setNextCursor(page.nextCursor);
          setHasMore(page.hasMore);
        } else if (res.status === 401) {
          router.push(loginWithCallback());
        }
      } catch (error) {
        console.error("Error fetching applications", error);
      } finally {
        setLoading(false);
      }
    };

    fetchApplications();
  }, [status, router]);

  const loadMore = async () => {
    if (!hasMore || !nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/applications?limit=20&cursor=${encodeURIComponent(nextCursor)}`);
      if (!res.ok) return;
      const page = readPagedItems<JobApplication>(await res.json());
      setApplications((prev) => {
        const seen = new Set(prev.map((a) => a.id));
        return [...prev, ...page.items.filter((a) => !seen.has(a.id))];
      });
      setNextCursor(page.nextCursor);
      setHasMore(page.hasMore);
    } catch (error) {
      console.error("Error fetching more applications", error);
    } finally {
      setLoadingMore(false);
    }
  };

  return { applications, loading, loadingMore, hasMore, loadMore };
}
