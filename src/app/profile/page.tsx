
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
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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

  const [isEditing, setIsEditing] = useState(false);
  const [editDescription, setEditDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Category Editing State
  const [isEditingCategories, setIsEditingCategories] = useState(false);
  const [availableCategories, setAvailableCategories] = useState<{ id: number; name: string; slug: string }[]>([]);
  const [editCategories, setEditCategories] = useState<{ name: string; slug: string }[]>([]);

  useEffect(() => {
    // Fetch categories
    fetch("/api/categories")
        .then(res => res.json())
        .then(data => {
            if (Array.isArray(data)) setAvailableCategories(data);
        })
        .catch(err => console.error("Error loading categories", err));
  }, []);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch('/api/users/me');
        
        console.log("ProfilePage: API Response status:", res.status);

        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          if (data.oficios && data.oficios.length > 0) {
            setOficios(data.oficios);
            // Select first one by default or restore from local state if needed
            setSelectedOficioId(data.oficios[0].id);
            setEditDescription(data.oficios[0].descripcion);
          }
        } else {
          if (res.status === 401) {
            console.log("ProfilePage: 401 Unauthorized, clearing token and redirecting");
            // localStorage.removeItem('token'); // No longer needed
            router.push('/login');
          }
          setError('No se pudo cargar el perfil.');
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

  const handleSaveDescription = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/users/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ descripcion: editDescription })
      });

      if (res.ok) {
        const updatedOficio = await res.json();
        setOficios(prev => prev.map(o => o.id === updatedOficio.id ? { ...o, descripcion: updatedOficio.descripcion } : o));
        setIsEditing(false);
      } else {
        alert('Error al guardar la descripción');
      }
    } catch (error) {
      console.error(error);
      alert('Error de conexión');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCategories = async () => {
    setSaving(true);
    try {
        const slugs = editCategories.map(c => c.slug);
        
        const res = await fetch('/api/users/me', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ categorySlugs: slugs })
        });

        if (res.ok) {
            const updatedOficio = await res.json();
            setOficios(prev => prev.map(o => o.id === updatedOficio.id ? { ...o, categories: editCategories } : o));
            setIsEditingCategories(false);
        } else {
            alert('Error al guardar las categorías');
        }
    } catch (error) {
        console.error(error);
        alert('Error de conexión');
    } finally {
        setSaving(false);
    }
  };

  const handleVisibilityChange = async (field: string, value: boolean) => {
    // Optimistic update
    setOficios(prev => prev.map(o => o.id === selectedOficioId ? { ...o, [field]: value } : o));
    
    try {
        const res = await fetch('/api/users/me', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ [field]: value })
        });

        if (!res.ok) {
            // Revert on error
            setOficios(prev => prev.map(o => o.id === selectedOficioId ? { ...o, [field]: !value } : o));
            alert("Error al actualizar la visibilidad");
        }
    } catch (error) {
        console.error(error);
        setOficios(prev => prev.map(o => o.id === selectedOficioId ? { ...o, [field]: !value } : o));
        alert("Error de conexión");
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
        alert("El archivo es demasiado grande (Max 5MB)");
        return;
    }

    setUploading(true);
    try {
        const formData = new FormData();
        formData.append("file", file);

        // 1. Upload file
        const uploadRes = await fetch("/api/upload", {
            method: "POST",
            body: formData
        });

        if (!uploadRes.ok) throw new Error("Error subiendo imagen");
        const { url } = await uploadRes.json();

        // 2. Save to DB
        const dbRes = await fetch("/api/oficios/gallery", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ url })
        });

        if (!dbRes.ok) throw new Error("Error guardando en base de datos");
        const newPhoto = await dbRes.json();

        setOficios(prev => prev.map(o => o.id === selectedOficioId ? { ...o, fotos: [...(o.fotos || []), newPhoto] } : o));

    } catch (error) {
        console.error(error);
        alert("Error al subir la imagen");
    } finally {
        setUploading(false);
    }
  };

  const handleDeletePhoto = async (photoId: number) => {
    if (!confirm("¿Estás seguro de eliminar esta foto?")) return;

    try {
        const res = await fetch(`/api/oficios/gallery?id=${photoId}`, {
            method: "DELETE",
            headers: { }
        });

        if (res.ok) {
            setOficios(prev => prev.map(o => o.id === selectedOficioId ? { ...o, fotos: o.fotos.filter(p => p.id !== photoId) } : o));
        } else {
            alert("Error al eliminar la foto");
        }
    } catch (error) {
        console.error(error);
        alert("Error de conexión");
    }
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
    <div className="container mx-auto p-4 md:p-8 max-w-4xl space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Mi Perfil</h1>
          <p className="text-muted-foreground">Gestiona tu información personal y profesional</p>
        </div>
        {user?.role === 'OWNER' && (
            <Button variant="outline" size="sm" className="rounded-full gap-2 whitespace-nowrap" asChild>
                <Link href="/profile/complete">
                    <Plus className="h-4 w-4" /> Agregar Perfil
                </Link>
            </Button>
        )}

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
            <div className="flex items-center gap-2 font-medium text-lg">
              <Mail className="h-4 w-4 text-muted-foreground" /> {user?.email}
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

      {/* Profile Switcher & Add Button */}
      {/* Profile Switcher & Add Button */}
      {user?.role === 'OWNER' && oficios.length > 0 && (
        <div className="w-full">
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <div className="flex items-center justify-between bg-muted/20 p-4 rounded-2xl cursor-pointer hover:bg-muted/30 transition-colors">
                        <div className="flex items-center gap-2 text-muted-foreground">
                            <ChevronRight className="h-5 w-5" />
                            <span className="text-sm font-medium">Cambiar Perfil</span>
                        </div>
                        
                        {/* Current Profile Pill */}
                        {oficio && (
                            <div className="bg-black text-white px-4 py-2 rounded-full flex items-center gap-2 shadow-sm">
                                {oficio.logo ? (
                                    <img src={oficio.logo} className="w-5 h-5 rounded-full object-cover border border-white/20" alt="" />
                                ) : (
                                    <Briefcase className="w-4 h-4" />
                                )}
                                <span className="font-medium text-sm">{oficio.titulo}</span>
                            </div>
                        )}
                    </div>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[300px] p-2 rounded-xl">
                    {oficios.map(o => (
                        <DropdownMenuItem 
                            key={o.id}
                            onClick={() => {
                                setSelectedOficioId(o.id);
                                setEditDescription(o.descripcion);
                            }}
                            className={cn(
                                "flex items-center justify-between p-3 rounded-lg cursor-pointer mb-1 last:mb-0",
                                selectedOficioId === o.id ? "bg-primary/10" : "hover:bg-muted"
                            )}
                        >
                            <span className={cn("text-sm font-medium", selectedOficioId === o.id && "text-primary")}>
                                {o.titulo}
                            </span>
                            {o.logo ? (
                                <img src={o.logo} className="w-6 h-6 rounded-full object-cover" alt="" />
                            ) : (
                                <Briefcase className="w-4 h-4 text-muted-foreground" />
                            )}
                        </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
      )}

      {/* INFORMACIÓN DEL OFICIO (SOLO OWNERS) */}
      {user?.role === 'OWNER' && oficio && (
        <Card className="rounded-3xl border-muted/60 shadow-sm">
          <CardHeader>
            <div className="flex justify-between items-center w-full">
                <CardTitle className="flex items-center gap-2">
                <Briefcase className="h-5 w-5" /> Información del Negocio
                </CardTitle>
                <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="rounded-full gap-2" asChild>
                        <Link href={`/profile/edit/${oficio.id}`}>
                            <Pencil className="h-4 w-4" /> Editar
                        </Link>
                    </Button>
                    <Button size="sm" className="rounded-full gap-2" asChild>
                        <Link href="/profile/publicar-empleo">
                            <Briefcase className="h-4 w-4" /> Publicar Empleo
                        </Link>
                    </Button>
                </div>
            </div>
            <CardDescription>
              Así es como te ven los clientes en la plataforma
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-1">
                <label className="text-sm font-medium text-muted-foreground">Nombre del Negocio / Oficio</label>
                <div className="flex items-center gap-4">
                    {oficio.logo && (
                        <div className="h-16 w-16 rounded-full overflow-hidden border-2 border-primary/20 shrink-0">
                            <img src={optimizeImage(oficio.logo, 200)} alt={oficio.titulo} className="h-full w-full object-cover" />
                        </div>
                    )}
                    <div className="font-bold text-xl">{oficio.titulo}</div>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-muted-foreground">Categorías</label>
                    {!isEditingCategories ? (
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => {
                            setEditCategories(oficio.categories);
                            setIsEditingCategories(true);
                        }}>
                            <Pencil className="h-3 w-3 text-muted-foreground hover:text-primary" />
                        </Button>
                    ) : (
                        <div className="flex items-center gap-1">
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-green-600" onClick={handleSaveCategories} disabled={saving}>
                                <Check className="h-3 w-3" />
                            </Button>
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-red-600" onClick={() => setIsEditingCategories(false)}>
                                <X className="h-3 w-3" />
                            </Button>
                        </div>
                    )}
                </div>
                
                {!isEditingCategories ? (
                    <div className="flex flex-wrap gap-2">
                    {oficio.categories.map((cat) => (
                        <span key={cat.slug} className="px-3 py-1 rounded-full border text-sm bg-secondary/20">
                        {cat.name}
                        </span>
                    ))}
                    </div>
                ) : (
                    <div className="space-y-3 p-3 bg-muted/30 rounded-xl">
                        <div className="flex flex-wrap gap-2">
                            {editCategories.map((cat) => (
                                <div key={cat.slug} className="px-3 py-1 rounded-full border text-sm bg-background flex items-center gap-2">
                                    {cat.name}
                                    <button onClick={() => setEditCategories(prev => prev.filter(c => c.slug !== cat.slug))} className="text-red-500 hover:text-red-700">
                                        <X className="h-3 w-3" />
                                    </button>
                                </div>
                            ))}
                        </div>
                        <div className="flex gap-2">
                            <select 
                                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                onChange={(e) => {
                                    const slug = e.target.value;
                                    if (slug && !editCategories.find(c => c.slug === slug)) {
                                        const cat = availableCategories.find(c => c.slug === slug);
                                        if (cat) {
                                            setEditCategories(prev => [...prev, cat]);
                                        }
                                    }
                                    e.target.value = "";
                                }}
                            >
                                <option value="">Agregar categoría...</option>
                                {availableCategories.map(cat => (
                                    <option key={cat.slug} value={cat.slug}>{cat.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-muted-foreground">Teléfono de Contacto</label>
                <div className="flex items-center gap-2 font-medium">
                  <Phone className="h-4 w-4 text-muted-foreground" /> {oficio.telefono}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-muted-foreground">Ubicación</label>
                <div className="flex items-center gap-2 font-medium">
                  <MapPin className="h-4 w-4 text-muted-foreground" /> 
                  {oficio.direccionText || 'No especificada'}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-muted-foreground">Servicio a Domicilio</label>
                <div className="flex items-center gap-2 font-medium">
                  {oficio.servicioDomicilio ? (
                    <span className="flex items-center gap-2 text-green-600 bg-green-50 px-3 py-1 rounded-full text-sm">
                      <Check className="h-4 w-4" /> Sí, ofrece servicio a domicilio
                    </span>
                  ) : (
                    <span className="flex items-center gap-2 text-muted-foreground bg-muted/30 px-3 py-1 rounded-full text-sm">
                      <X className="h-4 w-4" /> No ofrece servicio a domicilio
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-muted-foreground">Métodos de Pago</label>
                <div className="flex flex-wrap gap-2">
                    {oficio.paymentMethods && oficio.paymentMethods.length > 0 ? (
                        oficio.paymentMethods.map(method => (
                            <span key={method} className="flex items-center gap-1 bg-green-50 text-green-700 px-3 py-1 rounded-full text-sm border border-green-200">
                                <CreditCard className="h-3 w-3" /> {method}
                            </span>
                        ))
                    ) : (
                        <span className="text-muted-foreground text-sm italic">No especificados</span>
                    )}
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0 ml-2" onClick={() => {
                        const newMethods = prompt("Ingresa los métodos de pago separados por coma (Ej: Efectivo, Tarjeta):", oficio.paymentMethods ? oficio.paymentMethods.join(", ") : "");
                        if (newMethods !== null) {
                            const methodsArray = newMethods.split(",").map(s => s.trim()).filter(Boolean);
                            fetch('/api/users/me', {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ paymentMethods: methodsArray })
                            }).then(res => {
                                if(res.ok) setOficios(prev => prev.map(o => o.id === selectedOficioId ? { ...o, paymentMethods: methodsArray } : o));
                            });
                        }
                    }}>
                        <Pencil className="h-3 w-3 text-muted-foreground hover:text-primary" />
                    </Button>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-muted-foreground">Descripción</label>
                {!isEditing ? (
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setIsEditing(true)}>
                    <Pencil className="h-4 w-4 text-muted-foreground hover:text-primary" />
                  </Button>
                ) : (
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-green-600" onClick={handleSaveDescription} disabled={saving}>
                      <Check className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-red-600" onClick={() => {
                      setIsEditing(false);
                      setEditDescription(oficio.descripcion);
                    }}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
              
              {isEditing ? (
                <textarea 
                  className="w-full min-h-[100px] p-4 rounded-2xl bg-background border border-input focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  disabled={saving}
                />
              ) : (
                <p className="text-sm leading-relaxed bg-muted/30 p-4 rounded-2xl">
                  {oficio.descripcion}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Redes Sociales</label>
              <div className="flex gap-4">
                {oficio.facebook ? (
                  <Link href={oficio.facebook} target="_blank" className="group flex items-center gap-2 px-4 py-2 rounded-full border border-blue-200 bg-blue-50/50 hover:bg-blue-100 hover:border-blue-300 text-blue-700 transition-all duration-300">
                    <Facebook className="h-4 w-4 text-blue-600" />
                    <span className="text-sm font-medium">Facebook</span>
                  </Link>
                ) : (
                  <span className="flex items-center gap-2 px-4 py-2 rounded-full border border-dashed border-muted text-muted-foreground opacity-50 cursor-not-allowed">
                    <Facebook className="h-4 w-4" /> <span className="text-sm">No conectado</span>
                  </span>
                )}
                
                {oficio.instagram ? (
                  <Link href={oficio.instagram} target="_blank" className="group flex items-center gap-2 px-4 py-2 rounded-full border border-pink-200 bg-pink-50/50 hover:bg-pink-100 hover:border-pink-300 text-pink-700 transition-all duration-300">
                    <Instagram className="h-4 w-4 text-pink-600" />
                    <span className="text-sm font-medium">Instagram</span>
                  </Link>
                ) : (
                  <span className="flex items-center gap-2 px-4 py-2 rounded-full border border-dashed border-muted text-muted-foreground opacity-50 cursor-not-allowed">
                    <Instagram className="h-4 w-4" /> <span className="text-sm">No conectado</span>
                  </span>
                )}
              </div>
            </div>



            <div className="pt-4 border-t space-y-4">
                <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                        <ImageIcon className="h-5 w-5 text-primary" /> Galería de Trabajos
                    </h3>
                </div>
                
                <div className="mb-4">
                    <ImageUpload 
                        value={oficio.fotos.map(f => f.url)}
                        onChange={async (url) => {
                            // ImageUpload returns the new URL(s). 
                            // Since we handle one by one in this specific UI flow or need to sync with DB:
                            // We'll assume the component returns the *new* URL when a single file is added.
                            // But our component returns the full array if maxFiles > 1.
                            // Let's adjust usage:
                            
                            // Actually, for the gallery, we want to add the new image to DB immediately.
                            // The ImageUpload component as written handles the upload to Cloudinary.
                            // We need to intercept the change to save to DB.
                            
                            // Wait, the ImageUpload component I wrote is generic. 
                            // It calls onChange with the new list of URLs.
                            // But here we need to save the *new* photo to the DB to get an ID.
                            
                            // Let's modify the logic slightly. 
                            // We will use the ImageUpload component in "single file" mode multiple times 
                            // OR we need to adapt the component to just return the uploaded URL so we can save it.
                            
                            // For now, let's keep the manual upload logic but style it better, 
                            // OR I will update the ImageUpload component to allow a custom "onUploadComplete" callback.
                            
                            // Let's stick to the plan: Use ImageUpload.
                            // But I need to handle the DB saving.
                            
                            // Hack: I'll use the ImageUpload component but I'll need to handle the "onChange" 
                            // by finding the new URL and saving it.
                            
                            const currentUrls = oficio.fotos.map(f => f.url);
                            const newUrls = Array.isArray(url) ? url : [url];
                            const addedUrl = newUrls.find(u => !currentUrls.includes(u));
                            
                            if (addedUrl) {
                                try {
                                    const token = localStorage.getItem("token");
                                    const dbRes = await fetch("/api/oficios/gallery", {
                                        method: "POST",
                                        headers: {
                                            "Content-Type": "application/json",
                                            "Authorization": `Bearer ${token}`
                                        },
                                        body: JSON.stringify({ url: addedUrl })
                                    });
                            
                                    if (!dbRes.ok) throw new Error("Error guardando en base de datos");
                                    const newPhoto = await dbRes.json();
                                    setOficios(prev => prev.map(o => o.id === selectedOficioId ? { ...o, fotos: [...(o.fotos || []), newPhoto] } : o));
                                } catch (error) {
                                    console.error(error);
                                    alert("Error guardando la foto");
                                }
                            }
                        }}
                        onRemove={(url) => {
                            const photo = oficio.fotos.find(f => f.url === url);
                            if (photo) handleDeletePhoto(photo.id);
                        }}
                        maxFiles={10}
                    />
                </div>
            </div>

            <div className="pt-4 border-t">
                <h3 className="font-semibold text-lg mb-4">Configuración de Visibilidad</h3>
                <div className="space-y-4">
                    {[
                        { id: 'showContact', label: 'Mostrar Teléfono', desc: 'Permitir que los clientes vean tu número de contacto.' },
                        { id: 'showLocation', label: 'Mostrar Ubicación', desc: 'Mostrar tu dirección exacta en el mapa.' },
                        { id: 'showSchedule', label: 'Mostrar Horarios', desc: 'Mostrar tus días y horas de atención.' },
                        { id: 'showSocial', label: 'Mostrar Redes Sociales', desc: 'Enlaces a tu Facebook e Instagram.' },
                        { id: 'showGallery', label: 'Mostrar Galería', desc: 'Tus fotos de trabajos realizados.' },
                        { id: 'reviewsVisible', label: 'Mostrar Reseñas', desc: 'Si desactivas esto, nadie podrá ver tus calificaciones ni comentarios.' }
                    ].map((item) => (
                        <div key={item.id} className="flex items-center justify-between">
                            <div className="space-y-0.5">
                                <label className="text-base font-medium">{item.label}</label>
                                <p className="text-sm text-muted-foreground">{item.desc}</p>
                            </div>
                            <Switch 
                                // @ts-ignore
                                checked={oficio[item.id]}
                                onCheckedChange={(checked) => handleVisibilityChange(item.id, checked)}
                            />
                        </div>
                    ))}
                </div>
            </div>

            {/* SECCIÓN DE RESEÑAS (PRIVADA) */}
            <div className="pt-8 border-t">
                <h3 className="font-semibold text-xl mb-6">Mis Calificaciones y Reseñas</h3>
                <div className="space-y-6">
                    {oficio.reviews && oficio.reviews.length > 0 ? (
                        oficio.reviews.map((review) => (
                            <div key={review.id} className="border-b pb-6 last:border-0 last:pb-0">
                                <div className="grid grid-cols-2 gap-4 mb-4">
                                    {oficio.fotos.slice(0, 2).map((foto) => (
                                        <div key={foto.id} className="relative aspect-video rounded-lg overflow-hidden group">
                                            <img src={optimizeImage(foto.url, 500)} alt="Trabajo" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                                        </div>
                                    ))}
                                </div>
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
                            <p>Aún no has recibido reseñas.</p>
                        </div>
                    )}
                </div>
            </div>
          </CardContent>
        </Card>
      )}

      {user?.role === 'OWNER' && !oficio && (
        <Card className="rounded-3xl border-yellow-200 bg-yellow-50 dark:bg-yellow-900/10 dark:border-yellow-900/30">
          <CardContent className="p-6 flex flex-col items-center text-center gap-4">
            <div className="p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-full text-yellow-700 dark:text-yellow-500">
              <Briefcase className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Perfil Incompleto</h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto mt-1">
                Eres un usuario profesional pero aún no has registrado los datos de tu oficio.
              </p>
            </div>
            <Button className="rounded-full" asChild>
                <Link href="/profile/complete">Completar Perfil de Negocio</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* SOLICITUDES DE SERVICIO (SOLO OWNERS) */}
      {user?.role === 'OWNER' && (
        <ServiceRequestsList role="OWNER" />
      )}

      {/* SECCIÓN DE USUARIO (CLIENTE) */}
      {user?.role === 'USER' && (
        <div className="grid gap-8 md:grid-cols-2">
            {/* Mis Postulaciones */}
            <div className="space-y-4">
                <UserApplicationsList />
            </div>

            {/* Mensajes */}
            <div className="space-y-4">
                <Card className="rounded-3xl border-muted/60 shadow-sm h-full">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <MessageCircle className="h-5 w-5" /> Mensajes
                        </CardTitle>
                        <CardDescription>Tus conversaciones con profesionales</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col items-center justify-center py-8 text-center space-y-4">
                        <div className="p-4 bg-primary/10 rounded-full text-primary">
                            <MessageCircle className="h-8 w-8" />
                        </div>
                        <p className="text-muted-foreground max-w-xs">
                            Revisa tus mensajes para coordinar con los profesionales o dar seguimiento a tus empleos.
                        </p>
                        <Button asChild className="rounded-full w-full max-w-xs">
                            <Link href="/messages">Ir a Mensajes</Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
      )}

      {/* SOLICITUDES DE EMPLEO (SOLO OWNERS) */}
      {user?.role === 'OWNER' && (
        <div className="mt-8">
            <h2 className="text-2xl font-bold mb-4">Gestión de Empleos</h2>
            <EmployerApplications />
        </div>
      )}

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
                            <li>Tus oficios y publicaciones</li>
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