"use client";

import Link from "next/link";
import { useState } from "react";
import { Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { toast } from "@/lib/toast";
import { useHomeFeed } from "@/hooks/useHomeFeed";
import { FeedLocationPanel } from "@/components/FeedLocationPanel";
import { FeedPostCard } from "@/components/feed/FeedPostCard";
import { FeedImageDialog } from "@/components/feed/FeedImageDialog";
import { HomeSearchBar } from "@/components/feed/HomeSearchBar";
import { RecommendedPostsRow } from "@/components/feed/RecommendedPostsRow";

export default function Home() {
  const {
    session,
    posts,
    loading,
    recommendedPosts,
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
  } = useHomeFeed();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const isOwner = (session?.user as any)?.role === "OWNER";
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showFeedLocPanel, setShowFeedLocPanel] = useState(false);

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <FeedImageDialog image={selectedImage} onClose={() => setSelectedImage(null)} />

      <section className="py-8 flex-1">
        <div className="container px-4 md:px-6 mx-auto max-w-3xl">
          <HomeSearchBar
            showPublish={isOwner && canCreatePosts}
            onPublish={(e) => {
              if (maxPostsPerWeek < 999 && postsCreatedCount >= maxPostsPerWeek) {
                e.preventDefault();
                toast.error(`Has alcanzado el límite de ${maxPostsPerWeek} publicaciones por semana de tu plan. Mejora tu plan para publicar más.`);
              } else {
                window.location.href = "/publicar";
              }
            }}
          />

          <FeedLocationPanel
            location={feedLoc}
            selectedLocalidades={selectedFeedLocalidades}
            onToggleLocalidad={toggleFeedLocalidad}
            open={showFeedLocPanel}
            onOpenChange={setShowFeedLocPanel}
          />

          {!loading && <RecommendedPostsRow posts={recommendedPosts} />}

          {loading ? (
            <div className="space-y-6">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader className="h-20 bg-muted/50 rounded-t-xl" />
                  <CardContent className="h-32 bg-muted/30" />
                </Card>
              ))}
            </div>
          ) : (
            <div className="space-y-6">
              {!isOwner && !hasOficios && (!userPlan || !userPlan.includes("MERCADITO")) && (
                <div className="flex items-center justify-between gap-4 px-1 py-3 border-b border-border/40">
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Briefcase className="h-4 w-4 shrink-0" />
                    <span className="text-sm">¿Tienes un negocio o servicio? Destácalo aquí.</span>
                  </div>
                  <Button variant="outline" size="sm" className="rounded-full shrink-0 text-xs h-8" asChild>
                    <Link href="/register">Registrarme</Link>
                  </Button>
                </div>
              )}

              {posts.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <p>No hay publicaciones recientes.</p>
                </div>
              ) : (
                posts.map((post) => (
                  <FeedPostCard
                    key={post.id}
                    post={post}
                    currentUserId={session?.user?.id}
                    onImageClick={setSelectedImage}
                    onPostDeleted={handlePostDeleted}
                    onPostUpdated={handlePostUpdated}
                    onHide={handleHidePost}
                    onReport={handleReportPost}
                  />
                ))
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
