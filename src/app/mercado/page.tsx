"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Plus, Loader2, CheckCircle2, ShoppingBag, Layers, MessageCircle, MoreVertical, Pencil, Trash, User, Search, Filter, Tag, X, ChevronRight, Image as ImageIcon, MapPin, XCircle, DollarSign, Star, Share2, AlertTriangle, PlusCircle, ImagePlus, Edit, Globe2, Navigation, ChevronUp, Check } from "lucide-react";
import { useUserLocation, LocationScope } from "@/hooks/useUserLocation";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { shareContent } from "@/lib/utils";

import ImageUpload from "@/components/ImageUpload";
import { AccountSelector } from "@/components/AccountSelector";
import { SubscribeButton } from "@/components/SubscribeButton";
import { PostLikeButton } from "@/components/PostLikeButton";
import { BusinessMap } from "@/components/BusinessMap";
import { PostCarousel } from "@/components/PostCarousel";
import { SubscriptionPlans, getSubscriptionFeatures, getUserActivePlan } from "@/lib/permissions";

// Initial items (empty, fetched from API)
interface MarketItem {
    id: number;
    name: string;
    description: string;
    price: number | null;
    imageUrl: string | null;
    images?: string[];
    condition: string | null;
    brand?: string | null;
    status: string; // AVAILABLE, SOLD
    createdAt: string;
    batchId?: string | null;
    oficio: {
        id: number;
        titulo: string;
        direccionText: string | null;
        localidad: string | null;
        estado: string | null;
        pais: string | null;
        latitud?: number | null;
        longitud?: number | null;
        avgRating?: number | null;
        owner: {
            id: string;
            name: string;
            email: string;
            image: string | null;
        };
    };
    savedBy?: any[]; // For check if liked
}

// Helper to normalize strings for search (remove accents, lowercase)
const normalizeText = (text: string) => {
    return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
};

export default function MercadoPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const searchParams = useSearchParams();
    const itemIdParam = searchParams.get('itemId');

    const [items, setItems] = useState<MarketItem[]>([]);
    const [loading, setLoading] = useState(true);
    
    // Publish State
    const [publishOpen, setPublishOpen] = useState(false);
    const [isPublishing, setIsPublishing] = useState(false);

    const [canPublish, setCanPublish] = useState(false);
    const [oficioList, setOficioList] = useState<any[]>([]);
    const [currentUserPlan, setCurrentUserPlan] = useState<string | null>(null);

    // Form State
    const [editingId, setEditingId] = useState<number | null>(null);
    const [publishType, setPublishType] = useState<'single' | 'multiple' | null>(null);
    const [selectedItem, setSelectedItem] = useState<MarketItem | null>(null); // For detail view of sub-items
    const [newItem, setNewItem] = useState({
        name: "",
        brand: "",
        description: "",
        price: "",
        imageUrl: "",
        images: [] as string[],
        condition: "Nuevo", 
        oficioId: ""
    });

    const [multipleItems, setMultipleItems] = useState<{name: string, brand: string, description: string, price: string, imageUrl: string, images: string[], condition: string}[]>([{ name: "", brand: "", description: "", price: "", imageUrl: "", images: [], condition: "Nuevo" }]);
    
    // View State
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [selectedLocationItem, setSelectedLocationItem] = useState<MarketItem | null>(null);

    // Filter State
    const [searchTerm, setSearchTerm] = useState("");
    const [recentSearches, setRecentSearches] = useState<string[]>([]);
    const [activeFilters, setActiveFilters] = useState<string[]>([]);

    // Location State (NEW — localidad-based)
    const userLoc = useUserLocation();
    const [selectedLocalidades, setSelectedLocalidades] = useState<string[]>([]);
    const [showLocalidadPanel, setShowLocalidadPanel] = useState(false);
    const [manualLocalidad, setManualLocalidad] = useState("");
    const [manualEstado, setManualEstado] = useState("");
    const [showManualInput, setShowManualInput] = useState(false);
    // Legacy GPS coords — kept only for map display
    const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);

    // Schedule Repost State
    const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
    const [scheduledItemCandidate, setScheduledItemCandidate] = useState<number | null>(null);
    const [scheduleValue, setScheduleValue] = useState(1);
    const [scheduleUnit, setScheduleUnit] = useState<'WEEK' | 'MONTH'>('WEEK');
    const [isScheduling, setIsScheduling] = useState(false);

    // Limit State
    const [postsThisWeek, setPostsThisWeek] = useState(0);
    const [maxPostsPerWeek, setMaxPostsPerWeek] = useState(999);
    
    // Get Image Limit
    const imageLimit = useMemo(() => {
        if (!currentUserPlan) return 10;
        const features = getSubscriptionFeatures(currentUserPlan);
        // @ts-ignore
        return features.imagesPerPost ?? 10;
    }, [currentUserPlan]);

    // Check Weekly Limit
    const limitReached = postsThisWeek >= maxPostsPerWeek;

    const handleSortChange = (type: string) => {
        setActiveFilters(prev => prev.includes(type) ? prev.filter(f => f !== type) : [...prev, type]);
    };

    // Toggle a localidad vecina in the selection
    const toggleLocalidad = (loc: string) => {
        setSelectedLocalidades(prev =>
            prev.includes(loc) ? prev.filter(l => l !== loc) : [...prev, loc]
        );
    };

    // Build query string for location params
    const buildLocationParams = () => {
        const params = new URLSearchParams();
        params.set('scope', userLoc.scope);
        if (userLoc.estado) params.set('estado', userLoc.estado);
        if (userLoc.localidad) {
            // Include own localidad + selected neighbors
            const all = [userLoc.localidad, ...selectedLocalidades].filter(Boolean);
            params.set('localidades', all.join(','));
            params.set('localidad', userLoc.localidad);
        }
        return params.toString();
    };
    
    // Handle Deep Link for itemId
    useEffect(() => {
        if (itemIdParam && items.length > 0) {
            const found = items.find(i => i.id === Number(itemIdParam));
            if (found) {
                setSelectedItem(found);
            }
        }
    }, [itemIdParam, items]);

    // Load recent searches
    useEffect(() => {
        const stored = localStorage.getItem('mercado_recent_searches');
        if (stored) {
            try {
                setRecentSearches(JSON.parse(stored));
            } catch (e) { console.error("Failed to parse recent searches", e); }
        }
    }, []);

    // Save recent searches (Debounced)
    useEffect(() => {
        if (!searchTerm || searchTerm.length < 3) return;
        
        const timer = setTimeout(() => {
            setRecentSearches(prev => {
                const term = normalizeText(searchTerm);
                // Remove if exists then add to top
                const filtered = prev.filter(t => t !== term);
                const updated = [term, ...filtered].slice(0, 8); // Keep last 8
                localStorage.setItem('mercado_recent_searches', JSON.stringify(updated));
                return updated;
            });
        }, 2000); // 2 seconds debounce

        return () => clearTimeout(timer);
    }, [searchTerm]);

    const recommendedItems = useMemo(() => {
        // Only show if NOT searching
        if (searchTerm.length > 0 || recentSearches.length === 0) return [];
        
        // Find items matching any recent search term
        const recs: MarketItem[] = [];
        const seenIds = new Set<number>();
        
        items.forEach(item => {
            if (seenIds.has(item.id)) return;
            // Check if name matches any recent valid term
            const normName = normalizeText(item.name);
            const isMatch = recentSearches.some(term => normName.includes(term));
            
            if (isMatch) {
                recs.push(item);
                seenIds.add(item.id);
            }
        });
        
        return recs.slice(0, 6); // Limit to top 6
    }, [items, recentSearches, searchTerm]);

    useEffect(() => {
        fetchItems();
    }, []);

    useEffect(() => {
        if (session?.user?.email) {
            checkPermission();
        }
    }, [session]);

    const fetchItems = async () => {
        try {
            const locationQs = buildLocationParams();
            const res = await fetch(`/api/mercado/items${locationQs ? `?${locationQs}` : ''}`);
            if (res.ok) {
                const data = await res.json();
                setItems(data);
            }
        } catch (error) {
            console.error("Error fetching market items:", error);
        } finally {
            setLoading(false);
        }
    };

    const checkPermission = async () => {
        try {
            const res = await fetch("/api/users/me"); // Get detailed profile
            if (res.ok) {
                const data = await res.json();
                
                let mercaditoEnabled = false;
                let maxPosts = 0;
                let features: any = {};
                let mainPlan: string | undefined;

                if (data.user && data.user.subscriptions) {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    // FIX D: Verificar currentPeriodEnd para no dar acceso a subs vencidas
                    const now = new Date();
                    const activeSubs = data.user.subscriptions.filter((s: any) =>
                        (s.status === 'active' || s.status === 'trialing') &&
                        (!s.currentPeriodEnd || new Date(s.currentPeriodEnd) > now)
                    );
                    
                    // Check if ANY active plan enables Mercadito
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    activeSubs.forEach((sub: any) => {
                        const f = getSubscriptionFeatures(sub.planType);
                        if (f.mercaditoEnabled) mercaditoEnabled = true;
                        // @ts-ignore
                        if (f.maxPostsPerWeek && f.maxPostsPerWeek > maxPosts) maxPosts = f.maxPostsPerWeek;
                    });

                    // Still set currentUserPlan for general UI, but use aggregated permissions for logic
                    mainPlan = getUserActivePlan(data.user);
                    setCurrentUserPlan(mainPlan);
                    features = getSubscriptionFeatures(mainPlan); // Fallback features
                } else {
                     setCurrentUserPlan(SubscriptionPlans.PROFESSIONAL_FREE);
                     features = getSubscriptionFeatures(SubscriptionPlans.PROFESSIONAL_FREE);
                }

                // @ts-ignore
                setMaxPostsPerWeek(maxPosts > 0 ? maxPosts : (features.maxPostsPerWeek || 999));

                if (data.usage?.mercaditoItemsLastWeek !== undefined) {
                    setPostsThisWeek(data.usage.mercaditoItemsLastWeek);
                }

                if (data.oficios && data.oficios.length > 0) {
                    setOficioList(data.oficios);
                    // Use calculated permission from ALL plans
                    setCanPublish(mercaditoEnabled);

                    // Robust detection logic
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    const isMercadoProfile = (o: any) => {
                         // Strict check: User must have the 'mi-mercadito' category slug (injected upon creation via type=MERCADITO)
                         // We rely on the core 'mi-mercadito' slug.
                         // eslint-disable-next-line @typescript-eslint/no-explicit-any
                         return o.categories.some((c: any) => c.slug === 'mi-mercadito' || c.slug === 'mercadito');
                    };

                    const mercadoProfile = data.oficios.find(isMercadoProfile);
                    
                    // Logic update:
                    // 1. If has strict Mercadito Profile -> Use it (Preferred)
                    // 2. If has 'MERCADITO' plan AND has any profile -> Use first one (Allow generic)
                    // 3. Otherwise (Professional Plan without Mercadito Profile) -> Blocked (newItem.oficioId not set)

                     if (mercadoProfile) {
                        setNewItem(prev => ({ ...prev, oficioId: mercadoProfile.id.toString() }));
                    } else if (mainPlan?.includes('MERCADITO') && data.oficios.length > 0) {
                        setNewItem(prev => ({ ...prev, oficioId: data.oficios[0].id.toString() }));
                    }
                }
            }
        } catch (error) {
            console.error("Error checking permission:", error);
        }
    };

    const groupedDisplayItems = useMemo(() => {
        const displayList: (MarketItem & { batchItems?: MarketItem[] })[] = [];
        const processedBatches = new Set<string>();
        
        const term = normalizeText(searchTerm);

        items.forEach(item => {
            // Smart Search Filter
            // Check if Main item matches
            let match = normalizeText(item.name).includes(term);
            
            // If main item doesn't match but is part of batch, check siblings later? 
            // Better: Group first, then filter the resulting groups/items.
            
            if (item.batchId) {
                if (processedBatches.has(item.batchId)) return;
                processedBatches.add(item.batchId);
                const batch = items.filter(i => i.batchId === item.batchId);
                
                // For batch, match if ANY item in batch matches
                if (!match) {
                     match = batch.some(b => normalizeText(b.name).includes(term));
                }
                
                if (match) {
                    displayList.push({ ...item, batchItems: batch }); 
                }
            } else {
                if (match) {
                    displayList.push(item);
                }
            }
        });

        // Sorting
        if (activeFilters.length > 0) {
            const scores = new Map<number, number>();
            displayList.forEach(i => scores.set(i.id, 0));
            const N = displayList.length;

            if (activeFilters.includes('closest') && userLocation) {
                // Calc distances
                const withDist = displayList.map(i => {
                    const lat = i.oficio.latitud || 0;
                    const lng = i.oficio.longitud || 0;
                    // Large distance if no coords
                    const dist = (!lat && !lng) ? 99999999 : Math.hypot(lat - userLocation.lat, lng - userLocation.lng);
                    return { id: i.id, dist };
                });
                withDist.sort((a, b) => a.dist - b.dist);
                withDist.forEach((x, index) => {
                    scores.set(x.id, (scores.get(x.id) || 0) + (N - index));
                });
            }

            if (activeFilters.includes('rating')) {
                // Sort by rating desc
                const sorted = [...displayList].sort((a, b) => (b.oficio.avgRating || 0) - (a.oficio.avgRating || 0));
                sorted.forEach((x, index) => {
                     scores.set(x.id, (scores.get(x.id) || 0) + (N - index));
                });
            }

            if (activeFilters.includes('price')) {
                 // Sort by price asc
                const sorted = [...displayList].sort((a, b) => {
                    const priceA = a.batchItems ? Math.min(...a.batchItems.map(i => i.price || 999999)) : (a.price || 999999);
                     const priceB = b.batchItems ? Math.min(...b.batchItems.map(i => i.price || 999999)) : (b.price || 999999);
                    return priceA - priceB;
                });
                sorted.forEach((x, index) => {
                    scores.set(x.id, (scores.get(x.id) || 0) + (N - index));
                });
            }

            // Final Sort by Total Score Descending
            displayList.sort((a, b) => (scores.get(b.id) || 0) - (scores.get(a.id) || 0));
        }

        return displayList;
    }, [items, searchTerm, activeFilters, userLocation]);
    
    const isSelectionValid = () => {
        const selected = oficioList.find(o => o.id.toString() === newItem.oficioId);
        // Allow if explicitly Mercadito OR if user has a Mercadito Plan allow any profile?
        // Let's rely on AccountSelector to show warnings but allow selection if we want flexibility.
        // For now, relax the slug check.
        return selected?.categories?.some((c: any) => c.slug.includes("mercadito") || c.slug === "mercado");
    };
    
    // Check if user has ANY Mercadito profile OR valid plan to bypass
    // If user has PROFESSIONAL_PREMIUM, they are allowed to post even if they don't have the specific 'mi-mercadito' slug yet?
    // User says "I have it". It implies existing profile.
    // We'll relax the check to find any 'mercadito' in slug.
    // Detection Logic (Same as in checkPermission)
    const hasAnyMercadoProfile = useMemo(() => {
        if (!oficioList || oficioList.length === 0) return false;

         // Strict check: User must have the 'mi-mercadito' category slug (injected upon creation via type=MERCADITO)
         return oficioList.some(o => 
             // eslint-disable-next-line @typescript-eslint/no-explicit-any
             o.categories.some((c: any) => c.slug === 'mi-mercadito' || c.slug === 'mercadito')
         );
    }, [oficioList]);

    const handleEditItem = (item: MarketItem) => {
        setNewItem({
            name: item.name,
            brand: item.brand || "",
            description: item.description || "",
            price: item.price !== null ? item.price.toString() : "",

            imageUrl: item.imageUrl || "",
            images: item.images || (item.imageUrl ? [item.imageUrl] : []),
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

    const handleDeleteBatch = async (items: MarketItem[]) => {
        if (!confirm(`¿Estás seguro de que deseas eliminar toda la publicación (${items.length} artículos)?`)) return;
        
        try {
            await Promise.all(items.map(i => fetch(`/api/mercado/items/${i.id}`, { method: "DELETE" })));
            fetchItems();
        } catch (error) {
            console.error("Error deleting batch:", error);
            alert("Error al eliminar algunos artículos.");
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
        // Validation
        if (publishType === 'multiple') {
             const hasValid = multipleItems.some(i => i.name);
             if (!hasValid || !newItem.oficioId) return;
        } else {
            if (!newItem.name || !newItem.oficioId) return;
        }
        
        setIsPublishing(true);
        try {
            const url = editingId ? `/api/mercado/items/${editingId}` : "/api/mercado/items";
            const method = editingId ? "PUT" : "POST";

            let payload: any;
            if (publishType === 'multiple' && !editingId) {
                payload = {
                    items: multipleItems.filter(i => i.name).map(i => ({
                        ...i,
                        oficioId: parseInt(newItem.oficioId)
                    })),
                    oficioId: parseInt(newItem.oficioId)
                };
            } else {
                payload = {
                    ...newItem,
                    images: newItem.images.length > 0 ? newItem.images : (newItem.imageUrl ? [newItem.imageUrl] : []),
                    oficioId: parseInt(newItem.oficioId),
                };
            }

            const res = await fetch(url, {
                method: method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                const data = await res.json(); // Parse JSON to get the item ID

                if (publishType === 'single' && !Array.isArray(data)) {
                    // Open Schedule Dialog for single items
                    setScheduledItemCandidate(data.id);
                    setScheduleDialogOpen(true);
                }

                // Reset Forms
                setPublishOpen(false);
                setNewItem(prev => ({ 
                    name: "", 
                    brand: "",
                    description: "", 
                    price: "", 
                    imageUrl: "", 
                    images: [],
                    condition: "Nuevo", 
                    oficioId: prev.oficioId 
                }));
                // Reset Multiple State
                setPublishType(null);
                setMultipleItems([{ name: "", brand: "", description: "", price: "", imageUrl: "", images: [], condition: "Nuevo" }]);
                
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
            setEditingId(null);
            setPublishType(null);
            setMultipleItems([{ name: "", brand: "", description: "", price: "", imageUrl: "", images: [], condition: "Nuevo" }]);
            setNewItem({
                name: "",
                brand: "",
                description: "",
                price: "",
                imageUrl: "",
                images: [],
                condition: "Nuevo",
                oficioId: newItem.oficioId // Keep context
            });
        }
    };


    if (status === "loading" || loading) {
        return <div className="flex justify-center items-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
    }

    return (
        <div className="container mx-auto p-4 md:p-8 min-h-screen">
             {/* Image Viewer Dialog */}
            <Dialog open={!!selectedImage} onOpenChange={(open) => !open && setSelectedImage(null)}>
                <DialogContent showCloseButton={false} className="max-w-4xl p-0 overflow-hidden bg-black/90 border-none justify-center items-center flex sm:max-w-[90vw] sm:max-h-[90vh]">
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

            <Dialog open={!!selectedItem} onOpenChange={(open) => !open && setSelectedItem(null)}>
                <DialogContent showCloseButton={false} className="sm:max-w-[340px] p-0 overflow-hidden bg-card border-none rounded-2xl shadow-2xl">
                    {selectedItem && (
                        <div className="flex flex-col">
                            <div 
                                className="relative aspect-square bg-secondary/20 group cursor-zoom-in"
                               onClick={() => selectedItem.imageUrl && setSelectedImage(selectedItem.imageUrl)}
                            >
                                <PostCarousel 
                                    images={selectedItem.images && selectedItem.images.length > 0 ? selectedItem.images : (selectedItem.imageUrl ? [selectedItem.imageUrl] : ["/placeholder.svg"])}
                                    className="h-full w-full"
                                    onImageClick={setSelectedImage}
                                />
                                <div className="absolute top-2 left-2 pointer-events-none z-10">
                                     {selectedItem.status === 'SOLD' ? (
                                        <Badge variant="destructive" className="font-bold shadow-sm h-5 text-[10px] px-2">VENDIDO</Badge>
                                    ) : (
                                        <Badge variant="secondary" className="bg-green-500/90 text-white font-bold shadow-sm backdrop-blur-sm h-5 text-[10px] px-2">DISPONIBLE</Badge>
                                    )}
                                </div>
                                <div className="absolute bottom-2 right-2 pointer-events-none">
                                    <Badge variant="secondary" className="text-[10px] uppercase font-bold h-5 px-2 bg-white/90 backdrop-blur-md shadow-sm border border-black/5 text-foreground/80 tracking-wide rounded-md">
                                        {selectedItem.condition}
                                    </Badge>
                                </div>
                                <Button 
                                    size="icon" 
                                    variant="ghost" 
                                    className="absolute top-2 right-2 h-7 w-7 bg-black/20 hover:bg-black/40 text-white rounded-full backdrop-blur-sm z-10"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedItem(null);
                                    }}
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            </div>
                            <div className="p-3.5 flex flex-col gap-1.5">
                                {/* Title, Brand, Price */}
                                <div className="flex justify-between items-start gap-3">
                                    <div className="flex flex-col">
                                        <h2 className="text-base font-bold leading-snug text-foreground/90">
                                            {selectedItem.name} 
                                            {selectedItem.brand && (
                                                <span className="text-sm font-medium text-muted-foreground ml-1.5">
                                                    {selectedItem.brand}
                                                </span>
                                            )}
                                        </h2>
                                    </div>
                                    <div className="text-base font-bold text-primary whitespace-nowrap leading-snug">
                                        ${selectedItem.price?.toLocaleString()}
                                    </div>
                                </div>

                                {/* Description */}
                                {selectedItem.description && (
                                    <div className="text-xs text-muted-foreground leading-relaxed">
                                        {selectedItem.description}
                                    </div>
                                )}
                                
                                {/* Action Button */}
                                <div className="pt-2 flex gap-2">
                                    <Button className="flex-1 rounded-xl h-9 text-xs font-semibold shadow-sm bg-primary/90 hover:bg-primary gap-2" onClick={() => handleMessage(selectedItem)}>
                                        <MessageCircle className="h-3.5 w-3.5" /> Enviar Mensaje
                                    </Button>
                                    {selectedItem.oficio.latitud && (
                                         <Button 
                                            variant="secondary" 
                                            size="icon" 
                                            className="h-9 w-9 rounded-xl shrink-0 border border-border/50 bg-secondary/80 hover:bg-secondary" 
                                            onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${selectedItem.oficio.latitud},${selectedItem.oficio.longitud}`, '_blank')}
                                            title="Ver Ubicación"
                                         >
                                            <MapPin className="h-4 w-4 text-muted-foreground" />
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Header Section */}
            <div className="flex flex-col md:flex-row justify-between items-center mb-4 gap-4">
                <div className="flex items-center justify-between w-full md:w-auto">
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2 whitespace-nowrap">
                            <ShoppingBag className="h-6 w-6 text-primary" /> Mi Mercadito
                        </h1>
                    </div>
                </div>

                <div className="flex flex-1 max-w-md w-full md:mx-4 items-center gap-2">
                    <div className="relative w-full">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input 
                            placeholder="Buscar productos..." 
                            className="pl-9 w-full bg-background/50 border-border/50 focus:bg-background transition-colors"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <Button variant="default" className="shrink-0 h-9 shadow-sm px-4" onClick={() => fetchItems()}>
                        <Search className="h-4 w-4 mr-2" /> Buscar
                    </Button>
                </div>
            </div>
            
            {/* Map Dialog (Moved out of header layout) */}
            <Dialog open={!!selectedLocationItem} onOpenChange={(open) => !open && setSelectedLocationItem(null)}>
                <DialogContent className="max-w-3xl w-full p-0 overflow-hidden bg-background border-border/40">
                        {selectedLocationItem && (
                            <div className="relative w-full h-[600px]">
                                <DialogHeader className="absolute top-4 left-4 z-10 bg-background/90 backdrop-blur-md px-4 py-2 rounded-full shadow-lg border border-border/20">
                                    <DialogTitle className="flex items-center gap-2 text-sm">
                                        <MapPin className="h-4 w-4 text-primary" />
                                        Ubicación de {selectedLocationItem.oficio.titulo}
                                    </DialogTitle>
                                </DialogHeader>
                                <BusinessMap 
                                    businesses={[{
                                        id: selectedLocationItem.oficio.id,
                                        ownerId: parseInt(selectedLocationItem.oficio.owner.id),
                                        titulo: selectedLocationItem.oficio.titulo,
                                        logo: selectedLocationItem.oficio.owner.image,
                                        avgRating: selectedLocationItem.oficio.avgRating || 0,
                                        latitud: selectedLocationItem.oficio.latitud || 0,
                                        longitud: selectedLocationItem.oficio.longitud || 0
                                    }]}
                                    userLocation={userLocation}
                                />
                            </div>
                        )}
                </DialogContent>
            </Dialog>

            {/* Location Scope Selector (NEW) */}
            <div className="w-full mt-2 mb-3">
                {/* Location Header Button */}
                <button
                    onClick={() => setShowLocalidadPanel(v => !v)}
                    className="flex items-center gap-2 text-sm text-primary font-medium hover:underline transition-all"
                >
                    <MapPin className="h-4 w-4" />
                    <span>
                        {userLoc.scope === 'pais'
                            ? (userLoc.pais || 'Todo el País')
                            : userLoc.scope === 'estado'
                                ? (userLoc.estado || 'Seleccionar Estado')
                                : userLoc.localidad
                                    ? [userLoc.localidad, userLoc.estado].filter(Boolean).join(', ')
                                    : 'Seleccionar ubicación'
                        }
                    </span>
                    {showLocalidadPanel ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>

                {/* Scope Selector + Manual Panel */}
                {showLocalidadPanel && (
                    <div className="mt-3 p-4 bg-card border border-border/50 rounded-2xl shadow-lg space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
                        {/* Scope Pills */}
                        <div>
                            <p className="text-xs text-muted-foreground mb-2 font-medium">Mostrar resultados de:</p>
                            <div className="flex gap-2">
                                {(['localidad', 'estado', 'pais'] as LocationScope[]).map(s => (
                                    <button
                                        key={s}
                                        onClick={() => userLoc.setScope(s)}
                                        className={`flex-1 py-1.5 rounded-full text-[11px] font-semibold border transition-all ${
                                            userLoc.scope === s
                                                ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                                                : 'bg-background border-border/50 text-muted-foreground hover:border-primary/50'
                                        }`}
                                    >
                                        {s === 'localidad' ? '📍 Mi Localidad' : s === 'estado' ? '🗺️ Mi Estado' : '🌎 Todo el País'}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Detect GPS or Manual */}
                        <div className="flex gap-2">
                            <button
                                onClick={() => { userLoc.detectFromGPS(); setShowManualInput(false); }}
                                disabled={userLoc.loading}
                                className="flex items-center gap-1.5 text-xs text-primary border border-primary/30 px-3 py-1.5 rounded-full hover:bg-primary/5 transition-all disabled:opacity-60"
                            >
                                {userLoc.loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Navigation className="h-3 w-3" />}
                                Usar mi ubicación
                            </button>
                            <button
                                onClick={() => setShowManualInput(v => !v)}
                                className="flex items-center gap-1.5 text-xs text-muted-foreground border border-border/50 px-3 py-1.5 rounded-full hover:bg-accent/10 transition-all"
                            >
                                <Edit className="h-3 w-3" /> Escribir manualmente
                            </button>
                        </div>

                        {/* Manual Input */}
                        {showManualInput && (
                            <div className="flex gap-2 animate-in fade-in duration-200">
                                <input
                                    type="text"
                                    placeholder="Localidad (ej. Rioverde)"
                                    value={manualLocalidad}
                                    onChange={e => setManualLocalidad(e.target.value)}
                                    className="flex-1 text-xs border border-border/50 rounded-lg px-3 py-1.5 bg-background focus:outline-none focus:border-primary/50"
                                />
                                <input
                                    type="text"
                                    placeholder="Estado (ej. SLP)"
                                    value={manualEstado}
                                    onChange={e => setManualEstado(e.target.value)}
                                    className="flex-1 text-xs border border-border/50 rounded-lg px-3 py-1.5 bg-background focus:outline-none focus:border-primary/50"
                                />
                                <button
                                    onClick={() => { userLoc.setManual(manualLocalidad, manualEstado); setShowManualInput(false); }}
                                    className="text-xs bg-primary text-primary-foreground px-3 py-1.5 rounded-lg hover:bg-primary/90 transition-all"
                                >
                                    OK
                                </button>
                            </div>
                        )}

                        {/* Localidades Vecinas (only in localidad scope) */}
                        {userLoc.scope === 'localidad' && userLoc.localidad && (
                            <div>
                                <p className="text-xs text-muted-foreground mb-2 font-medium">Incluir localidades vecinas:</p>
                                <div className="flex flex-wrap gap-1.5">
                                    {/* Hint: In a real implementation, you'd fetch nearby localities from an API.
                                        For now we show a text input to add them manually. */}
                                    {selectedLocalidades.map(loc => (
                                        <button
                                            key={loc}
                                            onClick={() => toggleLocalidad(loc)}
                                            className="flex items-center gap-1 text-[10px] px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/30 font-medium"
                                        >
                                            <Check className="h-2.5 w-2.5" /> {loc}
                                        </button>
                                    ))}
                                    <input
                                        type="text"
                                        placeholder="+ Agregar localidad vecina"
                                        className="text-[10px] border border-dashed border-border/60 rounded-full px-2.5 py-1 bg-background focus:outline-none focus:border-primary/50 min-w-[140px]"
                                        onKeyDown={e => {
                                            if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                                                toggleLocalidad(e.currentTarget.value.trim());
                                                e.currentTarget.value = '';
                                            }
                                        }}
                                    />
                                </div>
                            </div>
                        )}

                        {userLoc.error && (
                            <p className="text-xs text-red-500">{userLoc.error}</p>
                        )}

                        <button
                            onClick={() => { setShowLocalidadPanel(false); fetchItems(); }}
                            className="w-full py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all"
                        >
                            Aplicar búsqueda
                        </button>
                    </div>
                )}
            </div>

            {/* Filter Buttons */}
            <div className="w-full mb-6 grid grid-cols-2 gap-2 px-1">
                <Button
                    variant={activeFilters.includes('rating') ? "default" : "outline"}
                    size="sm"
                    className="rounded-full h-8 px-1 text-[10px] sm:text-xs font-medium w-full border-border/60 hover:border-primary/50 transition-all shadow-none flex items-center justify-center gap-1"
                    onClick={() => handleSortChange('rating')}
                >
                    <Star className="h-3.5 w-3.5" /> Mejor Calificación
                </Button>
                <Button 
                    variant={activeFilters.includes('price') ? "default" : "outline"} 
                    size="sm" 
                    className="rounded-full h-8 px-1 text-[10px] sm:text-xs font-medium w-full border-border/60 hover:border-primary/50 transition-all shadow-none flex items-center justify-center gap-1"
                    onClick={() => handleSortChange('price')}
                >
                    <DollarSign className="h-3.5 w-3.5" /> Mejor Precio
                </Button>
            </div>

            {/* Recommendations Section */}
            {recommendedItems.length > 0 && (
                <div className="mb-6 w-full animate-in fade-in slide-in-from-top-4 duration-500">
                    <div className="flex items-center gap-2 mb-3">
                        <Tag className="h-4 w-4 text-primary" />
                        <h2 className="font-bold text-sm text-muted-foreground uppercase tracking-wide">Recomendado para ti</h2>
                    </div>
                    
                    {/* Carousel Container */}
                    <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-hide snap-x snap-mandatory w-full" style={{ overscrollBehaviorX: 'contain' }}>
                        {recommendedItems.map((item) => (
                            <div 
                                key={item.id} 
                                className="min-w-[140px] w-[140px] md:min-w-[160px] md:w-[160px] snap-start bg-card rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all cursor-pointer group shrink-0 border border-border/40"
                                onClick={() => setSelectedItem(item)}
                            >
                                <div className="aspect-[4/5] relative bg-secondary/5">
                                    <img 
                                        src={item.imageUrl || "/placeholder.svg"} 
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                    />
                                    {item.price && (
                                        <div className="absolute bottom-1.5 right-1.5 bg-black/60 backdrop-blur-sm text-white text-[10px] px-1.5 py-0.5 rounded font-bold shadow-sm">
                                            ${item.price}
                                        </div>
                                    )}
                                </div>
                                <div className="p-2.5">
                                    <p className="font-semibold text-xs truncate leading-tight">{item.name}</p>
                                    <p className="text-[10px] text-muted-foreground truncate mt-1 flex items-center gap-1">
                                        <span className="w-1 h-1 rounded-full bg-primary/50"></span>
                                        {item.oficio.titulo}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="flex justify-end w-full mb-4 pr-1">
                {canPublish && (
                    <>
                    {/* Publish Button with Limit Check */}
                    <div>

                        <Button 
                            className="rounded-full gap-2 shadow-sm h-8 px-4 text-xs font-semibold" 
                            onClick={() => { 
                                if (limitReached) {
                                    alert(`Has alcanzado el límite de ${maxPostsPerWeek} publicación(es) por semana de tu plan.`);
                                    return;
                                }
                                setEditingId(null); 
                                setNewItem(prev => ({...prev, name:"", brand: "", description:"", price:"", imageUrl:"", images: []})); 
                                setPublishOpen(true);
                            }}
                        >
                            <Plus className="h-4 w-4" /> Publicar Artículo
                        </Button>
                    </div>

                    <Dialog open={publishOpen} onOpenChange={handleDialogChange}>
                        {/* No Trigger, controlled by state */}
                        <DialogContent className={cn("sm:max-w-[500px]", publishType === 'multiple' && "sm:max-w-3xl")}>
                                <DialogHeader>
                                    <DialogTitle>{editingId ? "Editar Publicación" : "Publicar en Mi Mercado"}</DialogTitle>
                                </DialogHeader>
                                
                                {!hasAnyMercadoProfile && !(currentUserPlan?.includes('MERCADITO') && oficioList && oficioList.length > 0) ? (
                                    <div className="py-6 text-center space-y-4">
                                        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-2">
                                            <ShoppingBag className="h-8 w-8 text-red-600" />
                                        </div>
                                        <h3 className="font-semibold text-lg">No tienes un perfil de "Mi Mercadito"</h3>
                                        <p className="text-muted-foreground text-sm max-w-[280px] mx-auto">
                                            Para publicar artículos, necesitas un perfil profesional con la categoría "Mi Mercadito" o "Mercado".
                                        </p>
                                        <div className="pt-2">
                                            <Button 
                                                onClick={() => {
                                                    const restricted = [SubscriptionPlans.PROFESSIONAL_FREE, SubscriptionPlans.PROFESSIONAL_BASIC];
                                                    // @ts-ignore
                                                    if (currentUserPlan && restricted.includes(currentUserPlan)) {
                                                        alert("Debes mejorar tu plan para crear una cuenta de Mi Mercadito.");
                                                        return;
                                                    }
                                                    router.push('/profile/complete?type=MERCADITO');
                                                }} 
                                                className="w-full rounded-full"
                                            >
                                                Crear Perfil de Mi Mercadito
                                            </Button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="max-h-[80vh] overflow-y-auto pr-1">
                                        
                                        {/* 1. SELECTION SCREEN */}
                                        {!editingId && !publishType && (
                                            <div className="py-2 space-y-6 animate-in slide-in-from-bottom-4 duration-300">
                                                <div className="grid grid-cols-2 gap-4">
                                                    <div 
                                                        className="bg-card border border-border/40 shadow-sm hover:shadow-lg hover:border-primary/40 cursor-pointer rounded-xl p-6 flex flex-col items-center justify-center gap-4 transition-all duration-300 hover:-translate-y-1 group"
                                                        onClick={() => setPublishType('single')}
                                                    >
                                                        <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center group-hover:scale-110 group-hover:from-primary/20 group-hover:to-primary/10 transition-all duration-300 shadow-inner">
                                                            <Tag className="h-7 w-7 text-primary group-hover:rotate-12 transition-transform duration-300" />
                                                        </div>
                                                        <div className="text-center space-y-1">
                                                            <h3 className="font-bold text-base text-foreground group-hover:text-primary transition-colors">Simple</h3>
                                                            <p className="text-[11px] text-muted-foreground leading-tight px-1 group-hover:text-foreground/80 transition-colors">
                                                                Un solo producto. Ideal para ventas individuales.
                                                            </p>
                                                        </div>
                                                    </div>
                                                    
                                                    <div 
                                                        className="bg-card border border-border/40 shadow-sm hover:shadow-lg hover:border-primary/40 cursor-pointer rounded-xl p-6 flex flex-col items-center justify-center gap-4 transition-all duration-300 hover:-translate-y-1 group"
                                                        onClick={() => setPublishType('multiple')}
                                                    >
                                                        <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center group-hover:scale-110 group-hover:from-primary/20 group-hover:to-primary/10 transition-all duration-300 shadow-inner">
                                                            <Layers className="h-7 w-7 text-primary group-hover:-rotate-3 transition-transform duration-300" />
                                                        </div>
                                                        <div className="text-center space-y-1">
                                                            <h3 className="font-bold text-base text-foreground group-hover:text-primary transition-colors">Múltiple</h3>
                                                            <p className="text-[11px] text-muted-foreground leading-tight px-1 group-hover:text-foreground/80 transition-colors">
                                                                Varios productos agrupados en una colección.
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                                <p className="text-center text-xs text-muted-foreground px-4">
                                                    Elige si deseas publicar un único artículo o un lote de varios artículos en una sola tarjeta.
                                                </p>
                                            </div>
                                        )}

                                        {/* 2. MULTIPLE FORM */}
                                        {!editingId && publishType === 'multiple' && (
                                            <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
                                                 <div className="flex items-center justify-between border-b pb-2">
                                                     <div className="flex items-center gap-2">
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 -ml-2" onClick={() => setPublishType(null)}><XCircle className="h-5 w-5"/></Button>
                                                        <h3 className="font-semibold text-sm">Nueva Publicación Múltiple</h3>
                                                     </div>
                                                     <Badge variant="outline" className="text-[10px]">{multipleItems.length} Artículos</Badge>
                                                 </div>
                                                 
                                                  <AccountSelector 
                                                    accounts={oficioList}
                                                    selectedId={newItem.oficioId}
                                                    onSelect={(id) => setNewItem(prev => ({ ...prev, oficioId: id }))}
                                                    isMercadoMode={true}
                                                />

                                                <div className="space-y-4">


                                                    {multipleItems.map((item, idx) => {
                                                        const totalImages = multipleItems.reduce((acc, i) => acc + i.images.length, 0);
                                                        const otherImagesCount = totalImages - item.images.length;
                                                        const remainingQuota = Math.max(0, imageLimit - otherImagesCount);

                                                        return (
                                                        <div key={idx} className="bg-card border border-border/40 rounded-xl p-5 shadow-sm relative group space-y-4 hover:shadow-md transition-all">
                                                            
                                                            {/* Header Row */}
                                                            <div className="flex justify-between items-center border-b border-border/30 pb-3">
                                                                <div className="text-xs font-bold text-primary flex items-center gap-2">
                                                                    <span className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs">#{idx + 1}</span>
                                                                    ARTÍCULO
                                                                </div>
                                                                {multipleItems.length > 1 && (
                                                                    <Button 
                                                                        size="icon" 
                                                                        variant="ghost" 
                                                                        className="h-7 w-7 text-muted-foreground hover:bg-destructive/10 hover:text-destructive rounded-full" 
                                                                        onClick={() => {
                                                                            const newItems = [...multipleItems];
                                                                            newItems.splice(idx, 1);
                                                                            setMultipleItems(newItems);
                                                                        }}
                                                                    >
                                                                        <X className="h-4 w-4"/>
                                                                    </Button>
                                                                )}
                                                            </div>
                                                            
                                                            {/* Form Body - Stacked Layout */}
                                                            <div className="space-y-4">
                                                                
                                                                {/* Row 1: Name & Brand */}
                                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                                    <div className="space-y-1.5">
                                                                        <label className="text-xs font-medium text-muted-foreground ml-1">Nombre del producto</label>
                                                                        <Input 
                                                                            placeholder="Ej. Taladro Bosch" 
                                                                            className="h-10 text-sm font-semibold bg-secondary/5 border-border/50 focus:bg-background rounded-lg"
                                                                            value={item.name} 
                                                                            onChange={e => {
                                                                                const newItems = [...multipleItems];
                                                                                newItems[idx].name = e.target.value;
                                                                                setMultipleItems(newItems);
                                                                            }} 
                                                                        />
                                                                    </div>
                                                                    <div className="space-y-1.5">
                                                                        <label className="text-xs font-medium text-muted-foreground ml-1">Marca (Opcional)</label>
                                                                        <Input 
                                                                            placeholder="Ej. Bosch, Samsung, etc." 
                                                                            className="h-10 text-sm bg-secondary/5 border-border/50 focus:bg-background rounded-lg"
                                                                            value={item.brand || ""} 
                                                                            onChange={e => {
                                                                                const newItems = [...multipleItems];
                                                                                newItems[idx].brand = e.target.value;
                                                                                setMultipleItems(newItems);
                                                                            }} 
                                                                        />
                                                                    </div>
                                                                </div>

                                                                {/* Row 2: Price & Condition */}
                                                                <div className="grid grid-cols-2 gap-4">
                                                                    <div className="space-y-1.5">
                                                                         <label className="text-xs font-medium text-muted-foreground ml-1">Precio</label>
                                                                         <div className="relative">
                                                                            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                                                                            <Input 
                                                                                type="number" 
                                                                                placeholder="0.00" 
                                                                                className="pl-9 h-10 text-sm bg-secondary/5 border-border/50 focus:bg-background rounded-lg"
                                                                                value={item.price} 
                                                                                onChange={e => {
                                                                                    const newItems = [...multipleItems];
                                                                                    newItems[idx].price = e.target.value;
                                                                                    setMultipleItems(newItems);
                                                                            }} />
                                                                         </div>
                                                                    </div>
                                                                    <div className="space-y-1.5">
                                                                        <label className="text-xs font-medium text-muted-foreground ml-1">Estado</label>
                                                                        <Select 
                                                                            value={item.condition} 
                                                                            onValueChange={val => {
                                                                                    const newItems = [...multipleItems];
                                                                                    newItems[idx].condition = val;
                                                                                    setMultipleItems(newItems);
                                                                            }}
                                                                        >
                                                                            <SelectTrigger className="h-10 text-sm bg-secondary/5 border-border/50 rounded-lg">
                                                                                <SelectValue placeholder="Estado" />
                                                                            </SelectTrigger>
                                                                            <SelectContent>
                                                                                <SelectItem value="Nuevo">Nuevo</SelectItem>
                                                                                <SelectItem value="Seminuevo">Seminuevo</SelectItem>
                                                                                <SelectItem value="Usado">Usado</SelectItem>
                                                                                <SelectItem value="Viejo">Viejo</SelectItem>
                                                                            </SelectContent>
                                                                        </Select>
                                                                    </div>
                                                                </div>

                                                                {/* Row 3: Description */}
                                                                <div className="space-y-1.5">
                                                                    <label className="text-xs font-medium text-muted-foreground ml-1">Descripción (Opcional)</label>
                                                                    <Textarea 
                                                                        placeholder="Detalles importantes del producto..." 
                                                                        className="h-20 text-sm resize-none bg-secondary/5 border-border/50 focus:bg-background rounded-lg" 
                                                                        value={item.description} 
                                                                        onChange={e => {
                                                                            const newItems = [...multipleItems];
                                                                            newItems[idx].description = e.target.value;
                                                                            setMultipleItems(newItems);
                                                                    }} />
                                                                </div>

                                                                {/* Row 4: Images */}
                                                                <div className="space-y-2 pt-2 border-t border-border/30">
                                                                    <label className="text-sm font-semibold flex items-center gap-2">
                                                                        <ImagePlus className="h-4 w-4" /> Fotos del Artículo
                                                                        <span className="text-xs font-normal text-muted-foreground ml-auto">
                                                                            {item.images.length} / {remainingQuota} disponibles
                                                                        </span>
                                                                    </label>
                                                                        <ImageUpload 
                                                                            value={item.images} 
                                                                            onChange={(urls) => {
                                                                                const newItems = [...multipleItems];
                                                                                newItems[idx].images = Array.isArray(urls) ? urls : [urls];
                                                                                newItems[idx].imageUrl = newItems[idx].images[0] || "";
                                                                                setMultipleItems(newItems);
                                                                            }} 
                                                                            onRemove={(url) => {
                                                                                const newItems = [...multipleItems];
                                                                                newItems[idx].images = newItems[idx].images.filter(u => u !== url);
                                                                                newItems[idx].imageUrl = newItems[idx].images[0] || "";
                                                                                setMultipleItems(newItems);
                                                                            }}
                                                                            maxFiles={remainingQuota}
                                                                            className="w-full aspect-[4/3] sm:aspect-[3/1] rounded-xl object-cover border border-border/50 shadow-sm transition-all hover:shadow-md"
                                                                        />
                                                                </div>

                                                            </div>
                                                        </div>
                                                        );
                                                    })}
                                                 </div>
                                                 
                                                 <div className="flex flex-col gap-3 pt-4">
                                                    <Button 
                                                        variant="ghost" 
                                                        className="w-full h-10 rounded-full bg-secondary/10 hover:bg-secondary/20 text-muted-foreground hover:text-foreground transition-all font-medium text-xs border border-transparent hover:border-border/40" 
                                                        disabled={multipleItems.reduce((acc, i) => acc + i.images.length, 0) >= imageLimit}
                                                        onClick={() => setMultipleItems([...multipleItems, { name: "", brand: "", description: "", price: "", imageUrl: "", images: [], condition: "Nuevo" }])}
                                                    >
                                                        <Plus className="h-3.5 w-3.5 mr-2" /> Agregar otro artículo
                                                    </Button>
                                                    <Button 
                                                        className="w-full h-12 rounded-full bg-gradient-to-r from-primary to-primary/90 text-primary-foreground font-bold text-base shadow-lg hover:shadow-primary/25 hover:scale-[1.01] transition-all"
                                                        onClick={handlePublish}
                                                        disabled={isPublishing || !newItem.oficioId || !multipleItems.some(i => i.name)}
                                                    >
                                                        {isPublishing ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : <CheckCircle2 className="h-5 w-5 mr-2" />}
                                                        Publicar Todo ({multipleItems.length})
                                                    </Button>
                                                 </div>
                                            </div>
                                        )}

                                        {/* 3. SINGLE FORM (Legacy) */}
                                        {((publishType === 'single') || editingId) && (
                                            <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
                                                {!editingId && (
                                                     <div className="flex items-center gap-2 mb-2">
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 -ml-2" onClick={() => setPublishType(null)}><XCircle className="h-5 w-5"/></Button>
                                                        <h3 className="font-semibold text-sm">Nueva Publicación Simple</h3>
                                                     </div>
                                                )}
                                                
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
                                    
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Marca (Opcional)</label>
                                        <Input 
                                            placeholder="Ej. Bosch, Sony, Sin Marca" 
                                            value={newItem.brand || ""}
                                            onChange={e => setNewItem({...newItem, brand: e.target.value})}
                                            disabled={!isSelectionValid()}
                                        />
                                    </div>

                                                <div className="grid grid-cols-2 gap-4">
                                                    <div className="space-y-2">
                                                        <label className="text-sm font-medium">Condición</label>
                                                        <Select 
                                                            value={newItem.condition || "Nuevo"} 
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
                                                    <label className="text-sm font-medium">Fotos del Artículo</label>
                                                    <ImageUpload 
                                                        value={newItem.images}
                                                        onChange={(res) => {
                                                            const urls = Array.isArray(res) ? res : [res];
                                                            setNewItem({...newItem, images: urls, imageUrl: urls[0] || ""});
                                                        }}
                                                        onRemove={(url) => setNewItem({...newItem, images: newItem.images.filter(u => u !== url), imageUrl: newItem.images.filter(u => u !== url)[0] || "" })}
                                                        maxFiles={imageLimit}
                                                        className="w-full aspect-[4/5] rounded-xl object-cover"
                                                    />
                                                </div>
                                                <Button onClick={handlePublish} disabled={isPublishing || !isSelectionValid()} className="w-full rounded-full">
                                                    {isPublishing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                                                    {editingId ? "Guardar Cambios" : "Publicar Ahora"}
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                )}
                        </DialogContent>
                    </Dialog>

            {/* Schedule Repost Dialog */}
            <Dialog open={scheduleDialogOpen} onOpenChange={setScheduleDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Publicación Exitosa</DialogTitle>
                    </DialogHeader>
                    <div className="py-4 space-y-4">
                        <div className="flex flex-col items-center justify-center p-4 bg-muted/30 rounded-lg border border-border/50 text-center">
                            <CheckCircle2 className="h-10 w-10 text-green-500 mb-2" />
                            <p className="font-medium">¿Deseas volver a publicar automáticamente?</p>
                            <p className="text-sm text-muted-foreground mt-1">
                                Tu publicación se volverá a subir al inicio de la lista automáticamente.
                            </p>
                            <p className="text-xs text-muted-foreground mt-2 bg-yellow-500/10 text-yellow-600 p-2 rounded border border-yellow-200 dark:border-yellow-900/50">
                                Nota: Esto consumirá de tu límite de cargas semanal. Si excedes el límite, te notificaremos.
                            </p>
                        </div>
                        
                        <div className="space-y-3">
                            <label className="text-sm font-medium">Repetir cada:</label>
                            <div className="flex gap-2">
                                <Input 
                                    type="number" 
                                    min={1} 
                                    max={52} 
                                    value={scheduleValue} 
                                    onChange={(e) => setScheduleValue(parseInt(e.target.value) || 1)}
                                    className="w-20"
                                />
                                <Select value={scheduleUnit} onValueChange={(v: 'WEEK' | 'MONTH') => setScheduleUnit(v)}>
                                    <SelectTrigger className="flex-1">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="WEEK">Semana(s)</SelectItem>
                                        <SelectItem value="MONTH">Mes(es)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={() => setScheduleDialogOpen(false)}>
                            Solo una vez
                        </Button>
                        <Button 
                            onClick={async () => {
                                if (!scheduledItemCandidate) return;
                                setIsScheduling(true);
                                try {
                                    const res = await fetch('/api/mercado/schedule', {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({
                                            itemId: scheduledItemCandidate,
                                            frequencyValue: scheduleValue,
                                            frequencyUnit: scheduleUnit
                                        })
                                    });
                                    if (res.ok) {
                                        // Success toast?
                                        setScheduleDialogOpen(false);
                                    }
                                } catch (error) {
                                    console.error(error);
                                } finally {
                                    setIsScheduling(false);
                                }
                            }}
                            disabled={isScheduling}
                        >
                            {isScheduling ? <Loader2 className="h-4 w-4 animate-spin" /> : "Programar"}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
            </>
        )}



            </div>

            {items.length === 0 ? (
                <div className="text-center py-20 bg-secondary/10 rounded-3xl border border-dashed border-border/40">
                    <ShoppingBag className="h-12 w-12 mx-auto text-muted-foreground opacity-20 mb-4" />
                    <p className="text-lg text-muted-foreground">No hay artículos publicados en este momento.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {groupedDisplayItems.map((item) => {
                        const isOwner = session?.user?.email === item.oficio.owner.email;
                        
                        // Handler for Report (Placeholder)
                        const handleReport = (e: any) => {
                            e.stopPropagation();
                            alert("Gracias por tu reporte. Revisaremos esta publicación.");
                        };

                        if (item.batchItems) {
                             return (
                                <Card key={item.id} className="group overflow-hidden border-none shadow-lg hover:shadow-xl transition-all duration-300 bg-card flex flex-col h-full ring-1 ring-border/20">

                                     <Accordion type="single" collapsible className="w-full h-full flex flex-col group/accordion">
                                        <AccordionItem value="items" className="border-none flex-1 flex flex-col">
                                            
                                            {/* Wrapper to allow absolute positioning of Menu OUTSIDE the Trigger button */}
                                            <div className="relative flex-1 flex flex-col">
                                                
                                                {/* MENU for Batch (Visible to Everyone) - Moved outside Trigger */}
                                                <div className="absolute top-2 right-2 z-30 bg-background/80 backdrop-blur rounded-full shadow-sm" onClick={(e) => e.stopPropagation()}>
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full hover:bg-black/10 dark:hover:bg-white/10">
                                                                <MoreVertical className="h-4 w-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end" className="w-56 p-2 rounded-xl shadow-xl border-border/10 bg-background/95 backdrop-blur-xl">
                                                            <DropdownMenuItem onClick={() => shareContent({ title: `Colección de ${item.batchItems!.length} artículos`, text: "Mira estos artículos en Mi Mercadito", url: `${window.location.origin}/mercado` })}>
                                                                <Share2 className="mr-2 h-4 w-4" /> Compartir
                                                            </DropdownMenuItem>
                                                            {isOwner ? (
                                                                <>
                                                                    <DropdownMenuItem 
                                                                        onClick={(e) => { e.stopPropagation(); handleEditItem(item); }} 
                                                                        className="p-2.5 cursor-pointer rounded-lg mb-1"
                                                                    >
                                                                        <Pencil className="mr-2 h-4 w-4 text-muted-foreground" /> Editar Publicación
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem 
                                                                        onClick={(e) => { e.stopPropagation(); handleDeleteBatch(item.batchItems!); }} 
                                                                        className="p-2.5 cursor-pointer rounded-lg text-red-600 focus:text-red-600 focus:bg-red-50 dark:focus:bg-red-900/20"
                                                                    >
                                                                        <Trash className="mr-2 h-4 w-4" /> Eliminar Publicación
                                                                    </DropdownMenuItem>
                                                                </>
                                                            ) : (
                                                                <DropdownMenuItem onClick={handleReport} className="p-2.5 cursor-pointer rounded-lg">
                                                                     <span className="flex items-center gap-2"><div className="h-2 w-2 rounded-full bg-red-500" /> Reportar Publicación</span>
                                                                </DropdownMenuItem>
                                                            )}
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>

                                                <AccordionTrigger className="p-0 hover:no-underline flex-col items-stretch flex-1 [&>svg]:hidden">
                                                     <div className="relative aspect-[4/5] overflow-hidden bg-secondary/10">
                                                        
                                                        <div className="grid grid-cols-2 h-full w-full">
                                                            {item.batchItems!.slice(0, 4).map((sub, i) => (
                                                                <img key={i} src={sub.imageUrl || "/placeholder.svg"} className="h-full w-full object-cover border-[0.5px] border-white/20" />
                                                            ))}
                                                        </div>
                                                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center backdrop-blur-[1px] transition-opacity hover:bg-black/50 group-hover:backdrop-blur-[2px]">
                                                            <div className="text-white text-center p-4">
                                                                <div className="bg-white/20 p-3 rounded-full backdrop-blur-md mb-3 w-fit mx-auto shadow-lg">
                                                                    <Layers className="h-6 w-6 text-white" />
                                                                </div>
                                                                <span className="font-bold text-lg block drop-shadow-md">{item.batchItems!.length} Artículos</span>
                                                                <div className="mt-2 text-xs font-bold bg-primary text-primary-foreground px-3 py-1.5 rounded-full shadow-md hover:scale-105 transition-transform inline-block">
                                                                    Ver Colección
                                                                </div>
                                                            </div>
                                                        </div>
                                                     </div>
                                                                 
                                                     <div className="px-4 py-3 text-left w-full bg-card z-20 relative">
                                                        <div className="flex flex-col w-full">
                                                            <div className="flex justify-between items-center mb-1">
                                                                <div className="flex items-center gap-2">
                                                                    <h3 className="font-bold text-base leading-tight">Artículos Varios</h3>
                                                                    <Badge variant="secondary" className="text-[10px] h-5 px-1.5 bg-secondary/50">{item.batchItems!.length}</Badge>
                                                                </div>
                                                                <ChevronDown className="h-5 w-5 text-muted-foreground shrink-0 transition-transform duration-200 group-data-[state=open]/accordion:rotate-180" />
                                                            </div>
                                                            <p className="text-xs text-muted-foreground truncate w-full">
                                                                {item.batchItems!.map(i => i.name).join(", ")}
                                                            </p>
                                                        </div>
                                                     </div>
                                                </AccordionTrigger>
                                            </div>
                                            
                                            <AccordionContent className="px-0 pb-0 border-t border-border/20">
                                                <div className="bg-secondary/5 px-4 pb-4 pt-2 space-y-3 max-h-[350px] overflow-y-auto">
                                                    {item.batchItems!.map((sub, i) => (
                                                        <div 
                                                            key={i} 
                                                            className="flex gap-3 items-center border-b border-border/40 pb-3 last:border-0 last:pb-0 group/item cursor-pointer hover:bg-secondary/10 p-2 rounded-lg -mx-2 transition-colors"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setSelectedItem(sub);
                                                            }}
                                                        >
                                                            <div className="relative h-12 w-12 rounded-lg overflow-hidden bg-secondary/20 shrink-0">
                                                                <img src={sub.imageUrl || "/placeholder.svg"} className="h-full w-full object-cover" />
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-sm font-semibold truncate group-hover/item:text-primary transition-colors">{sub.name}</p>
                                                                <div className="flex items-center gap-2 mt-0.5">
                                                                    {sub.price && <span className="text-xs font-bold text-foreground">${sub.price}</span>}
                                                                    <span className="text-[10px] text-muted-foreground px-1.5 py-0.5 bg-secondary rounded-sm uppercase tracking-tighter">{sub.condition}</span>
                                                                    {/* Availability Status */}
                                                                    {sub.status === 'SOLD' ? (
                                                                        <span className="text-[10px] font-bold text-red-600 bg-red-50 border border-red-100 rounded-sm px-1.5 py-0.5">Vendido</span>
                                                                    ) : (
                                                                        <span className="text-[10px] font-bold text-green-600 bg-green-50 border border-green-100 rounded-sm px-1.5 py-0.5">Disponible</span>
                                                                    )}
                                                                </div>
                                                                {sub.brand && <p className="text-[10px] text-muted-foreground truncate">{sub.brand}</p>}
                                                            </div>
                                                            
                                                            {/* Item Menu - Protected */}
                                                            {isOwner && (
                                                                <DropdownMenu>
                                                                    <DropdownMenuTrigger asChild>
                                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-full shrink-0" onClick={(e) => e.stopPropagation()}>
                                                                            <MoreVertical className="h-3.5 w-3.5" />
                                                                        </Button>
                                                                    </DropdownMenuTrigger>
                                                                    <DropdownMenuContent align="end" className="w-48 p-1 z-50">
                                                                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleToggleStatus(sub); }}>
                                                                            {sub.status === 'SOLD' ? 'Marcar Disponible' : 'Marcar Vendido'}
                                                                        </DropdownMenuItem>
                                                                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleEditItem(sub); }}>
                                                                            Editar
                                                                        </DropdownMenuItem>
                                                                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleDeleteItem(sub.id); }} className="text-red-600 focus:text-red-600">
                                                                            Eliminar
                                                                        </DropdownMenuItem>
                                                                    </DropdownMenuContent>
                                                                </DropdownMenu>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </AccordionContent>
                                        </AccordionItem>
                                     </Accordion>
                                     
                                     {/* Footer with Profile & Message Button */}
                                     <CardFooter className="p-4 pt-0 border-t border-border/20 mt-auto bg-secondary/5 z-20 relative">
                                        <div className="w-full pt-3 space-y-2">
                                            <div className="flex items-center justify-between w-full mb-2">
                                                <div 
                                                    className="inline-flex items-center gap-2 p-1 pr-3 rounded-full bg-secondary/10 border border-border/40 hover:bg-secondary/20 hover:border-border/60 transition-all cursor-pointer group/profile w-fit" 
                                                    onClick={() => router.push(`/profile/${item.oficio.owner.id}?oficioId=${item.oficio.id}`)}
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

                                                {/* Map Button - Separated and Right Aligned */}
                                                {item.oficio.latitud && (
                                                    <Button 
                                                        variant="ghost" 
                                                        size="icon" 
                                                        className="h-6 w-6 rounded-full shrink-0 hover:bg-secondary text-muted-foreground mr-1" 
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setSelectedLocationItem(item);
                                                        }}
                                                        title="Ver Ubicación"
                                                    >
                                                        <MapPin className="h-4 w-4" />
                                                    </Button>
                                                )}
                                            </div>
                                            
                                            <div className="flex gap-2">
                                                <Button 
                                                    className="flex-1 rounded-full shadow-sm h-8" 
                                                    size="sm"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleMessage(item); // Messages owner about the batch
                                                    }}
                                                >
                                                    <MessageCircle className="mr-2 h-3.5 w-3.5" /> Mensaje
                                                </Button>
                                                <div onClick={(e) => e.stopPropagation()}>
                                                    <SubscribeButton oficioId={item.oficio.id} />
                                                </div>
                                                <div onClick={(e) => e.stopPropagation()}>
                                                     <PostLikeButton id={item.id} type="item" initialIsSaved={!!item.savedBy?.length} />
                                                </div>
                                            </div>
                                        </div>
                                    </CardFooter>
                                </Card>
                             );
                        }
                        
                        // SIMPLE SINGLE ITEM
                        return (
                        <Card key={item.id} className="group overflow-hidden hover:shadow-lg transition-all border-border/40 rounded-2xl flex flex-col h-full bg-card relative">
                             {/* GLOBAL MENU (Owner & Non-Owner) */}
                             <div className="absolute top-2 right-2 z-10 bg-background/80 backdrop-blur rounded-full shadow-sm" onClick={(e) => e.stopPropagation()}>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full hover:bg-black/10 dark:hover:bg-white/10">
                                                <MoreVertical className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="w-56 p-2 rounded-xl shadow-xl border-border/10 bg-background/95 backdrop-blur-xl">
                                            <DropdownMenuItem onClick={() => shareContent({ title: item.name, text: item.description, url: `${window.location.origin}/mercado?itemId=${item.id}` })}>
                                                <Share2 className="mr-2 h-4 w-4" /> Compartir
                                            </DropdownMenuItem>
                                            {isOwner ? (
                                                <>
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
                                                </>
                                            ) : (
                                                /* Non-Owner Options */
                                                <DropdownMenuItem onClick={handleReport} className="p-2.5 cursor-pointer rounded-lg">
                                                     <span className="flex items-center gap-2"><div className="h-2 w-2 rounded-full bg-red-500" /> Reportar Publicación</span>
                                                </DropdownMenuItem>
                                            )}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>

                            <div className="aspect-[4/5] bg-secondary/20 relative overflow-hidden">
                                <div className="absolute top-2 left-2 z-10">
                                    {item.status === 'SOLD' ? (
                                        <Badge variant="destructive" className="font-bold shadow-md">VENDIDO</Badge>
                                    ) : (
                                        <Badge variant="secondary" className="bg-green-500/90 text-white hover:bg-green-600 font-bold shadow-md backdrop-blur-sm">DISPONIBLE</Badge>
                                    )}
                                </div>
                                {item.imageUrl || (item.images && item.images.length > 0) ? (
                                    <PostCarousel 
                                        images={item.images && item.images.length > 0 ? item.images : (item.imageUrl ? [item.imageUrl] : [])} 
                                        alt={item.name}
                                        className="w-full h-full object-cover transition-transform duration-500 hover:scale-105 cursor-zoom-in border-none rounded-none aspect-[4/5]"
                                        onImageClick={setSelectedImage}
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
                                <div className="flex items-center justify-between w-full">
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

                                    {/* Map Button - Separated and Right Aligned */}
                                    {item.oficio.latitud && (
                                        <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-6 w-6 rounded-full shrink-0 hover:bg-secondary text-muted-foreground" 
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedLocationItem(item);
                                            }}
                                            title="Ver Ubicación"
                                        >
                                            <MapPin className="h-4 w-4" />
                                        </Button>
                                    )}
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
                                    {(item.oficio.localidad || item.oficio.estado) && (
                                        <div className="flex items-center gap-1 text-[10px] text-muted-foreground justify-center">
                                            <MapPin className="h-3 w-3 shrink-0" />
                                            <a
                                                href={`/oficios/todos?scope=localidad&localidad=${encodeURIComponent(item.oficio.localidad || '')}&estado=${encodeURIComponent(item.oficio.estado || '')}`}
                                                onClick={e => e.stopPropagation()}
                                                className="truncate max-w-[180px] hover:text-primary hover:underline transition-colors font-medium"
                                            >
                                                {[item.oficio.localidad, item.oficio.estado].filter(Boolean).join(', ')}
                                            </a>
                                        </div>
                                    )}
                                </div>
                            </CardFooter>
                        </Card>
                    )})}
                </div>
            )}

             {/* Item Detail Dialog */}
             <Dialog open={!!selectedItem} onOpenChange={(open) => !open && setSelectedItem(null)}>
                <DialogContent className="max-w-lg overflow-y-auto max-h-[90vh]">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold">{selectedItem?.name}</DialogTitle>
                         {/* @ts-ignore */}
                         <div className="flex items-center gap-2 text-sm text-muted-foreground">
                             Vendido por <span className="font-semibold text-primary cursor-pointer hover:underline" onClick={() => router.push(`/profile/${selectedItem?.oficio.owner.id}`)}>{selectedItem?.oficio.titulo}</span>
                         </div>
                    </DialogHeader>
                    {selectedItem && (
                        <div className="space-y-4">
                            <PostCarousel 
                                images={selectedItem.images && selectedItem.images.length > 0 ? selectedItem.images : (selectedItem.imageUrl ? [selectedItem.imageUrl] : [])}
                                className="aspect-[4/5] w-full object-cover bg-black/5 rounded-xl border border-border/10 shadow-sm"
                            />
                            
                            <div className="flex justify-between items-end">
                                <div className="text-2xl font-bold text-green-700">
                                    ${selectedItem.price?.toLocaleString() || "0"}
                                </div>
                                <Badge variant="outline">{selectedItem.condition}</Badge>
                            </div>

                            <div className="bg-secondary/10 p-3 rounded-xl text-sm whitespace-pre-wrap">
                                {selectedItem.description}
                            </div>

                            {selectedItem.brand && (
                                <div className="flex gap-2">
                                    <Badge variant="secondary">{selectedItem.brand}</Badge>
                                </div>
                            )}
                            
                            <div className="flex gap-3 border-t pt-4 items-center">
                                <Button className="flex-1 rounded-full font-bold" onClick={() => handleMessage(selectedItem)}>
                                    <MessageCircle className="mr-2 h-4 w-4" /> Enviar Mensaje
                                </Button>
                                <Button variant="outline" size="icon" className="rounded-full shrink-0" onClick={() => shareContent({ title: selectedItem.name, text: selectedItem.description, url: `${window.location.origin}/mercado?itemId=${selectedItem.id}` })}>
                                    <Share2 className="h-4 w-4" />
                                </Button>
                                <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                                    <PostLikeButton id={selectedItem.id} type="item" initialIsSaved={!!selectedItem.savedBy?.length} />
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
                                                                        