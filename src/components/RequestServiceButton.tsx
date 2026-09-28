"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Send, X, MessageCircle } from "lucide-react";
import { useSession, getSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

interface RequestServiceButtonProps {
    oficioId: number;
    oficioName: string;
    className?: string;
    canReceiveRequest?: boolean;
    ownerId?: number;
}

export function RequestServiceButton({ 
    oficioId, 
    oficioName, 
    className, 
    canReceiveRequest = true,
    ownerId 
}: RequestServiceButtonProps) {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [isOpen, setIsOpen] = useState(false);
    const [description, setDescription] = useState("");
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState("");

    // If user cannot receive requests (e.g. Free Plan), show Message button instead
    if (!canReceiveRequest) {
        return (
            <Button 
                onClick={() => {
                   // Redirect to messages with this user
                   // We assume /messages can handle starting a chat via query param or just list
                   // Ideally: /messages/new?userId=... or similar.
                   // For now, let's link to /messages which usually lists chats.
                   // If we have ownerId, we can try to facilitate.
                   // Let's use a query param 'startChat' if supported later, or just base messages.
                   // User asked for "Mensaje" button.
                   if (ownerId && session?.user?.id) {
                       void (async () => {
                           try {
                               const res = await fetch("/api/conversations", {
                                   method: "POST",
                                   headers: { "Content-Type": "application/json" },
                                   body: JSON.stringify({ targetUserId: ownerId, oficioId }),
                               });
                               if (!res.ok) {
                                   const data = await res.json().catch(() => ({}));
                                   toast.error(typeof data.error === "string" ? data.error : "No se pudo abrir el chat.");
                                   return;
                               }
                               const conv = await res.json();
                               router.push(`/messages?conversationId=${conv.id}`);
                           } catch {
                               toast.error("No se pudo abrir el chat.");
                           }
                       })();
                   } else if (!session?.user) {
                       router.push(loginWithCallback(`/messages?chatWith=${ownerId ?? ""}`));
                   } else {
                       router.push('/messages');
                   }
                }} 
                className={cn("w-full rounded-full bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-lg transition-all hover:scale-105 active:scale-95 gap-2", className)}
            >
                <MessageCircle className="h-5 w-5" />
                Mensaje
            </Button>
        );
    }

    const handleSubmit = async (e: React.MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        if (loading) return;
        if (!description.trim()) {
            setError("Por favor describe lo que necesitas.");
            return;
        }

        setLoading(true);
        setError("");

        const currentSession = await getSession();
        if (!currentSession) {
            setLoading(false);
            router.push(loginWithCallback());
            return;
        }

        try {
            if (status === "loading") {
                setLoading(false);
                return;
            }
            
            // The unauthenticated check is now handled by getSession()
            // if (status === "unauthenticated") {
            //     setError("Debes iniciar sesión para solicitar un servicio.");
            //     setLoading(false);
            //     router.push('/login');
            //     return;
            // }

            const res = await fetch("/api/requests", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    oficioId,
                    description
                })
            });

            if (res.ok) {
                setSuccess(true);
                setTimeout(() => {
                    setIsOpen(false);
                    setSuccess(false);
                    setDescription("");
                }, 2000);
            } else {
                const data = await res.json();
                setError(data.error || "Error al enviar la solicitud.");
            }
        } catch (err) {
            console.error(err);
            setError("Error de conexión.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Button 
                onClick={() => setIsOpen(true)} 
                className={cn("w-full rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-lg transition-all hover:scale-105 active:scale-95 gap-2", className)}
            >
                Solicitar Servicio
            </Button>

            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-background rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 border border-border/50">
                        <div className="p-6 space-y-4">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h3 className="text-xl font-bold">Solicitar a {oficioName}</h3>
                                    <p className="text-sm text-muted-foreground">Describe brevemente qué necesitas.</p>
                                </div>
                                <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="rounded-full -mt-2 -mr-2">
                                    <X className="h-5 w-5" />
                                </Button>
                            </div>

                            {success ? (
                                <div className="py-8 text-center space-y-3">
                                    <div className="h-16 w-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
                                        <Send className="h-8 w-8" />
                                    </div>
                                    <h4 className="text-lg font-semibold text-green-600">¡Solicitud Enviada!</h4>
                                    <p className="text-sm text-muted-foreground">El profesional ha sido notificado.</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <Textarea 
                                            placeholder="Ej. Necesito reparar una fuga en el baño principal..." 
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            className="min-h-[120px] resize-none text-base"
                                        />
                                        {error && <p className="text-sm text-red-500 font-medium">{error}</p>}
                                    </div>

                                    <div className="flex gap-3 pt-2">
                                        <Button variant="outline" onClick={() => setIsOpen(false)} className="flex-1 rounded-full">
                                            Cancelar
                                        </Button>
                                        <Button onClick={handleSubmit} disabled={loading} className="flex-1 rounded-full">
                                            {loading ? (
                                                <>
                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                    Enviando...
                                                </>
                                            ) : (
                                                "Enviar Solicitud"
                                            )}
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
