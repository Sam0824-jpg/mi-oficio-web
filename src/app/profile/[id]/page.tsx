"use client";

import { useState, useRef } from "react";
import { useRouter } from 'next/navigation';
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { MessageCircle } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PublicFeed } from "@/components/PublicFeed";
import { PublicProfileHeader } from "@/components/public-profile/PublicProfileHeader";
import { PublicProfileGallery } from "@/components/public-profile/PublicProfileGallery";
import { PublicProfileInfoTab } from "@/components/public-profile/PublicProfileInfoTab";
import { PublicProfileMenu } from "@/components/public-profile/PublicProfileMenu";
import {
  PublicProfileError,
  PublicProfileIncomplete,
  PublicProfileLoading,
  PublicProfileNav,
} from "@/components/public-profile/PublicProfileChrome";
import { usePublicProfile } from "@/hooks/usePublicProfile";
import { loginWithCallback } from "@/lib/safe-callback-url";
import { toast } from "@/lib/toast";

const tabTriggerClass =
  "h-10 flex-1 rounded-none border-0 border-b-2 border-transparent bg-transparent px-1 text-xs font-medium text-muted-foreground shadow-none hover:text-foreground data-[state=active]:-mb-px data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-foreground dark:data-[state=active]:bg-transparent dark:data-[state=active]:text-foreground sm:text-sm";

export default function PublicProfilePage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [chatLoading, setChatLoading] = useState(false);
  const chatBusyRef = useRef(false);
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
    return <PublicProfileLoading />;
  }

  if (error || !user) {
    return <PublicProfileError error={error || "Perfil no disponible"} />;
  }

  const isOwnerView = !!(session?.user?.id && String(session.user.id) === String(user.id));

  return (
    <div className="container mx-auto max-w-4xl space-y-5 px-4 pb-40 pt-4 md:px-8 md:pt-8">
      <PublicProfileNav>
        {user && user.role === 'OWNER' && session?.user && (session.user as any).id !== user.id && (
            <div className="flex items-center gap-2">
                <Button
                    onClick={async () => {
                        if (chatLoading || chatBusyRef.current) return;
                        chatBusyRef.current = true;
                        setChatLoading(true);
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
                                const data = await res.json();
                                router.push(data.id ? `/messages?conversationId=${data.id}` : "/messages");
                            } else if (res.status === 401) {
                                router.push(loginWithCallback());
                            } else {
                                const data = await res.json().catch(() => ({}));
                                toast.error(typeof data.error === "string" ? data.error : "No se pudo abrir el chat.");
                            }
                        } catch (error) {
                            console.error("Error starting chat", error);
                            toast.error("No se pudo abrir el chat.");
                        } finally {
                            chatBusyRef.current = false;
                            setChatLoading(false);
                        }
                    }}
                    disabled={chatLoading}
                    variant="outline"
                    className="h-9 gap-1.5 rounded-full border-border bg-transparent px-3.5 text-xs font-medium text-foreground shadow-none hover:scale-100 hover:bg-transparent"
                >
                    <MessageCircle className="h-4 w-4" /> Enviar Mensaje
                </Button>
            </div>
        )}
      </PublicProfileNav>

      {!oficio && user.role === 'OWNER' ? (
        <PublicProfileIncomplete />
      ) : null}

      {user.role === 'OWNER' && oficio && (
        <div className="space-y-5">
          <PublicProfileHeader
            oficio={oficio}
            user={user}
            isOpen={isOpen}
            canReceiveReviews={canReceiveReviews}
            enableServiceRequest={enableServiceRequest}
            isOwnerView={isOwnerView}
          />
      <Tabs defaultValue={searchParams.get('postId') || searchParams.get('vacanteId') ? "anuncios" : "info"} className="w-full">
        <TabsList className="mb-4 flex h-10 w-full justify-stretch rounded-none border-b border-border/60 bg-transparent p-0">
          <TabsTrigger value="info" className={tabTriggerClass}>
            Información
          </TabsTrigger>
          <TabsTrigger value="precios" className={tabTriggerClass}>
            Precios/Menú
          </TabsTrigger>
          <TabsTrigger value="anuncios" className={tabTriggerClass}>
            Anuncios
          </TabsTrigger>
          <TabsTrigger value="gallery" className={tabTriggerClass}>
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

        <TabsContent value="precios" className="min-h-[300px] animate-in fade-in slide-in-from-bottom-2 duration-300">
            <PublicProfileMenu oficio={oficio} isOwnerView={isOwnerView} />
        </TabsContent>

        <TabsContent value="anuncios" className="min-h-[300px] animate-in fade-in slide-in-from-bottom-2 duration-300">
             <div className="mb-4">
                <h3 className="mb-1 text-sm font-semibold">Novedades y Empleos</h3>
                <p className="mb-4 text-sm text-muted-foreground">Mantente al día con las últimas publicaciones y vacantes de este profesional.</p>
             </div>
             <PublicFeed oficioId={oficio.id} oficioName={oficio.titulo} oficioLogo={oficio.logo} />
        </TabsContent>

        <TabsContent value="gallery" className="min-h-[300px] animate-in fade-in slide-in-from-bottom-2 duration-300">
            <PublicProfileGallery oficio={oficio} />
        </TabsContent>
      </Tabs>
        </div>
      )}

      {user.role === 'OWNER' && !oficio && (
        <PublicProfileIncomplete />
      )}
    </div>
  );
}
