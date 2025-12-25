"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Briefcase, MapPin, Calendar, DollarSign, MessageSquare, Heart, Share2, MoreHorizontal, Bell } from "lucide-react";
import { optimizeImage } from "@/lib/utils";

interface Vacante {
  id: number;
  titulo: string;
  descripcion: string;
  sueldo: string | null;
  creadoEn: string;
  isActive: boolean;
  type: 'vacante';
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
}

type FeedItem = Vacante | Post;

import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export function PublicFeed({ oficioId, oficioName, oficioLogo }: { oficioId: number, oficioName: string, oficioLogo: string | null }) {
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [vacantesRes, postsRes] = await Promise.all([
            fetch(`/api/vacantes?oficioId=${oficioId}`),
            fetch(`/api/posts?oficioId=${oficioId}`)
        ]);

        let combinedFeed: FeedItem[] = [];

        if (vacantesRes.ok) {
            const vacantes = await vacantesRes.json();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            combinedFeed = [...combinedFeed, ...vacantes.map((v: any) => ({ ...v, type: 'vacante' }))];
        }

        if (postsRes.ok) {
            const posts = await postsRes.json();
             // eslint-disable-next-line @typescript-eslint/no-explicit-any
            combinedFeed = [...combinedFeed, ...posts.map((p: any) => ({ ...p, type: 'post' }))];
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
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [oficioId]);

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
       <Tabs defaultValue={vacantes.length > 0 ? "vacantes" : "posts"} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4 bg-muted/50 p-1 rounded-xl">
                <TabsTrigger value="vacantes" className="rounded-lg">Empleos ({vacantes.length})</TabsTrigger>
                <TabsTrigger value="posts" className="rounded-lg">Publicaciones ({posts.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="vacantes" className="animate-in fade-in slide-in-from-bottom-2">
                {vacantes.length > 0 ? (
                    <div className="space-y-4">
                        {vacantes.map(vacante => (
                            <Card key={`vacante-${vacante.id}`} className="overflow-hidden border-none shadow-sm hover:shadow-md transition-all bg-card/50">
                                <CardContent className="p-0">
                                    {/* Header styled like a social post about a job */}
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
                                    <div className="px-4 pb-4">
                                        <div className="bg-accent/30 rounded-xl p-5 border border-accent">
                                            <div className="flex justify-between items-start mb-2">
                                                <h4 className="font-bold text-lg">{vacante.titulo}</h4>
                                                <Badge variant="secondary" className="bg-background border-border">Empleo</Badge>
                                            </div>
                                            
                                            <p className="text-sm text-muted-foreground line-clamp-3 mb-4 whitespace-pre-line">
                                                {vacante.descripcion}
                                            </p>

                                            <div className="flex flex-wrap gap-3 mb-4">
                                                {vacante.sueldo && (
                                                    <div className="flex items-center gap-1.5 text-xs font-medium text-green-700 bg-green-50 px-2.5 py-1 rounded-full border border-green-200">
                                                        <DollarSign className="h-3.5 w-3.5" /> {vacante.sueldo}
                                                    </div>
                                                )}
                                                <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground bg-background px-2.5 py-1 rounded-full border">
                                                    <Briefcase className="h-3.5 w-3.5" /> Presencial / Híbrido
                                                </div>
                                            </div>

                                            <Button className="w-full rounded-full" onClick={() => window.location.href = `/empleos?q=${encodeURIComponent(vacante.titulo)}`}>
                                                Ver Empleo
                                            </Button>
                                        </div>
                                    </div>
                                    
                                    {/* Footer */}
                                    <div className="px-4 py-2 border-t flex justify-between items-center text-muted-foreground">
                                        <Button variant="ghost" size="sm" className="gap-2 text-xs hover:text-red-500">
                                            <Heart className="h-4 w-4" /> Me interesa
                                        </Button>
                                        <Button variant="ghost" size="sm" className="gap-2 text-xs">
                                            <Share2 className="h-4 w-4" /> Compartir
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12 bg-muted/30 rounded-xl border border-dashed">
                        <Briefcase className="h-8 w-8 mx-auto mb-3 text-muted-foreground opacity-50" />
                        <p className="text-muted-foreground">No hay ofertas de empleo activas.</p>
                    </div>
                )}
            </TabsContent>

            <TabsContent value="posts" className="animate-in fade-in slide-in-from-bottom-2">
                {posts.length > 0 ? (
                    <div className="space-y-4">
                        {posts.map(post => (
                             <Card key={`post-${post.id}`} className="overflow-hidden border-none shadow-sm hover:shadow-md transition-all bg-card/50">
                                <CardContent className="p-0">
                                     {/* Header */}
                                     <div className="p-3 px-4 flex gap-3 items-start">
                                        <Avatar className="h-10 w-10 border border-border">
                                            <AvatarImage src={oficioLogo ? optimizeImage(oficioLogo, 100) : undefined} />
                                            <AvatarFallback className="bg-primary/10 text-primary">{oficioName[0]}</AvatarFallback>
                                        </Avatar>
                                        <div className="flex-1">
                                            <div className="flex items-end justify-between gap-2">
                                                <p className="font-bold text-sm leading-none text-foreground m-0 p-0 translate-y-0.5">{oficioName}</p>
                                                <div className="flex items-end gap-0">
                                                    <Button variant="ghost" size="icon" className="h-5 w-5 text-muted-foreground hover:text-primary hover:bg-transparent translate-y-0.5">
                                                        <Bell className="h-3.5 w-3.5" />
                                                    </Button>
                                                    <Button variant="ghost" size="icon" className="h-5 w-5 text-muted-foreground hover:bg-transparent">
                                                        <MoreHorizontal className="h-3.5 w-3.5" />
                                                    </Button>
                                                </div>
                                            </div>
                                            <p className="text-[10px] text-muted-foreground font-medium leading-none m-0 p-0 -mt-0.5 ml-0.5">{new Date(post.createdAt).toLocaleDateString()}</p>
                                        </div>
                                    </div>

                                    {/* Content */}
                                    <div className="px-4 pb-2">
                                         <p className="text-sm leading-relaxed whitespace-pre-wrap">{post.content}</p>
                                    </div>

                                    {/* Image Attachment */}
                                    {post.imageUrl && (
                                        <div className="mt-3">
                                            <img src={optimizeImage(post.imageUrl, 800)} alt="Post content" className="w-full h-auto object-cover max-h-[500px] bg-muted" />
                                        </div>
                                    )}

                                    {/* Footer Actions */}
                                     <div className="px-4 py-3 border-t mt-3 flex justify-between items-center text-muted-foreground">
                                         <Button variant="ghost" size="sm" className="gap-2 text-xs hover:text-red-500">
                                             <Heart className="h-4 w-4" /> Me gusta
                                         </Button>
                                         <Button variant="ghost" size="sm" className="gap-2 text-xs">
                                             <MessageSquare className="h-4 w-4" /> Comentar
                                         </Button>
                                         <Button variant="ghost" size="sm" className="gap-2 text-xs">
                                             <Share2 className="h-4 w-4" /> Compartir
                                         </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12 bg-muted/30 rounded-xl border border-dashed">
                        <MessageSquare className="h-8 w-8 mx-auto mb-3 text-muted-foreground opacity-50" />
                        <p className="text-muted-foreground">No hay publicaciones recientes.</p>
                    </div>
                )}
            </TabsContent>
       </Tabs>
    </div>
  );
}
