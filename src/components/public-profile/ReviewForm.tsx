"use client";

import { useState, useRef } from "react";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { loginWithCallback } from "@/lib/safe-callback-url";
import { toast } from "@/lib/toast";

export function ReviewForm({ oficioId, onReviewSubmitted }: { oficioId: number; onReviewSubmitted: () => void }) {
    const [loading, setLoading] = useState(false);
    const busyRef = useRef(false);
    const [ratings, setRatings] = useState({ service: 0, price: 0, quality: 0 });
    const [comment, setComment] = useState("");
    const { data: session } = useSession();

    const handleSubmit = async () => {
        if (loading || busyRef.current) return;
        if (ratings.service === 0 || ratings.price === 0 || ratings.quality === 0) {
            toast.error("Por favor califica todos los aspectos.");
            return;
        }

        busyRef.current = true;
        setLoading(true);
        try {
            if (!session) {
                toast.error("Debes iniciar sesión para calificar.");
                return;
            }

            const res = await fetch('/api/reviews', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    oficioId,
                    ratingService: ratings.service,
                    ratingPrice: ratings.price,
                    ratingQuality: ratings.quality,
                    comentario: comment
                })
            });

            if (res.status === 401) {
                window.location.href = loginWithCallback();
                return;
            }
            if (res.ok) {
                onReviewSubmitted();
            } else {
                const data = await res.json().catch(() => null);
                toast.error(typeof data?.error === "string" ? data.error : "Error al enviar la reseña.");
            }
        } catch (error) {
            console.error(error);
            toast.error("Error de conexión.");
        } finally {
            busyRef.current = false;
            setLoading(false);
        }
    };

    const StarRating = ({ label, value, onChange }: { label: string, value: number, onChange: (v: number) => void }) => (
        <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">{label}</span>
            <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                    <button
                        key={star}
                        onClick={() => onChange(star)}
                        className={`text-lg ${star <= value ? 'text-yellow-500' : 'text-gray-300'}`}
                    >
                        ★
                    </button>
                ))}
            </div>
        </div>
    );

    if (!session) {
        return (
            <div className="text-center py-6 space-y-3 bg-background/50 rounded-xl border border-dashed">
                <p className="text-sm text-muted-foreground">Inicia sesión para compartir tu opinión</p>
                <Button onClick={() => { window.location.href = loginWithCallback(); }} variant="outline" className="rounded-full">
                    Iniciar Sesión
                </Button>
            </div>
        );
    }

    return (
        <div className="space-y-4 max-w-md">
            <div className="space-y-2">
                <StarRating label="Servicio y Atención" value={ratings.service} onChange={(v) => setRatings({...ratings, service: v})} />
                <StarRating label="Precio" value={ratings.price} onChange={(v) => setRatings({...ratings, price: v})} />
                <StarRating label="Calidad" value={ratings.quality} onChange={(v) => setRatings({...ratings, quality: v})} />
            </div>
            <textarea
                className="w-full p-3 rounded-lg border text-sm"
                placeholder="Escribe un comentario (opcional)..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
            />
            <Button onClick={handleSubmit} disabled={loading} className="w-full">
                {loading ? "Enviando..." : "Enviar Calificación"}
            </Button>
        </div>
    );
}
