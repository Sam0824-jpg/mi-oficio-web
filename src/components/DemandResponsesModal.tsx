"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MessageCircle, User, Loader2, MapPin, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

interface AcceptedOficio {
  id: number;
  titulo: string;
  logo?: string | null;
  ownerId: number;
  telefono?: string | null;
  whatsapp?: string | null;
  localidad?: string | null;
  estado?: string | null;
  avgRating?: number;
  _count?: { reviews: number };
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

/** Renderiza estrellas a partir de un promedio (0-5) */
function StarRating({ value, count }: { value: number; count: number }) {
  const rounded = Math.round(value * 2) / 2; // Redondea al 0.5 más cercano
  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center gap-[1px]">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= Math.floor(rounded);
          const half = !filled && star === Math.ceil(rounded) && rounded % 1 !== 0;
          return (
            <span key={star} className="relative inline-block">
              {/* Estrella base (vacía) */}
              <Star className="h-3 w-3 text-muted-foreground/30" strokeWidth={1.5} />
              {/* Estrella rellena (encima) */}
              {(filled || half) && (
                <span
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: half ? "50%" : "100%" }}
                >
                  <Star className="h-3 w-3 text-amber-400 fill-amber-400" strokeWidth={1.5} />
                </span>
              )}
            </span>
          );
        })}
      </div>
      <span className="text-[10px] font-semibold text-amber-600 leading-none">
        {value.toFixed(1)}
      </span>
      <span className="text-[9px] text-muted-foreground leading-none">
        ({count})
      </span>
    </div>
  );
}

export function DemandResponsesModal({ open, onClose, demandRequestId }: DemandResponsesModalProps) {
  const router = useRouter();
  const [request, setRequest] = useState<DemandRequest | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const loadRequest = () => {
    if (!demandRequestId) return;
    setLoading(true);
    setError(false);
    fetch(`/api/demand-requests/${demandRequestId}`)
      .then(async (r) => {
        if (r.status === 401) {
          window.location.href = loginWithCallback("/notifications");
          return null;
        }
        if (!r.ok) {
          const data = await r.json().catch(() => ({}));
          throw new Error(typeof data.error === "string" ? data.error : "No se pudieron cargar las respuestas.");
        }
        return r.json();
      })
      .then((data) => {
        if (!data) return;
        setRequest(data);
      })
      .catch((err) => {
        setError(true);
        setRequest(null);
        toast.error(err instanceof Error && err.message ? err.message : "No se pudieron cargar las respuestas.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!open || !demandRequestId) return;
    loadRequest();
  }, [open, demandRequestId]);

  const accepted = request?.responses.filter((r) => r.status === "ACCEPTED") ?? [];

  const handleMessage = (ownerId: number, oficioId: number) => {
    router.push(`/messages?chatWith=${ownerId}&oficioId=${oficioId}`);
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
              Tu solicitud: &quot;{request.description}&quot;
            </p>
          )}
        </DialogHeader>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <div className="text-center py-10 space-y-3">
            <p className="text-muted-foreground text-sm">
              No se pudieron cargar las respuestas.
            </p>
            <Button variant="outline" size="sm" onClick={loadRequest}>
              Reintentar
            </Button>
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
            {accepted.map((response) => {
              const rating = response.oficio.avgRating ?? 0;
              const reviewCount = response.oficio._count?.reviews ?? 0;
              const hasRating = rating > 0 && reviewCount > 0;

              return (
                <div
                  key={response.id}
                  className="rounded-2xl border border-border/50 bg-card p-4 space-y-3 hover:border-primary/30 transition-colors"
                >
                  {/* Oficio info */}
                  <div className="flex items-start gap-3">
                    {response.oficio.logo ? (
                      <img
                        src={response.oficio.logo}
                        alt={response.oficio.titulo}
                        className="h-12 w-12 rounded-full object-cover border border-border/50 shrink-0"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-base shrink-0">
                        {response.oficio.titulo.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-1">
                        <p className="font-semibold text-sm truncate">{response.oficio.titulo}</p>
                        <span className="text-[10px] bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded-full font-medium shrink-0 mt-0.5">
                          ✓ Aceptó
                        </span>
                      </div>

                      {/* Rating */}
                      {hasRating && (
                        <div className="mt-0.5">
                          <StarRating value={rating} count={reviewCount} />
                        </div>
                      )}

                      {/* Location */}
                      {(response.oficio.localidad || response.oficio.estado) && (
                        <p className="text-[10px] text-muted-foreground flex items-center gap-0.5 mt-0.5">
                          <MapPin className="h-2.5 w-2.5" />
                          {[response.oficio.localidad, response.oficio.estado].filter(Boolean).join(", ")}
                        </p>
                      )}

                      {/* No rating yet */}
                      {!hasRating && (
                        <p className="text-[10px] text-muted-foreground/50 mt-0.5">Sin calificaciones aún</p>
                      )}
                    </div>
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

                    {(response.oficio.localidad || response.oficio.estado) && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-full border border-border/50 hover:bg-accent/10 shrink-0"
                        onClick={() => {
                          const query = encodeURIComponent(`${response.oficio.localidad || ''} ${response.oficio.estado || ''}`.trim());
                          window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
                        }}
                        title="Ver ubicación en mapa"
                      >
                        <MapPin className="h-3.5 w-3.5 text-blue-600/80" />
                      </Button>
                    )}

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-full border border-border/50 hover:bg-accent/10 shrink-0"
                      onClick={() => handleProfile(response.oficio.ownerId)}
                      title="Ver perfil"
                    >
                      <User className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
