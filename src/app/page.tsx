"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowRight, Search, MapPin, Briefcase, User, Clock, ShoppingBag, Plus, X, Tag, MoreHorizontal, Flag, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SubscribeButton } from "@/components/SubscribeButton";
import { PostActions } from "@/components/PostActions";
import { PostLikeButton } from "@/components/PostLikeButton";
import { ExpandableText } from "@/components/ExpandableText";
import { getSubscriptionFeatures, getUserActivePlan } from "@/lib/permissions";
import { PostCarousel } from "@/components/PostCarousel";

interface Post {
  id: number;
  content: string;
  imageUrl?: string;
  images?: string[];
  createdAt: string;
  authorId: number;
  oficio?: {
      id: number;
      titulo: string;
      logo?: string;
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
      alert("Gracias por tu reporte. Revisaremos esta publicación.");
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
    }

    // Fetch posts
    fetch('/api/posts')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setPosts(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Error fetching posts:", err);
        setLoading(false);
      });
  }, [session]);

  const [recommendedPosts, setRecommendedPosts] = useState<Post[]>([]);

  useEffect(() => {
    if (session) {
      fetch('/api/posts/recommended')
        .then(res => res.json())
        .then(data => {
            if (Array.isArray(data)) setRecommendedPosts(data);
        })
        .catch(err => console.error("Error fetching recommendations:", err));
    }
  }, [session]);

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
          <div className="mb-6 flex items-center justify-between gap-3 md:gap-4 animate-in fade-in duration-500">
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

                     {/* Input Text Real pero 100% Invisible para abrir el teclado velozmente sin cursor local */}
                     <input
                         type="text"
                         style={{ textIndent: '-9999px' }}
                         className="absolute inset-0 w-full h-full opacity-0 text-[16px] cursor-text bg-transparent border-none outline-none"
                         onFocus={(e) => {
                             // Give iOS a tiny micro-delay to trigger the smooth keyboard slide-up
                             // before we freeze the DOM and navigate, preventing jarring visuals.
                             setTimeout(() => {
                                 router.push('/categorias');
                             }, 100);
                         }}
                         onClick={(e) => e.preventDefault()}
                     />
                 </div>
              </div>

              {isOwner && canCreatePosts && (
                  <Button 
                      className="rounded-full shadow-md bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 p-0 flex items-center justify-center border border-white/10 dark:border-transparent transition-all hover:scale-105 shrink-0 h-12 w-12 md:h-14 md:w-14"
                      onClick={(e) => {
                           if (maxPostsPerWeek < 999 && postsCreatedCount >= maxPostsPerWeek) {
                               e.preventDefault();
                               alert(`Has alcanzado el límite de ${maxPostsPerWeek} publicaciones por semana de tu plan. Mejora tu plan para publicar más.`);
                           } else {
                               window.location.href = "/publicar";
                           }
                      }}
                  >
                      <Plus className="h-5 w-5 md:h-6 md:w-6" />
                      <span className="sr-only">Publicar</span>
                  </Button>
              )}
          </div>

          {!loading && recommendedPosts.length > 0 && (
                <div className="mb-8 animate-in fade-in slide-in-from-top-4 duration-500">
                    <div className="flex items-center gap-2 mb-4 px-1">
                        <Tag className="h-4 w-4 text-foreground/70" />
                        <h2 className="text-sm font-bold text-foreground/70 tracking-wider uppercase">RECOMENDADO PARA TI</h2>
                    </div>
                    
                    <div className="flex gap-4 overflow-x-auto pb-6 scrollbar-hide snap-x snap-mandatory w-full -mx-4 px-4 md:mx-0 md:px-0" style={{ overscrollBehaviorX: 'contain' }}>
                        {recommendedPosts.map((post) => (
                             <Card key={post.id} className="min-w-[200px] max-w-[200px] snap-start border-border/60 shadow-md hover:shadow-xl transition-all duration-300 bg-card overflow-hidden flex flex-col h-full rounded-2xl group cursor-pointer" onClick={() => router.push(`/profile/${post.authorId}${post.oficio?.id ? `?oficioId=${post.oficio.id}` : ''}`)}>
                                  <CardHeader className="p-4 pb-2 flex-row gap-3 items-center space-y-0">
                                      <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground shrink-0 border border-border overflow-hidden">
                                        {post.oficio?.logo ? (
                                            <img src={post.oficio.logo} alt="" className="w-full h-full object-cover" />
                                        ) : (
                                            <User className="h-4 w-4" />
                                        )}
                                      </div>
                                      <div className="flex-1 min-w-0">
                                          <h3 className="font-bold text-xs text-foreground truncate">
                                              {post.oficio?.titulo || post.author.oficios[0]?.titulo || post.author.name}
                                          </h3>
                                           <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                                               {new Date(post.createdAt).toLocaleDateString()}
                                           </span>
                                      </div>
                                  </CardHeader>
                                  <CardContent className="p-4 pt-2 flex-1 space-y-2">
                                      <div className="text-sm leading-snug line-clamp-3 text-muted-foreground">
                                          {post.content}
                                      </div>
                                      {post.imageUrl && (
                                        <div className="rounded-lg overflow-hidden border border-border/50 bg-secondary/10 relative aspect-video">
                                          <img 
                                            src={post.imageUrl} 
                                            alt="Preview" 
                                            className="w-full h-full object-cover"
                                          />
                                        </div>
                                      )}
                                  </CardContent>
                                  <CardFooter className="p-3 pt-0 flex justify-between items-center text-xs text-primary font-medium">
                                      <span className="flex items-center gap-1">Ver Publicación <ArrowRight className="h-3 w-3" /></span>
                                  </CardFooter>
                             </Card>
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
                  <Card className="overflow-hidden border-0 shadow-lg relative bg-gradient-to-r from-blue-900/80 to-purple-900/80 text-white">
                      <CardContent className="p-6">
                          <div className="flex items-start gap-4">
                              <div className="p-3 bg-white/10 rounded-full">
                                  <Briefcase className="h-6 w-6 text-blue-300" />
                              </div>
                              <div>
                                  <h3 className="text-xl font-bold mb-1">¡Destaca tu negocio aquí!</h3>
                                  <p className="text-blue-100 text-sm mb-4">Llega a miles de clientes potenciales publicando tus servicios.</p>
                                  <Button className="rounded-full font-bold bg-white text-blue-900 hover:bg-blue-50 border-0 h-auto py-3 px-6 whitespace-normal text-center leading-tight shadow-lg" asChild>
                                      <Link href="/register">
                                          Registrarme como Profesional o Mi Mercadito
                                      </Link>
                                  </Button>
                              </div>
                          </div>
                      </CardContent>
                  </Card>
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