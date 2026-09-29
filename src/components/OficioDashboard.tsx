"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  onDelete,
  canReceiveReviews = true,
  canHaveGallery = true,
  canVerifyProfile = false,
}: OficioDashboardProps) {
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"informacion" | "precios" | "galeria">("informacion");
  const busyRef = useRef(false);
  const tabs = [
    { id: "informacion" as const, label: "Información" },
    { id: "precios" as const, label: "Precios/Menú" },
    ...(canHaveGallery ? [{ id: "galeria" as const, label: "Galería" }] : []),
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

  return (
    <div className="space-y-8">
      <Card className="rounded-3xl border-muted/60 shadow-sm border-none shadow-none">
        <CardHeader className="px-0 pt-0">
          <div className="flex justify-between items-start w-full mb-2 gap-4">
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="h-8 rounded-full gap-1 text-xs" asChild>
                <Link href={`/profile/edit/${oficio.id}`}>
                  <Pencil className="h-3 w-3" /> Editar
                </Link>
              </Button>
            </div>
          </div>
          <CardTitle className="flex items-center gap-1.5 text-lg">
            <Briefcase className="h-4 w-4" /> Información del Negocio
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 px-0">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 relative">
              <div className="flex items-center gap-3">
                <div className="shrink-0">
                  {oficio.logo ? (
                    <div className="relative h-16 w-16 rounded-full overflow-hidden border border-border/50 shadow-sm">
                      <SafeImage src={oficio.logo} alt={oficio.titulo} fill sizes="64px" className="object-cover" />
                    </div>
                  ) : (
                    <div className="h-16 w-16 rounded-full bg-secondary flex items-center justify-center border border-secondary shadow-sm">
                      <Briefcase className="h-6 w-6 text-muted-foreground" />
                    </div>
                  )}
                </div>
                <div className="space-y-0.5 flex-1">
                  <div className="font-bold text-xl flex items-center gap-2 leading-none">
                    {oficio.titulo}
                    {oficio.verified && <VerifiedBadge className="w-5 h-5 text-blue-500" />}
                  </div>
                  <div className="text-sm text-muted-foreground font-medium pt-1">
                    {oficio.categories && oficio.categories.length > 0 ? oficio.categories[0].name : "Sin categoría"}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                <div className="flex items-center gap-1.5 px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-md font-bold text-xs border border-yellow-200">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  {(oficio._count?.reviews ?? oficio.reviews?.length ?? 0) > 0
                    ? (oficio.avgRating ?? 0).toFixed(1)
                    : "5.0"}
                </div>
                <span className="text-xs">({oficio._count?.reviews ?? oficio.reviews?.length ?? 0} reseñas)</span>
                <span className="text-border mx-1">|</span>
                <FollowersList oficioId={oficio.id} followerCount={oficio._count?.followers || 0} />
              </div>

              {!oficio.verified && (
                <div className="mt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={saving}
                    className="h-8 px-4 text-xs font-medium bg-blue-50 text-blue-600 hover:bg-blue-100 hover:text-blue-700 border border-blue-200 rounded-full transition-all shadow-sm disabled:opacity-50"
                    onClick={handleStartVeriff}
                  >
                    {saving ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null}
                    Verificar Perfil
                  </Button>
                </div>
              )}
            </div>

            {tabs.length > 1 && (
            <div className="flex bg-muted/30 p-1 rounded-full mt-6 border border-border/50">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "flex-1 text-sm font-medium py-2.5 rounded-full capitalize transition-all",
                    activeTab === tab.id
                      ? "bg-background text-foreground shadow-sm font-semibold border border-border/50"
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

            {activeTab === "galeria" && canHaveGallery && <OficioDashboardGallery fotos={oficio.fotos} />}

            {activeTab === "informacion" && canReceiveReviews && (
              <OficioDashboardReviews reviews={oficio.reviews} />
            )}
          </div>
        </CardContent>
      </Card>

      <div className="mt-8 pt-8 border-t space-y-8">
        <DeleteOficioSection oficioId={oficio.id} onDelete={onDelete} />
      </div>
    </div>
  );
}
