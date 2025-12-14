"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ShoppingBag, Plus, Phone, MapPin, User, Loader2, DollarSign } from "lucide-react";
import ImageUpload from "@/components/ImageUpload";
import { optimizeImage } from "@/lib/utils";
import { SubscribeButton } from "@/components/SubscribeButton";

interface MarketItem {
    id: number;
    name: string;
    description: string | null;
    price: number;
    imageUrl: string | null;
    oficio: {
        id: number;
        titulo: string;
        telefono: string | null;
        direccionText: string | null;
        owner: {
            name: string;
            email: string;
        }
    }
}

export default function MercadoPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [items, setItems] = useState<MarketItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [canPublish, setCanPublish] = useState(false);
    
    // Publish Form State
    const [isPublishing, setIsPublishing] = useState(false);
    const [newItem, setNewItem] = useState({
        name: "",
        description: "",
        price: "",
        imageUrl: "",
        oficioId: ""
    });
    const [publishOpen, setPublishOpen] = useState(false);
    const [oficioList, setOficioList] = useState<any[]>([]);

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login");
            return;
        }

        if (status === "authenticated") {
            fetchItems();
            checkPermission();
        }
    }, [status, router]);

    const fetchItems = async () => {
        try {
            const res = await fetch("/api/mercado/items");
            if (res.ok) {
                const data = await res.json();
                setItems(data);
            }
        } catch (error) {
            console.error("Error fetching items:", error);
        } finally {
            setLoading(false);
        }
    };

    const checkPermission = async () => {
        try {
            const res = await fetch("/api/users/me");
            if (res.ok) {
                const data = await res.json();
                if (data.oficios && data.oficios.length > 0) {
                    setOficioList(data.oficios);
                    setCanPublish(true); // Allow opening dialog to see requirements/select

                    // Default selection: Try to find a Mercado profile first
                    const mercadoProfile = data.oficios.find((o: any) => o.categories.some((c: any) => c.slug === "mercado"));
                    if (mercadoProfile) {
                        setNewItem(prev => ({ ...prev, oficioId: mercadoProfile.id.toString() }));
                    } else {
                        // Default to first available, but UI will block it
                        setNewItem(prev => ({ ...prev, oficioId: data.oficios[0].id.toString() }));
                    }
                }
            }
        } catch (error) {
            console.error("Error checking permission:", error);
        }
    };
    
    // Helper to check if current selection is valid
    const isSelectionValid = () => {
        const selected = oficioList.find(o => o.id.toString() === newItem.oficioId);
        return selected?.categories?.some((c: any) => c.slug === "mercado");
    };
    
    // Check if user has ANY Mercado profile
    const hasAnyMercadoProfile = oficioList.some(o => o.categories.some((c: any) => c.slug === "mercado"));

    const handlePublish = async () => {
        if (!newItem.name || !newItem.price || !newItem.oficioId) return;
        
        setIsPublishing(true);
        try {
            const res = await fetch("/api/mercado/items", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...newItem,
                    oficioId: parseInt(newItem.oficioId)
                })
            });

            if (res.ok) {
                setPublishOpen(false);
                setNewItem({ name: "", description: "", price: "", imageUrl: "", oficioId: oficioList[0]?.id?.toString() || "" });
                fetchItems(); // Refresh list
            } else {
                alert("Error al publicar. Verifica que tengas el permiso necesario.");
            }
        } catch (error) {
            console.error("Error publishing:", error);
        } finally {
            setIsPublishing(false);
        }
    };

    if (status === "loading" || loading) {
        return <div className="flex justify-center items-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
    }

    return (
        <div className="container mx-auto p-4 md:p-8 min-h-screen">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div>
                    <h1 className="text-3xl md:text-4xl font-bold flex items-center gap-3">
                        <ShoppingBag className="h-8 w-8 text-primary" /> Mercado
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Compra y venta de artículos por profesionales verificados.
                    </p>
                </div>

                {canPublish && (
                    <Dialog open={publishOpen} onOpenChange={setPublishOpen}>
                        <DialogTrigger asChild>
                            <Button className="rounded-full gap-2 shadow-lg">
                                <Plus className="h-4 w-4" /> Publicar Artículo
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[500px]">
                            <DialogHeader>
                                <DialogTitle>Publicar en el Mercado</DialogTitle>
                            </DialogHeader>
                            
                            {!hasAnyMercadoProfile ? (
                                <div className="py-6 text-center space-y-4">
                                    <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-100">
                                        <p className="font-semibold">⚠️ Perfil Requerido</p>
                                        <p className="text-sm mt-1">
                                            Para publicar en esta sección, necesitas tener un perfil con la categoría <strong>"Compra / Venta en general"</strong>.
                                        </p>
                                    </div>
                                    <Button onClick={() => router.push('/profile')} variant="outline">
                                        Gestionar mis Perfiles
                                    </Button>
                                </div>
                            ) : (
                                <div className="space-y-4 py-4">
                                    
                                    {/* Profile Selection */}
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Publicar como:</label>
                                        <div className="flex flex-wrap gap-2">
                                            {oficioList.map((oficio) => (
                                                <div 
                                                    key={oficio.id}
                                                    onClick={() => setNewItem(prev => ({ ...prev, oficioId: oficio.id.toString() }))}
                                                    className={`cursor-pointer border rounded-lg p-2 px-3 flex items-center gap-2 transition-all ${newItem.oficioId === oficio.id.toString() ? 'bg-primary text-primary-foreground border-primary' : 'bg-background hover:bg-secondary/50'}`}
                                                >
                                                    {oficio.logo ? (
                                                        <img src={oficio.logo} className="w-5 h-5 rounded-full object-cover" alt="" />
                                                    ) : (
                                                        <div className="w-5 h-5 rounded-full bg-muted flex items-center justify-center text-[10px]">
                                                            {oficio.titulo.charAt(0)}
                                                        </div>
                                                    )}
                                                    <span className="text-sm font-medium">{oficio.titulo}</span>
                                                </div>
                                            ))}
                                        </div>
                                        
                                        {/* Warning for INVALID Profile Selection */}
                                        {!isSelectionValid() && (
                                            <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-xs mt-2">
                                                ⛔ <strong>Perfil no permitido:</strong> Este perfil NO tiene la categoría de Mercado. Selecciona un perfil de "Compra / Venta en general" o crea uno nuevo.
                                            </div>
                                        )}
                                    </div>
                                    
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Nombre del Artículo</label>
                                        <Input 
                                            placeholder="Ej. Taladro Industrial" 
                                            value={newItem.name}
                                            onChange={e => setNewItem({...newItem, name: e.target.value})}
                                            disabled={!isSelectionValid()}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Precio</label>
                                        <div className="relative">
                                            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input 
                                                type="number" 
                                                placeholder="0.00" 
                                                className="pl-9"
                                                value={newItem.price}
                                                onChange={e => setNewItem({...newItem, price: e.target.value})}
                                                disabled={!isSelectionValid()}
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Descripción</label>
                                        <Textarea 
                                            placeholder="Detalles del estado, características, etc." 
                                            value={newItem.description}
                                            onChange={e => setNewItem({...newItem, description: e.target.value})}
                                            disabled={!isSelectionValid()}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Foto del Artículo</label>
                                        <ImageUpload 
                                            value={newItem.imageUrl ? [newItem.imageUrl] : []}
                                            onChange={(urls) => setNewItem({...newItem, imageUrl: urls[0] || ""})}
                                            onRemove={() => setNewItem({...newItem, imageUrl: ""})}
                                            maxFiles={1}
                                            className="w-full aspect-square md:aspect-video rounded-xl"
                                        />
                                    </div>
                                    <Button onClick={handlePublish} disabled={isPublishing || !isSelectionValid()} className="w-full">
                                        {isPublishing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                                        Publicar Ahora
                                    </Button>
                                </div>
                            )}
                        </DialogContent>
                    </Dialog>
                )}
            </div>

            {items.length === 0 ? (
                <div className="text-center py-20 bg-secondary/10 rounded-3xl border border-dashed border-border/40">
                    <ShoppingBag className="h-12 w-12 mx-auto text-muted-foreground opacity-20 mb-4" />
                    <p className="text-lg text-muted-foreground">No hay artículos publicados en este momento.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {items.map((item) => (
                        <Card key={item.id} className="group overflow-hidden hover:shadow-lg transition-all border-border/40 rounded-2xl flex flex-col h-full">
                            <div className="aspect-square bg-secondary/20 relative overflow-hidden">
                                {item.imageUrl ? (
                                    <img 
                                        src={optimizeImage(item.imageUrl)} 
                                        alt={item.name}
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                    />
                                ) : (
                                    <div className="flex items-center justify-center h-full text-muted-foreground/30">
                                        <ShoppingBag className="h-12 w-12" />
                                    </div>
                                )}
                                <div className="absolute top-2 right-2 bg-background/90 backdrop-blur px-3 py-1 rounded-full text-sm font-bold shadow-sm">
                                    ${item.price.toLocaleString()}
                                </div>
                            </div>
                            <CardHeader className="p-4 pb-2">
                                <CardTitle className="text-lg line-clamp-1">{item.name}</CardTitle>
                            </CardHeader>
                            <CardContent className="p-4 pt-0 flex-1">
                                <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                                    {item.description || "Sin descripción"}
                                </p>
                                <div className="flex items-center gap-2 text-xs text-muted-foreground bg-secondary/30 p-2 rounded-lg">
                                    <User className="h-3 w-3" />
                                    <span className="truncate font-medium">{item.oficio.titulo}</span>
                                </div>
                            </CardContent>
                            <CardFooter className="p-4 pt-0 border-t border-border/20 mt-auto bg-secondary/5">
                                <div className="w-full pt-3 space-y-2">
                                    {item.oficio.telefono && (
                                        <div className="flex gap-2 w-full">
                                            <Button variant="outline" size="sm" className="flex-1 h-8 text-xs gap-2" asChild>
                                                <a href={`tel:${item.oficio.telefono}`}>
                                                    <Phone className="h-3 w-3" /> Contactar
                                                </a>
                                            </Button>
                                            <div onClick={(e) => e.stopPropagation()}>
                                               <SubscribeButton oficioId={item.oficio.id} />
                                            </div>
                                        </div>
                                    )}
                                    {item.oficio.direccionText && (
                                        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground justify-center">
                                            <MapPin className="h-3 w-3" />
                                            <span className="truncate max-w-[200px]">{item.oficio.direccionText}</span>
                                        </div>
                                    )}
                                </div>
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
