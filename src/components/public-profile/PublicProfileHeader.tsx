"use client";

import { MapPin, Briefcase } from "lucide-react";
import { CardHeader } from "@/components/ui/card";
import { VerifiedBadge } from "@/components/ui/verified-badge";
import { SubscribeButton } from "@/components/SubscribeButton";
import { RequestServiceButton } from "@/components/RequestServiceButton";
import { SafeImage } from "@/components/SafeImage";
import type { OficioProfile, UserProfile } from "./types";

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
  return (
    <CardHeader className="pb-6 relative">
       {oficio.schedule && (
           <div className={`absolute top-4 right-4 px-3 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase shadow-sm border ${isOpen ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20'}`}>
               {isOpen ? 'ABIERTO' : 'CERRADO'}
           </div>
       )}
       <div className="flex flex-col gap-6 w-full mt-4">
          <div className="flex items-center gap-4 w-full">
              <div className="relative shrink-0">
                  <div className="relative h-20 w-20 md:h-24 md:w-24 bg-primary/10 rounded-full flex items-center justify-center text-primary overflow-hidden border-4 border-background shadow-sm">
                      {oficio.logo ? (
                          <SafeImage src={oficio.logo} alt={oficio.titulo} fill sizes="(max-width: 768px) 80px, 96px" className="object-cover" priority />
                      ) : (
                          <Briefcase className="h-8 w-8 md:h-10 md:w-10" />
                      )}
                  </div>
              </div>

              <div className="flex flex-col text-left">
                  <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-primary leading-tight line-clamp-2 flex items-center gap-2">
                      {oficio.titulo}
                      {oficio.verified && <VerifiedBadge className="h-6 w-6 text-blue-500 shrink-0" />}
                  </h1>
                  <p className="text-sm md:text-base text-muted-foreground mt-0.5 line-clamp-1">
                      {oficio.categories.map(c => c.name).join(', ')}
                  </p>
                  {oficio.direccionText && (
                      <div className="flex items-center gap-1.5 mt-1.5 text-sm text-muted-foreground">
                          <MapPin className="h-4 w-4 shrink-0" />
                          <span className="line-clamp-2">{oficio.direccionText}</span>
                      </div>
                  )}
              </div>
          </div>

          <div className="flex flex-col gap-4 w-full items-start">
              {canReceiveReviews && (oficio.reviewsVisible || isOwnerView) && (
                  <div className="flex items-center gap-3 ml-1">
                      <div className="flex items-center gap-1 text-yellow-500 font-bold bg-yellow-50 px-2 py-0.5 rounded-md text-sm border border-yellow-100">
                          <span>★</span>
                          <span>{oficio.avgRating ? oficio.avgRating.toFixed(1) : "Nuevo"}</span>
                      </div>
                      <span className="text-muted-foreground text-xs md:text-sm">
                          ({(oficio._count?.reviews ?? oficio.reviews?.length ?? 0) > 0
                              ? `${oficio._count?.reviews ?? oficio.reviews.length} reseñas`
                              : "Sin calificaciones"})
                      </span>

                      <div className="h-3 w-px bg-border"></div>
                      <span className="text-muted-foreground text-xs md:text-sm font-medium">
                          {oficio._count?.followers || 0} seguidores
                      </span>
                  </div>
              )}

              <div className="flex flex-col gap-4 w-full mt-2">
                  <div className="w-full flex justify-start">
                       <SubscribeButton oficioId={oficio.id} variant="full" className="w-fit min-w-[140px]" />
                  </div>

                  {enableServiceRequest && (
                       <RequestServiceButton
                          oficioId={oficio.id}
                          oficioName={oficio.titulo}
                          ownerId={user.id}
                          canReceiveRequest={true}
                          className="w-full h-10 text-sm shadow-sm"
                       />
                  )}
              </div>
          </div>
       </div>
    </CardHeader>
  );
}
