"use client";

import { useRouter } from 'next/navigation';
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Briefcase, ArrowLeft, MessageCircle } from "lucide-react";
import Link from "next/link";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PublicFeed } from "@/components/PublicFeed";
import { PublicProfileHeader } from "@/components/public-profile/PublicProfileHeader";
import { PublicProfileGallery } from "@/components/public-profile/PublicProfileGallery";
import { PublicProfileInfoTab } from "@/components/public-profile/PublicProfileInfoTab";
import { usePublicProfile } from "@/hooks/usePublicProfile";

export default function PublicProfilePage() {
  const router = useRouter();
  const { data: session } = useSession();
  const {
    searchParams,
    user,
    oficio,
    loading,
    error,
    canReceiveReviews,
    enableServiceRequest,
    isOpen,
  } = usePublicProfile();

  if (loading) {
    return (
      <div className="container mx-auto p-8 max-w-4xl flex justify-center items-center min-h-[50vh]">
        <div className="animate-pulse text-muted-foreground">Cargando perfil público...</div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="container mx-auto p-8 max-w-4xl text-center">
        <p className="text-destructive mb-4">{error || 'Perfil no disponible'}</p>
        <Button asChild>
            <Link href="/">Volver al Inicio</Link>
        </Button>
      </div>
    );
  }

  const isOwnerView = !!(session?.user?.id && String(session.user.id) === String(user.id));

  return (
    <div className="container mx-auto p-4 md:p-8 max-w-4xl space-y-8 pb-24">
      <div className="flex justify-between items-center mb-6">
        <Button variant="ghost" size="sm" asChild>
            <Link href="/" className="flex items-center gap-2">
                <ArrowLeft className="h-4 w-4" /> Volver
            </Link>
        </Button>

        {user && user.role === 'OWNER' && session?.user && (session.user as any).id !== user.id && (
            <div className="flex items-center gap-2">
                <Button
                    onClick={async () => {
                        try {
                            const res = await fetch("/api/conversations", {
                                method: "POST",
                                headers: {
                                    "Content-Type": "application/json",
                                },
                                body: JSON.stringify({
                                    targetUserId: user.id,
                                    oficioId: oficio?.id
                                })
                            });

                            if (res.ok) {
                                router.push("/messages");
                            } else if (res.status === 401) {
                                router.push("/login");
                            } else {
                                console.error("Error creating conversation");
                            }
                        } catch (error) {
                            console.error("Error starting chat", error);
                        }
                    }}
                    className="rounded-full gap-2 shadow-md"
                    size="sm"
                >
                    <MessageCircle className="h-4 w-4" /> Enviar Mensaje
                </Button>
            </div>
        )}
      </div>

      {!oficio && user.role === 'OWNER' ? (
        <Card className="rounded-3xl border-dashed">
          <CardContent className="p-12 text-center text-muted-foreground">
            <Briefcase className="h-12 w-12 mx-auto mb-4 opacity-20" />
            <p>Este profesional aún no ha completado la información de su negocio.</p>
          </CardContent>
        </Card>
      ) : null}

      {user.role === 'OWNER' && oficio && (
        <Card className="rounded-3xl border-muted/60 shadow-lg overflow-hidden">
          <PublicProfileHeader
            oficio={oficio}
            user={user}
            isOpen={isOpen}
            canReceiveReviews={canReceiveReviews}
            enableServiceRequest={enableServiceRequest}
            isOwnerView={isOwnerView}
          />
          <CardContent className="space-y-8">
      <Tabs defaultValue={searchParams.get('postId') || searchParams.get('vacanteId') ? "anuncios" : "info"} className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6 bg-muted/50 p-1 rounded-xl">
          <TabsTrigger value="info" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
            Información
          </TabsTrigger>
          <TabsTrigger value="anuncios" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
            Anuncios
          </TabsTrigger>
          <TabsTrigger value="gallery" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
            Galería
          </TabsTrigger>
        </TabsList>

        <TabsContent value="info" className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <PublicProfileInfoTab
              oficio={oficio}
              user={user}
              canReceiveReviews={canReceiveReviews}
              isOwnerView={isOwnerView}
            />
        </TabsContent>

        <TabsContent value="anuncios" className="min-h-[300px] animate-in fade-in slide-in-from-bottom-2 duration-300">
             <div className="mb-4">
                <h3 className="font-semibold text-lg mb-2">Novedades y Empleos</h3>
                <p className="text-sm text-muted-foreground mb-4">Mantente al día con las últimas publicaciones y vacantes de este profesional.</p>
             </div>
             <PublicFeed oficioId={oficio.id} oficioName={oficio.titulo} oficioLogo={oficio.logo} />
        </TabsContent>

        <TabsContent value="gallery" className="min-h-[300px] animate-in fade-in slide-in-from-bottom-2 duration-300">
            <PublicProfileGallery oficio={oficio} />
        </TabsContent>
      </Tabs>
          </CardContent>
        </Card>
      )}

      {user.role === 'OWNER' && !oficio && (
        <Card className="rounded-3xl border-dashed">
          <CardContent className="p-12 text-center text-muted-foreground">
            <Briefcase className="h-12 w-12 mx-auto mb-4 opacity-20" />
            <p>Este profesional aún no ha completado la información de su negocio.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
