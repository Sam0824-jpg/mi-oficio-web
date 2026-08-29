"use client";

import { useRouter } from "next/navigation";
import { MapPin, Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { RequestServiceButton } from "@/components/RequestServiceButton";
import { VerifiedBadge } from "@/components/ui/verified-badge";

export type OficioSearchCardData = {
  id: number;
  ownerId: number;
  titulo: string;
  avgRating: number;
  reviewsCount?: number;
  isOpen: boolean;
  localidad?: string | null;
  estado?: string | null;
  canReceiveRequest?: boolean;
  canReceiveReviews?: boolean;
  verified: boolean;
};

export function OficioSearchCard({
  oficio,
  categorySlug,
}: {
  oficio: OficioSearchCardData;
  categorySlug: string;
}) {
  const router = useRouter();

  return (
    <div
      onClick={() => router.push(`/profile/${oficio.ownerId}?oficioId=${oficio.id}`)}
      className="group cursor-pointer"
    >
      <Card className="border-border/40 bg-card rounded-2xl overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col h-full">
        <div className="p-4 flex-1">
          <div className="flex justify-between items-start mb-3">
            <div className="flex items-center gap-1.5 min-w-0 flex-1 pr-2">
              <h3 className="text-base font-semibold tracking-tight group-hover:text-primary transition-colors truncate">
                {oficio.titulo}
              </h3>
              {oficio.verified && <VerifiedBadge className="h-4 w-4 shrink-0" />}
            </div>
            <span
              className={`text-[10px] font-medium shrink-0 ${
                oficio.isOpen ? "text-green-600" : "text-red-500"
              }`}
            >
              {oficio.isOpen ? "● Abierto" : "● Cerrado"}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs flex-wrap">
            {(oficio.canReceiveReviews ?? true) && (
              <span className="flex items-center gap-1 text-muted-foreground">
                <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                {oficio.avgRating.toFixed(1)}{" "}
                <span className="text-[10px]">({oficio.reviewsCount || 0})</span>
              </span>
            )}
            {(oficio.localidad || oficio.estado) && (
              <a
                href={`/oficios/${categorySlug}?scope=localidad&localidad=${encodeURIComponent(oficio.localidad || "")}&estado=${encodeURIComponent(oficio.estado || "")}`}
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-1 text-muted-foreground hover:text-primary hover:underline transition-colors font-medium"
              >
                <MapPin className="h-3 w-3" />
                {[oficio.localidad, oficio.estado].filter(Boolean).join(", ")}
              </a>
            )}
          </div>
        </div>

        <div className="px-4 pb-4 pt-0" onClick={(e) => e.stopPropagation()}>
          <RequestServiceButton
            oficioId={oficio.id}
            oficioName={oficio.titulo}
            canReceiveRequest={oficio.canReceiveRequest}
            ownerId={oficio.ownerId}
            className="w-full rounded-full bg-background hover:bg-muted text-foreground font-medium text-sm h-9 shadow-sm border border-border/60 hover:border-border transition-colors"
          />
        </div>
      </Card>
    </div>
  );
}
