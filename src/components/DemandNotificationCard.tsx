"use client";

import { useState, useEffect, useRef } from "react";
import { Check, X, Loader2, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

interface DemandNotificationCardProps {
  notificationId: number;
  demandRequestId: number;
  oficioId: number;
  description: string;
  imageUrl?: string | null;
  onResponded?: () => void;
}

export function DemandNotificationCard({
  notificationId,
  demandRequestId,
  oficioId,
  description,
  imageUrl,
  onResponded,
}: DemandNotificationCardProps) {
  const [status, setStatus] = useState<"PENDING" | "ACCEPTED" | "REJECTED">("PENDING");
  const [scope, setScope] = useState("localidad");
  const [locationLabel, setLocationLabel] = useState("");
  const [note, setNote] = useState("");
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initialFetchLoading, setInitialFetchLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);

  const fetchStatus = async () => {
    setInitialFetchLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/demand-requests/${demandRequestId}/status?oficioId=${oficioId}`);
      if (res.status === 401) {
        window.location.href = loginWithCallback("/notifications");
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setStatus(data.status);
        if (typeof data.scope === "string") setScope(data.scope);
        if (typeof data.locationLabel === "string") setLocationLabel(data.locationLabel);
      } else {
        const data = await res.json().catch(() => ({}));
        setLoadError(typeof data.error === "string" ? data.error : "No se pudo cargar esta solicitud.");
      }
    } catch (err) {
      console.error("Error fetching status:", err);
      setLoadError("No se pudo cargar esta solicitud.");
    } finally {
      setInitialFetchLoading(false);
    }
  };

  useEffect(() => {
    void fetchStatus();
  }, [demandRequestId, oficioId]);

  const respond = async (newStatus: "ACCEPTED" | "REJECTED") => {
    if (loading || busyRef.current) return;
    busyRef.current = true;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/demand-requests/${demandRequestId}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oficioId, status: newStatus, responseNote: note }),
      });
      if (res.status === 401) {
        window.location.href = loginWithCallback();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(typeof data.error === "string" ? data.error : "Error al responder");
      setStatus(newStatus);
      onResponded?.();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Ocurrió un error";
      setError(message);
      toast.error(message);
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  };

  const scopeLabel =
    scope === "localidad" ? "Tu localidad" : scope === "estado" ? "Tu estado" : "Todo el país";

  if (initialFetchLoading) {
    return (
      <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-4 flex justify-center items-center h-32">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-4 text-center space-y-3">
        <p className="text-sm text-muted-foreground">{loadError}</p>
        <Button variant="outline" size="sm" onClick={() => void fetchStatus()}>
          Reintentar
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-4 space-y-3">
      {/* Header */}
      <div className="flex items-start gap-2">
        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
          <MessageSquare className="h-4 w-4 text-primary" />
        </div>
        <div>
          <p className="text-xs font-semibold text-foreground">Solicitud de cliente</p>
          <p className="text-[10px] text-muted-foreground">
            Alcance: <span className="font-medium">{scopeLabel}</span>
            {locationLabel && <> — {locationLabel}</>}
          </p>
        </div>
      </div>

      {/* Description */}
      <p className="text-sm text-foreground leading-relaxed border-l-2 border-primary/30 pl-3">
        {description}
      </p>

      {/* Image */}
      {imageUrl && (
        <img
          src={imageUrl}
          alt="Imagen de referencia"
          className="rounded-xl w-full max-h-48 object-cover border border-border/40"
        />
      )}

      {/* Response area */}
      {status === "PENDING" ? (
        <div className="space-y-2">
          {/* Respuesta opcional — siempre visible cuando showNoteInput es true */}
          {showNoteInput ? (
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                Agrega una respuesta (opcional)
              </label>
              <textarea
                className="w-full rounded-xl border-2 border-primary/40 bg-background p-3 text-xs focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none min-h-[80px] placeholder:text-muted-foreground/50 transition-all duration-200 shadow-sm"
                placeholder="Ej: Sí tenemos disponible, precio $250..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={300}
                autoFocus
              />
              <p className="text-[10px] text-muted-foreground text-right">{note.length}/300</p>
            </div>
          ) : null}

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 rounded-full text-xs gap-1.5 border-green-500/60 text-green-700 hover:bg-green-50 hover:border-green-500"
              onClick={() => {
                if (!showNoteInput) { setShowNoteInput(true); return; }
                respond("ACCEPTED");
              }}
              disabled={loading}
            >
              {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
              {showNoteInput ? "Confirmar aceptar" : "Aceptar"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1 rounded-full text-xs gap-1.5 border-red-400/60 text-red-600 hover:bg-red-50 hover:border-red-400"
              onClick={() => respond("REJECTED")}
              disabled={loading}
            >
              <X className="h-3 w-3" /> Rechazar
            </Button>
          </div>

          {!showNoteInput && (
            <button
              className="w-full text-left rounded-xl border border-border/80 bg-muted/20 px-3 py-2.5 text-xs text-muted-foreground hover:border-primary/40 hover:bg-muted/40 transition-all flex items-center gap-2 shadow-sm"
              onClick={() => setShowNoteInput(true)}
            >
              <span className="text-base leading-none font-medium mb-[2px]">+</span> Agrega una respuesta (opcional)
            </button>
          )}

          {error && <p className="text-[10px] text-red-500">{error}</p>}
        </div>
      ) : (
        <div
          className={`text-xs font-semibold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 border shadow-sm ${
            status === "ACCEPTED"
              ? "bg-green-50/50 text-green-700 border-green-200"
              : "bg-red-50/50 text-red-600 border-red-200"
          }`}
        >
          {status === "ACCEPTED" ? (
            <>
              <Check className="h-4 w-4" /> Aceptaste esta solicitud
            </>
          ) : (
            <>
              <X className="h-4 w-4" /> Rechazaste esta solicitud
            </>
          )}
        </div>
      )}
    </div>
  );
}
