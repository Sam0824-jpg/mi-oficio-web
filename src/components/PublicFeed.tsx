"use client";

import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Briefcase, MapPin, Calendar, DollarSign, MessageSquare, Heart, Share2, Bookmark } from "lucide-react";
import { optimizeImage, shareContent, cn } from "@/lib/utils";
import { SafeImage } from "@/components/SafeImage";
import { useSession } from "next-auth/react";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";
import { SubscribeButton } from "@/components/SubscribeButton";

interface Vacante {
  id: number;
  titulo: string;
  descripcion: string;
  sueldo: string | null;
  creadoEn: string;
  isActive: boolean;
  type: 'vacante';
  savedBy?: { id: number }[];
}

interface Post {
    id: number;
    content: string;
    imageUrl: string | null;
    createdAt: string;
    author: {
        name: string;
    };
    oficio: {
        titulo: string;
        logo: string | null;
    } | null;
    type: 'post';
    savedBy?: { userId?: number; id?: number }[];
}

type FeedItem = Vacante | Post;

import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useSearchParams } from "next/navigation";
import { readPagedItems } from "@/lib/paged-list";
import { LoadMoreButton } from "@/components/LoadMoreButton";

function savedFlagsFrom<T extends { id: number; savedBy?: unknown[] }>(items: T[]): Record<number, boolean> {
  const next: Record<number, boolean> = {};
  for (const item of items) {
    next[item.id] = Array.isArray(item.savedBy) && item.savedBy.length > 0;
  }
  return next;
}

export function PublicFeed({ oficioId, oficioName, oficioLogo }: { oficioId: number, oficioName: string, oficioLogo: string | null }) {
  const searchParams = useSearchParams();
  const postIdParam = searchParams.get('postId');
  const vacanteIdParam = searchParams.get('vacanteId');
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMorePosts, setLoadingMorePosts] = useState(false);
  const [loadingMoreVacantes, setLoadingMoreVacantes] = useState(false);
  const [postCursor, setPostCursor] = useState<string | null>(null);
  const [vacanteCursor, setVacanteCursor] = useState<string | null>(null);
  const [hasMorePosts, setHasMorePosts] = useState(false);
  const [hasMoreVacantes, setHasMoreVacantes] = useState(false);
  const { status } = useSession();
  const [savedVacantes, setSavedVacantes] = useState<Record<number, boolean>>({});
  const [savedPosts, setSavedPosts] = useState<Record<number, boolean>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const saveBusyRef = useRef(false);
  const [vacantesError, setVacantesError] = useState<string | null>(null);
  const [postsError, setPostsError] = useState<string | null>(null);

  const goLogin = () => {
    window.location.href = loginWithCallback();
  };

  const toggleSaveVacante = async (vacanteId: number) => {
    if (status === "unauthenticated") {
      goLogin();
      return;
    }
    if (saveBusyRef.current) return;
    saveBusyRef.current = true;
    setSavingKey(`vacante-${vacanteId}`);
    try {
      const res = await fetch("/api/vacantes/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vacanteId }),
      });
      if (res.status === 401) {
        goLogin();
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(typeof data.error === "string" ? data.error : "No se pudo guardar el empleo.");
      }
      const data = await res.json();
      setSavedVacantes((prev) => ({ ...prev, [vacanteId]: !!data.isSaved }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo guardar el empleo.");
    } finally {
      saveBusyRef.current = false;
      setSavingKey(null);
    }
  };

  const toggleSavePost = async (postId: number) => {
    if (status === "unauthenticated") {
      goLogin();
      return;
    }
    if (saveBusyRef.current) return;
    saveBusyRef.current = true;
    setSavingKey(`post-${postId}`);
    try {
      const res = await fetch("/api/posts/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId }),
      });
      if (res.status === 401) {
        goLogin();
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(typeof data.error === "string" ? data.error : "No se pudo guardar la publicación.");
      }
      const data = await res.json();
      setSavedPosts((prev) => ({ ...prev, [postId]: !!data.isSaved }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo guardar la publicación.");
    } finally {
      saveBusyRef.current = false;
      setSavingKey(null);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [vacantesRes, postsRes] = await Promise.all([
            fetch(`/api/vacantes?oficioId=${oficioId}&limit=20`),
            fetch(`/api/posts?oficioId=${oficioId}&limit=20`)
        ]);

        let combinedFeed: FeedItem[] = [];

        if (vacantesRes.ok) {
            const page = readPagedItems<Vacante>(await vacantesRes.json());
            setVacanteCursor(page.nextCursor);
            setHasMoreVacantes(page.hasMore);
            setVacantesError(null);
            combinedFeed = [...combinedFeed, ...page.items.map((v) => ({ ...v, type: "vacante" as const }))];
            setSavedVacantes((prev) => ({ ...prev, ...savedFlagsFrom(page.items) }));
        } else {
            const data = await vacantesRes.json().catch(() => ({}));
            setVacantesError(typeof data.error === "string" ? data.error : "No se pudieron cargar los empleos.");
        }

        if (postsRes.ok) {
            const page = readPagedItems<Post>(await postsRes.json());
            setPostCursor(page.nextCursor);
            setHasMorePosts(page.hasMore);
            setPostsError(null);
            combinedFeed = [...combinedFeed, ...page.items.map((p) => ({ ...p, type: "post" as const }))];
            setSavedPosts((prev) => ({ ...prev, ...savedFlagsFrom(page.items) }));
        } else {
            const data = await postsRes.json().catch(() => ({}));
            setPostsError(typeof data.error === "string" ? data.error : "No se pudieron cargar las publicaciones.");
        }

        // Sort by date desc
        combinedFeed.sort((a, b) => {
            const dateA = new Date(a.type === 'vacante' ? (a as Vacante).creadoEn : (a as Post).createdAt).getTime();
            const dateB = new Date(b.type === 'vacante' ? (b as Vacante).creadoEn : (b as Post).createdAt).getTime();
            return dateB - dateA;
        });

        // Filter inactive vacantes
        combinedFeed = combinedFeed.filter(item => item.type === 'post' || (item.type === 'vacante' && (item as Vacante).isActive));

        setFeed(combinedFeed);
      } catch (error) {
        console.error("Error fetching feed:", error);
        setVacantesError("No se pudieron cargar los empleos.");
        setPostsError("No se pudieron cargar las publicaciones.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [oficioId]);

  const loadMoreVacantes = async () => {
    if (!hasMoreVacantes || !vacanteCursor || loadingMoreVacantes) return;
    setLoadingMoreVacantes(true);
    try {
      const res = await fetch(`/api/vacantes?oficioId=${oficioId}&limit=20&cursor=${encodeURIComponent(vacanteCursor)}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.error === "string" ? data.error : "No se pudieron cargar más empleos.");
        return;
      }
      const page = readPagedItems<Vacante>(await res.json());
      setVacanteCursor(page.nextCursor);
      setHasMoreVacantes(page.hasMore);
      setSavedVacantes((prev) => ({ ...prev, ...savedFlagsFrom(page.items) }));
      setFeed((prev) => {
        const seen = new Set(prev.filter((i) => i.type === "vacante").map((i) => i.id));
        const extra = page.items
          .filter((v) => !seen.has(v.id) && v.isActive)
          .map((v) => ({ ...v, type: "vacante" as const }));
        return [...prev, ...extra];
      });
    } catch (error) {
      console.error("Error fetching more vacantes:", error);
      toast.error("No se pudieron cargar más empleos.");
    } finally {
      setLoadingMoreVacantes(false);
    }
  };

  const loadMorePosts = async () => {
    if (!hasMorePosts || !postCursor || loadingMorePosts) return;
    setLoadingMorePosts(true);
    try {
      const res = await fetch(`/api/posts?oficioId=${oficioId}&limit=20&cursor=${encodeURIComponent(postCursor)}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.error === "string" ? data.error : "No se pudieron cargar más publicaciones.");
        return;
      }
      const page = readPagedItems<Post>(await res.json());
      setPostCursor(page.nextCursor);
      setHasMorePosts(page.hasMore);
      setSavedPosts((prev) => ({ ...prev, ...savedFlagsFrom(page.items) }));
      setFeed((prev) => {
        const seen = new Set(prev.filter((i) => i.type === "post").map((i) => i.id));
        const extra = page.items
          .filter((p) => !seen.has(p.id))
          .map((p) => ({ ...p, type: "post" as const }));
        return [...prev, ...extra];
      });
    } catch (error) {
      console.error("Error fetching more posts:", error);
      toast.error("No se pudieron cargar más publicaciones.");
    } finally {
      setLoadingMorePosts(false);
    }
  };

  // Scroll to post/vacante if params exist
  useEffect(() => {
    const targetId = postIdParam ? `post-${postIdParam}` : (vacanteIdParam ? `vacante-${vacanteIdParam}` : null);

    if (targetId && !loading) {
        // slight delay to ensure render
        setTimeout(() => {
            const element = document.getElementById(targetId);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                element.classList.add('ring-2', 'ring-primary'); // Highlight
                setTimeout(() => element.classList.remove('ring-2', 'ring-primary'), 3000);
            }
        }, 500);
    }
  }, [postIdParam, vacanteIdParam, loading]);

  if (loading) {
      return (
          <div className="space-y-4">
              {[1, 2].map(i => (
                  <div key={i} className="h-48 bg-muted/20 animate-pulse rounded-xl" />
              ))}
          </div>
      );
  }

  const vacantes = feed.filter(f => f.type === 'vacante') as Vacante[];
  const posts = feed.filter(f => f.type === 'post') as Post[];

  return (
    <div className="space-y-6">
       <Tabs defaultValue={postIdParam ? "posts" : (vacanteIdParam ? "vacantes" : (vacantes.length > 0 ? "vacantes" : "posts"))} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4 bg-muted/50 p-1 rounded-xl">
                <TabsTrigger value="vacantes" className="rounded-lg">Empleos ({vacantes.length})</TabsTrigger>
                <TabsTrigger value="posts" className="rounded-lg">Publicaciones ({posts.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="vacantes" className="animate-in fade-in slide-in-from-bottom-2">
                {vacantes.length > 0 ? (
                    <div className="space-y-4">
                        {vacantes.map(vacante => (
                            <Card key={`vacante-${vacante.id}`} id={`vacante-${vacante.id}`} className="overflow-hidden border-none shadow-sm hover:shadow-md transition-all bg-card/50">
                                <CardContent className="p-0">

                                    <div className="p-4 flex gap-3">
                                        <Avatar className="h-10 w-10 border border-border">
                                            <AvatarImage src={oficioLogo ? optimizeImage(oficioLogo, 100) : undefined} />
                                            <AvatarFallback className="bg-primary/10 text-primary">{oficioName[0]}</AvatarFallback>
                                        </Avatar>
                                        <div className="flex-1">
                                            <p className="font-semibold text-sm">{oficioName} <span className="font-normal text-muted-foreground">está contratando</span></p>
                                            <p className="text-xs text-muted-foreground">{new Date(vacante.creadoEn).toLocaleDateString()}</p>
                                        </div>
                                    </div>

                                    {/* Job Content */}
                                    <div className="px-4 pb-3">
                                        <div className="bg-accent/30 rounded-xl p-4 border border-accent">
                                            <div className="flex justify-between items-center mb-3">
                                                <h4 className="font-bold text-base leading-tight">{vacante.titulo}</h4>
                                                <Badge variant="secondary" className="bg-background border-border shrink-0">Empleo</Badge>
                                            </div>

                                            <Button className="w-full rounded-full h-9 text-xs" onClick={() => window.location.href = `/empleos?vacanteId=${vacante.id}`}>
                                                Ver Empleo
                                            </Button>
                                        </div>
                                    </div>
                                    
                                    {/* Footer */}
                                    <div className="px-4 py-2 border-t flex justify-center gap-8 items-center text-muted-foreground">
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className={cn("h-8 w-8 hover:text-primary", savedVacantes[vacante.id] && "text-primary")}
                                          disabled={savingKey === `vacante-${vacante.id}`}
                                          onClick={() => void toggleSaveVacante(vacante.id)}
                                          aria-label={savedVacantes[vacante.id] ? "Quitar de guardados" : "Guardar empleo"}
                                        >
                                            <Bookmark className={cn("h-4 w-4", savedVacantes[vacante.id] && "fill-current")} />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => shareContent({ title: vacante.titulo, text: `Vacante en ${oficioName}: ${vacante.titulo}`, url: `${window.location.origin}/empleos?vacanteId=${vacante.id}` })}>
                                            <Share2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                        <LoadMoreButton hasMore={hasMoreVacantes} loading={loadingMoreVacantes} onClick={loadMoreVacantes} />
                    </div>
                ) : (
                    <div className="text-center py-12 bg-muted/30 rounded-xl border border-dashed">
                        <Briefcase className="h-8 w-8 mx-auto mb-3 text-muted-foreground opacity-50" />
                        <p className="text-muted-foreground">
                          {vacantesError || "No hay ofertas de empleo activas."}
                        </p>
                    </div>
                )}
            </TabsContent>

            <TabsContent value="posts" className="animate-in fade-in slide-in-from-bottom-2">
                {posts.length > 0 ? (
                    <div className="space-y-4">

                        {posts.map(post => (
                             <Card key={`post-${post.id}`} id={`post-${post.id}`} className="overflow-hidden border-none shadow-sm hover:shadow-md transition-all bg-card/50">
                                <CardContent className="p-0">
                                     {/* Header */}
                                    <div className="p-3 px-4 flex gap-3">
                                        <Avatar className="h-10 w-10 border border-border">
                                            <AvatarImage src={oficioLogo ? optimizeImage(oficioLogo, 100) : undefined} />
                                            <AvatarFallback className="bg-primary/10 text-primary">{oficioName[0]}</AvatarFallback>
                                        </Avatar>
                                        <div className="flex-1 min-w-0 flex flex-col justify-center">
                                            <div className="flex items-center justify-between gap-2">
                                                <p className="font-bold text-sm text-foreground truncate">{oficioName}</p>
                                                <div className="flex items-center shrink-0">
                                                    <SubscribeButton oficioId={oficioId} variant="icon" size="icon" className="h-8 w-8" />
                                                </div>
                                            </div>
                                            <p className="text-[10px] text-muted-foreground font-medium leading-none -mt-1.5">{new Date(post.createdAt).toLocaleDateString()}</p>
                                        </div>
                                    </div>

                                    {/* Content */}
                                    <div className="px-4 pb-2">
                                         <p className="text-sm leading-relaxed whitespace-pre-wrap">{post.content}</p>
                                    </div>

                                    {/* Image Attachment */}
                                    {post.imageUrl && (
                                        <div className="relative mt-3 w-full aspect-[4/5] max-h-[500px] overflow-hidden bg-muted">
                                            <SafeImage src={post.imageUrl} alt="Publicación" fill sizes="(max-width: 768px) 100vw, 42rem" className="object-cover" />
                                        </div>
                                    )}


                                    {/* Footer */}
                                    <div className="px-4 py-2 border-t flex justify-between items-center text-muted-foreground">
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          className={cn("gap-2 text-xs hover:text-primary", savedPosts[post.id] && "text-primary")}
                                          disabled={savingKey === `post-${post.id}`}
                                          onClick={() => void toggleSavePost(post.id)}
                                        >
                                            <Bookmark className={cn("h-4 w-4", savedPosts[post.id] && "fill-current")} />
                                            {savedPosts[post.id] ? "Guardado" : "Guardar"}
                                        </Button>
                                        <Button variant="ghost" size="sm" className="gap-2 text-xs" onClick={() => shareContent({ title: `Publicación de ${oficioName}`, text: post.content, url: `${window.location.origin}${window.location.pathname}?postId=${post.id}` })}>
                                            <Share2 className="h-4 w-4" /> Compartir
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                        <LoadMoreButton hasMore={hasMorePosts} loading={loadingMorePosts} onClick={loadMorePosts} />
                    </div>
                ) : (
                    <div className="text-center py-12 bg-muted/30 rounded-xl border border-dashed">
                        <MessageSquare className="h-8 w-8 mx-auto mb-3 text-muted-foreground opacity-50" />
                        <p className="text-muted-foreground">
                          {postsError || "No hay publicaciones recientes."}
                        </p>
                    </div>
                )}
            </TabsContent>
       </Tabs>
    </div>
  );
}
