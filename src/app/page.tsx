"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Search, MapPin, Briefcase, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { getSubscriptionFeatures, getUserActivePlan } from "@/lib/permissions";
import { useFeedLocation } from "@/hooks/useFeedLocation";
import { toast } from "@/lib/toast";
import { FeedLocationPanel } from "@/components/FeedLocationPanel";
import { FeedPostCard } from "@/components/feed/FeedPostCard";
import { RecommendedPostCard } from "@/components/feed/RecommendedPostCard";
import type { FeedPost } from "@/components/feed/types";

export default function Home() {
  const router = useRouter();
  const { data: session } = useSession();
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const isOwner = (session?.user as any)?.role === "OWNER";
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isMercaditoUser, setIsMercaditoUser] = useState(false);
  const [hasOficios, setHasOficios] = useState(false);
  const [maxPostsPerWeek, setMaxPostsPerWeek] = useState(0);
  const [postsCreatedCount, setPostsCreatedCount] = useState(0);
  const [userPlan, setUserPlan] = useState<string | null>(null);
  const [canCreatePosts, setCanCreatePosts] = useState(false);
  const [followedOficioIds, setFollowedOficioIds] = useState<number[]>([]);

  const feedLoc = useFeedLocation();
  const [showFeedLocPanel, setShowFeedLocPanel] = useState(false);
  const [selectedFeedLocalidades, setSelectedFeedLocalidades] = useState<string[]>([]);

  const toggleFeedLocalidad = (loc: string) => {
    setSelectedFeedLocalidades((prev) =>
      prev.includes(loc) ? prev.filter((l) => l !== loc) : [...prev, loc]
    );
  };

  const buildFeedParams = () => {
    const p = new URLSearchParams();
    p.set("scope", feedLoc.scope);
    if (feedLoc.estado) p.set("estado", feedLoc.estado);
    if (feedLoc.localidad) {
      const all = [feedLoc.localidad, ...selectedFeedLocalidades].filter(Boolean);
      p.set("localidades", all.join(","));
      p.set("localidad", feedLoc.localidad);
    }
    return p.toString();
  };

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
    const locationQs = buildFeedParams();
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

  const [recommendedPosts, setRecommendedPosts] = useState<FeedPost[]>([]);

  useEffect(() => {
    if (session) {
      const locationQs = buildFeedParams();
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

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Dialog open={!!selectedImage} onOpenChange={(open) => !open && setSelectedImage(null)}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden bg-black/90 border-none justify-center items-center flex sm:max-w-[90vw] sm:max-h-[90vh]">
          <div className="relative w-full h-full flex items-center justify-center p-4">
            {selectedImage && (
              <img
                src={selectedImage}
                alt="Full View"
                className="max-w-full max-h-[85vh] object-contain rounded-md"
              />
            )}
            <button
              className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-black/70 rounded-full text-white transition-colors z-50"
              onClick={() => setSelectedImage(null)}
            >
              <X className="h-6 w-6" />
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <section className="py-8 flex-1">
        <div className="container px-4 md:px-6 mx-auto max-w-3xl">
          <div className="mb-2 flex items-center justify-between gap-3 md:gap-4 animate-in fade-in duration-500">
            <div className="flex-1 min-w-0">
              <div
                style={{ viewTransitionName: "search-bar" }}
                className="relative overflow-hidden flex items-center w-full h-12 md:h-14 bg-secondary/30 hover:bg-secondary/50 border border-border/80 shadow-sm rounded-full transition-all duration-300 focus-within:border-primary/50 group cursor-text"
              >
                <Search className="absolute left-4 md:left-5 h-5 w-5 md:h-6 md:w-6 text-muted-foreground group-focus-within:text-primary transition-colors shrink-0" />
                <div className="absolute inset-0 flex items-center pl-11 md:pl-14 pr-4 pointer-events-none">
                  <span className="text-[16px] md:text-base text-muted-foreground/90 font-medium truncate">
                    ¿Qué estás buscando?
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Buscar"
                  className="absolute inset-0 w-full h-full bg-transparent border-none outline-none cursor-text"
                  onClick={() => router.push("/categorias")}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    router.push("/categorias");
                  }}
                />
              </div>
            </div>

            {isOwner && canCreatePosts && (
              <Button
                variant="outline"
                className="rounded-xl border border-border/80 bg-transparent shadow-sm h-12 md:h-14 w-9 p-0 shrink-0 hover:bg-secondary/50 transition-all"
                onClick={(e) => {
                  if (maxPostsPerWeek < 999 && postsCreatedCount >= maxPostsPerWeek) {
                    e.preventDefault();
                    toast.error(`Has alcanzado el límite de ${maxPostsPerWeek} publicaciones por semana de tu plan. Mejora tu plan para publicar más.`);
                  } else {
                    window.location.href = "/publicar";
                  }
                }}
              >
                <Plus className="h-5 w-5" />
                <span className="sr-only">Publicar</span>
              </Button>
            )}
          </div>

          <FeedLocationPanel
            location={feedLoc}
            selectedLocalidades={selectedFeedLocalidades}
            onToggleLocalidad={toggleFeedLocalidad}
            open={showFeedLocPanel}
            onOpenChange={setShowFeedLocPanel}
          />

          {!loading && recommendedPosts.length > 0 && (
            <div className="mb-8 animate-in fade-in slide-in-from-top-4 duration-500">
              <div className="flex items-center gap-2 mb-4 px-1">
                <MapPin className="h-4 w-4 text-foreground/70" />
                <h2 className="text-sm font-bold text-foreground/70 tracking-wider uppercase">RECOMENDADO PARA TI</h2>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-hide snap-x snap-mandatory w-full -mx-4 px-4 md:mx-0 md:px-0" style={{ overscrollBehaviorX: "contain" }}>
                {recommendedPosts.map((post) => (
                  <RecommendedPostCard key={post.id} post={post} />
                ))}
              </div>
            </div>
          )}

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
