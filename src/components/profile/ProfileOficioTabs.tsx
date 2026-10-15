"use client";

import { OficioDashboard, type OficioProfile } from "@/components/OficioDashboard";
import { VerifiedBadge } from "@/components/ui/verified-badge";
import { Briefcase } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSubscriptionFeatures, getUserActivePlan } from "@/lib/permissions";
import { SafeImage } from "@/components/SafeImage";

interface ProfileOficioTabsProps {
  oficios: OficioProfile[];
  selectedOficioId: number | null;
  onSelect: (id: number) => void;
  onUpdate: (updated: OficioProfile) => void;
  onDelete: (id: number) => void;
  user: { subscriptions?: unknown } | null;
}

export function ProfileOficioTabs({
  oficios,
  selectedOficioId,
  onSelect,
  onUpdate,
  onDelete,
  user,
}: ProfileOficioTabsProps) {
  const oficio = oficios.find((o) => o.id === selectedOficioId) || null;

  return (
    <div className="relative w-full min-w-0 max-w-full border-t border-border/60 pt-4">
      {oficios.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {oficios.map((o) => {
            const isActive = selectedOficioId === o.id;
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => onSelect(o.id)}
                className={cn(
                  "flex h-9 max-w-full items-center gap-2 rounded-full px-3 text-sm transition-colors",
                  isActive
                    ? "bg-secondary font-semibold text-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                )}
              >
                {o.logo ? (
                  <span className="relative h-5 w-5 shrink-0 overflow-hidden rounded-full">
                    <SafeImage src={o.logo} alt="" fill sizes="20px" className="object-cover" />
                  </span>
                ) : (
                  <Briefcase className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="truncate">{o.titulo}</span>
                {o.verified && <VerifiedBadge className="h-3.5 w-3.5 shrink-0 text-blue-500" />}
              </button>
            );
          })}
        </div>
      )}

      {oficio && (
        <div className="w-full">
          <div className="w-full">
            {(() => {
              const isProfileMercadito = oficio.categories.some(
                (c) => c.slug.includes("mi-mercadito") || c.slug.includes("ventas") || c.slug.includes("mercadito")
              );
              let profileMaxProducts = user ? getSubscriptionFeatures(getUserActivePlan(user)).maxProducts : 0;
              const userPlan = user ? getUserActivePlan(user) : "PROFESSIONAL_FREE";

              if (userPlan === "PROFESSIONAL_PREMIUM" && isProfileMercadito) {
                profileMaxProducts = 20;
              }

              return (
                <OficioDashboard
                  oficio={oficio}
                  onUpdate={onUpdate}
                  onDelete={onDelete}
                  maxProducts={profileMaxProducts}
                  canReceiveReviews={user ? getSubscriptionFeatures(getUserActivePlan(user)).canReceiveReviews : false}
                  canHaveGallery={user ? getSubscriptionFeatures(getUserActivePlan(user)).canHaveGallery : false}
                  canVerifyProfile={user ? getSubscriptionFeatures(getUserActivePlan(user)).canVerifyProfile : false}
                  galleryLimit={user ? getSubscriptionFeatures(getUserActivePlan(user)).galleryLimit : 0}
                  otherVerifiedProfiles={oficios.filter((o) => o.verified && o.id !== oficio.id).map((o) => ({ id: o.id, titulo: o.titulo }))}
                  isMercadito={isProfileMercadito}
                />
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
