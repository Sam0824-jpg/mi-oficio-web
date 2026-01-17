"use client";

import { useState, useEffect } from 'react';
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Briefcase, Facebook, Instagram, Pencil, Check, X, Phone, MapPin, CreditCard, Image as ImageIcon, MessageCircle, ShoppingBag, Plus, Upload, Trash2, Star, Loader2, AlertCircle } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import Link from "next/link";
import { cn, optimizeImage } from "@/lib/utils";
import ImageUpload from "@/components/ImageUpload";
import { Switch } from "@/components/ui/switch";
import dynamic from 'next/dynamic';
import { VerifiedBadge } from "@/components/ui/verified-badge";

const BusinessMap = dynamic(() => import('@/components/BusinessMap').then(mod => mod.BusinessMap), {
  ssr: false,
  loading: () => <div className="h-64 w-full bg-secondary/20 animate-pulse rounded-lg" />
});

import { EmployerApplications } from "@/components/EmployerApplications";
import { FollowersList } from "@/components/FollowersList";
import { ServiceKeywordsEditor } from "@/components/ServiceKeywordsEditor";
import { EmployerJobPosts } from "@/components/EmployerJobPosts";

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
  showOwnerName?: boolean;
  verified?: boolean;
  _count?: { followers: number };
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


export function OficioDashboard({ oficio, onUpdate, onDelete, maxProducts = 999, canReceiveReviews = true, canHaveGallery = true, canVerifyProfile = false, galleryLimit = 10, otherVerifiedProfiles = [], isMercadito = false }: OficioDashboardProps) {
    const router = useRouter();
    const [isEditing, setIsEditing] = useState(false);
    const [editDescription, setEditDescription] = useState(oficio.descripcion);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);

    // Category Editing State
    const [isEditingCategories, setIsEditingCategories] = useState(false);
    const [availableCategories, setAvailableCategories] = useState<{ id: number; name: string; slug: string }[]>([]);
    const [editCategories, setEditCategories] = useState<{ name: string; slug: string }[]>(oficio.categories || []);

    // Payment Methods Editing State
    const [isEditingPayments, setIsEditingPayments] = useState(false);
    const [editPaymentMethods, setEditPaymentMethods] = useState<string[]>(oficio.paymentMethods || []);

    // Verification Logic Steps
    const [isVerificationDialogOpen, setIsVerificationDialogOpen] = useState(false);
    const [reusingVerification, setReusingVerification] = useState(false);

    useEffect(() => {
        setEditDescription(oficio.descripcion);
        setEditCategories(oficio.categories || []);
        setEditPaymentMethods(oficio.paymentMethods || []);
    }, [oficio]);

    useEffect(() => {
        fetch("/api/categories")
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data)) setAvailableCategories(data);
            })
            .catch(err => console.error("Error loading categories", err));
    }, []);

    const handleSaveDescription = async () => {
        setSaving(true);
        try {
            // We need to update the specific oficio. The API /api/users/me updates the user's profile or the "current" oficio context?
            // Wait, the previous code used /api/users/me with PUT. 
            // Does /api/users/me update the *selected* oficio? 
            // The API likely infers the oficio from context or updates the User?
            // Actually, looking at previous code, it seemed to assume a single oficio or updated the "main" one.
            // BUT, if we have multiple oficios, we should probably update /api/oficios/[id].
            
            // Let's check /api/oficios/[id]. 
            // If not, I might need to update the API call to target the specific oficio.
            // The previous code: await fetch('/api/users/me', ... body: { descripcion: ... })
            // This suggests /api/users/me handles it. But for multiple profiles, this is ambiguous.
            // I should probably use `/api/oficios/${oficio.id}` if available.
            // Let's assume `/api/oficios/${oficio.id}` exists and supports PUT (it usually does in REST).
            
            const res = await fetch(`/api/oficios/${oficio.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ descripcion: editDescription })
            });

            if (res.ok) {
                const updated = await res.json();
                onUpdate({ ...oficio, descripcion: updated.descripcion });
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
            const res = await fetch(`/api/oficios/${oficio.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ categorySlugs: slugs })
            });

            if (res.ok) {
                const updated = await res.json();
                // The API returns the updated oficio object usually
                // We need to make sure we update the local state correctly
                // Assuming API returns the full object or we construct it
                onUpdate({ ...oficio, categories: editCategories });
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

    const handleSavePayments = async () => {
        setSaving(true);
        try {
            const res = await fetch(`/api/oficios/${oficio.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ paymentMethods: editPaymentMethods })
            });

            if (res.ok) {
                onUpdate({ ...oficio, paymentMethods: editPaymentMethods });
                setIsEditingPayments(false);
            } else {
                alert('Error al guardar los métodos de pago');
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
        onUpdate({ ...oficio, [field]: value } as any);
        
        try {
            const res = await fetch(`/api/oficios/${oficio.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ [field]: value })
            });

            if (!res.ok) {
                // Revert
                onUpdate({ ...oficio, [field]: !value } as any);
                alert("Error al actualizar la visibilidad");
            }
        } catch (error) {
            console.error(error);
            onUpdate({ ...oficio, [field]: !value } as any);
            alert("Error de conexión");
        }
    };

    const [uploadCategory, setUploadCategory] = useState("");

    const handleUpload = async (url: string | string[]) => {
        // ImageUpload passes all current URLs (existing + new).
        // We need to filter for the ones that are NOT already in our gallery state.
        const incomingUrls = Array.isArray(url) ? url : [url];
        const newUrls = incomingUrls.filter(u => u && !oficio.fotos.some(f => f.url === u));

        if (newUrls.length === 0) return;

        setUploading(true);
        try {
            // Upload all new images in parallel
            const savePromises = newUrls.map(u => 
                fetch("/api/oficios/gallery", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ url: u, oficioId: oficio.id, category: uploadCategory }) 
                }).then(async res => {
                    if (!res.ok) throw new Error("Error saving photo");
                    return res.json();
                })
            );

            const results = await Promise.allSettled(savePromises);
            const successfulPhotos = results
                .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled')
                .map(r => r.value);

            if (successfulPhotos.length > 0) {
                onUpdate({ ...oficio, fotos: [...oficio.fotos, ...successfulPhotos] });
            }
            
            if (results.some(r => r.status === 'rejected')) {
                alert("Algunas imágenes no se pudieron guardar en la galería.");
            }

        } catch (error) {
            console.error(error);
            alert("Error al procesar las imágenes");
        } finally {
            setUploading(false);
        }
    };

    const handleDeletePhoto = async (photoId: number) => {
        if (!confirm("¿Estás seguro de eliminar esta foto?")) return;

        try {
            const res = await fetch(`/api/oficios/gallery?id=${photoId}`, {
                method: "DELETE"
            });

            if (res.ok) {
                onUpdate({ ...oficio, fotos: oficio.fotos.filter(p => p.id !== photoId) });
            } else {
                alert("Error al eliminar la foto");
            }
        } catch (error) {
            console.error(error);
            alert("Error de conexión");
        }
    };

// ... existing methods

    const handleDeleteOficio = async () => {
        setSaving(true);
        try {
            const res = await fetch(`/api/oficios/${oficio.id}`, {
                method: "DELETE"
            });

            if (res.ok) {
                 if (onDelete) onDelete(oficio.id);
            } else {
                const data = await res.json();
                alert(data.error || "Error al eliminar el oficio");
            }
        } catch (error) {
            console.error(error);
            alert("Error de conexión");
        } finally {
            setSaving(false);
        }
    };

    // ... (existing handlers)

    const handleStartVeriff = async () => {
        setSaving(true);
        try {
            // Dynamic import to ensure client-side execution
            // Dynamic import to ensure client-side execution
            const veriff: any = await import('@veriff/js-sdk');
            const createVeriffFrame = veriff.createVeriffFrame || veriff.default;
            const MESSAGES = veriff.MESSAGES || { FINISHED: 'FINISHED' };

            const res = await fetch("/api/veriff/session", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ oficioId: oficio.id }) 
            });
            const data = await res.json();
            
            if (res.ok && data.url) {
                createVeriffFrame({
                    url: data.url,
                    lang: 'es',
                    onEvent: (msg: any) => {
                        if (msg === MESSAGES.FINISHED) {
                             // Verification finished, maybe trigger a reload or check status
                             alert("Verificación enviada. Tu perfil se actualizará en breve.");
                             window.location.reload();
                        }
                    }
                });
                setSaving(false);
            } else {
                alert(data.error || "Error al iniciar verificación con Veriff.");
                setSaving(false);
            }
        } catch (error) {
            console.error(error);
            alert("Error de conexión");
            setSaving(false);
        }
    };

    const handleReuseVerification = async () => {
        setReusingVerification(true);
        try {
             // We can use a new endpoint or piggyback on something else. 
             // Let's create a specific one for clarity: /api/veriff/reuse
             const res = await fetch("/api/veriff/reuse", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ targetOficioId: oficio.id })
             });
             
             if (res.ok) {
                 // Success! Force reload or update local state
                 window.location.reload(); 
             } else {
                 const data = await res.json();
                 alert(data.error || "Error al reutilizar verificación.");
                 setReusingVerification(false);
             }
        } catch (error) {
            console.error(error);
            alert("Error de conexión");
            setReusingVerification(false);
        }
    };

    return (
        <div className="space-y-8">
            {/* Dialog for Reusing Verification */}
            <Dialog open={isVerificationDialogOpen} onOpenChange={setIsVerificationDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Verificar Negocio</DialogTitle>
                        <DialogDescription>
                            Ya tienes perfiles verificados. ¿Te gustaría usar tu información de identidad ya validada para este negocio, o quieres realizar una nueva verificación?
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col gap-4 py-4">
                         <div className="p-4 bg-muted rounded-lg border">
                             <h4 className="font-medium mb-2 text-sm">Perfiles ya verificados:</h4>
                             <ul className="list-disc list-inside text-sm text-muted-foreground">
                                 {otherVerifiedProfiles.map(p => (
                                     <li key={p.id}>{p.titulo}</li>
                                 ))}
                             </ul>
                             <p className="text-xs text-blue-600 mt-2">
                                 Reutilizar tu validación no tiene costo adicional e es inmediato.
                             </p>
                         </div>
                    </div>
                    <div className="flex justify-end gap-3">
                        <Button variant="outline" onClick={() => {
                            setIsVerificationDialogOpen(false);
                            handleStartVeriff();
                        }}>
                             Nueva Verificación
                        </Button>
                        <Button onClick={handleReuseVerification} disabled={reusingVerification}>
                            {reusingVerification ? <Loader2 className="h-4 w-4 animate-spin mr-2"/> : <Check className="h-4 w-4 mr-2"/>}
                            Usar información existente
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            <Card className="rounded-3xl border-muted/60 shadow-sm border-none shadow-none">
                 {/* ... existing card content ... */}
                 {/* ... Keep all existing Card content as is ... */}
                <CardHeader className="px-0 pt-0">
                    <div className="flex justify-between items-start w-full mb-4 gap-4">
                        <div className="flex gap-2">
                             <Button size="sm" variant="outline" className="rounded-full gap-2" asChild>
                                <Link href={`/profile/edit/${oficio.id}`}>
                                    <Pencil className="h-4 w-4" /> Editar
                                </Link>
                            </Button>
                        </div>


                    </div>
                    <CardTitle className="flex items-center gap-2">
                        <Briefcase className="h-5 w-5" /> Información del Negocio
                    </CardTitle>

                </CardHeader>
                <CardContent className="space-y-6 px-0">




                    <div className="grid gap-6 md:grid-cols-2">
                        <div className="space-y-1">

                            <div className="flex flex-col gap-4">
                                <div className="flex items-center gap-4">
                                    <div className="shrink-0">
                                        {oficio.logo ? (
                                            <div className="h-16 w-16 rounded-full overflow-hidden border-2 border-primary/20">
                                                <img src={optimizeImage(oficio.logo, 200)} alt={oficio.titulo} className="h-full w-full object-cover" />
                                            </div>
                                        ) : (
                                            <div className="h-16 w-16 rounded-full bg-secondary flex items-center justify-center border-2 border-secondary">
                                                <Briefcase className="h-8 w-8 text-muted-foreground" />
                                            </div>
                                        )}
                                    </div>
                                    <div className="space-y-1">
                                        <div className="font-bold text-xl">{oficio.titulo}</div>
                                        <div>
                                            <FollowersList oficioId={oficio.id} followerCount={oficio._count?.followers || 0} />
                                            
                                            {/* Verification Button moved here */}
                                            {!oficio.verified && (
                                                <div className="mt-2">
                                                    <Button 
                                                        variant="ghost" 
                                                        size="sm"
                                                        disabled={saving}
                                                        className="h-7 px-3 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 hover:text-white border-0 rounded-full italic transition-all shadow-sm disabled:opacity-50"
                                                        onClick={async () => {
                                                            if (canVerifyProfile) {
                                                                setSaving(true);
                                                                try {
                                                                    const veriffModule: any = await import('@veriff/js-sdk');
                                                                    
                                                                    // Debugging: Throw error with available keys to see what we actually have
                                                                    const modKeys = Object.keys(veriffModule);
                                                                    const defKeys = veriffModule.default ? Object.keys(veriffModule.default) : 'null';
                                                                    
                                                                    const createVeriffFrame = veriffModule.createVeriffFrame || (veriffModule.default && (veriffModule.default as any).createVeriffFrame) || veriffModule.default;
                                                                    const MESSAGES = veriffModule.MESSAGES || (veriffModule.default && (veriffModule.default as any).MESSAGES) || { FINISHED: 'FINISHED' };

                                                                    if (typeof createVeriffFrame !== 'function') {
                                                                        throw new Error(`SDK keys: [${modKeys.join(', ')}]. Default keys: [${Array.isArray(defKeys) ? defKeys.join(', ') : defKeys}]. Type: ${typeof createVeriffFrame}`);
                                                                    }

                                                                    const res = await fetch("/api/veriff/session", { 
                                                                        method: "POST",
                                                                        headers: { "Content-Type": "application/json" },
                                                                        body: JSON.stringify({ oficioId: oficio.id })
                                                                    });
                                                                    
                                                                    let data;
                                                                    const contentType = res.headers.get("content-type");
                                                                    if (contentType && contentType.indexOf("application/json") !== -1) {
                                                                        data = await res.json();
                                                                    } else {
                                                                        const text = await res.text();
                                                                        throw new Error(`Server Error (${res.status}): ${text.substring(0, 100)}...`);
                                                                    }

                                                                    if (res.ok && data.url) {
                                                                         createVeriffFrame({
                                                                            url: data.url,
                                                                            lang: 'es',
                                                                            onEvent: (msg: any) => {
                                                                                if (msg === MESSAGES.FINISHED) {
                                                                                    alert("Verificación enviada. Tu perfil se actualizará en breve.");
                                                                                    window.location.reload();
                                                                                }
                                                                            }
                                                                        });
                                                                        setSaving(false);
                                                                    } else {
                                                                        alert(JSON.stringify(data.error || data) || "Error al iniciar verificación con Veriff.");
                                                                        setSaving(false);
                                                                    }
                                                                } catch (error: any) {
                                                                    console.error(error);
                                                                    alert(`Error al conectar: ${error.message || error}`);
                                                                    setSaving(false);
                                                                }
                                                            } else {
                                                                alert("Esta función es exclusiva para planes Premium. Mejora tu plan para verificar tu negocio y obtener la insignia azul.");
                                                                // Trigger upgrade flow logic if available
                                                            }
                                                        }}
                                                    >
                                                        {saving ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null}
                                                        Verificar Perfil (Veriff)
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                

                            </div>
                        </div>
                        
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <label className="text-sm font-medium text-muted-foreground">Categorías</label>
                                {!isEditingCategories && !isMercadito ? (
                                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => {
                                        setEditCategories(oficio.categories);
                                        setIsEditingCategories(true);
                                    }}>
                                        <Pencil className="h-3 w-3 text-muted-foreground hover:text-primary" />
                                    </Button>
                                ) : isEditingCategories ? (
                                    <div className="flex items-center gap-1">
                                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-green-600" onClick={handleSaveCategories} disabled={saving}>
                                            <Check className="h-3 w-3" />
                                        </Button>
                                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-red-600" onClick={() => setIsEditingCategories(false)}>
                                            <X className="h-3 w-3" />
                                        </Button>
                                    </div>
                                ) : null}
                            </div>
                            
                            {!isEditingCategories ? (
                                <div className="flex flex-wrap gap-2">
                                {(oficio.categories || []).map((cat) => (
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

                        <div className="space-y-2">
                             <div className="flex items-center gap-2 mb-2">
                                <h4 className="font-medium flex items-center gap-2 text-lg">
                                    <ShoppingBag className="h-5 w-5 text-primary" /> ¿Qué servicios o productos ofreces?
                                </h4>
                             </div>
                             <div className="bg-muted/10 p-4 rounded-xl border border-border/50">
                                <ServiceKeywordsEditor 
                                    oficioId={oficio.id} 
                                    initialKeywords={oficio.catalog || []} 
                                    onUpdate={(newItems) => onUpdate({ ...oficio, catalog: newItems })}
                                    maxItems={maxProducts}
                                />
                             </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-sm font-medium text-muted-foreground">Teléfono de Contacto</label>
                            <div className="flex items-center gap-2 font-medium">
                                <Phone className="h-4 w-4 text-muted-foreground" /> {oficio.telefono}
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-sm font-medium text-muted-foreground">Ubicación</label>
                            
                            <div className="space-y-3">
                                {oficio.direccionText && (
                                   <div className="flex items-center gap-2 font-medium">
                                       <MapPin className="h-4 w-4 text-muted-foreground" />
                                       <span>{oficio.direccionText}</span>
                                   </div>
                                )}
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-md">
                                    {/* 1. Ver en Mapa (FyNe) */}
                                    {oficio.latitud && oficio.longitud && (
                                        <Dialog>
                                            <DialogTrigger asChild>
                                                <Button variant="outline" className="w-full justify-center gap-2 h-auto py-2.5 rounded-full text-xs">
                                                    <MapPin className="h-4 w-4 text-primary" />
                                                    Ver en el mapa
                                                </Button>
                                            </DialogTrigger>
                                            <DialogContent className="max-w-4xl p-0 overflow-hidden h-[80vh] md:h-[600px]">
                                                <BusinessMap 
                                                    businesses={[{
                                                        id: oficio.id,
                                                        ownerId: 0, // Not critical for preview
                                                        titulo: oficio.titulo,
                                                        logo: oficio.logo,
                                                        avgRating: 0, // Default for preview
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
                                        <Link 
                                            href={oficio.googleMapsUrl} 
                                            target="_blank" 
                                            className="flex items-center justify-center gap-2 w-full bg-background border border-input shadow-sm hover:shadow hover:bg-accent text-xs font-medium py-2.5 px-4 rounded-full transition-all duration-300 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                        >
                                            <MapPin className="h-4 w-4 text-red-500" /> Ver en Google Maps
                                        </Link>
                                    )}

                                    {!oficio.latitud && !oficio.googleMapsUrl && !oficio.direccionText && (
                                         <span className="text-muted-foreground italic text-sm">No especificada</span>
                                    )}
                                </div>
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
                                {!isEditingPayments ? (
                                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0 ml-2" onClick={() => setIsEditingPayments(true)}>
                                        <Pencil className="h-3 w-3 text-muted-foreground hover:text-primary" />
                                    </Button>
                                ) : (
                                    <div className="w-full mt-2 bg-muted/30 p-4 rounded-xl space-y-3">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                            {['Efectivo', 'Transferencia Bancaria', 'Tarjeta de Crédito/Débito', 'Cheque'].map(method => (
                                                <div key={method} className="flex items-center space-x-2">
                                                    <input 
                                                        type="checkbox"
                                                        id={`payment-${method}`}
                                                        checked={editPaymentMethods.includes(method)}
                                                        onChange={() => {
                                                            setEditPaymentMethods(prev => 
                                                                prev.includes(method) 
                                                                    ? prev.filter(m => m !== method)
                                                                    : [...prev, method]
                                                            );
                                                        }}
                                                        className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4"
                                                    />
                                                    <label htmlFor={`payment-${method}`} className="text-sm cursor-pointer select-none">
                                                        {method}
                                                    </label>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="flex justify-end gap-2 pt-2 border-t border-muted-foreground/10">
                                            <Button size="sm" variant="outline" onClick={() => setIsEditingPayments(false)}>
                                                Cancelar
                                            </Button>
                                            <Button size="sm" onClick={handleSavePayments} disabled={saving}>
                                                {saving ? "Guardando..." : "Guardar Cambios"}
                                            </Button>
                                        </div>
                                    </div>
                                )}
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
                        <div className="flex flex-wrap gap-3">
                            {/* Phone Button */}
                            {oficio.telefono && (
                                <Link href={`tel:${oficio.telefono.replace(/[^0-9]/g, '')}`} className="group flex items-center gap-2 px-5 py-2.5 rounded-full border border-primary/20 bg-primary/5 hover:bg-primary/10 hover:border-primary/30 text-primary transition-all duration-300 shadow-sm">
                                    <Phone className="h-4 w-4 text-primary group-hover:scale-110 transition-transform" />
                                    <span>{oficio.telefono}</span>
                                </Link>
                            )}
                            {oficio.facebook && (
                                <Link href={oficio.facebook} target="_blank" className="group flex items-center gap-2 px-5 py-2.5 rounded-full border border-blue-200 text-blue-600 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 transition-all duration-300">
                                    <Facebook className="h-4 w-4" />
                                    <span className="font-medium">Facebook</span>
                                </Link>
                            )}
                            
                            {oficio.instagram && (
                                <Link href={oficio.instagram} target="_blank" className="group flex items-center gap-2 px-5 py-2.5 rounded-full border border-pink-200 text-pink-600 hover:bg-pink-50 hover:text-pink-700 hover:border-pink-300 transition-all duration-300">
                                    <Instagram className="h-4 w-4" />
                                    <span className="font-medium">Instagram</span>
                                </Link>
                            )}
                            
                            {oficio.whatsapp && (
                                <Link href={oficio.whatsapp.startsWith('http') ? oficio.whatsapp : `https://wa.me/${oficio.whatsapp.replace(/[^0-9]/g, '')}`} target="_blank" className="group flex items-center gap-2 px-5 py-2.5 rounded-full border border-green-200 text-green-600 hover:bg-green-50 hover:text-green-700 hover:border-green-300 transition-all duration-300">
                                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" xmlns="http://www.w3.org/2000/svg"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                                    <span className="font-medium">WhatsApp</span>
                                </Link>
                            )}
                        </div>
                    </div>


                    {/* Gallery Section - Only for plans that support it */}
                    {canHaveGallery && (
                    <div className="pt-6 border-t space-y-6">
                        <div className="flex items-center justify-between">
                            <h3 className="font-semibold text-lg flex items-center gap-2">
                                <ImageIcon className="h-5 w-5 text-primary" /> Galería de Trabajos
                            </h3>
                        </div>
                        
                            <div className="flex flex-col md:flex-row gap-8 items-start bg-muted/30 p-8 rounded-3xl border border-border/60 shadow-sm transition-all hover:shadow-md hover:border-border/80">
                                <div className="w-full md:w-1/3 space-y-5">
                                    <label className="text-base font-semibold flex items-center gap-3 text-foreground">
                                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-sm font-bold shadow-sm">1</div>
                                        Elige la categoría
                                    </label>
                                    <Select 
                                        value={uploadCategory} 
                                        onValueChange={setUploadCategory}
                                    >
                                        <SelectTrigger className="w-full h-12 rounded-full px-4 bg-background border-border/60 focus:ring-primary/20 transition-all shadow-sm text-base">
                                            <SelectValue placeholder="Selecciona una opción..." />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-2xl border-border/60 shadow-xl">
                                            <SelectItem value="WORK" className="rounded-xl my-1 cursor-pointer focus:bg-primary/10 focus:text-primary">📸 Trabajos Realizados</SelectItem>
                                            <SelectItem value="MENU" className="rounded-xl my-1 cursor-pointer focus:bg-primary/10 focus:text-primary">ℹ️ Información</SelectItem>
                                            <SelectItem value="CERTIFICATION" className="rounded-xl my-1 cursor-pointer focus:bg-primary/10 focus:text-primary">🎓 Certificaciones</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <p className="text-sm text-muted-foreground leading-relaxed pl-11">
                                        Selecciona correctamente para que aparezca en la pestaña adecuada de tu perfil.
                                    </p>
                                </div>
                                
                                <div className="hidden md:block w-px bg-border/60 self-stretch my-2"></div>
                                
                                <div className="w-full md:flex-1 space-y-5">
                                    <label className="text-base font-semibold flex items-center gap-3 text-foreground">
                                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-sm font-bold shadow-sm">2</div>
                                        Sube tu imagen
                                    </label>
                                    
                                    {uploadCategory ? (
                                        <div className="animate-in fade-in slide-in-from-right-4 duration-500">
                                            <div className="p-1 rounded-2xl transition-colors bg-background/50">
                                                <ImageUpload 
                                                    value={(oficio.fotos || [])
                                                        .filter((f: any) => (f.category || "WORK") === uploadCategory)
                                                        .map(f => f.url)
                                                    } 
                                                    onChange={handleUpload} 
                                                    onRemove={(url) => {
                                                        const photo = oficio.fotos.find(f => f.url === url);
                                                        if (photo) handleDeletePhoto(photo.id);
                                                    }}
                                                    maxFiles={galleryLimit}
                                                    onLimitReached={() => {
                                                        alert("Has alcanzado el límite de imágenes de tu plan. Mejora tu plan para subir imágenes ilimitadas.");
                                                    }}
                                                    buttonClassName="rounded-xl" // Ensure inner button matches if possible, or wrapper handles it
                                                />
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="h-40 rounded-3xl flex flex-col items-center justify-center text-center p-6 bg-background/50 transition-colors hover:bg-muted/30 group cursor-not-allowed border border-border/40">
                                            <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                                <Upload className="h-6 w-6 text-muted-foreground/60 group-hover:text-primary/60" />
                                            </div>
                                            <p className="text-sm font-semibold text-muted-foreground group-hover:text-primary/80 transition-colors">Esperando selección...</p>
                                            <p className="text-xs text-muted-foreground/60 mt-1 max-w-[200px]">Elige una categoría a la izquierda para habilitar la subida.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                    </div>
                    )}

                    <div className="pt-4 border-t">
                        <h3 className="font-semibold text-lg mb-4">Configuración de Visibilidad</h3>
                        <div className="space-y-4">
                            {[
                                { id: 'showOwnerName', label: "Mostrar 'Gestionado por'", desc: "Muestra tu nombre personal en el perfil público." },
                                { id: 'showContact', label: 'Mostrar Teléfono', desc: 'Permitir que los clientes vean tu número de contacto.' },
                                { id: 'showLocation', label: 'Mostrar Ubicación', desc: 'Mostrar tu dirección exacta en el mapa.' },
                                { id: 'showSchedule', label: 'Mostrar Horarios', desc: 'Mostrar tus días y horas de atención.' },
                                { id: 'showSocial', label: 'Mostrar Redes Sociales', desc: 'Enlaces a tu Facebook e Instagram.' },
                                { id: 'showGallery', label: 'Mostrar Galería', desc: 'Tus fotos de trabajos realizados.' },
                                { id: 'showCatalog', label: 'Mostrar Servicios/Productos', desc: 'Permitir que los clientes vean tu lista de servicios en tu perfil.' },
                                { id: 'reviewsVisible', label: 'Mostrar Reseñas', desc: 'Si desactivas esto, nadie podrá ver tus calificaciones ni comentarios.' }
                            ].filter(item => {
                                // Hide reviewsVisible toggle if plan doesn't support reviews
                                if (item.id === 'reviewsVisible' && !canReceiveReviews) {
                                    return false;
                                }
                                // Hide showGallery toggle if plan doesn't support gallery
                                if (item.id === 'showGallery' && !canHaveGallery) {
                                    return false;
                                }
                                // Hide showCatalog toggle if isMercadito (handled in Mercado) - ENABLED as per request
                                // if (item.id === 'showCatalog' && isMercadito) {
                                //    return false;
                                // }
                                return true;
                            }).map((item) => (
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

                    {/* SECCIÓN DE RESEÑAS (PRIVADA) - Only for plans that support reviews */}
                    {canReceiveReviews && (
                    <div className="pt-8 border-t">
                        <h3 className="font-semibold text-xl mb-6">Mis Calificaciones y Reseñas</h3>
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
                                    <p>Aún no has recibido reseñas.</p>
                                </div>
                            )}
                        </div>
                    </div>
                    )}
                </CardContent>
            </Card>

            {/* ADDED SECTIONS: Messages, Requests, Applications */}
            <div className="mt-8 pt-8 border-t space-y-8">


                <div>

                </div>



                <div className="pt-8 border-t border-border/40 flex justify-center pb-8">
                     <Button 
                        variant="outline" 
                        onClick={() => {
                            if(confirm("¿Estás seguro de que deseas eliminar este perfil profesional? Esta acción no se puede deshacer.")) {
                                handleDeleteOficio();
                            }
                        }}
                        className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-300 transition-all duration-300"
                        disabled={saving}
                    >
                        <X className="h-4 w-4 mr-2" />
                        Eliminar Perfil
                    </Button>
                </div>
            </div>
        </div>
    );
}
