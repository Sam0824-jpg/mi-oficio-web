"use client";

import { useState, type ReactNode } from "react";
import { Briefcase, Check, Clock, CreditCard, Facebook, Instagram, MapPin, Phone, ShoppingBag } from "lucide-react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { socialHref } from "@/lib/external-url";
import type { OficioProfile } from "@/components/oficio/types";

type SocialLink = { href: string; label: string; color: string; icon: ReactNode };

const BusinessMap = dynamic(() => import("@/components/BusinessMap").then((mod) => mod.BusinessMap), {
  ssr: false,
  loading: () => <div className="h-64 w-full bg-secondary/20 animate-pulse rounded-lg" />,
});

export function OficioDashboardInfo({ oficio }: { oficio: OficioProfile }) {
  // Mismo criterio que en el perfil público: se revalida al pintar porque puede
  // haber valores guardados antes de que el esquema los validara.
  const whatsappUrl = socialHref(oficio.whatsapp, "whatsapp");
  const facebookUrl = socialHref(oficio.facebook, "facebook");
  const instagramUrl = socialHref(oficio.instagram, "instagram");
  const mapsUrl = socialHref(oficio.googleMapsUrl, "maps");
  const [showFullDescription, setShowFullDescription] = useState(false);
  const description = oficio.descripcion?.trim() ?? "";
  const descriptionIsLong = description.length > 160;
  const visibleDescription =
    descriptionIsLong && !showFullDescription ? `${description.slice(0, 160).trimEnd()}…` : description;

  return (
    <div className="mt-4 flex flex-col gap-5">
      <div className="space-y-1">
        <h3 className="text-sm font-semibold">Sobre Nosotros</h3>
        {description ? (
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
            {visibleDescription}
            {descriptionIsLong && (
              <button
                type="button"
                className="ml-1 font-medium text-foreground"
                onClick={() => setShowFullDescription((open) => !open)}
              >
                {showFullDescription ? "Ver menos" : "Ver más"}
              </button>
            )}
          </p>
        ) : (
          <p className="text-sm italic text-muted-foreground">Sin descripción</p>
        )}
      </div>

      <div className="w-full h-px bg-border/50" />

      {oficio.catalog && oficio.catalog.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-semibold text-lg flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-primary" /> Servicios / Productos
          </h3>
          <p className="text-muted-foreground leading-relaxed">
            {oficio.catalog.map((item) => item.name).join(" · ")}
          </p>
        </div>
      )}

      {oficio.catalog && oficio.catalog.length > 0 && <div className="w-full h-px bg-border/50" />}

      {oficio.schedule && (
        <div className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Clock className="h-4 w-4 text-primary" /> Horarios de Atención
          </h3>
          <div className="space-y-1.5">
            {(() => {
              try {
                const schedule = JSON.parse(oficio.schedule!);
                const daysMap: Record<string, string> = {
                  mon: "Lunes",
                  tue: "Martes",
                  wed: "Miércoles",
                  thu: "Jueves",
                  fri: "Viernes",
                  sat: "Sábado",
                  sun: "Domingo",
                };
                const daysOrder = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
                return daysOrder.map((dayKey) => {
                  const day = schedule[dayKey];
                  if (!day) return null;
                  return (
                    <div key={dayKey} className="flex justify-between text-sm">
                      <span className="font-medium">{daysMap[dayKey]}</span>
                      <span className="text-muted-foreground">
                        {day.active ? `${day.open} - ${day.close}` : "Cerrado"}
                      </span>
                    </div>
                  );
                });
              } catch {
                return <p className="text-sm text-muted-foreground">Horario no disponible</p>;
              }
            })()}
          </div>
        </div>
      )}

      {oficio.schedule && <div className="w-full h-px bg-border/50" />}

      <div className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Phone className="h-4 w-4 text-primary" /> Contacto
        </h3>
        <div className="space-y-3">
          {oficio.telefono && (
            <div>
              <p className="text-sm text-muted-foreground mb-3">Teléfono</p>
              <Link
                href={`tel:${oficio.telefono.replace(/[^0-9]/g, "")}`}
                className="inline-flex h-10 items-center gap-2 text-sm font-medium text-foreground"
              >
                <Phone className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                <span className="text-sm font-medium">{oficio.telefono}</span>
              </Link>
            </div>
          )}
          {(whatsappUrl || facebookUrl || instagramUrl) && (
            <div className="pt-2 border-t border-border/40">
              <p className="text-sm text-muted-foreground mb-3">Redes Sociales</p>
              <div className="flex items-center gap-0 overflow-x-auto scrollbar-hide">
                {([
                  whatsappUrl && {
                    href: whatsappUrl,
                    label: "WhatsApp",
                    color: "text-green-600",
                    icon: (
                      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current shrink-0" xmlns="http://www.w3.org/2000/svg">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                      </svg>
                    ),
                  },
                  facebookUrl && {
                    href: facebookUrl,
                    label: "Facebook",
                    color: "text-blue-600",
                    icon: <Facebook className="h-4 w-4 shrink-0" />,
                  },
                  instagramUrl && {
                    href: instagramUrl,
                    label: "Instagram",
                    color: "text-pink-600",
                    icon: <Instagram className="h-4 w-4 shrink-0" />,
                  },
                ].filter(Boolean) as SocialLink[]).map((social, idx, arr) => (
                    <div key={social.label} className="flex items-center shrink-0">
                      <Link
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`flex items-center gap-1.5 py-1 hover:opacity-70 transition-opacity ${social.color}`}
                      >
                        {social.icon}
                        <span className="text-sm font-medium whitespace-nowrap">{social.label}</span>
                      </Link>
                      {idx < arr.length - 1 && (
                        <span className="mx-3 text-muted-foreground/40 select-none">·</span>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="w-full h-px bg-border/50" />

      <div className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <MapPin className="h-4 w-4 text-primary" /> Ubicación
        </h3>
        <div className="space-y-2">
          {oficio.localidad || oficio.estado ? (
            <p className="font-medium text-foreground">{[oficio.localidad, oficio.estado].filter(Boolean).join(", ")}</p>
          ) : (
            <p className="text-sm text-muted-foreground italic">No especificada</p>
          )}
          {(oficio.latitud || mapsUrl) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {oficio.latitud && (
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="w-full justify-center gap-2 h-auto py-2.5 rounded-full">
                      <MapPin className="h-4 w-4 text-primary" />
                      Ver en mapa
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl p-0 overflow-hidden h-[80vh] md:h-[600px]">
                    <BusinessMap
                      businesses={[
                        {
                          id: oficio.id,
                          ownerId: 0,
                          titulo: oficio.titulo,
                          logo: oficio.logo,
                          avgRating: 0,
                          latitud: oficio.latitud,
                          longitud: oficio.longitud,
                          distance: null,
                        },
                      ]}
                      userLocation={null}
                    />
                  </DialogContent>
                </Dialog>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="w-full h-px bg-border/50" />

      <div className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Briefcase className="h-4 w-4 text-primary" /> Modo de Servicio
        </h3>
        <div>
          {oficio.servicioDomicilio ? (
            <p className="text-green-600 font-medium flex items-center gap-1.5">
              <Check className="h-4 w-4" /> Servicio a Domicilio Disponible
            </p>
          ) : (
            <p className="text-muted-foreground font-medium flex items-center gap-1.5">
              <MapPin className="h-4 w-4" /> Solo en Local / Ubicación Física
            </p>
          )}
        </div>
      </div>

      <div className="w-full h-px bg-border/50" />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-base flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-primary" /> Métodos de Pago
          </h3>
        </div>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground mt-0.5">
            {oficio.paymentMethods && oficio.paymentMethods.length > 0 ? (
              oficio.paymentMethods.map((method) => (
                <span key={method} className="flex items-center gap-1 font-medium bg-muted px-1.5 py-0.5 rounded-md text-foreground">
                  <Check className="h-3 w-3" /> {method}
                </span>
              ))
            ) : (
              <span className="text-sm text-muted-foreground italic text-foreground font-normal">No especificados</span>
            )}
          </div>
          {(oficio.factura || oficio.aceptaVales) && (
            <p className="text-muted-foreground font-medium text-xs flex flex-wrap items-center gap-x-1.5 mt-1">
              {[oficio.factura && "Factura: Sí", oficio.aceptaVales && "Vales: Sí"].filter(Boolean).map((text, idx, arr) => (
                <span key={text as string} className="flex items-center">
                  {text}
                  {idx < arr.length - 1 && <span className="mx-2 text-muted-foreground/40 select-none">·</span>}
                </span>
              ))}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
