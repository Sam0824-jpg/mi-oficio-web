
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { User, Mail, Phone, MapPin, Briefcase, Facebook, Instagram, Calendar, Pencil, Check, X, Trash2, Plus, Image as ImageIcon, CreditCard, Clock, BadgeCheck, Store } from "lucide-react";
import Link from "next/link";
import { VerifiedBadge } from "@/components/ui/verified-badge";
import { cn, optimizeImage } from "@/lib/utils";
import { getSubscriptionFeatures, getUserActivePlan } from "@/lib/permissions";
import { ServiceRequestsList } from "@/components/ServiceRequestsList";
import ImageUpload from "@/components/ImageUpload";
import { EmployerApplications } from "@/components/EmployerApplications";
import { UserApplicationsList } from "@/components/UserApplicationsList";
import { OficioDashboard } from "@/components/OficioDashboard";
import { EmployerJobPosts } from "@/components/EmployerJobPosts"; // Added import
import { MessageCircle } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { ChevronDown, ChevronRight } from "lucide-react";

interface UserProfile {
  id: number;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  subscriptions?: {
    id: number;
    planType: string; // broadened from 'BASIC' | 'PREMIUM' to allow new enum values
    status: 'active' | 'inactive' | 'cancelled' | 'trialing' | 'incomplete' | 'past_due' | 'unpaid';
    startDate: string;
    endDate: string;
    currentPeriodEnd?: string | null;
    cancelAtPeriodEnd?: boolean;
  }[];
}

interface OficioProfile {
  id: number;
  titulo: string;
  descripcion: string;
  logo: string | null;
  telefono: string;
  direccionText: string | null;
  googleMapsUrl: string | null;
  facebook: string | null;
  instagram: string | null;
  whatsapp: string | null;
  categories: { name: string; slug: string }[];
  fotos: { id: number; url: string }[];
  servicioDomicilio: boolean;
  latitud: number | null;
  longitud: number | null;
  paymentMethods: string[];
  reviewsVisible: boolean;
  showContact: boolean;
  showLocation: boolean;
  showSchedule: boolean;
  showSocial: boolean;
  showGallery: boolean;
  showCatalog: boolean;
  catalog?: { id: number; name: string }[];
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
  verified?: boolean;
  priority?: number;
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [oficios, setOficios] = useState<OficioProfile[]>([]);
  const [selectedOficioId, setSelectedOficioId] = useState<number | null>(null);
  
  const oficio = oficios.find(o => o.id === selectedOficioId) || null;
  
  // State defined first
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');


  // Dialog States for Top Carousel buttons
  const [isJobsOpen, setIsJobsOpen] = useState(false);
  const [selectedJobOficioId, setSelectedJobOficioId] = useState<number | null>(null);
  
  const [isRequestsOpen, setIsRequestsOpen] = useState(false);
  const [selectedRequestOficioId, setSelectedRequestOficioId] = useState<number | undefined>(undefined);
  const [isRequestsClientView, setIsRequestsClientView] = useState(false);

  // New State for Employment Applications
  const [isApplicationsOpen, setIsApplicationsOpen] = useState(false);
  const [selectedApplicationOficioId, setSelectedApplicationOficioId] = useState<number | null>(null);

  // Unified Profile Selection Dialog State
  type SelectionType = 'MESSAGES' | 'REQUESTS' | 'AGENDA' | 'JOBS' | 'SOLICITUDES_ROOT' | 'APPLICATIONS' | 'SUBSCRIPTION';
  const [profileSelectionType, setProfileSelectionType] = useState<SelectionType | null>(null);

  const [searchParams, setSearchParams] = useState<any>(null);

  // Add Profile Selection Logic
  const [showProfileTypeDialog, setShowProfileTypeDialog] = useState(false);

  const [isJustSubscribed, setIsJustSubscribed] = useState(false);
  const [optimisticPlan, setOptimisticPlan] = useState<string | null>(null);

  // 1. ROBUST PLAN SELECTION (Matches Backend & Subscription Page)
  const getEffectiveActiveSubscription = () => {
        if (!user || !user.subscriptions || user.subscriptions.length === 0) return null;

        const now = new Date();

        const sorted = [...user.subscriptions].sort((a: any, b: any) => {
             // Plan Priority
             const PRIORITY: Record<string, number> = {
                'MERCADITO_PLUS': 50,
                'PROFESSIONAL_PREMIUM': 40,
                'MERCADITO_PREMIUM': 50,    // Deprecated
                'MERCADITO_BASIC': 10,      // Deprecated
                'PROFESSIONAL_BASIC': 20,
                'MERCADITO_FREE': 10,
                'PROFESSIONAL_FREE': 0,
            };
            const priorityA = PRIORITY[a.planType] || 0;
            const priorityB = PRIORITY[b.planType] || 0;
            if (priorityA !== priorityB) return priorityB - priorityA;

            // FIX C: Solo 'active'/'trialing' no vencidos reciben score.
            // 'incomplete' ya no da preferencia.
            const getStatusScore = (s: any) => {
                const notExpired = !s.currentPeriodEnd || new Date(s.currentPeriodEnd) > now;
                if ((s.status === 'active' || s.status === 'trialing') && notExpired) return 20;
                return 0;
            };
            const scoreA = getStatusScore(a);
            const scoreB = getStatusScore(b);
            if (scoreA !== scoreB) return scoreB - scoreA;

            // Date Priority
            const dateA = new Date(a.createdAt || 0).getTime();
            const dateB = new Date(b.createdAt || 0).getTime();
            return dateB - dateA;
        });

        return sorted[0];
  };

  const selectedSub = getEffectiveActiveSubscription();
  const activePlan = selectedSub ? selectedSub.planType : 'PROFESSIONAL_FREE';
  
  // Use optimistic plan if just returned from checkout, otherwise use selected logic
  const effectivePlan = optimisticPlan || activePlan;
  
  // FIX F: isStatusActive ahora verifica currentPeriodEnd, no solo status
  const now = typeof window !== 'undefined' ? new Date() : new Date();
  const isStatusActive = (
    selectedSub &&
    (selectedSub.status === 'active' || selectedSub.status === 'trialing') &&
    (!selectedSub.currentPeriodEnd || new Date(selectedSub.currentPeriodEnd) > now)
  ) || !!optimisticPlan;
  
  // No incomplete check needed anymore
  const isStatusIncomplete = false;
  
  // Check for ANY Mercadito subscription (even incomplete) to show correct label
  const hasMercaditoSub = user?.subscriptions?.some(s => s.planType.includes('MERCADITO'));
  const isMercaditoUser = !!(effectivePlan && (effectivePlan.includes('MERCADITO') || hasMercaditoSub || (oficios.length > 0 && oficios.every(o => o.categories.some(c => c.slug === 'mi-mercadito')))));

  useEffect(() => {
      // Client-side search params
      const params = new URLSearchParams(window.location.search);
      // If success=true, we treat this session as optimistically active
      if (params.get('success')) {
           setIsJustSubscribed(true);
           if (params.get('planType')) {
               setOptimisticPlan(params.get('planType'));
           }
      }
  }, []);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const isSuccess = params.get('success') === 'true';
        
        // If we just came back from a successful payment, trigger sync in background (fire and forget)
        if (isSuccess) {
            fetch('/api/stripe/sync', { method: 'POST' }).catch(e => console.error("Background sync failed", e));
        }

        // Fetch latest user data immediately (don't wait for sync)
        const res = await fetch('/api/users/me', { cache: 'no-store' });
        if (res.ok) {
            const data = await res.json();
            
            setUser(data.user);
            if (data.oficios && data.oficios.length > 0) {
                setOficios(data.oficios);
                setSelectedOficioId(data.oficios[0].id);
            }
        } else {
                if (res.status === 401) router.push('/login');
        }
      } catch (err) {
        console.error(err);
        setError('Error de conexión.');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile(); // Initial Load

    // 4. Auto-Heal: (Removed Incomplete Check logic as we treat it as active now)

  }, [router]); // FIX G: Eliminadas dependencias de selectedSub?.status y user?.id
                // que generaban loops porque cambian dentro del propio efecto.

  const handleOficioUpdate = (updatedOficio: OficioProfile) => {
    setOficios(prev => prev.map(o => o.id === updatedOficio.id ? updatedOficio : o));
  };

  if (loading) {
    return (
      <div className="container mx-auto p-8 max-w-4xl flex justify-center items-center min-h-[50vh]">
        <div className="animate-pulse text-muted-foreground flex flex-col items-center gap-2">
            {isJustSubscribed ? (
                <>
                    <Briefcase className="h-8 w-8 text-primary animate-bounce" />
                    <span className="text-lg font-medium text-primary">Activando membresía...</span>
                </>
            ) : (
                "Cargando perfil..."
            )}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-8 max-w-4xl text-center">
        <p className="text-destructive mb-4">{error}</p>
        <Button onClick={() => window.location.reload()}>Reintentar</Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 md:p-8 max-w-4xl space-y-8 pb-40">
      <div className="flex flex-col gap-4 w-full">
        <div className="flex items-center gap-4 w-full">
           {/* Title Section */}
           <div className="w-full">
            <div className="flex items-center justify-between gap-4">
                <h1 className="text-3xl font-bold tracking-tight">Mi Perfil</h1>
            </div>
            <p className="text-muted-foreground">Gestiona tu información personal y profesional</p>
           </div>
        </div>

        {/* BUTTONS CAROUSEL */}
        <div className="w-full overflow-hidden">
            <div className="-mx-4 px-4 md:mx-0 md:px-0 overflow-x-auto no-scrollbar pb-2 flex items-center">
                <div className="flex items-center gap-3 w-max">
                
                {/* 1. MENSAJES */}
                <Button 
                    variant="outline" 
                    className="rounded-full gap-2 bg-background shadow-sm hover:shadow-md transition-all"
                    onClick={() => setProfileSelectionType('MESSAGES')}
                >
                    <MessageCircle className="h-4 w-4" /> Mensajes
                </Button>

                {/* 2. SOLICITUDES */}
                {user?.role === 'OWNER' && oficios.length > 0 ? (
                    <Button 
                        variant="outline" 
                        className="rounded-full gap-2 bg-background shadow-sm hover:shadow-md transition-all"
                        onClick={() => setProfileSelectionType('SOLICITUDES_ROOT')}
                    >
                        <Clock className="h-4 w-4" /> Solicitudes
                    </Button>
                ) : (
                    <Button 
                        variant="outline" 
                        className="rounded-full gap-2 bg-background shadow-sm hover:shadow-md transition-all"
                        onClick={() => {
                            setIsRequestsClientView(true);
                            setSelectedRequestOficioId(undefined);
                            setIsRequestsOpen(true);
                        }}
                    >
                        <Clock className="h-4 w-4" /> Solicitudes
                    </Button>
                )}
                
                {/* 3. AGENDA (Owner Only) */}
                {user?.role === 'OWNER' && oficios.length > 0 ? (
                    <Button 
                        variant="outline" 
                        className="rounded-full gap-2 bg-background shadow-sm hover:shadow-md transition-all"
                        onClick={() => setProfileSelectionType('AGENDA')}
                    >
                        <Calendar className="h-4 w-4" /> Agenda
                    </Button>
                ) : (
                    <Button 
                        variant="outline" 
                        className="rounded-full gap-2 bg-background shadow-sm hover:shadow-md transition-all"
                        asChild
                    >
                        <Link href="/agenda">
                            <Calendar className="h-4 w-4" /> Agenda
                        </Link>
                    </Button>
                )}

                {/* 4. MIS EMPLEOS (JOBS) */}
                {user?.role === 'OWNER' && oficios.length > 0 && user && getSubscriptionFeatures(getUserActivePlan(user)).canPostJobs && (
                    <Button 
                        variant="outline" 
                        className="rounded-full gap-2 bg-background shadow-sm hover:shadow-md transition-all"
                        onClick={() => setProfileSelectionType('JOBS')}
                    >
                        <Briefcase className="h-4 w-4" /> Mis Empleos Publicados
                    </Button>
                )}

                {/* 5. POSTULACIONES */}
                <Button variant="outline" className="rounded-full gap-2 bg-background shadow-sm hover:shadow-md transition-all" asChild>
                    <Link href="/mis-postulaciones">
                        <Briefcase className="h-4 w-4" /> Postulaciones
                    </Link>
                </Button>
            </div>
        </div>
      </div>
      </div>

      <div className="flex flex-col gap-8 w-full max-w-4xl mx-auto items-stretch">
        {/* TOP SECTION: Personal Info */}
        <div className="w-full space-y-8">
            {/* INFORMACIÓN PERSONAL */}
      <Card className="rounded-3xl border-muted/60 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" /> Información Personal
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-6 md:grid-cols-2">
          <div className="space-y-1">
            <label className="text-sm font-medium text-muted-foreground">Nombre Completo</label>
            <div className="font-medium text-lg">{user?.name}</div>
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-muted-foreground">Correo Electrónico</label>
            <div className="flex items-center gap-2 font-medium text-lg break-all">
              <Mail className="h-4 w-4 text-muted-foreground shrink-0" /> {user?.email}
            </div>
          </div>
          <div className="flex flex-col gap-2 items-start">
            <label className="text-sm font-medium text-muted-foreground">Tipo de Cuenta</label>
            <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                isMercaditoUser 
                    ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300'
                    : (activePlan !== 'PROFESSIONAL_FREE' || user?.role === 'OWNER' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' : 'bg-secondary text-secondary-foreground')
            }`}>
               {isMercaditoUser 
                ? (activePlan === 'MERCADITO_FREE' ? 'Mi Mercadito (Gratis)' : 'Mi Mercadito')
                : (activePlan !== 'PROFESSIONAL_FREE' 
                    ? 'Profesional / Negocio' 
                    : (user?.role === 'OWNER' ? 'Profesional Gratis' : 'Cliente / Usuario'))}
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-muted-foreground">Miembro desde</label>
            <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/30 px-4 py-2 rounded-full">
                <Calendar className="h-4 w-4" />
                Miembro desde {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '-'}
            </div>
        </div>
        </CardContent>
      </Card>





        </div>

        {/* BOTTOM SECTION: Business Info */}
        <div className="w-full space-y-8">
             {/* Profile Switcher & Add Button */}
      {/* 'Agregar Perfil' Button - Restored Location */}
      {/* 'Agregar Perfil' Button - Restored Location */}
      {/* 'Agregar Perfil' Button - Restored Location */}
      {/* 'Agregar Perfil' Button - Restored Location */}
      {/* STRICT GATE: Only show if subscription is strictly ACTIVE or Optimistically Active */}
      {(user?.role === 'OWNER' || !!optimisticPlan) && !isMercaditoUser && (isStatusActive || !!optimisticPlan) && (
        <div className="flex justify-start items-center gap-4">
            {oficios.length < (getSubscriptionFeatures(effectivePlan).maxProfiles) ? (
                <>
                    <Button 
                        variant="outline" 
                        size="sm" 
                        className="rounded-full gap-2 whitespace-nowrap bg-background shadow-sm hover:shadow-md transition-all"
                        onClick={(e) => {
                            // Check logic for Premium users
                            const plan = getUserActivePlan(user);
                            const hasMercadito = oficios.some(o => o.categories.some(c => c.slug === 'mi-mercadito')); // Simple slug check or use metadata if available
                            
                            if (plan === 'PROFESSIONAL_PREMIUM' && !hasMercadito) {
                                e.preventDefault();
                                setShowProfileTypeDialog(true);
                            } else {
                                // Default behavior (Link)
                                router.push("/profile/complete");
                            }
                        }}
                    >
                        <Plus className="h-4 w-4" /> Agregar Perfil
                    </Button>

                     <Dialog open={showProfileTypeDialog} onOpenChange={setShowProfileTypeDialog}>
                        <DialogContent className="sm:max-w-md rounded-2xl">
                            <DialogHeader className="mb-2">
                                <DialogTitle className="text-xl text-center">Selecciona el tipo de perfil</DialogTitle>
                                <DialogDescription className="text-center">
                                    Como usuario Premium, puedes agregar un perfil de Mercadito incluido en tu plan.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-4 py-4 px-4">
                                <Button 
                                    size="lg" 
                                    variant="outline"
                                    className="w-full justify-start items-center gap-6 h-auto py-6 px-8 rounded-2xl hover:scale-[1.02] transition-transform shadow-sm border-border hover:border-primary/30"
                                    onClick={() => router.push("/profile/complete")}
                                >
                                    <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-full shrink-0">
                                        <Briefcase className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                                    </div>
                                    <div className="flex flex-col items-start leading-snug">
                                        <span className="font-bold text-lg text-foreground">Perfil Profesional</span>
                                        <span className="text-xs font-normal text-muted-foreground text-left max-w-[200px] text-wrap">Para ofrecer tus servicios profesionales</span>
                                    </div>
                                </Button>
                                <Button 
                                    size="lg" 
                                    variant="outline"
                                    className="w-full justify-start items-center gap-6 h-auto py-6 px-8 rounded-2xl border-orange-200 hover:bg-orange-50 hover:text-orange-900 hover:border-orange-300 dark:border-orange-900/30 dark:hover:bg-orange-900/10 dark:hover:text-orange-100 hover:scale-[1.02] transition-all shadow-sm"
                                    onClick={() => router.push("/profile/complete?type=MERCADITO")}
                                >
                                    <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-full shrink-0">
                                        <Store className="h-6 w-6 text-orange-600 dark:text-orange-400" />
                                    </div>
                                    <div className="flex flex-col items-start text-left leading-snug">
                                        <span className="font-bold text-lg">Mi Mercadito</span>
                                        <span className="text-xs font-normal opacity-80 max-w-[200px] text-wrap">Para vender productos y antojos</span>
                                    </div>
                                </Button>
                            </div>
                            <DialogFooter>
                                <Button variant="ghost" onClick={() => setShowProfileTypeDialog(false)} className="rounded-full w-full sm:w-auto hover:bg-secondary/80">Cancelar</Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </>
            ) : (
                <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/30 px-3 py-1.5 rounded-full border border-dashed border-muted-foreground/30">
                     <span className="text-xs font-medium">Límite de perfiles alcanzado ({oficios.length}/{user ? getSubscriptionFeatures(getUserActivePlan(user)).maxProfiles : 1})</span>
                     {/* Optional: Link to upgrade */}
                </div>
            )}
        </div>
      )}

      {/* OFICIOS LIST (ACCORDION) */}
      {user?.role === 'OWNER' && oficios.length > 0 && (
        <div className="w-full space-y-4">
            <Accordion type="single" collapsible className="w-full space-y-4" value={selectedOficioId?.toString()} onValueChange={(val) => {
                if (typeof val === 'string' && val) {
                    setSelectedOficioId(parseInt(val));
                } else {
                    setSelectedOficioId(null);
                }
            }}>
                {oficios.map(oficio => {
                    // Check if THIS specific profile is a Mercadito profile
                    const isProfileMercadito = oficio.categories.some(c => c.slug.includes('mi-mercadito') || c.slug.includes('ventas') || c.slug.includes('mercadito'));
                    
                    // Determine Max Products for this specific profile
                    // Rule: Professional Premium gets 999 global, but capped at 20 for Mercadito profiles
                    let profileMaxProducts = user ? getSubscriptionFeatures(getUserActivePlan(user)).maxProducts : 0;
                    const userPlan = user ? getUserActivePlan(user) : 'PROFESSIONAL_FREE';
                    
                    if (userPlan === 'PROFESSIONAL_PREMIUM' && isProfileMercadito) {
                         profileMaxProducts = 20; // 20 Limit for Mercadito Profile under Pro Premium
                    }

                    return (
                    <AccordionItem key={oficio.id} value={oficio.id.toString()} className="border rounded-2xl overflow-hidden bg-card">
                        <AccordionTrigger className="px-6 py-4 hover:no-underline hover:bg-muted/50">
                            <div className="flex items-center gap-3 w-full">
                                <span className="bg-black text-white px-3 py-1.5 rounded-full flex items-center gap-2 shadow-sm w-fit">
                                    {oficio.logo ? (
                                        <img src={oficio.logo} className="w-6 h-6 rounded-full object-cover border border-white/20" alt="" />
                                    ) : (
                                        <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                                            <Briefcase className="w-3 h-3 text-white" />
                                        </span>
                                    )}
                                    <span className="font-medium text-sm">{oficio.titulo}</span>
                                </span>

                                {/* Verification Status UI - Only Badge if verified */}
                                <div onClick={(e) => e.stopPropagation()} className="flex items-center">
                                    {oficio.verified && (
                                        <div title="Perfil Verificado">
                                            <VerifiedBadge className="w-4 h-4 text-blue-500" />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-6 pb-6 pt-2">
                            <div className="max-h-[70vh] overflow-y-auto overscroll-contain pr-2" style={{ scrollbarWidth: 'thin' }}>
                                <OficioDashboard 
                                    oficio={oficio} 
                                    onUpdate={handleOficioUpdate} 
                                    onDelete={(id) => {
                                        setOficios(prev => prev.filter(o => o.id !== id));
                                    }}
                                    maxProducts={profileMaxProducts}
                                    canReceiveReviews={user ? getSubscriptionFeatures(getUserActivePlan(user)).canReceiveReviews : false}
                                    canHaveGallery={user ? getSubscriptionFeatures(getUserActivePlan(user)).canHaveGallery : false}
                                    canVerifyProfile={user ? getSubscriptionFeatures(getUserActivePlan(user)).canVerifyProfile : false}
                                    galleryLimit={user ? getSubscriptionFeatures(getUserActivePlan(user)).galleryLimit : 0}
                                    otherVerifiedProfiles={oficios.filter(o => o.verified && o.id !== oficio.id).map(o => ({ id: o.id, titulo: o.titulo }))}
                                    isMercadito={isProfileMercadito}
                                />
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                    );
                })}
            </Accordion>
        </div>
      )}

      {/* INCOMPLETE SUBSCRIPTION (PAYMENT PENDING) CARD */}
      {selectedSub && selectedSub.status === 'incomplete' && !isStatusActive && (
          <Card className="rounded-3xl border-red-200 bg-red-50 dark:bg-red-900/10 dark:border-red-900/30 mb-8">
            <CardContent className="p-6 flex flex-col items-center text-center gap-4">
              <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-full text-red-600 dark:text-red-500">
                <CreditCard className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-red-700 dark:text-red-400">
                    Pago de Suscripción Pendiente
                </h3>
                <p className="text-sm text-muted-foreground max-w-md mx-auto mt-1">
                      Tu suscripción al plan <strong>{selectedSub.planType.split('_')[0]} {selectedSub.planType.split('_')[1]}</strong> está incompleta.
                      <br/>Realiza el pago para activar tu cuenta y beneficios.
                </p>
              </div>
              <Button className="rounded-full bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-500/20 px-8" asChild>
                  <Link href={`/checkout?priceId=${
                      selectedSub.planType === 'PROFESSIONAL_BASIC' ? process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_BASIC :
                      selectedSub.planType === 'PROFESSIONAL_PREMIUM' ? process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_PREMIUM :
                      selectedSub.planType === 'MERCADITO_PLUS' ? process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_PLUS : ''
                  }&planType=${selectedSub.planType}`}>
                      Completar Pago
                  </Link>
              </Button>
            </CardContent>
          </Card>
      )}

      {/* INCOMPLETE PROFILE CARD */}
      {/* Show if:
          1. Role is OWNER (Explicit Professional) OR Optimistic Plan is present
          2. OR is Mercadito User (Any Mercadito plan)
          3. OR has a PAID Professional plan (Basic/Premium) even if role update lagged
          AND has no profiles yet
      */}
      {((user?.role === 'OWNER' || !!optimisticPlan || isMercaditoUser || activePlan.includes('BASIC') || activePlan.includes('PREMIUM')) && oficios.length === 0 && (isStatusActive || !!optimisticPlan)) && (
        <Card className="rounded-3xl border-yellow-200 bg-yellow-50 dark:bg-yellow-900/10 dark:border-yellow-900/30">
          <CardContent className="p-6 flex flex-col items-center text-center gap-4">
            <div className="p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-full text-yellow-700 dark:text-yellow-500">
              {isMercaditoUser ? <Store className="h-6 w-6" /> : <Briefcase className="h-6 w-6" />}
            </div>
            <div>
              <h3 className="font-bold text-lg">
                  {isMercaditoUser ? "¡Tu Mercadito está Activo!" : "¡Membresía Activa! - Completa tu Perfil"}
              </h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto mt-1">
                    {isMercaditoUser 
                    ? "Tu pago fue exitoso. Ahora configura tu tienda para empezar a vender."
                    : "Tu pago se procesó correctamente. Ahora registra los datos de tu servicio para aparecer en búsquedas."
                }
              </p>
            </div>
            <Button className="rounded-full" asChild>
                <Link href="/profile/complete">
                    {isMercaditoUser ? "Completar Perfil de Mercadito" : "Completar Perfil de Negocio"}
                </Link>
            </Button>
          </CardContent>
        </Card>
      )}


      {/* SECCIÓN DE USUARIO (CLIENTE) */}



        </div>
      </div>
      {/* GRID END */}

      {/* DELETE ACCOUNT BUTTON (Restored to Bottom) */}
      <div className="mt-12 pt-8 border-t border-border/40 flex justify-center pb-8">
        <Dialog>
            <DialogTrigger asChild>
                <Button 
                    variant="outline" 
                    className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-300 transition-all duration-300"
                >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Eliminar mi cuenta
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle className="text-red-600 flex items-center gap-2">
                        <Trash2 className="h-5 w-5" /> Eliminar Cuenta
                    </DialogTitle>
                    <DialogDescription>
                        ¿Estás seguro de que quieres eliminar tu cuenta permanentemente? 
                        <br/><br/>
                        <span className="font-semibold text-foreground">Esta acción no se puede deshacer.</span> Se eliminarán todos tus datos, incluyendo:
                        <br/> - Tu perfil y datos personales
                        <br/> - Tus servicios y publicaciones
                        <br/> - Tus mensajes y conversaciones
                        <br/> - Tus reseñas y calificaciones
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter className="flex flex-col sm:flex-row gap-2 sm:space-x-2">
                    <DialogClose asChild>
                        <Button variant="outline" className="rounded-full border-gray-200 hover:bg-gray-100 hover:text-gray-900">Cancelar</Button>
                    </DialogClose>
                    <Button 
                        variant="destructive" 
                        className="rounded-full font-bold bg-red-500 hover:bg-red-600 text-white shadow-sm transition-all"
                        onClick={async () => {
                            try {
                                const res = await fetch('/api/users/me', { method: 'DELETE' });
                                if (res.ok) {
                                    localStorage.removeItem('token');
                                    localStorage.removeItem('role');
                                    localStorage.removeItem('userId');
                                    await signOut({ callbackUrl: '/' });
                                } else {
                                    alert("Error al eliminar la cuenta.");
                                }
                            } catch (e) {
                                console.error(e);
                                alert("Error de conexión.");
                            }
                        }}
                    >
                        Sí, eliminar mi cuenta
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
      </div>

      {/* DIALOGS FOR CAROUSEL ACTIONS */}
      
      {/* 1. EMPLOYER JOB POSTS DIALOG */}
      <Dialog open={isJobsOpen} onOpenChange={setIsJobsOpen}>
          <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
              <DialogHeader>
                  <DialogTitle>Mis Empleos Publicados</DialogTitle>
              </DialogHeader>
              <div className="flex-1 overflow-y-auto pr-2">
                  {/* If no id selected (shouldn't happen for owners), render nothing or fallback */}
                  {selectedJobOficioId && <EmployerJobPosts oficioId={selectedJobOficioId} />}
              </div>
          </DialogContent>
      </Dialog>

      {/* 2. REQUESTS DIALOG */}
      <Dialog open={isRequestsOpen} onOpenChange={setIsRequestsOpen}>
          <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
              <div className="flex-1 overflow-y-auto pr-2">
                   <ServiceRequestsList 
                      role={isRequestsClientView ? 'USER' : (user?.role as 'OWNER' | 'USER') || 'USER'} 
                      oficioId={selectedRequestOficioId} 
                    />
              </div>
          </DialogContent>
      </Dialog>

      {/* 3. APPLICATIONS DIALOG (New) */}
      <Dialog open={isApplicationsOpen} onOpenChange={setIsApplicationsOpen}>
          <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
              <DialogHeader>
                  <DialogTitle>Solicitudes de Empleo Recibidas</DialogTitle>
              </DialogHeader>
              <div className="flex-1 overflow-y-auto pr-2">
                  {selectedApplicationOficioId && <EmployerApplications oficioId={selectedApplicationOficioId} />}
              </div>
          </DialogContent>
      </Dialog>

      <Dialog open={!!profileSelectionType && profileSelectionType !== 'SUBSCRIPTION'} onOpenChange={(open) => !open && setProfileSelectionType(null)}>
        <DialogContent className="max-w-sm">
            <DialogHeader>
                <DialogTitle>
                    {profileSelectionType === 'SOLICITUDES_ROOT' ? "Elige las solicitudes" : "Elige un perfil"}
                </DialogTitle>
                <DialogDescription>
                    {profileSelectionType === 'SOLICITUDES_ROOT' ? "Selecciona que solicitudes quieres ver" : "Selecciona con qué perfil deseas continuar"}
                </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-2 mt-2">
                
                {/* SOLICITUDES ROOT SELECTION */}
                {profileSelectionType === 'SOLICITUDES_ROOT' && (
                    <>
                        {user && getSubscriptionFeatures(getUserActivePlan(user)).canUseAgenda && (
                            <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" onClick={() => setProfileSelectionType('REQUESTS')}>
                                 <Clock className="h-5 w-5 text-muted-foreground" />
                                 <span className="flex-1 text-left">De Servicios</span>
                                 <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">Clientes</span>
                            </Button>
                        )}
                        {/* Always show "Mis Solicitudes" (Sent) option if restricted or generally for owners who also act as clients */}
                        {user && !getSubscriptionFeatures(getUserActivePlan(user)).canUseAgenda && (
                            <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" onClick={() => {
                                setIsRequestsClientView(true);
                                setSelectedRequestOficioId(undefined); // undefined = Client view
                                setIsRequestsOpen(true);
                                setProfileSelectionType(null);
                            }}>
                                 <User className="h-5 w-5 text-muted-foreground" />
                                 <span className="flex-1 text-left">Mis Solicitudes Enviadas</span>
                            </Button>
                        )}
                        {user && getSubscriptionFeatures(getUserActivePlan(user)).canPostJobs && (
                            <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" onClick={() => setProfileSelectionType('APPLICATIONS')}>
                                <Briefcase className="h-5 w-5 text-muted-foreground" />
                                <span className="flex-1 text-left">De Empleo</span>
                                <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">Postulantes</span>
                            </Button>
                        )}
                    </>
                )}

                {/* APPLICATIONS OPTIONS */}
                {profileSelectionType === 'APPLICATIONS' && (
                    oficios.map(oficio => (
                        <Button key={oficio.id} variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" onClick={() => {
                            setSelectedApplicationOficioId(oficio.id);
                            setIsApplicationsOpen(true);
                            setProfileSelectionType(null);
                        }}>
                               <Briefcase className="h-5 w-5 text-muted-foreground" />
                               <span className="flex-1 text-left">{oficio.titulo}</span>
                       </Button>
                   ))
                )}

                {/* MESSAGES OPTIONS */}
                {profileSelectionType === 'MESSAGES' && (
                    <>
                        <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" asChild onClick={() => setProfileSelectionType(null)}>
                            <Link href="/messages">
                                <User className="h-5 w-5 text-muted-foreground" /> 
                                <span className="flex-1 text-left">Perfil Personal</span>
                            </Link>
                        </Button>
                        {oficios.map(oficio => (
                             <Button key={oficio.id} variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" asChild onClick={() => setProfileSelectionType(null)}>
                                <Link href={`/messages?oficioId=${oficio.id}`}>
                                    {oficio.logo ? (
                                        <img src={oficio.logo} alt="" className="h-6 w-6 rounded-full object-cover border border-muted" />
                                    ) : (
                                        <span className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                            <Briefcase className="h-3.5 w-3.5 text-primary" />
                                        </span>
                                    )}
                                    <span className="flex-1 text-left">{oficio.titulo}</span>
                                </Link>
                            </Button>
                        ))}
                    </>
                )}

                {/* REQUESTS OPTIONS */}
                {profileSelectionType === 'REQUESTS' && (
                    <>
                        <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" onClick={() => {
                            setIsRequestsClientView(true);
                            setSelectedRequestOficioId(undefined);
                            setIsRequestsOpen(true);
                            setProfileSelectionType(null);
                        }}>
                             <User className="h-5 w-5 text-muted-foreground" />
                             <span className="flex-1 text-left">Mis Solicitudes Enviadas</span>
                             <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">Cliente</span>
                        </Button>
                        <div className="h-px bg-border my-1" />
                        {user && getSubscriptionFeatures(getUserActivePlan(user)).canUseAgenda && oficios.map(oficio => (
                             <Button key={oficio.id} variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" onClick={() => {
                                setIsRequestsClientView(false);
                                setSelectedRequestOficioId(oficio.id);
                                setIsRequestsOpen(true);
                                setProfileSelectionType(null);
                            }}>
                                {oficio.logo ? (
                                    <img src={oficio.logo} alt="" className="h-6 w-6 rounded-full object-cover border border-muted" />
                                ) : (
                                    <span className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                        <Briefcase className="h-3.5 w-3.5 text-primary" />
                                    </span>
                                )}
                                <span className="flex-1 text-left">{oficio.titulo}</span>
                            </Button>
                        ))}
                    </>
                )}

                {/* AGENDA OPTIONS */}
                {profileSelectionType === 'AGENDA' && (
                    <>
                        {/* Show "Complete Agenda" option only if user has canUseAgenda permission */}
                        {/* PERSONAL AGENDA BUTTON (Always Visible) */}
                         <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" asChild onClick={() => setProfileSelectionType(null)}>
                            <Link href="/agenda">
                                <User className="h-5 w-5 text-muted-foreground" />
                                <span className="flex-1 text-left">Agenda Personal (Como Cliente)</span>
                            </Link>
                        </Button>

                        {/* BUSINESS AGENDA OPTIONS (Restricted) */}
                        {user && getSubscriptionFeatures(getUserActivePlan(user)).canUseAgenda && (
                            <>
                                <div className="h-px bg-border my-1" />
                                <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" asChild onClick={() => setProfileSelectionType(null)}>
                                    <Link href="/agenda">
                                        <Calendar className="h-5 w-5 text-muted-foreground" />
                                        <span className="flex-1 text-left">Ver Agenda Completa (Todos)</span>
                                    </Link>
                                </Button>
                                {oficios.map(oficio => (
                                    <Button key={oficio.id} variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" asChild onClick={() => setProfileSelectionType(null)}>
                                       <Link href={`/agenda?oficioId=${oficio.id}`}>
                                            {oficio.logo ? (
                                                <img src={oficio.logo} alt="" className="h-6 w-6 rounded-full object-cover border border-muted" />
                                            ) : (
                                                <span className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                                    <Briefcase className="h-3.5 w-3.5 text-primary" />
                                                </span>
                                            )}
                                           <span className="flex-1 text-left">{oficio.titulo}</span>
                                       </Link>
                                   </Button>
                               ))}
                           </>
                        )}
                   </>
                )}

                {/* JOBS OPTIONS */}
                {profileSelectionType === 'JOBS' && (
                    oficios.map(oficio => (
                        <Button key={oficio.id} variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" onClick={() => {
                            setSelectedJobOficioId(oficio.id);
                            setIsJobsOpen(true);
                            setProfileSelectionType(null);
                        }}>
                               {oficio.logo ? (
                                    <img src={oficio.logo} alt="" className="h-6 w-6 rounded-full object-cover border border-muted" />
                                ) : (
                                    <span className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                        <Briefcase className="h-3.5 w-3.5 text-primary" />
                                    </span>
                                )}
                               <span className="flex-1 text-left">{oficio.titulo}</span>
                       </Button>
                   ))
                )}

            </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}