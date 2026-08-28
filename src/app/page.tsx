"use client";

import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Search, MapPin, Briefcase, User, Clock, Plus, X, ChevronDown, ChevronUp, Navigation, Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { SubscribeButton } from "@/components/SubscribeButton";
import { PostActions } from "@/components/PostActions";
import { PostLikeButton } from "@/components/PostLikeButton";
import { ExpandableText } from "@/components/ExpandableText";
import { getSubscriptionFeatures, getUserActivePlan } from "@/lib/permissions";
import { PostCarousel } from "@/components/PostCarousel";
import { useFeedLocation } from "@/hooks/useFeedLocation";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";

interface Post {
  id: number;
  content: string;
  imageUrl?: string;
  images?: string[];
  createdAt: string;
  authorId: number;
  priority?: number;
  oficio?: {
      id: number;
      titulo: string;
      logo?: string;
      localidad?: string;
      estado?: string;
  };
  author: {
    name: string;
    oficios: { titulo: string }[];
  };
  savedBy?: { userId: number }[];
}

export default function Home() {
  const router = useRouter();
  const { data: session } = useSession();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const isOwner = (session?.user as any)?.role === 'OWNER';
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isMercaditoUser, setIsMercaditoUser] = useState(false);
  const [hasOficios, setHasOficios] = useState(false);
  const [maxPostsPerWeek, setMaxPostsPerWeek] = useState(0);
  const [postsCreatedCount, setPostsCreatedCount] = useState(0);
  const [userPlan, setUserPlan] = useState<string | null>(null);
  const [canCreatePosts, setCanCreatePosts] = useState(false);
  const [followedOficioIds, setFollowedOficioIds] = useState<number[]>([]);

  // Feed location (independent from search)
  const feedLoc = useFeedLocation();
  const [showFeedLocPanel, setShowFeedLocPanel] = useState(false);
  const [selectedFeedLocalidades, setSelectedFeedLocalidades] = useState<string[]>([]);
  const feedLocRef = useRef<HTMLDivElement>(null);

  const toggleFeedLocalidad = (loc: string) => {
    setSelectedFeedLocalidades(prev =>
      prev.includes(loc) ? prev.filter(l => l !== loc) : [...prev, loc]
    );
  };

  // Build location params for the feed API
  const buildFeedParams = () => {
    const p = new URLSearchParams();
    p.set('scope', feedLoc.scope);
    if (feedLoc.estado) p.set('estado', feedLoc.estado);
    if (feedLoc.localidad) {
      const all = [feedLoc.localidad, ...selectedFeedLocalidades].filter(Boolean);
      p.set('localidades', all.join(','));
      p.set('localidad', feedLoc.localidad);
    }
    return p.toString();
  };

  const handlePostDeleted = (deletedPostId: number) => {
    setPosts(prev => prev.filter(p => p.id !== deletedPostId));
  };

  const handlePostUpdated = (updatedPostId: number, newContent: string) => {
    setPosts(prev => prev.map(p => p.id === updatedPostId ? { ...p, content: newContent } : p));
  };

  const handleHidePost = (e: any, postId: number) => {
      e?.preventDefault();
      e?.stopPropagation();
      setPosts(prev => prev.filter(p => p.id !== postId));
  };

  const handleReportPost = (e: any, postId: number) => {
      e?.preventDefault();
      e?.stopPropagation();
      toast("Gracias por tu reporte. Revisaremos esta publicación.");
  };


  useEffect(() => {
    if (session) {
        fetch('/api/users/me')
            .then(res => res.json())
            .then(data => {
                if (data.oficios && data.oficios.length > 0) {
                     setHasOficios(true);
                     if (data.oficios.every((o: any) => o.categories.some((c: any) => c.slug === 'mi-mercadito'))) {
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
            .catch(err => console.error("Error fetching user data", err));

        // Obtener IDs de oficios seguidos para priorizar en el feed
        fetch('/api/follows')
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data)) {
                    setFollowedOficioIds(data.map((f: any) => f.oficioId).filter(Boolean));
                }
            })
            .catch(() => {});
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  // Fetch posts cuando cambia la ubicación del feed o los seguidos
  useEffect(() => {
    const locationQs = buildFeedParams();
    const followedQs = followedOficioIds.length > 0
      ? `followedOficioIds=${followedOficioIds.join(',')}`
      : '';
    const qs = [locationQs, followedQs].filter(Boolean).join('&');
    const url = `/api/posts${qs ? `?${qs}` : ''}`;

    setLoading(true);
    fetch(url)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setPosts(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Error fetching posts:", err);
        setLoading(false);
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedLoc.scope, feedLoc.localidad, feedLoc.estado, selectedFeedLocalidades, followedOficioIds]);

  const [recommendedPosts, setRecommendedPosts] = useState<Post[]>([]);

  useEffect(() => {
    if (session) {
      const locationQs = buildFeedParams();
      const url = `/api/posts/recommended${locationQs ? `?${locationQs}` : ''}`;
      fetch(url)
        .then(res => res.json())
        .then(data => {
            if (Array.isArray(data)) setRecommendedPosts(data);
        })
        .catch(err => console.error("Error fetching recommendations:", err));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, feedLoc.scope, feedLoc.localidad, feedLoc.estado, selectedFeedLocalidades]);

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* Image Viewer Dialog */}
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


      {/* FEED DE PUBLICACIONES */}
      <section className="py-8 flex-1">
        <div className="container px-4 md:px-6 mx-auto max-w-3xl">

          {/* Barra de Búsqueda y Botón Publicar */}
          <div className="mb-2 flex items-center justify-between gap-3 md:gap-4 animate-in fade-in duration-500">
              <div className="flex-1 min-w-0">
                 <div
                     style={{ viewTransitionName: 'search-bar' }}
                     className="relative overflow-hidden flex items-center w-full h-12 md:h-14 bg-secondary/30 hover:bg-secondary/50 border border-border/80 shadow-sm rounded-full transition-all duration-300 focus-within:border-primary/50 group cursor-text"
                 >
                     <Search className="absolute left-4 md:left-5 h-5 w-5 md:h-6 md:w-6 text-muted-foreground group-focus-within:text-primary transition-colors shrink-0" />
                     
                     {/* Placeholder Visual Falso para evitar cursor parpadeante */}
                     <div className="absolute inset-0 flex items-center pl-11 md:pl-14 pr-4 pointer-events-none">
                         <span className="text-[16px] md:text-base text-muted-foreground/90 font-medium truncate">
                             ¿Qué estás buscando?
                         </span>
                     </div>

                      {/* Botón invisible encima de todo — navega a /categorias solo al tocar/click */}
                      <button
                          type="button"
                          aria-label="Buscar"
                          className="absolute inset-0 w-full h-full bg-transparent border-none outline-none cursor-text"
                          onClick={() => router.push('/categorias')}
                          onTouchEnd={(e) => {
                              e.preventDefault();
                              router.push('/categorias');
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

          {/* Selector de ubicación del feed — independiente del de búsqueda */}
          <div className="flex justify-end mb-4 relative" ref={feedLocRef}>
            <button
              onClick={() => setShowFeedLocPanel(v => !v)}
              className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-primary font-medium transition-all"
            >
              <MapPin className="h-3 w-3" />
              <span>
                {feedLoc.scope === 'pais'
                  ? (feedLoc.pais || 'Todo el País')
                  : feedLoc.scope === 'estado'
                    ? (feedLoc.estado || 'Todo el Estado')
                    : feedLoc.localidad
                      ? [feedLoc.localidad, feedLoc.estado].filter(Boolean).join(', ')
                      : 'Selecc. ubicación'
                }
              </span>
              {selectedFeedLocalidades.length > 0 && (
                <span className="text-[9px] bg-primary/10 text-primary px-1 py-0.5 rounded-full">
                  +{selectedFeedLocalidades.length}
                </span>
              )}
              {showFeedLocPanel ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>

            {/* Panel de ubicación del feed */}
            {showFeedLocPanel && (
              <div className="absolute top-6 right-0 z-50 w-72 p-4 bg-card border border-border/50 rounded-2xl shadow-xl space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
                <p className="text-xs font-semibold text-foreground">Ver publicaciones de:</p>

                {/* Scope Pills */}
                <div className="flex gap-1.5">
                  {(['localidad', 'estado', 'pais'] as const).map(s => (
                    <button
                      key={s}
                      onClick={() => feedLoc.setScope(s)}
                      className={cn(
                        "flex-1 py-1.5 rounded-full text-[10px] font-semibold border transition-all",
                        feedLoc.scope === s
                          ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                          : 'bg-background border-border/50 text-muted-foreground hover:border-primary/50'
                      )}
                    >
                      {s === 'localidad' ? 'Mi Ciudad' : s === 'estado' ? 'Mi Estado' : 'Todo el País'}
                    </button>
                  ))}
                </div>

                {/* Botón para detectar ubicación */}
                <div className="pt-1">
                  <Button
                    variant="outline"
                    className="w-full text-xs h-9 flex items-center gap-2 rounded-xl"
                    onClick={(e) => {
                      e.preventDefault();
                      feedLoc.detectFromGPS();
                    }}
                    disabled={feedLoc.loading}
                  >
                    {feedLoc.loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Navigation className="h-4 w-4" />
                    )}
                    Usar mi ubicación actual
                  </Button>
                  
                  {feedLoc.localidad && !feedLoc.loading && (
                    <div className="mt-2 text-[11px] text-muted-foreground text-center bg-secondary/30 rounded-lg py-1.5 px-2">
                      <span className="font-medium text-foreground">Actual:</span>{' '}
                      {[feedLoc.localidad, feedLoc.estado].filter(Boolean).join(', ')}
                    </div>
                  )}
                  {feedLoc.error && (
                    <div className="mt-2 text-[11px] text-destructive text-center">
                      {feedLoc.error}
                    </div>
                  )}
                </div>

                {/* Vecinas seleccionadas */}
                {feedLoc.scope === 'localidad' && selectedFeedLocalidades.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {selectedFeedLocalidades.map(loc => (
                      <button
                        key={loc}
                        onClick={() => toggleFeedLocalidad(loc)}
                        className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/30"
                      >
                        <Check className="h-2.5 w-2.5" /> {loc} ✕
                      </button>
                    ))}
                  </div>
                )}

                <button
                  onClick={() => setShowFeedLocPanel(false)}
                  className="w-full py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all"
                >
                  Aplicar
                </button>
              </div>
            )}
          </div>

          {!loading && recommendedPosts.length > 0 && (
                <div className="mb-8 animate-in fade-in slide-in-from-top-4 duration-500">
                    <div className="flex items-center gap-2 mb-4 px-1">
                        <MapPin className="h-4 w-4 text-foreground/70" />
                        <h2 className="text-sm font-bold text-foreground/70 tracking-wider uppercase">RECOMENDADO PARA TI</h2>
                    </div>
                    
                    <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-hide snap-x snap-mandatory w-full -mx-4 px-4 md:mx-0 md:px-0" style={{ overscrollBehaviorX: 'contain' }}>
                        {recommendedPosts.map((post) => (
                             <div
                               key={post.id}
                               className="min-w-[180px] max-w-[180px] snap-start shrink-0 h-[210px] cursor-pointer group"
                               onClick={() => router.push(`/profile/${post.authorId}${post.oficio?.id ? `?oficioId=${post.oficio.id}` : ''}`)}
                             >
                               <Card className="w-full h-full border-border/60 shadow-md hover:shadow-xl transition-all duration-300 bg-card overflow-hidden flex flex-col rounded-2xl">
                                   <CardHeader className="p-3 pb-2 flex-row gap-2 items-center space-y-0 shrink-0">
                                       <div className="h-7 w-7 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground shrink-0 border border-border overflow-hidden">
                                         {post.oficio?.logo ? (
                                             <img src={post.oficio.logo} alt="" className="w-full h-full object-cover" />
                                         ) : (
                                             <User className="h-3.5 w-3.5" />
                                         )}
                                       </div>
                                       <div className="flex-1 min-w-0">
                                           <h3 className="font-bold text-[11px] text-foreground truncate">
                                               {post.oficio?.titulo || post.author.oficios[0]?.titulo || post.author.name}
                                           </h3>
                                           <span className="text-[9px] text-muted-foreground">
                                               {new Date(post.createdAt).toLocaleDateString()}
                                           </span>
                                       </div>
                                   </CardHeader>
                                   <CardContent className="p-3 pt-0 flex-1 overflow-hidden">
                                       {/* Imagen fija si existe */}
                                       {(post.images?.[0] || post.imageUrl) ? (
                                           <div className="w-full h-[90px] rounded-lg overflow-hidden mb-1.5 shrink-0">
                                               <img
                                                   src={post.images?.[0] || post.imageUrl}
                                                   alt=""
                                                   className="w-full h-full object-cover"
                                               />
                                           </div>
                                       ) : null}
                                       <p className="text-[10px] leading-snug text-muted-foreground line-clamp-3">
                                           {post.content}
                                       </p>
                                   </CardContent>
                                   <CardFooter className="p-2 pt-0 shrink-0">
                                       <span className="text-[10px] text-primary font-medium flex items-center gap-1">
                                           Ver Publicación <span>→</span>
                                       </span>
                                   </CardFooter>
                               </Card>
                             </div>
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
              {/* Anuncios Fijos (Ejemplo) */}
              {/* Anuncios Fijos (Ejemplo) */}
              {!isOwner && !hasOficios && (!userPlan || !userPlan.includes('MERCADITO')) && (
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
                  <Card key={post.id} className="border-border/50 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
                  <CardHeader className="flex flex-row gap-3 p-3 px-4 pb-0 items-start">
                       {/* 1. Header Clickable (Logo + Name) */}
                       <Link 
                          href={`/profile/${post.authorId}${post.oficio?.id ? `?oficioId=${post.oficio.id}` : ''}`} 
                          className="flex-1 flex gap-3 items-center group cursor-pointer min-w-0"
                       >
                          <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground shrink-0 border border-border overflow-hidden group-hover:ring-2 ring-primary/20 transition-all">
                            {post.oficio?.logo ? (
                                <img src={post.oficio.logo} alt="" className="w-full h-full object-cover" />
                            ) : (
                                <div className="flex items-center justify-center w-full h-full bg-muted text-muted-foreground">
                                    <User className="h-5 w-5" />
                                </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0 flex flex-col justify-center">
                            <div className="flex items-center gap-1.5">
                                 {/* Nombre de la empresa */}
                                <h3 className="font-bold text-sm text-foreground truncate group-hover:text-primary transition-colors max-w-[200px]">
                                    {post.oficio?.titulo || post.author.oficios[0]?.titulo || post.author.name}
                                </h3>
                                
                                {/* Follow Button (Facebook Style) */}
                                {post.oficio?.id && (
                                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                                        <span className="text-[10px] text-muted-foreground">•</span>
                                        <SubscribeButton 
                                            oficioId={post.oficio.id} 
                                            variant="text" 
                                        />
                                    </div>
                                )}
                            </div>
                            
                            <span className="text-[10px] text-muted-foreground/70 flex items-center gap-1 font-medium leading-none mt-0.5">
                               <Clock className="h-2.5 w-2.5" /> {new Date(post.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                      </Link>

                        <div className="flex items-center shrink-0 gap-0">
                            {/* Actions moved to footer */}
                        </div>
                    </CardHeader>
                    <CardContent className="pb-3 pt-2 space-y-2">
                      {/* 3. Texto de descripcion */}
                      <div className="text-sm leading-snug">
                          <ExpandableText content={post.content} maxLength={150} />
                      </div>
                      
                      {/* 4. Imagen de publicidad */}
                      {(post.images?.length || post.imageUrl) ? (
                        <div className="mt-2">
                             <PostCarousel 
                                images={(post.images && post.images.length > 0) ? post.images : (post.imageUrl ? [post.imageUrl] : [])}
                                onImageClick={setSelectedImage}
                             />
                        </div>
                      ) : null}
                    </CardContent>
                    <CardFooter className="pt-0 flex justify-between items-center pb-4 px-6">
                       <PostLikeButton 
                         id={post.id} 
                         initialIsSaved={!!post.savedBy?.length} 
                       />
                       
                       <div onClick={(e) => e.stopPropagation()}>
                           <PostActions 
                                postId={post.id} 
                                initialContent={post.content} 
                                isOwner={!!(session?.user?.id && String(session.user.id) === String(post.authorId))}
                                authorId={post.authorId}
                                onPostDeleted={handlePostDeleted}
                                onPostUpdated={handlePostUpdated}
                                onHide={() => handleHidePost(null, post.id)}
                                onReport={() => handleReportPost(null, post.id)}
                           />
                       </div>
                    </CardFooter>
                  </Card>
                ))
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}