"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Briefcase, Pencil, Star, Loader2 } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";
import { VerifiedBadge } from "@/components/ui/verified-badge";
import { FollowersList } from "@/components/FollowersList";
import { OficioDashboardInfo } from "@/components/oficio/OficioDashboardInfo";
import { OficioDashboardGallery } from "@/components/oficio/OficioDashboardGallery";
import { OficioDashboardMenu } from "@/components/oficio/OficioDashboardMenu";
import { OficioDashboardReviews } from "@/components/oficio/OficioDashboardReviews";
import { DeleteOficioSection } from "@/components/oficio/DeleteOficioSection";
import { SafeImage } from "@/components/SafeImage";
import type { OficioProfile } from "@/components/oficio/types";

export type { OficioProfile };

interface OficioDashboardProps {
  oficio: OficioProfile;
  onUpdate: (updatedOficio: OficioProfile) => void;
  onDelete?: (id: number) => void;
  maxProducts?: number;
  canReceiveReviews?: boolean;
  canHaveGallery?: boolean;
  canVerifyProfile?: boolean;
  galleryLimit?: number;
  otherVerifiedProfiles?: { id: number; titulo: string }[];
  isMercadito?: boolean;
}

export function OficioDashboard({
  oficio,
  onUpdate,
  onDelete,
  canReceiveReviews = true,
  canHaveGallery = true,
  canVerifyProfile = false,
  galleryLimit = 0,
}: OficioDashboardProps) {
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"informacion" | "precios" | "galeria">("informacion");
  const busyRef = useRef(false);
  const tabs = [
    { id: "informacion" as const, label: "Información" },
    { id: "precios" as const, label: "Precios/Menú" },
    { id: "galeria" as const, label: "Galería" },
  ];

  const handleStartVeriff = async () => {
    if (saving || busyRef.current) return;
    if (!canVerifyProfile) {
      toast.error("Esta función es exclusiva para planes Premium. Mejora tu plan para verificar tu negocio.");
      return;
    }

    busyRef.current = true;
    setSaving(true);
    try {
      const res = await fetch("/api/veriff/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oficioId: oficio.id }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        window.location.href = loginWithCallback();
        return;
      }
      if (res.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      toast.error(typeof data.error === "string" ? data.error : "Error al iniciar verificación.");
    } catch (error) {
      console.error(error);
      toast.error("Error de conexión");
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  };

  const reviewCount = oficio._count?.reviews ?? oficio.reviews?.length ?? 0;
  const rating = reviewCount > 0 ? (oficio.avgRating ?? 0).toFixed(1) : "5.0";
  const category = oficio.categories?.length
    ? oficio.categories.map((c) => c.name).join(" · ")
    : "Sin categoría";

  return (
    <div className="space-y-6">
      <div>
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <div className="shrink-0">
                {oficio.logo ? (
                  <div className="relative h-11 w-11 overflow-hidden rounded-full bg-muted">
                    <SafeImage src={oficio.logo} alt={oficio.titulo} fill sizes="44px" className="object-cover" />
                  </div>
                ) : (
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary">
                    <Briefcase className="h-5 w-5 text-muted-foreground" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="flex min-w-0 items-center gap-1.5 text-base font-semibold leading-tight">
                    <span className="truncate">{oficio.titulo}</span>
                    {oficio.verified && <VerifiedBadge className="h-4 w-4 shrink-0 text-blue-500" />}
                  </h2>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 shrink-0 rounded-full border-border bg-transparent text-muted-foreground shadow-none hover:scale-100 hover:bg-transparent hover:text-foreground"
                    asChild
                  >
                    <Link href={`/profile/edit/${oficio.id}`} aria-label="Editar perfil">
                      <Pencil className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
                <p className="mt-0.5 truncate text-sm text-muted-foreground" title={category}>{category}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1 font-medium text-foreground">
                    <Star className="h-3.5 w-3.5 fill-yellow-500 text-yellow-500" />
                    {rating}
                  </span>
                  <span aria-hidden>·</span>
                  <span>{reviewCount} reseñas</span>
                  <span aria-hidden>·</span>
                  <FollowersList oficioId={oficio.id} followerCount={oficio._count?.followers || 0} />
                </div>
              </div>
            </div>

              {!oficio.verified && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={saving}
                  className="h-8 w-fit rounded-lg px-3 text-xs font-medium text-blue-600 hover:text-blue-700 disabled:opacity-50 dark:text-blue-400"
                  onClick={handleStartVeriff}
                >
                  {saving ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : null}
                  Verificar Perfil
                </Button>
              )}

            {tabs.length > 1 && (
            <div className="flex border-b border-border/60">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "h-10 flex-1 text-xs font-medium transition-colors sm:text-sm",
                    activeTab === tab.id
                      ? "-mb-px border-b-2 border-foreground font-semibold text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            )}

            {activeTab === "informacion" && <OficioDashboardInfo oficio={oficio} />}

            {activeTab === "precios" && (
              <OficioDashboardMenu
                oficioId={oficio.id}
                catalog={oficio.catalog}
                showCatalog={oficio.showCatalog}
              />
            )}

            {activeTab === "galeria" && (
              <OficioDashboardGallery
                oficioId={oficio.id}
                fotos={oficio.fotos}
                showGallery={oficio.showGallery}
                canAdd={canHaveGallery}
                galleryLimit={galleryLimit}
                onChange={(fotos) => onUpdate({ ...oficio, fotos })}
              />
            )}

            {activeTab === "informacion" && canReceiveReviews && (
              <OficioDashboardReviews reviews={oficio.reviews} />
            )}
          </div>
      </div>

      <div className="border-t border-border/60 pt-6">
        <DeleteOficioSection oficioId={oficio.id} onDelete={onDelete} />
      </div>
    </div>
  );
}
