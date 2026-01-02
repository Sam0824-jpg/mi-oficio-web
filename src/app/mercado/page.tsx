"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ShoppingBag, Plus, Phone, MapPin, User, Loader2, DollarSign, Tag, CheckCircle2, XCircle, MoreVertical, Pencil, Trash, MessageCircle, X } from "lucide-react";
import ImageUpload from "@/components/ImageUpload";
import { optimizeImage } from "@/lib/utils";
import { SubscribeButton } from "@/components/SubscribeButton";
import { PostLikeButton } from "@/components/PostLikeButton";
import { AccountSelector } from "@/components/AccountSelector";
import { Badge } from "@/components/ui/badge";

interface MarketItem {
    id: number;
    name: string;
    description: string | null;
    price: number | null;
    imageUrl: string | null;
    condition: string | null;
    status: string; // AVAILABLE, SOLD
    oficio: {
        id: number;
        titulo: string;
        telefono: string | null;
        direccionText: string | null;
        owner: {
            id: number;
            name: string;
            email: string;
            image?: string | null;
        }
    };
    savedBy?: { userId: number }[];
}

export default function MercadoPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [items, setItems] = useState<MarketItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [canPublish, setCanPublish] = useState(false);
    
    // Publish / Edit Form State
    const [isPublishing, setIsPublishing] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [newItem, setNewItem] = useState({
        name: "",
        description: "",
        price: "",
        imageUrl: "",
        condition: "Nuevo",
        oficioId: ""
    });
    const [publishOpen, setPublishOpen] = useState(false);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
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
                    setCanPublish(true);

                    // Default selection logic handled in UI based on validation
                    const mercadoProfile = data.oficios.find((o: any) => o.categories.some((c: any) => ["mi-mercadito", "mercado"].includes(c.slug)));
                     if (mercadoProfile) {
                        setNewItem(prev => ({ ...prev, oficioId: mercadoProfile.id.toString() }));
                    } else {
                        setNewItem(prev => ({ ...prev, oficioId: data.oficios[0].id.toString() }));
                    }
                }
            }
        } catch (error) {
            console.error("Error checking permission:", error);
        }
    };
    
    const isSelectionValid = () => {
        const selected = oficioList.find(o => o.id.toString() === newItem.oficioId);
        return selected?.categories?.some((c: any) => ["mi-mercadito", "mercado"].includes(c.slug));
    };
    
    // Check if user has ANY Mercado profile
    const hasAnyMercadoProfile = oficioList.some(o => o.categories.some((c: any) => ["mi-mercadito", "mercado"].includes(c.slug)));

    const handleEditItem = (item: MarketItem) => {
        setNewItem({
            name: item.name,
            description: item.description || "",
            price: item.price !== null ? item.price.toString() : "",
            imageUrl: item.imageUrl || "",
            condition: item.condition || "Nuevo",
            oficioId: item.oficio.id.toString()
        });
        setEditingId(item.id);
        setPublishOpen(true);
    };

    const handleToggleStatus = async (item: MarketItem) => {
        const newStatus = item.status === "SOLD" ? "AVAILABLE" : "SOLD";
        const label = newStatus === "SOLD" ? "Vendido" : "Disponible";
        
        if (!confirm(`¿Marcar este artículo como ${label}?`)) return;

        try {
            const res = await fetch(`/api/mercado/items/${item.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: newStatus })
            });

            if (res.ok) {
                fetchItems();
            } else {
                alert("Error al actualizar estado.");
            }
        } catch (error) {
            console.error("Error updating status:", error);
        }
    };

    const handleDeleteItem = async (id: number) => {
        if (!confirm("¿Estás seguro de que deseas eliminar este artículo?")) return;
        
        try {
            const res = await fetch(`/api/mercado/items/${id}`, { method: "DELETE" });
            if (res.ok) {
                fetchItems(); // Refresh
            } else {
                alert("Error al eliminar.");
            }
        } catch (error) {
            console.error("Error deleting:", error);
        }
    };

    const handleMessage = async (item: MarketItem) => {
        if (!session?.user?.email) {
            router.push("/login");
            return;
        }

        try {
            // Create or get conversation
            const res = await fetch("/api/conversations", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    targetUserId: item.oficio.owner.id,
                    oficioId: item.oficio.id
                })
            });

            if (res.ok) {
                // Redirecting to messages with context is safer.
                router.push(`/messages?oficioId=${item.oficio.id}`);
            } else {
                console.error("Failed to start chat");
                alert("Error al iniciar el chat.");
            }
        } catch (error) {
            console.error("Error handling message:", error);
        }
    };

    const handlePublish = async () => {
        if (!newItem.name || !newItem.oficioId) return;
        
        setIsPublishing(true);
        try {
            const url = editingId ? `/api/mercado/items/${editingId}` : "/api/mercado/items";
            const method = editingId ? "PUT" : "POST";

            const res = await fetch(url, {
                method: method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...newItem,
                    oficioId: parseInt(newItem.oficioId),
                    // If editing, status might be preserved or updated via specific UX? 
                    // For now, form doesn't edit status explicitly, but we pass other fields.
                })
            });

            if (res.ok) {
                setPublishOpen(false);
                setNewItem(prev => ({ 
                    name: "", 
                    description: "", 
                    price: "", 
                    imageUrl: "", 
                    condition: "Nuevo", 
                    oficioId: prev.oficioId 
                }));
                setEditingId(null);
                fetchItems(); 
            } else {
                const err = await res.json();
                alert(err.error || "Error al publicar.");
            }
        } catch (error) {
            console.error("Error publishing:", error);
        } finally {
            setIsPublishing(false);
        }
    };

    const handleDialogChange = (open: boolean) => {
        setPublishOpen(open);
        if (!open) {
            // Reset editing state just in case, or keep form? 
            // Better to reset if cancelled
            if (!isPublishing) {
                 setTimeout(() => {
                     setEditingId(null);
                     setNewItem(prev => ({ name: "", description: "", price: "", imageUrl: "", condition: "Nuevo", oficioId: prev.oficioId }));
                 }, 300);
            }
        }
    };

    if (status === "loading" || loading) {
        return <div className="flex justify-center items-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
    }

    return (
        <div className="container mx-auto p-4 md:p-8 min-h-screen">
             {/* Image Viewer Dialog */}
            <Dialog open={!!selectedImage} onOpenChange={(open) => !open && setSelectedImage(null)}>
                <DialogContent className="max-w-4xl p-0 overflow-hidden bg-black/90 border-none justify-center items-center flex sm:max-w-[90vw] sm:max-h-[90vh]">
                    <div className="relative w-full h-full flex items-center justify-center p-4">
                         {selectedImage && (
                             <img 
                                src={selectedImage} 
                                alt="Full View" 
                                className="max-w-full max-h-[85vh] object-contain rounded-md"
                            />
                         )}
                        <button 
                            className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-black/70 rounded-full text-white transition-colors z-50"
                            onClick={() => setSelectedImage(null)}
                        >
                            <X className="h-6 w-6" />
                        </button>
                    </div>
                </DialogContent>
            </Dialog>

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div>
                    <h1 className="text-3xl md:text-4xl font-bold flex items-center gap-3">
                        <ShoppingBag className="h-8 w-8 text-primary" /> Mi Mercado
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Compra y venta de artículos por profesionales verificados.
                    </p>
                </div>

                {canPublish && (
                    <Dialog open={publishOpen} onOpenChange={handleDialogChange}>
                        <DialogTrigger asChild>
                            <Button className="rounded-full gap-2 shadow-lg" onClick={() => { setEditingId(null); setNewItem(prev => ({...prev, name:"", description:"", price:"", imageUrl:""})); }}>
                                <Plus className="h-4 w-4" /> Publicar Artículo
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[500px]">
                            <DialogHeader>
                                <DialogTitle>{editingId ? "Editar Publicación" : "Publicar en Mi Mercado"}</DialogTitle>
                            </DialogHeader>
                            
                            {!hasAnyMercadoProfile ? (
                                <div className="py-6 text-center space-y-4">
                                    <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-100">
                                        <p className="font-semibold">⚠️ Perfil Requerido</p>
                                        <p className="text-sm mt-1">
                                            Para publicar en esta sección, necesitas tener un perfil de tipo <strong>"Mi Mercadito"</strong>.
                                        </p>
                                    </div>
                                    <Button onClick={() => router.push('/profile')} variant="outline">
                                        Gestionar mis Perfiles
                                    </Button>
                                </div>
                            ) : (
                                <div className="space-y-4 py-4 max-h-[70vh] overflow-y-auto px-2">
                                    
                                    <AccountSelector 
                                        accounts={oficioList}
                                        selectedId={newItem.oficioId}
                                        onSelect={(id) => setNewItem(prev => ({ ...prev, oficioId: id }))}
                                        isMercadoMode={true}
                                    />
                                    
                                    {!isSelectionValid() && (
                                        <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-xs mt-2">
                                            ⛔ <strong>Perfil no permitido:</strong> Este perfil no es de tipo Mercadito. Selecciona tu perfil de "Mi Mercadito" para publicar.
                                        </div>
                                    )}
                                    
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Nombre del Artículo</label>
                                        <Input 
                                            placeholder="Ej. Taladro Industrial" 
                                            value={newItem.name}
                                            onChange={e => setNewItem({...newItem, name: e.target.value})}
                                            disabled={!isSelectionValid()}
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium">Condición</label>
                                            <Select 
                                                value={newItem.condition} 
                                                onValueChange={val => setNewItem({...newItem, condition: val})}
                                                disabled={!isSelectionValid()}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Condición" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="Nuevo">Nuevo</SelectItem>
                                                    <SelectItem value="Seminuevo">Seminuevo</SelectItem>
                                                    <SelectItem value="Usado">Usado</SelectItem>
                                                    <SelectItem value="Viejo">Viejo</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium">Precio (Opcional)</label>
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
                                            onChange={(res) => {
                                                const url = Array.isArray(res) ? res[0] : res;
                                                setNewItem({...newItem, imageUrl: url || ""});
                                            }}
                                            onRemove={() => setNewItem({...newItem, imageUrl: ""})}
                                            maxFiles={1}
                                            className="w-full aspect-[4/5] rounded-xl object-cover"
                                        />
                                    </div>
                                    <Button onClick={handlePublish} disabled={isPublishing || !isSelectionValid()} className="w-full rounded-full">
                                        {isPublishing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                                        {editingId ? "Guardar Cambios" : "Publicar Ahora"}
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
                        <Card key={item.id} className="group overflow-hidden hover:shadow-lg transition-all border-border/40 rounded-2xl flex flex-col h-full bg-card relative">
                             {/* OWNER MENU */}
                             {session?.user?.email === item.oficio.owner.email && (
                                <div className="absolute top-2 right-2 z-10 bg-background/80 backdrop-blur rounded-full shadow-sm" onClick={(e) => e.stopPropagation()}>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                                                <MoreVertical className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="w-56 p-2 rounded-xl shadow-xl border-border/10 bg-background/95 backdrop-blur-xl">
                                            <DropdownMenuItem 
                                                onClick={() => handleToggleStatus(item)}
                                                className={`mb-2 p-2.5 rounded-lg cursor-pointer font-medium transition-colors ${
                                                    item.status === 'SOLD' 
                                                        ? 'bg-green-50 text-green-700 focus:bg-green-100 focus:text-green-800 dark:bg-green-900/30 dark:text-green-300 dark:focus:bg-green-900/50' 
                                                        : 'bg-amber-50 text-amber-700 focus:bg-amber-100 focus:text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 dark:focus:bg-amber-900/50'
                                                }`}
                                            >
                                                {item.status === 'SOLD' 
                                                    ? <><CheckCircle2 className="mr-2 h-4 w-4" /> Marcar Disponible</> 
                                                    : <><Tag className="mr-2 h-4 w-4" /> Marcar Vendido</>
                                                }
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => handleEditItem(item)} className="p-2.5 cursor-pointer rounded-lg mb-1">
                                                <Pencil className="mr-2 h-4 w-4 text-muted-foreground mr-2" /> Editar Publicación
                                            </DropdownMenuItem>
                                            <DropdownMenuItem 
                                                onClick={() => handleDeleteItem(item.id)} 
                                                className="p-2.5 cursor-pointer rounded-lg text-red-600 focus:text-red-600 focus:bg-red-50 dark:focus:bg-red-900/20"
                                            >
                                                <Trash className="mr-2 h-4 w-4" /> Eliminar
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            )}

                            <div className="aspect-[4/5] bg-secondary/20 relative overflow-hidden">
                                <div className="absolute top-2 left-2 z-10">
                                    {item.status === 'SOLD' ? (
                                        <Badge variant="destructive" className="font-bold shadow-md">VENDIDO</Badge>
                                    ) : (
                                        <Badge variant="secondary" className="bg-green-500/90 text-white hover:bg-green-600 font-bold shadow-md backdrop-blur-sm">DISPONIBLE</Badge>
                                    )}
                                </div>
                                {item.imageUrl ? (
                                    <img 
                                        src={item.imageUrl} 
                                        alt={item.name}
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 cursor-zoom-in"
                                        onClick={() => setSelectedImage(item.imageUrl)}
                                        onError={(e) => {
                                            e.currentTarget.src = "/placeholder.svg"; 
                                            e.currentTarget.style.opacity = "0.5";
                                        }}
                                    />
                                ) : (
                                    <div className="flex items-center justify-center h-full text-muted-foreground/30">
                                        <ShoppingBag className="h-12 w-12" />
                                    </div>
                                )}
                                
                                <div className="absolute bottom-2 left-2 flex gap-1 max-w-[70%]">
                                    {item.condition && (
                                        <Badge variant="secondary" className="backdrop-blur-md bg-white/80 dark:bg-black/60 shadow-sm truncate">
                                            {item.condition}
                                        </Badge>
                                    )}
                                </div>

                                <div className="absolute bottom-2 right-2 flex gap-1 justify-end flex-wrap">
                                    {item.price !== null && (
                                        <div className="bg-background/90 backdrop-blur px-3 py-1 rounded-full text-sm font-bold shadow-sm">
                                            ${item.price.toLocaleString()}
                                        </div>
                                    )}
                                </div>
                            </div>
                            <CardHeader className="p-4 pb-2">
                                <CardTitle className="text-lg line-clamp-1">{item.name}</CardTitle>
                            </CardHeader>
                            <CardContent className="p-4 pt-0 flex-1 space-y-2">
                                <p className="text-sm text-muted-foreground line-clamp-2">
                                    {item.description || "Sin descripción"}
                                </p>
                                <div 
                                    className="inline-flex items-center gap-2 p-1 pr-3 rounded-full bg-secondary/10 border border-border/40 hover:bg-secondary/20 hover:border-border/60 transition-all cursor-pointer group/profile w-fit" 
                                    onClick={() => router.push(`/profile/${item.oficio.owner.id}`)}
                                >
                                    <div className="h-6 w-6 rounded-full bg-gradient-to-tr from-primary/20 to-primary/10 flex items-center justify-center overflow-hidden border border-border/20 shadow-sm">
                                        {item.oficio.owner.image ? (
                                            <img src={item.oficio.owner.image} alt={item.oficio.titulo} className="h-full w-full object-cover" />
                                        ) : (
                                            <User className="h-3 w-3 text-primary/70" />
                                        )}
                                    </div>
                                    <span className="text-xs font-medium text-foreground/80 group-hover/profile:text-foreground transition-colors truncate max-w-[150px]">
                                        {item.oficio.titulo}
                                    </span>
                                </div>
                            </CardContent>
                            <CardFooter className="p-4 pt-0 border-t border-border/20 mt-auto bg-secondary/5">
                                <div className="w-full pt-3 space-y-2">
                                     <div className="flex gap-2 w-full">
                                         <Button 
                                            variant="default" 
                                            size="sm" 
                                            className="flex-1 h-8 text-xs gap-2 rounded-full shadow-sm"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleMessage(item);
                                            }}
                                         >
                                             <MessageCircle className="h-3 w-3" /> Mensaje
                                         </Button>
                                         <div onClick={(e) => e.stopPropagation()}>
                                            <SubscribeButton oficioId={item.oficio.id} />
                                         </div>
                                         <div onClick={(e) => e.stopPropagation()}>
                                             <PostLikeButton id={item.id} type="item" initialIsSaved={!!item.savedBy?.length} />
                                         </div>
                                     </div>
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
