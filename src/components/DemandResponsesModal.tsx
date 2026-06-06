"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MessageCircle, User, Loader2, MapPin, ExternalLink } from "lucide-react";
import { useRouter } from "next/navigation";

interface AcceptedOficio {
  id: number;
  titulo: string;
  logo?: string | null;
  ownerId: number;
  telefono?: string | null;
  whatsapp?: string | null;
  localidad?: string | null;
  estado?: string | null;
}

interface DemandResponse {
  id: number;
  status: string;
  responseNote?: string | null;
  oficio: AcceptedOficio;
}

interface DemandRequest {
  id: number;
  description: string;
  imageUrl?: string | null;
  scope: string;
  responses: DemandResponse[];
}

interface DemandResponsesModalProps {
  open: boolean;
  onClose: () => void;
  demandRequestId: number | null;
}

export function DemandResponsesModal({ open, onClose, demandRequestId }: DemandResponsesModalProps) {
  const router = useRouter();
  const [request, setRequest] = useState<DemandRequest | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !demandRequestId) return;
    setLoading(true);
    fetch(`/api/demand-requests/${demandRequestId}`)
      .then((r) => r.json())
      .then((data) => setRequest(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [open, demandRequestId]);

  const accepted = request?.responses.filter((r) => r.status === "ACCEPTED") ?? [];

  const handleMessage = (ownerId: number, oficioId: number) => {
    router.push(`/messages?userId=${ownerId}&oficioId=${oficioId}`);
    onClose();
  };

  const handleProfile = (ownerId: number) => {
    router.push(`/profile/${ownerId}`);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg w-full max-h-[85vh] overflow-y-auto rounded-3xl p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <MessageCircle className="h-5 w-5 text-primary" />
            Negocios que respondieron
          </DialogTitle>
          {request && (
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
              Tu solicitud: "{request.description}"
            </p>
          )}
        </DialogHeader>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : accepted.length === 0 ? (
          <div className="text-center py-10 space-y-2">
            <p className="text-muted-foreground text-sm">
              Aún no hay negocios que hayan aceptado tu solicitud.
            </p>
            <p className="text-xs text-muted-foreground/70">
              Te notificaremos cuando alguno responda.
            </p>
          </div>
        ) : (
          <div className="space-y-4 mt-2">
            {accepted.map((response) => (
              <div
                key={response.id}
                className="rounded-2xl border border-border/50 bg-card p-4 space-y-3 hover:border-primary/30 transition-colors"
              >
                {/* Oficio info */}
                <div className="flex items-center gap-3">
                  {response.oficio.logo ? (
                    <img
                      src={response.oficio.logo}
                      alt={response.oficio.titulo}
                      className="h-11 w-11 rounded-full object-cover border border-border/50"
                    />
                  ) : (
                    <div className="h-11 w-11 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                      {response.oficio.titulo.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{response.oficio.titulo}</p>
                    {(response.oficio.localidad || response.oficio.estado) && (
                      <p className="text-[10px] text-muted-foreground flex items-center gap-0.5 mt-0.5">
                        <MapPin className="h-2.5 w-2.5" />
                        {[response.oficio.localidad, response.oficio.estado].filter(Boolean).join(", ")}
                      </p>
                    )}
                  </div>
                  <span className="text-[10px] bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded-full font-medium shrink-0">
                    ✓ Aceptó
                  </span>
                </div>

                {/* Response note */}
                {response.responseNote && (
                  <div className="bg-muted/40 rounded-xl p-2.5 border border-border/40">
                    <p className="text-xs text-foreground leading-relaxed">{response.responseNote}</p>
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 rounded-full text-xs gap-1.5 h-8"
                    onClick={() => handleMessage(response.oficio.ownerId, response.oficio.id)}
                    title="Enviar mensaje"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Mensaje
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-full border border-border/50 hover:bg-accent/10"
                    onClick={() => handleMessage(response.oficio.ownerId, response.oficio.id)}
                    title="Enviar mensaje"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-full border border-border/50 hover:bg-accent/10"
                    onClick={() => handleProfile(response.oficio.ownerId)}
                    title="Ver perfil"
                  >
                    <User className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-full border border-border/50 hover:bg-accent/10"
                    onClick={() => handleProfile(response.oficio.ownerId)}
                    title="Ver perfil"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
