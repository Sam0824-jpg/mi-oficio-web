"use client";

import Link from "next/link";
import { User, Phone, MapPin, Briefcase, Facebook, Instagram, Calendar, Clock, CreditCard, ShoppingBag, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { ReviewForm } from "@/components/public-profile/ReviewForm";
import { socialHref } from "@/lib/external-url";
import { useSession } from "next-auth/react";
import type { OficioProfile, UserProfile } from "./types";
import dynamic from "next/dynamic";

const BusinessMap = dynamic(() => import("@/components/BusinessMap").then((mod) => mod.BusinessMap), {
  ssr: false,
  loading: () => <div className="h-64 w-full bg-secondary/20 animate-pulse rounded-lg" />,
});

export function PublicProfileInfoTab({
  oficio,
  user,
  canReceiveReviews,
  isOwnerView,
}: {
  oficio: OficioProfile;
  user: UserProfile;
  canReceiveReviews: boolean;
  isOwnerView: boolean;
}) {
  const { data: session } = useSession();
  const visitorId = (session?.user as { id?: string } | undefined)?.id;
  const canWriteReview = Boolean(visitorId) && !isOwnerView;
  // Se revalidan aquí y no solo al guardar porque en la base de datos hay filas
  // escritas antes de que el esquema validara estos campos.
  const whatsappUrl = socialHref(oficio.whatsapp, "whatsapp");
  const facebookUrl = socialHref(oficio.facebook, "facebook");
  const instagramUrl = socialHref(oficio.instagram, "instagram");
  const mapsUrl = socialHref(oficio.googleMapsUrl, "maps");

  return (
    <>
             <div className="space-y-2">
               <h3 className="font-semibold text-lg">Sobre Nosotros</h3>
               <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                 {oficio.descripcion}
               </p>
             </div>

             {oficio.catalog && oficio.catalog.length > 0 && oficio.showCatalog && (
                <div className="space-y-2">
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                        <ShoppingBag className="h-5 w-5 text-primary" /> Servicios / Productos
                    </h3>
                    <p className="text-muted-foreground leading-relaxed">
                        {oficio.catalog.map(item => item.name).join(' · ')}
                    </p>
                </div>
             )}

             {oficio.schedule && (
                <div className="space-y-3">
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                        <Clock className="h-5 w-5 text-primary" /> Horarios de Atención
                    </h3>
                    <div className="p-4 bg-muted/30 rounded-2xl space-y-2">
                        {(() => {
                            try {
                                const schedule = JSON.parse(oficio.schedule);
                                const daysMap: Record<string, string> = {
                                    mon: "Lunes", tue: "Martes", wed: "Miércoles", thu: "Jueves", fri: "Viernes", sat: "Sábado", sun: "Domingo"
                                };
                                const daysOrder = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

                                return daysOrder.map(dayKey => {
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
                            } catch (e) {
                                return <p className="text-sm text-muted-foreground">Horario no disponible</p>;
                            }
                        })()}
                    </div>
                </div>
             )}

             <div className="flex flex-col gap-6">
               {(oficio.telefono || facebookUrl || instagramUrl || whatsappUrl) ? (
               <div className="space-y-3">
                 <h3 className="font-semibold text-lg flex items-center gap-2">
                     <Phone className="h-5 w-5 text-primary" /> Contacto / Redes Sociales
                 </h3>
                 <div className="p-4 bg-muted/30 rounded-2xl border border-border/50 space-y-4">
                     {oficio.telefono ? (
                     <div>
                        <p className="text-sm text-muted-foreground mb-3">Teléfono</p>
                        <Link href={`tel:${oficio.telefono.replace(/[^0-9]/g, '')}`} className="group flex items-center justify-center gap-2 px-6 py-2.5 rounded-full border border-primary/20 bg-background hover:bg-primary/5 hover:border-primary/50 text-foreground transition-all duration-300 shadow-sm w-full sm:w-auto sm:inline-flex">
                            <Phone className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                            <span className="text-sm font-medium">{oficio.telefono}</span>
                        </Link>
                        <p className="text-xs text-muted-foreground mt-2 ml-1">Llama para cotizar o agendar cita</p>
                     </div>
                     ) : null}

                     {(facebookUrl || instagramUrl || whatsappUrl) && (
                        <div className="pt-2 border-t border-border/40">
                            <p className="text-sm text-muted-foreground mb-3">Redes Sociales</p>
                            <div className="-mx-2 overflow-x-auto [&::-webkit-scrollbar]:hidden no-scrollbar pb-1 flex items-center">
                                <div className="flex items-center text-sm px-2">
                                    {whatsappUrl && (
                                        <Link
                                            href={whatsappUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center gap-1.5 text-green-600 hover:text-green-700 font-medium whitespace-nowrap transition-colors"
                                        >
                                            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" xmlns="http://www.w3.org/2000/svg"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                                            <span>WhatsApp</span>
                                        </Link>
                                    )}
                                    {whatsappUrl && facebookUrl && <span className="text-muted-foreground/40 mx-2 font-bold">·</span>}
                                    {facebookUrl && (
                                        <Link href={facebookUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-blue-600 hover:text-blue-700 font-medium whitespace-nowrap transition-colors">
                                            <Facebook className="h-4 w-4" />
                                            <span>Facebook</span>
                                        </Link>
                                    )}
                                    {(whatsappUrl || facebookUrl) && instagramUrl && <span className="text-muted-foreground/40 mx-2 font-bold">·</span>}
                                    {instagramUrl && (
                                        <Link href={instagramUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-pink-600 hover:text-pink-700 font-medium whitespace-nowrap transition-colors">
                                            <Instagram className="h-4 w-4" />
                                            <span>Instagram</span>
                                        </Link>
                                    )}
                                </div>
                            </div>
                        </div>
                     )}
                 </div>
               </div>
               ) : null}

               {(oficio.direccionText || mapsUrl || (oficio.latitud && oficio.longitud)) && (
                   <div className="space-y-3">
                     <h3 className="font-semibold text-lg flex items-center gap-2">
                         <MapPin className="h-5 w-5 text-primary" /> Ubicación
                     </h3>
                     <div className="p-4 bg-muted/30 rounded-2xl border border-border/50 space-y-3">
                         {oficio.direccionText && (
                            <p className="font-medium text-foreground">{oficio.direccionText}</p>
                         )}
                         <div className="pt-1 space-y-2">
                             {mapsUrl && (
                                 <Button variant="outline" className="w-full justify-center gap-2 h-auto py-2.5 rounded-full" asChild>
                                     <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
                                         <MapPin className="h-4 w-4 text-primary" />
                                         Abrir en Google Maps
                                     </a>
                                 </Button>
                             )}
                             {oficio.latitud && oficio.longitud && (
                                 <Dialog>
                                     <DialogTrigger asChild>
                                         <Button variant="outline" className="w-full justify-center gap-2 h-auto py-2.5 rounded-full">
                                             <MapPin className="h-4 w-4 text-primary" />
                                             Ver en mapa
                                         </Button>
                                     </DialogTrigger>
                                     <DialogContent className="max-w-4xl p-0 overflow-hidden h-[80vh] md:h-[600px]">
                                         <BusinessMap
                                             businesses={[{
                                                 id: oficio.id,
                                                 ownerId: user.id,
                                                 titulo: oficio.titulo,
                                                 logo: oficio.logo,
                                                 avgRating: oficio.avgRating || 0,
                                                 latitud: oficio.latitud,
                                                 longitud: oficio.longitud,
                                                 distance: null
                                             }]}
                                             userLocation={null}
                                         />
                                     </DialogContent>
                                 </Dialog>
                             )}
                         </div>
                     </div>
                   </div>
               )}

               <div className="space-y-3">
                 <h3 className="font-semibold text-lg flex items-center gap-2">
                     <Briefcase className="h-5 w-5 text-primary" /> Modo de Servicio
                 </h3>
                 <div className="flex items-center gap-2 px-1">
                     {oficio.servicioDomicilio ? (
                         <>
                            <Check className="h-4 w-4 text-green-600" />
                            <p className="font-medium text-green-600 text-sm">Servicio a Domicilio Disponible</p>
                         </>
                     ) : (
                         <>
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            <p className="font-medium text-foreground text-sm">Solo en Local / Ubicación Física</p>
                         </>
                     )}
                 </div>
               </div>
               {oficio.paymentMethods && oficio.paymentMethods.length > 0 && (
                 <div className="space-y-3">
                     <h3 className="font-semibold text-lg flex items-center gap-2">
                         <CreditCard className="h-5 w-5 text-primary" /> Métodos de Pago
                     </h3>
                     <div className="flex flex-wrap items-center gap-y-1 gap-x-2 px-1">
                         {oficio.paymentMethods.map((method, index) => (
                             <div key={method} className="flex items-center">
                                 {index > 0 && <span className="text-muted-foreground/40 mr-2 font-bold">·</span>}
                                 <span className="text-sm font-medium flex items-center gap-1.5 text-foreground">
                                     <Check className="h-3.5 w-3.5 text-green-600" /> {method}
                                 </span>
                             </div>
                         ))}
                     </div>
                 </div>
               )}
             </div>
             {canReceiveReviews && (oficio.reviewsVisible || isOwnerView) ? (
                 <div className="border-t pt-8 mt-8">
                     <h3 className="font-semibold text-xl mb-6">
                         Calificaciones y Reseñas
                     </h3>

                     {canWriteReview && (
                         <div className="bg-secondary/10 p-6 rounded-2xl mb-8">
                             <h4 className="font-medium mb-4">Calificar a este profesional</h4>
                             <ReviewForm oficioId={oficio.id} onReviewSubmitted={() => window.location.reload()} />
                         </div>
                     )}

                     <div className="space-y-6">
                         {oficio.reviews && oficio.reviews.length > 0 ? (
                             oficio.reviews.map((review) => (
                                 <div key={review.id} className="border-b pb-6 last:border-0 last:pb-0">
                                     <div className="flex justify-between items-start mb-2">
                                         <div>
                                             <p className="font-semibold">{review.author.name}</p>
                                             <p className="text-xs text-muted-foreground">
                                                 {new Date(review.createdAt).toLocaleDateString()}
                                             </p>
                                         </div>
                                         <div className="flex items-center gap-1 bg-yellow-50 text-yellow-700 px-2 py-1 rounded-lg text-sm font-bold">
                                             <span>★</span> {review.rating}
                                         </div>
                                     </div>
                                     <div className="flex gap-4 text-xs text-muted-foreground mb-3">
                                         <span className="flex items-center gap-1">Servicio: <b className="text-foreground">{review.ratingService}</b></span>
                                         <span className="flex items-center gap-1">Precio: <b className="text-foreground">{review.ratingPrice}</b></span>
                                         <span className="flex items-center gap-1">Calidad: <b className="text-foreground">{review.ratingQuality}</b></span>
                                     </div>
                                     {review.comentario && (
                                         <p className="text-sm text-muted-foreground bg-muted/20 p-3 rounded-lg">
                                             &quot;{review.comentario}&quot;
                                         </p>
                                     )}
                                 </div>
                             ))
                         ) : (
                             <div className="text-center text-muted-foreground py-8 bg-secondary/5 rounded-2xl border border-dashed">
                                 <p>Aún no hay reseñas. ¡Sé el primero en opinar!</p>
                             </div>
                         )}
                     </div>
                 </div>
             ) : (
                 <div className="border-t pt-8 mt-8 text-center py-12 bg-muted/10 rounded-3xl">
                     <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-muted mb-4">
                         <span className="text-2xl">🔒</span>
                     </div>
                     <h3 className="font-semibold text-lg">Reseñas Privadas</h3>
                     <p className="text-muted-foreground mt-2">
                         El profesional ha decidido mantener sus calificaciones en privado.
                     </p>
                 </div>
             )}

             {oficio.showOwnerName && (
                <div className="mt-8 pt-8 border-t border-border/40">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-muted/20 p-6 rounded-2xl border border-border/50">
                        <div className="flex items-center gap-4">
                            <div className="h-14 w-14 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground shrink-0 shadow-sm border border-border/20">
                                <User className="h-7 w-7" />
                            </div>
                            <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">Perfil Gestionado Por</p>
                                <p className="font-bold text-xl text-foreground">{user.name}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground bg-background px-4 py-2 rounded-full border shadow-sm">
                            <Calendar className="h-4 w-4 text-primary" />
                            <span>Miembro desde {new Date(user.createdAt).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}</span>
                        </div>
                    </div>
                </div>
             )}
    </>
  );
}
