
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { User, Mail, Phone, MapPin, Briefcase, Facebook, Instagram, Calendar, Pencil, Check, X, Trash2, Plus, Image as ImageIcon, CreditCard } from "lucide-react";
import Link from "next/link";
import { cn, optimizeImage } from "@/lib/utils";
import { ServiceRequestsList } from "@/components/ServiceRequestsList";
import ImageUpload from "@/components/ImageUpload";
import { EmployerApplications } from "@/components/EmployerApplications";
import { UserApplicationsList } from "@/components/UserApplicationsList";
import { OficioDashboard } from "@/components/OficioDashboard";
import { MessageCircle } from "lucide-react";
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
import { ChevronDown, ChevronRight } from "lucide-react";

interface UserProfile {
  id: number;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  subscriptions?: {
    id: number;
    planType: 'BASIC' | 'PREMIUM';
    status: 'active' | 'inactive' | 'cancelled';
    startDate: string;
    endDate: string;
  }[];
}

interface OficioProfile {
  id: number;
  titulo: string;
  descripcion: string;
  logo: string | null;
  telefono: string;
  direccionText: string | null;
  facebook: string | null;
  instagram: string | null;
  categories: { name: string; slug: string }[];
  fotos: { id: number; url: string }[];
  servicioDomicilio: boolean;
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
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [oficios, setOficios] = useState<OficioProfile[]>([]);
  const [selectedOficioId, setSelectedOficioId] = useState<number | null>(null);
  
  const oficio = oficios.find(o => o.id === selectedOficioId) || null;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch('/api/users/me', { cache: 'no-store' });
        
        console.log("ProfilePage: API Response status:", res.status);

        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          if (data.oficios && data.oficios.length > 0) {
            setOficios(data.oficios);
            // Select first one by default or restore from local state if needed
            setSelectedOficioId(data.oficios[0].id);
          }
        } else {
          if (res.status === 401) {
            console.log("ProfilePage: 401 Unauthorized, clearing token and redirecting");
            // localStorage.removeItem('token'); // No longer needed
            router.push('/login');
          }
          try {
            const errorData = await res.json();
            setError(errorData.error || `No se pudo cargar el perfil (${res.status})`);
          } catch {
             setError(`No se pudo cargar el perfil (${res.status})`);
          }
        }
      } catch (err) {
        console.error(err);
        setError('Error de conexión.');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [router]);

  const handleOficioUpdate = (updatedOficio: OficioProfile) => {
    setOficios(prev => prev.map(o => o.id === updatedOficio.id ? updatedOficio : o));
  };

  if (loading) {
    return (
      <div className="container mx-auto p-8 max-w-4xl flex justify-center items-center min-h-[50vh]">
        <div className="animate-pulse text-muted-foreground">Cargando perfil...</div>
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
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4 w-full md:w-auto">
           {/* Title Section */}
           <div className="w-full">
            <div className="flex items-center justify-between gap-4">
                <h1 className="text-3xl font-bold tracking-tight">Mi Perfil</h1>

            </div>
            <p className="text-muted-foreground">Gestiona tu información personal y profesional</p>
           </div>
           
           {/* 'Agregar Perfil' - Left Side */}
[
  {
    "AllowMultiple": false,
    "StartLine": 177,
    "EndLine": 183,
    "TargetContent": "           {user?.role === 'OWNER' && (\n              <Button variant=\"outline\" size=\"sm\" className=\"rounded-full gap-2 whitespace-nowrap hidden md:flex\" asChild>\n                  <Link href=\"/profile/complete\">\n                      <Plus className=\"h-4 w-4\" /> Agregar Perfil\n                  </Link>\n              </Button>\n           )}",
    "ReplacementContent": "           {user?.role === 'OWNER' && (\n            <DropdownMenu>\n                <DropdownMenuTrigger asChild>\n                    <Button variant=\"outline\" size=\"sm\" className=\"rounded-full gap-2 whitespace-nowrap hidden md:flex bg-background shadow-sm hover:shadow-md transition-all\">\n                        <MessageCircle className=\"h-4 w-4\" /> Mensajes\n                    </Button>\n                </DropdownMenuTrigger>\n                <DropdownMenuContent align=\"end\" className=\"w-56\">\n                    <DropdownMenuLabel>Ver mensajes como:</DropdownMenuLabel>\n                    <DropdownMenuSeparator />\n                    <DropdownMenuItem asChild>\n                        <Link href=\"/messages\" className=\"cursor-pointer flex items-center gap-2\">\n                            <User className=\"h-4 w-4\" />\n                            <span>Perfil Personal</span>\n                        </Link>\n                    </DropdownMenuItem>\n                    {oficios.map((oficio) => (\n                        <DropdownMenuItem key={oficio.id} asChild>\n                            <Link href={`/messages?oficioId=${oficio.id}`} className=\"cursor-pointer flex items-center gap-2\">\n                                <Briefcase className=\"h-4 w-4\" />\n                                <span>{oficio.titulo}</span>\n                            </Link>\n                        </DropdownMenuItem>\n                    ))}\n                </DropdownMenuContent>\n            </DropdownMenu>\n           )}"
  },
  {
    "AllowMultiple": false,
    "StartLine": 190,
    "EndLine": 194,
    "TargetContent": "                 <Button variant=\"outline\" size=\"sm\" className=\"rounded-full gap-2 whitespace-nowrap md:hidden\" asChild>\n                    <Link href=\"/profile/complete\">\n                        <Plus className=\"h-4 w-4\" /> Agregar Perfil\n                    </Link>\n                </Button>",
    "ReplacementContent": "                <DropdownMenu>\n                    <DropdownMenuTrigger asChild>\n                        <Button variant=\"outline\" size=\"sm\" className=\"rounded-full gap-2 whitespace-nowrap md:hidden bg-background shadow-sm hover:shadow-md transition-all\">\n                            <MessageCircle className=\"h-4 w-4\" /> Mensajes\n                        </Button>\n                    </DropdownMenuTrigger>\n                    <DropdownMenuContent align=\"end\" className=\"w-56\">\n                        <DropdownMenuLabel>Ver mensajes como:</DropdownMenuLabel>\n                        <DropdownMenuSeparator />\n                        <DropdownMenuItem asChild>\n                            <Link href=\"/messages\" className=\"cursor-pointer flex items-center gap-2\">\n                                <User className=\"h-4 w-4\" />\n                                <span>Perfil Personal</span>\n                            </Link>\n                        </DropdownMenuItem>\n                        {oficios.map((oficio) => (\n                            <DropdownMenuItem key={oficio.id} asChild>\n                                <Link href={`/messages?oficioId=${oficio.id}`} className=\"cursor-pointer flex items-center gap-2\">\n                                    <Briefcase className=\"h-4 w-4\" />\n                                    <span>{oficio.titulo}</span>\n                                </Link>\n                            </DropdownMenuItem>\n                        ))}\n                    </DropdownMenuContent>\n                </DropdownMenu>"
  },
  {
    "AllowMultiple": false,
    "StartLine": 270,
    "EndLine": 300,
    "TargetContent": "            <Button variant=\"outline\" size=\"sm\" className=\"rounded-full gap-2 whitespace-nowrap bg-background shadow-sm hover:shadow-md transition-all\" asChild>\n                <Link href=\"/mis-postulaciones\">\n                    <Briefcase className=\"h-4 w-4\" /> Mis Postulaciones\n                </Link>\n            </Button>\n            <DropdownMenu>\n                <DropdownMenuTrigger asChild>\n                    <Button variant=\"outline\" size=\"sm\" className=\"rounded-full gap-2 whitespace-nowrap bg-background shadow-sm hover:shadow-md transition-all\">\n                        <MessageCircle className=\"h-4 w-4\" /> Mensajes\n                    </Button>\n                </DropdownMenuTrigger>\n                <DropdownMenuContent align=\"end\" className=\"w-56\">\n                    <DropdownMenuLabel>Ver mensajes como:</DropdownMenuLabel>\n                    <DropdownMenuSeparator />\n                    <DropdownMenuItem asChild>\n                        <Link href=\"/messages\" className=\"cursor-pointer flex items-center gap-2\">\n                            <User className=\"h-4 w-4\" />\n                            <span>Perfil Personal</span>\n                        </Link>\n                    </DropdownMenuItem>\n                    {oficios.map((oficio) => (\n                        <DropdownMenuItem key={oficio.id} asChild>\n                            <Link href={`/messages?oficioId=${oficio.id}`} className=\"cursor-pointer flex items-center gap-2\">\n                                <Briefcase className=\"h-4 w-4\" />\n                                <span>{oficio.titulo}</span>\n                            </Link>\n                        </DropdownMenuItem>\n                    ))}\n                </DropdownMenuContent>\n            </DropdownMenu>\n        </div>",
    "ReplacementContent": "            <Button variant=\"outline\" size=\"sm\" className=\"rounded-full gap-2 whitespace-nowrap bg-background shadow-sm hover:shadow-md transition-all\" asChild>\n                <Link href=\"/profile/complete\">\n                    <Plus className=\"h-4 w-4\" /> Agregar Perfil\n                </Link>\n            </Button>\n            \n            <Button variant=\"outline\" size=\"sm\" className=\"rounded-full gap-2 whitespace-nowrap bg-background shadow-sm hover:shadow-md transition-all\" asChild>\n                <Link href=\"/mis-postulaciones\">\n                    <Briefcase className=\"h-4 w-4\" /> Mis Postulaciones\n                </Link>\n            </Button>\n        </div>"
  }
]
        </div>

        <div className="flex gap-2 items-center w-full md:w-auto justify-between md:justify-end">
             {/* Owner specific: Agenda */}
             {user?.role === 'OWNER' && (
                <>
                 <Button variant="outline" size="sm" className="rounded-full gap-2 whitespace-nowrap md:hidden" asChild>
                    <Link href="/profile/complete">
                        <Plus className="h-4 w-4" /> Agregar Perfil
                    </Link>
                </Button>
                <Button variant="outline" size="sm" className="rounded-full gap-2 whitespace-nowrap ml-auto md:ml-0" asChild>
                    <Link href="/agenda">
                        <Calendar className="h-4 w-4" /> Agenda
                    </Link>
                </Button>
                </>
             )}

             {/* Common buttons: Mis Postulaciones & Messages - CLIENT ONLY in Header */}
             {user?.role !== 'OWNER' && (
                <>
                  <Button variant="outline" size="sm" className="rounded-full gap-2 whitespace-nowrap bg-background shadow-sm hover:shadow-md transition-all" asChild>
                      <Link href="/mis-postulaciones">
                          <Briefcase className="h-4 w-4" /> Mis Postulaciones
                      </Link>
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" className="rounded-full gap-2 whitespace-nowrap bg-background shadow-sm hover:shadow-md transition-all">
                            <MessageCircle className="h-4 w-4" /> Mensajes
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                        <DropdownMenuLabel>Ver mensajes como:</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                            <Link href="/messages" className="cursor-pointer flex items-center gap-2">
                                <User className="h-4 w-4" />
                                <span>Perfil Personal</span>
                            </Link>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
                </>
             )}
        </div>

      </div>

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
          <div className="space-y-1">
            <label className="text-sm font-medium text-muted-foreground">Tipo de Cuenta</label>
            <div className="inline-flex items-center px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-sm font-medium">
              {user?.role === 'OWNER' ? 'Profesional / Negocio' : 'Cliente / Usuario'}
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

      {user?.role === 'OWNER' && (
        <div className="flex justify-between gap-2">
            <Button variant="outline" size="sm" className="rounded-full gap-2 whitespace-nowrap bg-background shadow-sm hover:shadow-md transition-all" asChild>
                <Link href="/mis-postulaciones">
                    <Briefcase className="h-4 w-4" /> Mis Postulaciones
                </Link>
            </Button>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="rounded-full gap-2 whitespace-nowrap bg-background shadow-sm hover:shadow-md transition-all">
                        <MessageCircle className="h-4 w-4" /> Mensajes
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>Ver mensajes como:</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                        <Link href="/messages" className="cursor-pointer flex items-center gap-2">
                            <User className="h-4 w-4" />
                            <span>Perfil Personal</span>
                        </Link>
                    </DropdownMenuItem>
                    {oficios.map((oficio) => (
                        <DropdownMenuItem key={oficio.id} asChild>
                            <Link href={`/messages?oficioId=${oficio.id}`} className="cursor-pointer flex items-center gap-2">
                                <Briefcase className="h-4 w-4" />
                                <span>{oficio.titulo}</span>
                            </Link>
                        </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
      )}



      {/* Profile Switcher & Add Button */}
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
                {oficios.map(oficio => (
                    <AccordionItem key={oficio.id} value={oficio.id.toString()} className="border rounded-2xl overflow-hidden bg-card">
                        <AccordionTrigger className="px-6 py-4 hover:no-underline hover:bg-muted/50">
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
                        </AccordionTrigger>
                        <AccordionContent className="px-6 pb-6 pt-2">
                            <div className="max-h-[70vh] overflow-y-auto overscroll-contain pr-2" style={{ scrollbarWidth: 'thin' }}>
                                <OficioDashboard 
                                    oficio={oficio} 
                                    onUpdate={handleOficioUpdate} 
                                    onDelete={(id) => {
                                        setOficios(prev => prev.filter(o => o.id !== id));
                                    }}
                                />
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                ))}
            </Accordion>
        </div>
      )}

      {/* INCOMPLETE PROFILE CARD */}
      {user?.role === 'OWNER' && oficios.length === 0 && (
        <Card className="rounded-3xl border-yellow-200 bg-yellow-50 dark:bg-yellow-900/10 dark:border-yellow-900/30">
          <CardContent className="p-6 flex flex-col items-center text-center gap-4">
            <div className="p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-full text-yellow-700 dark:text-yellow-500">
              <Briefcase className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Perfil Incompleto</h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto mt-1">
                Eres un usuario profesional pero aún no has registrado los datos de tu servicio.
              </p>
            </div>
            <Button className="rounded-full" asChild>
                <Link href="/profile/complete">Completar Perfil de Negocio</Link>
            </Button>
          </CardContent>
        </Card>
      )}


      {/* SECCIÓN DE USUARIO (CLIENTE) */}


      {/* DELETE ACCOUNT BUTTON */}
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
                        <ul className="list-disc list-inside mt-2 text-xs space-y-1">
                            <li>Tu perfil y datos personales</li>
                            <li>Tus servicios y publicaciones</li>
                            <li>Tus mensajes y conversaciones</li>
                            <li>Tus reseñas y calificaciones</li>
                        </ul>
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter className="gap-2 sm:gap-0">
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
                                    router.push('/');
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
    </div>
  );
}