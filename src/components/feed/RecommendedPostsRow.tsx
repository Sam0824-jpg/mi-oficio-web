"use client";

import { MapPin } from "lucide-react";
import { RecommendedPostCard } from "@/components/feed/RecommendedPostCard";
import type { FeedPost } from "@/components/feed/types";

export function RecommendedPostsRow({ posts, error }: { posts: FeedPost[]; error?: boolean }) {
  if (error) {
    return (
      <p className="mb-8 text-sm text-muted-foreground">No se pudieron cargar las recomendaciones.</p>
    );
  }

  if (posts.length === 0) return null;

  return (
    <div className="mb-8 animate-in fade-in slide-in-from-top-4 duration-500">
      <div className="flex items-center gap-2 mb-4 px-1">
        <MapPin className="h-4 w-4 text-foreground/70" />
        <h2 className="text-sm font-bold text-foreground/70 tracking-wider uppercase">RECOMENDADO PARA TI</h2>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-hide snap-x snap-mandatory w-full -mx-4 px-4 md:mx-0 md:px-0" style={{ overscrollBehaviorX: "contain" }}>
        {posts.map((post) => (
          <RecommendedPostCard key={post.id} post={post} />
        ))}
      </div>
    </div>
  );
}
