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
    <div className="w-full space-y-0 mt-6 relative min-w-0 max-w-full">
      <div className="flex items-end overflow-x-auto [&::-webkit-scrollbar]:hidden no-scrollbar gap-1 px-4 -mb-[1px] z-10 relative">
        {oficios.map((o) => {
          const isActive = selectedOficioId === o.id;
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => onSelect(o.id)}
              className={cn(
                "relative px-5 py-3.5 text-sm font-medium transition-all whitespace-nowrap flex items-center gap-2",
                isActive
                  ? "bg-card text-foreground rounded-t-2xl border-x border-t border-border/50 shadow-sm font-semibold z-20"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-t-xl z-10"
              )}
            >
              {isActive && (
                <div className="absolute -bottom-[2px] left-0 right-0 h-[3px] bg-card z-30" />
              )}
              {o.logo ? (
                <span className="relative w-5 h-5 rounded-full overflow-hidden border border-muted shrink-0">
                  <SafeImage src={o.logo} alt="" fill sizes="20px" className="object-cover" />
                </span>
              ) : (
                <span className="w-5 h-5 rounded-full bg-muted flex items-center justify-center">
                  <Briefcase className="w-3 h-3 text-muted-foreground" />
                </span>
              )}
              {o.titulo}
              {o.verified && (
                <VerifiedBadge className="w-3.5 h-3.5 text-blue-500 ml-1" />
              )}
            </button>
          );
        })}
      </div>

      {oficio && (
        <div className="bg-card rounded-2xl border border-border/50 shadow-sm z-0 relative w-full">
          <div className="p-4 sm:p-6 w-full">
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
