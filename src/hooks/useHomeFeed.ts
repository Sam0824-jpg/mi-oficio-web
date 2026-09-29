"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { getSubscriptionFeatures, getUserActivePlan } from "@/lib/permissions";
import { useFeedLocation } from "@/hooks/useFeedLocation";
import { buildSearchLocationQuery } from "@/lib/search-url";
import type { FeedPost } from "@/components/feed/types";
import { readPagedItems } from "@/lib/paged-list";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

export function useHomeFeed() {
  const { data: session } = useSession();
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [recommendedPosts, setRecommendedPosts] = useState<FeedPost[]>([]);
  const [recommendedError, setRecommendedError] = useState<string | null>(null);

  const [isMercaditoUser, setIsMercaditoUser] = useState(false);
  const [hasOficios, setHasOficios] = useState(false);
  const [maxPostsPerWeek, setMaxPostsPerWeek] = useState(0);
  const [postsCreatedCount, setPostsCreatedCount] = useState(0);
  const [userPlan, setUserPlan] = useState<string | null>(null);
  const [canCreatePosts, setCanCreatePosts] = useState(false);
  const [followedOficioIds, setFollowedOficioIds] = useState<number[]>([]);

  const feedLoc = useFeedLocation();
  const [selectedFeedLocalidades, setSelectedFeedLocalidades] = useState<string[]>([]);

  const toggleFeedLocalidad = (loc: string) => {
    setSelectedFeedLocalidades((prev) =>
      prev.includes(loc) ? prev.filter((l) => l !== loc) : [...prev, loc]
    );
  };

  const locationQs = buildSearchLocationQuery({
    scope: feedLoc.scope,
    estado: feedLoc.estado,
    localidad: feedLoc.localidad,
    selectedLocalidades: selectedFeedLocalidades,
  });

  const handlePostDeleted = (deletedPostId: number) => {
    setPosts((prev) => prev.filter((p) => p.id !== deletedPostId));
  };

  const handlePostUpdated = (updatedPostId: number, newContent: string) => {
    setPosts((prev) => prev.map((p) => (p.id === updatedPostId ? { ...p, content: newContent } : p)));
  };

  const handleHidePost = (postId: number) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  useEffect(() => {
    if (session) {
      fetch("/api/users/me")
        .then(async (res) => {
          if (res.status === 401) {
            window.location.href = loginWithCallback();
            return null;
          }
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(typeof data.error === "string" ? data.error : "No se pudieron cargar los datos de tu plan.");
          }
          return res.json();
        })
        .then((data) => {
          if (!data) return;
          if (data.oficios && data.oficios.length > 0) {
            setHasOficios(true);
            if (data.oficios.every((o: { categories: { slug: string }[] }) => o.categories.some((c) => c.slug === "mi-mercadito"))) {
              setIsMercaditoUser(true);
            }
          }
          if (data.user) {
            const activePlan = getUserActivePlan(data.user);
            setUserPlan(activePlan);
            const features = getSubscriptionFeatures(activePlan);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setMaxPostsPerWeek((features as any).maxPostsPerWeek || 0);
            setCanCreatePosts((features as any).canCreatePosts || false);
          }
          if (data.usage?.postsLastWeek !== undefined) {
            setPostsCreatedCount(data.usage.postsLastWeek);
          }
        })
        .catch((err) => {
          console.error("Error fetching user data", err);
          toast.error(err instanceof Error && err.message ? err.message : "No se pudieron cargar los datos de tu plan.");
        });

      fetch("/api/follows")
        .then(async (res) => {
          if (res.status === 401) {
            window.location.href = loginWithCallback();
            return null;
          }
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(typeof data.error === "string" ? data.error : "No se pudieron cargar tus seguidos.");
          }
          return res.json();
        })
        .then((data) => {
          if (!data) return;
          if (Array.isArray(data)) {
            setFollowedOficioIds(data.map((f: { oficioId?: number }) => f.oficioId).filter(Boolean) as number[]);
          }
        })
        .catch((err) => {
          toast.error(err instanceof Error && err.message ? err.message : "No se pudieron cargar tus seguidos.");
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  useEffect(() => {
    const followedQs = followedOficioIds.length > 0
      ? `followedOficioIds=${followedOficioIds.join(",")}`
      : "";
    const qs = [locationQs, followedQs, "limit=20"].filter(Boolean).join("&");
    const url = `/api/posts?${qs}`;

    let cancelled = false;
    setLoading(true);
    setError(null);
    setPosts([]);
    fetch(url)
      .then(async (res) => {
        if (cancelled) return;
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setError(typeof data.error === "string" ? data.error : "No se pudieron cargar las publicaciones.");
          setNextCursor(null);
          setHasMore(false);
          setLoading(false);
          return;
        }
        const data = await res.json();
        const page = readPagedItems<FeedPost>(data);
        setPosts(page.items);
        setNextCursor(page.nextCursor);
        setHasMore(page.hasMore);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching posts:", err);
        if (!cancelled) {
          setError("No se pudieron cargar las publicaciones.");
          setPosts([]);
          setNextCursor(null);
          setHasMore(false);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedLoc.scope, feedLoc.localidad, feedLoc.estado, selectedFeedLocalidades, followedOficioIds, reloadToken]);

  const loadMore = async () => {
    if (!hasMore || !nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const followedQs = followedOficioIds.length > 0
        ? `followedOficioIds=${followedOficioIds.join(",")}`
        : "";
      const qs = [locationQs, followedQs, "limit=20", `cursor=${encodeURIComponent(nextCursor)}`].filter(Boolean).join("&");
      const res = await fetch(`/api/posts?${qs}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(typeof data.error === "string" ? data.error : "No se pudieron cargar más publicaciones.");
      }
      const data = await res.json();
      const page = readPagedItems<FeedPost>(data);
      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...page.items.filter((p) => !seen.has(p.id))];
      });
      setNextCursor(page.nextCursor);
      setHasMore(page.hasMore);
    } catch (err) {
      console.error("Error fetching more posts:", err);
      toast.error(err instanceof Error && err.message ? err.message : "No se pudieron cargar más publicaciones.");
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    if (session) {
      const url = `/api/posts/recommended${locationQs ? `?${locationQs}` : ""}`;
      fetch(url)
        .then(async (res) => {
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(typeof data.error === "string" ? data.error : "No se pudieron cargar las recomendaciones.");
          }
          return res.json();
        })
        .then((data) => {
          if (Array.isArray(data)) {
            setRecommendedError(null);
            setRecommendedPosts(data);
          }
        })
        .catch((err) => {
          console.error("Error fetching recommendations:", err);
          setRecommendedError(err instanceof Error && err.message ? err.message : "No se pudieron cargar las recomendaciones.");
          setRecommendedPosts([]);
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, feedLoc.scope, feedLoc.localidad, feedLoc.estado, selectedFeedLocalidades]);

  const reload = () => setReloadToken((n) => n + 1);

  return {
    session,
    posts,
    loading,
    error,
    reload,
    loadingMore,
    hasMore,
    loadMore,
    recommendedPosts,
    recommendedError,
    isMercaditoUser,
    hasOficios,
    maxPostsPerWeek,
    postsCreatedCount,
    userPlan,
    canCreatePosts,
    feedLoc,
    selectedFeedLocalidades,
    toggleFeedLocalidad,
    handlePostDeleted,
    handlePostUpdated,
    handleHidePost,
  };
}
