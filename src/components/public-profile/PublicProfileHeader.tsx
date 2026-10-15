"use client";

import { Briefcase, Star } from "lucide-react";
import { VerifiedBadge } from "@/components/ui/verified-badge";
import { SubscribeButton } from "@/components/SubscribeButton";
import { RequestServiceButton } from "@/components/RequestServiceButton";
import { SafeImage } from "@/components/SafeImage";
import type { OficioProfile, UserProfile } from "./types";

const pillClass =
  "h-9 w-auto shrink-0 rounded-full border border-border bg-transparent px-3.5 text-xs font-medium text-foreground shadow-none hover:scale-100 hover:bg-transparent";

export function PublicProfileHeader({
  oficio,
  user,
  isOpen,
  canReceiveReviews,
  enableServiceRequest,
  isOwnerView,
}: {
  oficio: OficioProfile;
  user: UserProfile;
  isOpen: boolean;
  canReceiveReviews: boolean;
  enableServiceRequest: boolean;
  isOwnerView: boolean;
}) {
  const reviewCount = oficio._count?.reviews ?? oficio.reviews?.length ?? 0;
  const showRating = canReceiveReviews && (oficio.reviewsVisible || isOwnerView);
  const category = oficio.categories?.length
    ? oficio.categories.map((c) => c.name).join(" · ")
    : "";

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <div className="shrink-0">
          {oficio.logo ? (
            <div className="relative h-11 w-11 overflow-hidden rounded-full bg-muted">
              <SafeImage src={oficio.logo} alt={oficio.titulo} fill sizes="44px" className="object-cover" priority />
            </div>
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary">
              <Briefcase className="h-5 w-5 text-muted-foreground" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h1 className="flex min-w-0 items-center gap-1.5 text-base font-semibold leading-tight">
              <span className="truncate">{oficio.titulo}</span>
              {oficio.verified && <VerifiedBadge className="h-4 w-4 shrink-0 text-blue-500" />}
            </h1>
            {oficio.schedule && (
              <span
                className={`shrink-0 text-[10px] font-semibold uppercase tracking-wide ${
                  isOpen ? "text-green-600" : "text-red-500"
                }`}
              >
                {isOpen ? "Abierto" : "Cerrado"}
              </span>
            )}
          </div>
          {category ? (
            <p className="mt-0.5 truncate text-sm text-muted-foreground" title={category}>
              {category}
            </p>
          ) : null}
          {showRating && (
            <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1 font-medium text-foreground">
                <Star className="h-3.5 w-3.5 fill-yellow-500 text-yellow-500" />
                {reviewCount > 0 && oficio.avgRating ? oficio.avgRating.toFixed(1) : "Nuevo"}
              </span>
              <span aria-hidden>·</span>
              <span>{reviewCount > 0 ? `${reviewCount} reseñas` : "Sin calificaciones"}</span>
              <span aria-hidden>·</span>
              <span>{oficio._count?.followers || 0} seguidores</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SubscribeButton oficioId={oficio.id} variant="full" quiet />
        {enableServiceRequest && (
          <RequestServiceButton
            oficioId={oficio.id}
            oficioName={oficio.titulo}
            ownerId={user.id}
            canReceiveRequest={true}
            className={pillClass}
          />
        )}
      </div>
    </div>
  );
}
