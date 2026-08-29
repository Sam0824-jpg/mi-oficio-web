"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { getSubscriptionFeatures, getUserActivePlan } from "@/lib/permissions";
import { useFeedLocation } from "@/hooks/useFeedLocation";
import { buildSearchLocationQuery } from "@/lib/search-url";
import { toast } from "@/lib/toast";
import type { FeedPost } from "@/components/feed/types";

export function useHomeFeed() {
  const { data: session } = useSession();
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [recommendedPosts, setRecommendedPosts] = useState<FeedPost[]>([]);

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

  const handleReportPost = (_postId: number) => {
    toast("Gracias por tu reporte. Revisaremos esta publicación.");
  };

  useEffect(() => {
    if (session) {
      fetch("/api/users/me")
        .then((res) => res.json())
        .then((data) => {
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
        .catch((err) => console.error("Error fetching user data", err));

      fetch("/api/follows")
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) {
            setFollowedOficioIds(data.map((f: { oficioId?: number }) => f.oficioId).filter(Boolean) as number[]);
          }
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  useEffect(() => {
    const followedQs = followedOficioIds.length > 0
      ? `followedOficioIds=${followedOficioIds.join(",")}`
      : "";
    const qs = [locationQs, followedQs].filter(Boolean).join("&");
    const url = `/api/posts${qs ? `?${qs}` : ""}`;

    setLoading(true);
    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setPosts(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching posts:", err);
        setLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedLoc.scope, feedLoc.localidad, feedLoc.estado, selectedFeedLocalidades, followedOficioIds]);

  useEffect(() => {
    if (session) {
      const url = `/api/posts/recommended${locationQs ? `?${locationQs}` : ""}`;
      fetch(url)
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) setRecommendedPosts(data);
        })
        .catch((err) => console.error("Error fetching recommendations:", err));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, feedLoc.scope, feedLoc.localidad, feedLoc.estado, selectedFeedLocalidades]);

  return {
    session,
    posts,
    loading,
    recommendedPosts,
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
    handleReportPost,
  };
}
