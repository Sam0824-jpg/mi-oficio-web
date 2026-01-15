"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useSession, getSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { User, Phone, MapPin, Briefcase, Facebook, Instagram, Calendar, ArrowLeft, Image as ImageIcon, MessageCircle, Clock, CreditCard, Trash2, ShoppingBag, Check } from "lucide-react";
import { signOut } from "next-auth/react";
import Link from "next/link";
import { optimizeImage } from "@/lib/utils";
import { SubscribeButton } from "@/components/SubscribeButton";
import { VerifiedBadge } from "@/components/ui/verified-badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PublicFeed } from "@/components/PublicFeed";
import dynamic from 'next/dynamic';

const BusinessMap = dynamic(() => import('@/components/BusinessMap').then(mod => mod.BusinessMap), {
  ssr: false,
  loading: () => <div className="h-64 w-full bg-secondary/20 animate-pulse rounded-lg" />
});

interface UserProfile {
  id: number;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

interface OficioProfile {
  id: number;
  titulo: string;
  logo: string | null;
  descripcion: string;
  telefono: string;
  direccionText: string | null;
  googleMapsUrl: string | null;
  showOwnerName?: boolean; // NEW FIELD
  schedule: string | null;
  facebook: string | null;
  instagram: string | null;
  whatsapp: string | null;
  _count: { followers: number };
  categories: { name: string; slug: string }[];
  fotos: { id: number; url: string }[];
  avgRating: number;
  paymentMethods: string[];
  latitud: number | null;
  longitud: number | null;
  servicioDomicilio: boolean;
  reviewsVisible: boolean;
  verified: boolean; // Added verified field
  showCatalog?: boolean;
  catalog?: { id: number; name: string; }[];
  reviews: {
    id: number;
    rating: number;
    ratingService: number;
    ratingPrice: number;
    ratingQuality: number;
    comentario: string | null;
    createdAt: string;
    author: { name: string };
  }[];
}

export default function PublicProfilePage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: session, status } = useSession();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [oficio, setOficio] = useState<OficioProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [canReceiveReviews, setCanReceiveReviews] = useState(false);
  const [enableServiceRequest, setEnableServiceRequest] = useState(false);

  // Calculate Open/Closed Status
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
      if (oficio?.schedule) {
          try {
              const schedule = JSON.parse(oficio.schedule);
              const now = new Date();
              const mxTime = new Date(now.toLocaleString("en-US", { timeZone: "America/Mexico_City" }));
              const dayMap = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
              const currentDay = dayMap[mxTime.getDay()];
              const todaySchedule = schedule[currentDay];

              if (todaySchedule && todaySchedule.active && todaySchedule.open && todaySchedule.close) {
                  const [openHour, openMin] = todaySchedule.open.split(':').map(Number);
                  const [closeHour, closeMin] = todaySchedule.close.split(':').map(Number);
                  
                  const currentHour = mxTime.getHours();
                  const currentMin = mxTime.getMinutes();
                  
                  const timeInMinutes = currentHour * 60 + currentMin;
                  const openInMinutes = openHour * 60 + openMin;
                  const closeInMinutes = closeHour * 60 + closeMin;
                  
                  setIsOpen(timeInMinutes >= openInMinutes && timeInMinutes < closeInMinutes);
              } else {
                  setIsOpen(false);
              }
          } catch (e) {
              setIsOpen(false);
          }
      }
  }, [oficio]);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const oficioId = searchParams.get('oficioId');
        const url = oficioId 
            ? `/api/users/${params.id}?oficioId=${oficioId}` 
            : `/api/users/${params.id}`;
        
        const res = await fetch(url);
        
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          setOficio(data.oficio);
          setCanReceiveReviews(data.canReceiveReviews || false); // Get from API
          setEnableServiceRequest(data.enableServiceRequest || false);
        } else {
          setError('Usuario no encontrado.');
        }
      } catch (err) {
        console.error(err);
        setError('Error de conexión.');
      } finally {
        setLoading(false);
      }
    };

    if (params.id) {
      fetchProfile();
    }
  }, [params.id, searchParams]);

  if (loading) {
    return (
      <div className="container mx-auto p-8 max-w-4xl flex justify-center items-center min-h-[50vh]">
        <div className="animate-pulse text-muted-foreground">Cargando perfil público...</div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="container mx-auto p-8 max-w-4xl text-center">
        <p className="text-destructive mb-4">{error || 'Perfil no disponible'}</p>
        <Button asChild>
            <Link href="/">Volver al Inicio</Link>
        </Button>
      </div>
    );
  }



  return (
    <div className="container mx-auto p-4 md:p-8 max-w-4xl space-y-8 pb-24">
      <div className="flex justify-between items-center mb-6">
        <Button variant="ghost" size="sm" asChild>
            <Link href="/" className="flex items-center gap-2">
                <ArrowLeft className="h-4 w-4" /> Volver
            </Link>
        </Button>

        {/* BOTÓN DE MENSAJE */}
        {user && user.role === 'OWNER' && session?.user && (session.user as any).id !== user.id && (
            <div className="flex items-center gap-2">
                <Button 
                    onClick={async () => {
                        try {
                            const res = await fetch("/api/conversations", {
                                method: "POST",
                                headers: {
                                    "Content-Type": "application/json",
                                },
                                body: JSON.stringify({ 
                                    targetUserId: user.id,
                                    oficioId: oficio?.id 
                                })
                            });
                            
                            if (res.ok) {
                                router.push("/messages");
                            } else if (res.status === 401) {
                                router.push("/login");
                            } else {
                                console.error("Error creating conversation");
                            }
                        } catch (error) {
                            console.error("Error starting chat", error);
                        }
                    }}
                    className="rounded-full gap-2 shadow-md"
                    size="sm"
                >
                    <MessageCircle className="h-4 w-4" /> Enviar Mensaje
                </Button>
            </div>
        )}
      </div>

      {!oficio && user.role === 'OWNER' ? (
        <Card className="rounded-3xl border-dashed">
          <CardContent className="p-12 text-center text-muted-foreground">
            <Briefcase className="h-12 w-12 mx-auto mb-4 opacity-20" />
            <p>Este profesional aún no ha completado la información de su negocio.</p>
          </CardContent>
        </Card>
      ) : null}

      {/* INFORMACIÓN DEL OFICIO (CONTENIDO) */}
      {user.role === 'OWNER' && oficio && (
        <Card className="rounded-3xl border-muted/60 shadow-lg overflow-hidden">
          <CardHeader className="pb-6 relative">
             {/* Status Badge (Absolute Top Right) */}
             {oficio.schedule && (
                 <div className={`absolute top-4 right-4 px-3 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase shadow-sm border ${isOpen ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20'}`}>
                     {isOpen ? 'ABIERTO' : 'CERRADO'}
                 </div>
             )}
             {/* Header Unificado */}
             {/* Header Unificado Refactorizado */}
             <div className="flex flex-col gap-6 w-full mt-4">
                
                {/* 1. Identidad: Logo y Nombre */}
                <div className="flex items-center gap-4 w-full">
                    {/* Logo / Icono */}
                    <div className="relative shrink-0">
                        <div className="h-20 w-20 md:h-24 md:w-24 bg-primary/10 rounded-full flex items-center justify-center text-primary overflow-hidden border-4 border-background shadow-sm">
                            {oficio.logo ? (
                                <img src={optimizeImage(oficio.logo, 200)} alt={oficio.titulo} className="h-full w-full object-cover" />
                            ) : (
                                <Briefcase className="h-8 w-8 md:h-10 md:w-10" />
                            )}
                        </div>
                    </div>

                    {/* Nombre y Categoría */}
                    <div className="flex flex-col text-left">
                        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-primary leading-tight line-clamp-2 flex items-center gap-2">
                            {oficio.titulo}
                            {oficio.verified && <VerifiedBadge className="h-6 w-6 text-blue-500 shrink-0" />}
                        </h1>
                        <p className="text-sm md:text-base text-muted-foreground mt-0.5 line-clamp-1">
                            {oficio.categories.map(c => c.name).join(', ')}
                        </p>
                    </div>
                </div>

                {/* 2. Acciones: Ratings y Botón (Alineados a la izquierda) */}
                <div className="flex flex-col gap-4 w-full items-start">
                    
                    {/* Ratings y Seguidores - Only show ratings if plan supports reviews */}
                    {canReceiveReviews && (oficio.reviewsVisible || (session?.user?.id && String(session.user.id) === String(user.id))) && (
                        <div className="flex items-center gap-3 ml-1">
                            <div className="flex items-center gap-1 text-yellow-500 font-bold bg-yellow-50 px-2 py-0.5 rounded-md text-sm border border-yellow-100">
                                <span>★</span>
                                <span>{oficio.avgRating ? oficio.avgRating.toFixed(1) : "Nuevo"}</span>
                            </div>
                            <span className="text-muted-foreground text-xs md:text-sm">
                                ({oficio.reviews && oficio.reviews.length > 0 ? `${oficio.reviews.length} reseñas` : "Sin calificaciones"})
                            </span>
                            
                            <div className="h-3 w-px bg-border"></div>
                            <span className="text-muted-foreground text-xs md:text-sm font-medium">
                                {oficio._count?.followers || 0} seguidores
                            </span>


                        </div>
                    )}
                    
                    {/* Botón de Seguir y Solicitar Servicio */}
                    <div className="flex flex-col gap-4 w-full mt-2">
                        <div className="w-full flex justify-start">
                             <SubscribeButton oficioId={oficio.id} variant="full" className="w-fit min-w-[140px]" />
                        </div>
                        
                        {/* Botón Solicitar Servicio - Solo Planes Profesional Básico/Premium */}
                        {enableServiceRequest && (
                             <Button 
                                className="w-full rounded-full h-10 text-sm font-semibold shadow-sm transition-all hover:scale-[1.01] bg-primary text-primary-foreground hover:bg-primary/90"
                                onClick={async () => {
                                    if (!session?.user) {
                                        router.push('/login');
                                        return;
                                    }
                                    
                                    // Start Chat / Service Request
                                    try {
                                        const res = await fetch("/api/conversations", {
                                            method: "POST",
                                            headers: { "Content-Type": "application/json" },
                                            body: JSON.stringify({ 
                                                targetUserId: user.id,
                                                oficioId: oficio?.id 
                                            })
                                        });
                                        
                                        if (res.ok) {
                                            router.push("/messages");
                                        }
                                    } catch (error) {
                                        console.error("Error starting chat", error);
                                    }
                                }}
                             >
                                 Solicitar Servicio
                             </Button>
                        )}
                    </div>
                </div>
             </div>
          </CardHeader>
          <CardContent className="space-y-8">
            
      <Tabs defaultValue="info" className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6 bg-muted/50 p-1 rounded-xl">
          <TabsTrigger value="info" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
            Información
          </TabsTrigger>
          <TabsTrigger value="anuncios" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
            Anuncios
          </TabsTrigger>
          <TabsTrigger value="gallery" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
            Galería
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: INFORMACIÓN (Antes Publicaciones) - Main Info */}
        <TabsContent value="info" className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
             {/* Sobre Nosotros */}
             <div className="space-y-2">
               <h3 className="font-semibold text-lg">Sobre Nosotros</h3>
               <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                 {oficio.descripcion}
               </p>
             </div>

             {/* Servicios / Productos */}
             {oficio.catalog && oficio.catalog.length > 0 && oficio.showCatalog && (
                <div className="space-y-3">
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                        <ShoppingBag className="h-5 w-5 text-primary" /> Servicios / Productos
                    </h3>
                    <div className="p-4 bg-muted/30 rounded-2xl flex flex-wrap gap-2">
                        {oficio.catalog.map(item => (
                            <span key={item.id} className="bg-primary/10 text-primary px-3 py-1 rounded-full text-sm font-medium border border-primary/20">
                                {item.name}
                            </span>
                        ))}
                    </div>
                </div>
             )}

             {/* Horarios */}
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

             {/* Contacto, Redes y Ubicación */}
             <div className="flex flex-col gap-6">
               
               {/* Contacto / Redes Sociales */}
               <div className="space-y-3">
                 <h3 className="font-semibold text-lg flex items-center gap-2">
                     <Phone className="h-5 w-5 text-primary" /> Contacto / Redes Sociales
                 </h3>
                 <div className="p-4 bg-muted/30 rounded-2xl border border-border/50 space-y-4">
                     {/* Teléfono */}
                     <div>
                        <p className="text-sm text-muted-foreground mb-3">Teléfono</p>
                        <Link href={`tel:${oficio.telefono.replace(/[^0-9]/g, '')}`} className="group flex items-center justify-center gap-2 px-6 py-2.5 rounded-full border border-primary/20 bg-background hover:bg-primary/5 hover:border-primary/50 text-foreground transition-all duration-300 shadow-sm w-full sm:w-auto sm:inline-flex">
                            <Phone className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                            <span className="text-sm font-medium">{oficio.telefono}</span>
                        </Link>
                        <p className="text-xs text-muted-foreground mt-2 ml-1">Llama para cotizar o agendar cita</p>
                     </div>

                     {/* Redes Sociales Carrusel */}
                     {(oficio.facebook || oficio.instagram || oficio.whatsapp) && (
                        <div className="pt-2 border-t border-border/40">
                            <p className="text-sm text-muted-foreground mb-3">Redes Sociales</p>
                            <div className="-mx-2 overflow-x-auto [&::-webkit-scrollbar]:hidden no-scrollbar pb-1 flex items-center">
                                <div className="flex gap-3 min-w-max px-2">
                                    {oficio.facebook && (
                                    <Link href={oficio.facebook} target="_blank" className="group flex items-center gap-2 px-5 py-2.5 rounded-full border border-blue-200 text-blue-600 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 transition-all duration-300">
                                        <Facebook className="h-4 w-4" />
                                        <span className="text-sm font-medium">Facebook</span>
                                    </Link>
                                    )}
                                    
                                    {oficio.instagram && (
                                    <Link href={oficio.instagram} target="_blank" className="group flex items-center gap-2 px-5 py-2.5 rounded-full border border-pink-200 text-pink-600 hover:bg-pink-50 hover:text-pink-700 hover:border-pink-300 transition-all duration-300">
                                        <Instagram className="h-4 w-4" />
                                        <span className="text-sm font-medium">Instagram</span>
                                    </Link>
                                    )}
                                    
                                    {oficio.whatsapp && (
                                        <Link 
                                            href={oficio.whatsapp.startsWith('http') ? oficio.whatsapp : `https://wa.me/${oficio.whatsapp.replace(/[^0-9]/g, '')}`} 
                                            target="_blank" 
                                            className="group flex items-center gap-2 px-5 py-2.5 rounded-full border border-green-200 text-green-600 hover:bg-green-50 hover:text-green-700 hover:border-green-300 transition-all duration-300"
                                        >
                                            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" xmlns="http://www.w3.org/2000/svg"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                                            <span className="text-sm font-medium">WhatsApp</span>
                                        </Link>
                                    )}
                                </div>
                            </div>
                        </div>
                     )}
                 </div>
               </div>

               {/* Ubicación (Solo si existe) */}
               {(oficio.direccionText || oficio.googleMapsUrl || (oficio.latitud && oficio.longitud)) && (
                   <div className="space-y-3">
                     <h3 className="font-semibold text-lg flex items-center gap-2">
                         <MapPin className="h-5 w-5 text-primary" /> Ubicación
                     </h3>
                     <div className="p-4 bg-muted/30 rounded-2xl border border-border/50 space-y-3">
                         {oficio.direccionText && (
                            <p className="font-medium text-foreground">{oficio.direccionText}</p>
                         )}
                         
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                             {/* 1. Ver en Mapa (FyNe) */}
                             {oficio.latitud && oficio.longitud && (
                                 <Dialog>
                                     <DialogTrigger asChild>
                                         <Button variant="outline" className="w-full justify-center gap-2 h-auto py-2.5 rounded-full">
                                             <MapPin className="h-4 w-4 text-primary" />
                                             Ver en el mapa
                                         </Button>
                                     </DialogTrigger>
                                     <DialogContent className="max-w-4xl p-0 overflow-hidden h-[80vh] md:h-[600px]">
                                         <BusinessMap 
                                             businesses={[{
                                                 id: oficio.id,
                                                 ownerId: user.id, // Assuming user.id relates to owner logic or just passing available id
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

                             {/* 2. Ver en Google Maps */}
                             {oficio.googleMapsUrl && (
                                 <a 
                                     href={oficio.googleMapsUrl} 
                                     target="_blank" 
                                     rel="noopener noreferrer" 
                                     className="flex items-center justify-center gap-2 w-full bg-background border border-input shadow-sm hover:shadow hover:bg-accent text-sm font-medium py-2.5 px-4 rounded-full transition-all duration-300 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
                                 >
                                     <MapPin className="h-4 w-4 text-red-500" /> Ver en Google Maps
                                 </a>
                             )}
                         </div>
                     </div>
                   </div>
               )}

               {/* Modo de Servicio (Separado) */}
               <div className="space-y-3">
                 <h3 className="font-semibold text-lg flex items-center gap-2">
                     <Briefcase className="h-5 w-5 text-primary" /> Modo de Servicio
                 </h3>
                 <div className="flex items-center gap-3 p-4 bg-muted/30 rounded-2xl border border-border/50">
                     {oficio.servicioDomicilio ? (
                         <>
                            <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center text-green-600 shrink-0">
                                <Check className="h-5 w-5" />
                            </div>
                            <div>
                                <p className="font-medium text-foreground">Servicio a Domicilio Disponible</p>

                            </div>
                         </>
                     ) : (
                         <>
                            <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 shrink-0">
                                <MapPin className="h-5 w-5" />
                            </div>
                            <div>
                                <p className="font-medium text-foreground">Solo en Local / Ubicación Física</p>
                                <p className="text-sm text-muted-foreground">Debes acudir a la ubicación del profesional.</p>
                            </div>
                         </>
                     )}
                 </div>
               </div>
               {/* Métodos de Pago */}
               {oficio.paymentMethods && oficio.paymentMethods.length > 0 && (
                 <div className="space-y-3">
                     <h3 className="font-semibold text-lg flex items-center gap-2">
                         <CreditCard className="h-5 w-5 text-primary" /> Métodos de Pago
                     </h3>
                     <div className="flex flex-wrap gap-2">
                         {oficio.paymentMethods.map(method => (
                             <span key={method} className="bg-green-50 text-green-700 px-3 py-1.5 rounded-full text-sm border border-green-200 font-medium flex items-center gap-1">
                                 <Check className="h-3 w-3" /> {method}
                             </span>
                         ))}
                     </div>
                 </div>
               )}
             </div>
             {/* Calificaciones - Only show if plan supports reviews */}
             {canReceiveReviews && (oficio.reviewsVisible || (session?.user?.id && String(session.user.id) === String(user.id))) ? (
                 <div className="border-t pt-8 mt-8">
                     <h3 className="font-semibold text-xl mb-6">
                         Calificaciones y Reseñas
                     </h3>
                     
                     {user.role === 'OWNER' && (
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

             {/* Identidad del Propietario */}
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
        </TabsContent>

        {/* TAB 2: ANUNCIOS (Antes Información) - Job Ads / Posts */}
        <TabsContent value="anuncios" className="min-h-[300px] animate-in fade-in slide-in-from-bottom-2 duration-300">
             <div className="mb-4">
                <h3 className="font-semibold text-lg mb-2">Novedades y Empleos</h3>
                <p className="text-sm text-muted-foreground mb-4">Mantente al día con las últimas publicaciones y vacantes de este profesional.</p>
             </div>
             <PublicFeed oficioId={oficio.id} oficioName={oficio.titulo} oficioLogo={oficio.logo} />
        </TabsContent>

        {/* TAB 3: GALERÍA (Antes Más) - Photos */}
        <TabsContent value="gallery" className="min-h-[300px] animate-in fade-in slide-in-from-bottom-2 duration-300">
            {oficio.fotos && oficio.fotos.length > 0 ? (
                <Tabs defaultValue="WORK" className="w-full">
                     <TabsList className="grid w-full grid-cols-3 mb-6 bg-muted/50 p-1 rounded-xl">
                        <TabsTrigger value="WORK" className="rounded-lg">Trabajos</TabsTrigger>
                        <TabsTrigger value="MENU" className="rounded-lg">Información</TabsTrigger>
                        <TabsTrigger value="CERTIFICATION" className="rounded-lg">Certificaciones</TabsTrigger>
                    </TabsList>

                    {["WORK", "MENU", "CERTIFICATION"].map((category) => {
                        const photos = oficio.fotos.filter((f: any) => (f.category || 'WORK') === category);
                        return (
                            <TabsContent key={category} value={category} className="mt-0">
                                {photos.length > 0 ? (
                                    <div className="space-y-4">
                                        <h3 className="font-semibold text-lg flex items-center gap-2 mb-4">
                                            <ImageIcon className="h-5 w-5 text-primary" /> {category === 'WORK' ? 'Trabajos Realizados' : category === 'MENU' ? 'Información' : 'Certificaciones y Diplomas'}
                                        </h3>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                            {photos.map((foto: any) => (
                                                <Dialog key={foto.id}>
                                                    <DialogTrigger asChild>
                                                        <div className="group relative aspect-[4/5] rounded-xl overflow-hidden border bg-muted shadow-sm hover:shadow-md transition-all cursor-pointer">
                                                            <img src={optimizeImage(foto.url, 500)} alt="Imagen de galería" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                                                            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                                <span className="text-white font-medium text-sm bg-black/50 px-3 py-1 rounded-full">Ver</span>
                                                            </div>
                                                        </div>
                                                    </DialogTrigger>
                                                    <DialogContent className="max-w-4xl max-h-[90vh] p-0 overflow-hidden bg-black/90 border-none">
                                                        <div className="relative w-full h-full flex items-center justify-center p-4">
                                                            <img 
                                                                src={foto.url} 
                                                                alt="Vista completa" 
                                                                className="max-w-full max-h-[85vh] object-contain rounded-md" 
                                                            />
                                                        </div>
                                                    </DialogContent>
                                                </Dialog>
                                            ))}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center py-12 bg-muted/30 rounded-xl border border-dashed">
                                        <ImageIcon className="h-8 w-8 mx-auto mb-3 text-muted-foreground opacity-50" />
                                        <p className="text-muted-foreground">No hay imágenes en esta categoría.</p>
                                    </div>
                                )}
                            </TabsContent>
                        );
                    })}
                </Tabs>
            ) : (
                <div className="text-center py-16 bg-muted/30 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center">
                    <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-4">
                        <ImageIcon className="h-8 w-8 text-muted-foreground opacity-50" />
                    </div>
                    <h3 className="font-medium text-lg">Galería vacía</h3>
                    <p className="text-muted-foreground">Este profesional aún no ha subido fotos de sus trabajos.</p>
                </div>
            )}
        </TabsContent>
      </Tabs>



          </CardContent>
        </Card>
      )}

      {user.role === 'OWNER' && !oficio && (
        <Card className="rounded-3xl border-dashed">
          <CardContent className="p-12 text-center text-muted-foreground">
            <Briefcase className="h-12 w-12 mx-auto mb-4 opacity-20" />
            <p>Este profesional aún no ha completado la información de su negocio.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ReviewForm({ oficioId, onReviewSubmitted }: { oficioId: number, onReviewSubmitted: () => void }) {
    const [loading, setLoading] = useState(false);
    const [ratings, setRatings] = useState({ service: 0, price: 0, quality: 0 });
    const [comment, setComment] = useState("");
    const { data: session } = useSession();
    const router = useRouter();

    const handleSubmit = async () => {
        if (ratings.service === 0 || ratings.price === 0 || ratings.quality === 0) {
            alert("Por favor califica todos los aspectos.");
            return;
        }

        setLoading(true);
        try {
            if (!session) {
                alert("Debes iniciar sesión para calificar.");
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

            if (res.ok) {
                onReviewSubmitted();
            } else {
                alert("Error al enviar la reseña.");
            }
        } catch (error) {
            console.error(error);
            alert("Error de conexión.");
        } finally {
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
                <Button onClick={() => window.location.href = '/login'} variant="outline" className="rounded-full">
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
