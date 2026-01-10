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

  const handlePostDeleted = (deletedPostId: number) => {
    setPosts(prev => prev.filter(p => p.id !== deletedPostId));
  };

  const handlePostUpdated = (updatedPostId: number, newContent: string) => {
    setPosts(prev => prev.map(p => p.id === updatedPostId ? { ...p, content: newContent } : p));
  };

  const handleHidePost = (e: any, postId: number) => {
      e.preventDefault();
      e.stopPropagation();
      setPosts(prev => prev.filter(p => p.id !== postId));
      // Optional: Send to backend to hide permanently
  };

  const handleReportPost = (e: any, postId: number) => {
      e.preventDefault();
      e.stopPropagation();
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
                    const features = getSubscriptionFeatures(activePlan);
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    setMaxPostsPerWeek((features as any).maxPostsPerWeek || 0);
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
      {/* HERO SECTION */}
      <section className="relative py-20 md:py-32 overflow-hidden border-b border-border/50">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-900/20 via-background to-background"></div>
        
        {/* Botón Mercado (Izquierda - Abajo del Logo) */}
        <div className="absolute top-4 left-4 md:top-8 md:left-8 z-10">
            <Button className="rounded-full shadow-lg bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold px-6 animate-in fade-in zoom-in duration-300">
                <Link href="/mercado" className="flex items-center gap-2">
                    <ShoppingBag className="h-4 w-4" /> Mi Mercadito
                </Link>
            </Button>
        </div>

        {/* Botón Buscar (Derecha - Alineado con Mercado) */}
        {!session && (
            <div className="absolute top-4 right-4 md:top-8 md:right-8 z-10 md:hidden">
                <Button className="rounded-full shadow-md bg-background/80 hover:bg-background/90 text-foreground backdrop-blur-sm border border-input font-medium px-6 animate-in fade-in zoom-in duration-300">
                    <Link href="/categorias" className="flex items-center gap-2">
                        <Search className="h-4 w-4" /> Buscar
                    </Link>
                </Button>
            </div>
        )}

        {/* Botón Publicar para Profesionales */}
        {isOwner && !isMercaditoUser && (
            <div className="absolute top-4 right-4 md:top-8 md:right-8 z-10">
                <Button 
                    className="rounded-full shadow-md bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 font-medium px-6 border border-white/10 dark:border-transparent animate-in fade-in zoom-in duration-300"
                    onClick={(e) => {
                         if (maxPostsPerWeek < 999 && postsCreatedCount >= maxPostsPerWeek) {
                             e.preventDefault();
                             alert(`Has alcanzado el límite de ${maxPostsPerWeek} publicaciones por semana de tu plan. Mejora tu plan para publicar más.`);
                         } else {
                             window.location.href = "/publicar";
                         }
                    }}
                >
                    <Plus className="h-4 w-4 mr-2" /> Publicar
                </Button>
            </div>
        )}

        <div className="container px-4 md:px-6 mx-auto text-center">
          <div className="max-w-3xl mx-auto space-y-6">
            <h1 className="text-4xl md:text-6xl font-bold tracking-tighter animate-in fade-in slide-in-from-bottom-4 duration-500">
              Encuentra <span className="text-primary">lo que necesitas</span> cerca de ti
            </h1>
            <p className="text-xl text-muted-foreground md:px-10 animate-in fade-in slide-in-from-bottom-5 duration-700 delay-100">
              Conectamos a profesionales con personas que buscan soluciones rápidas y confiables.
            </p>
            

          </div>
        </div>
      </section>

      {/* FEED DE PUBLICACIONES */}
      <section className="py-8 flex-1">
        <div className="container px-4 md:px-6 mx-auto max-w-3xl">
          {!loading && recommendedPosts.length > 0 && (
                <div className="mb-8 animate-in fade-in slide-in-from-top-4 duration-500">
                    <div className="flex items-center gap-2 mb-4 px-1">
                        <Tag className="h-4 w-4 text-foreground/70" />
                        <h2 className="text-sm font-bold text-foreground/70 tracking-wider uppercase">RECOMENDADO PARA TI</h2>
                    </div>
                    
                    <div className="flex gap-4 overflow-x-auto pb-6 scrollbar-hide snap-x snap-mandatory w-full -mx-4 px-4 md:mx-0 md:px-0" style={{ overscrollBehaviorX: 'contain' }}>
                        {recommendedPosts.map((post) => (
                             <Card key={post.id} className="min-w-[200px] max-w-[200px] snap-start border-border/60 shadow-md hover:shadow-xl transition-all duration-300 bg-card overflow-hidden flex flex-col h-full rounded-2xl group cursor-pointer" onClick={() => router.push(`/profile/${post.authorId}`)}>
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
              {!isOwner && !hasOficios && (
                  <Card className="overflow-hidden border-0 shadow-lg relative bg-gradient-to-r from-blue-900/80 to-purple-900/80 text-white">
                      <CardContent className="p-6">
                          <div className="flex items-start gap-4">
                              <div className="p-3 bg-white/10 rounded-full">
                                  <Briefcase className="h-6 w-6 text-blue-300" />
                              </div>
                              <div>
                                  <h3 className="text-xl font-bold mb-1">¡Destaca tu negocio aquí!</h3>
                                  <p className="text-blue-100 text-sm mb-4">Llega a miles de clientes potenciales publicando tus servicios.</p>
                                  <Button variant="secondary" className="rounded-full font-bold text-blue-900 h-auto py-2 px-6 whitespace-normal text-center leading-tight" asChild>
                                      <Link href={session ? "/profile/complete" : "/register"}>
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
                          href={`/profile/${post.authorId}`} 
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
                            {/* Actions (Only for Owner) */}
                            {session?.user?.id && String(session.user.id) === String(post.authorId) && (
                                <div onClick={(e) => e.stopPropagation()}>
                                    <PostActions 
                                        postId={post.id} 
                                        initialContent={post.content} 
                                        onPostDeleted={handlePostDeleted}
                                        onPostUpdated={handlePostUpdated}
                                    />
                                </div>
                            )}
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
                           <DropdownMenu>
                               <DropdownMenuTrigger asChild>
                                   <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-full">
                                       <MoreHorizontal className="h-4 w-4" />
                                   </Button>
                               </DropdownMenuTrigger>
                               <DropdownMenuContent align="end" className="w-48">
                                   <DropdownMenuItem onClick={(e) => handleHidePost(e, post.id)}>
                                       <EyeOff className="mr-2 h-4 w-4" /> No volver a mostrar
                                   </DropdownMenuItem>
                                   <DropdownMenuItem onClick={(e) => handleReportPost(e, post.id)} className="text-red-600 focus:text-red-600">
                                       <Flag className="mr-2 h-4 w-4" /> Reportar
                                   </DropdownMenuItem>
                               </DropdownMenuContent>
                           </DropdownMenu>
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