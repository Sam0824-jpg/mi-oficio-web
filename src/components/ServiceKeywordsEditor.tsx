"use client";

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { X, Plus, Tag, Check } from "lucide-react";

export interface CatalogItem {
    id: number;
    name: string;
    isTemp?: boolean;
}

interface ServiceKeywordsEditorProps {
    oficioId?: number;
    initialKeywords: CatalogItem[];
    onUpdate: (items: CatalogItem[]) => void;
    mode?: "direct" | "controlled";
    maxItems?: number;
}

export function ServiceKeywordsEditor({ 
    oficioId, 
    initialKeywords, 
    onUpdate, 
    mode = "direct",
    maxItems = 999
}: ServiceKeywordsEditorProps) {
    const [newItemName, setNewItemName] = useState("");
    const [adding, setAdding] = useState(false);
    const [loading, setLoading] = useState(false);

    const [showSuccess, setShowSuccess] = useState(false);

    const isLimitReached = initialKeywords.length >= maxItems;

    const handleAdd = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        
        if (isLimitReached) {
            alert(`Has alcanzado el límite de ${maxItems} servicios para tu plan.`);
            return;
        }

        const name = newItemName.trim();
        if (!name) return;

        // Check duplicates
        if (initialKeywords.some(k => k.name.toLowerCase() === name.toLowerCase())) {
            alert("Este servicio ya está en tu lista.");
            return;
        }

        if (mode === "controlled") {
            // Local update only
            const tempItem: CatalogItem = {
                id: Date.now(), // Temp ID
                name: name,
                isTemp: true
            };
            onUpdate([...initialKeywords, tempItem]);
            setNewItemName("");
            setAdding(false);
            return;
        }

        // Direct Mode (API)
        if (!oficioId) return;
        setLoading(true);
        try {
            const res = await fetch(`/api/oficios/${oficioId}/catalog`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name })
            });

            if (res.ok) {
                const newItem = await res.json();
                onUpdate([...initialKeywords, newItem]);
                setNewItemName("");
                setAdding(false);
                setShowSuccess(true);
                setTimeout(() => setShowSuccess(false), 3000);
            } else {
                alert("Error al agregar el servicio");
            }
        } catch (error) {
            console.error(error);
            alert("Error de conexión");
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (itemId: number) => {
        if (mode === "controlled") {
             onUpdate(initialKeywords.filter(i => i.id !== itemId));
             return;
        }

        if (!confirm("¿Eliminar este servicio?")) return;
        if (!oficioId) return;

        // Optimistic update
        const previous = [...initialKeywords];
        onUpdate(initialKeywords.filter(i => i.id !== itemId));

        try {
            const res = await fetch(`/api/oficios/${oficioId}/catalog?itemId=${itemId}`, {
                method: "DELETE"
            });

            if (!res.ok) {
                onUpdate(previous);
                alert("Error al eliminar");
            }
        } catch (error) {
            console.error(error);
            onUpdate(previous);
            alert("Error de conexión");
        }
    };

    return (
        <div className="space-y-4">
             <div className="flex flex-wrap gap-2">
                {initialKeywords.length > 0 ? (
                    initialKeywords.map((item) => (
                        <div key={item.id} className="flex items-center gap-1 bg-primary/10 text-primary px-3 py-1.5 rounded-full text-sm font-medium border border-primary/20 transition-all hover:bg-primary/20">
                            <span>{item.name}</span>
                            <button 
                                type="button" 
                                onClick={() => handleDelete(item.id)}
                                className="ml-1 text-primary/60 hover:text-red-500 transition-colors p-0.5"
                                aria-label="Eliminar"
                            >
                                <X className="h-3 w-3" />
                            </button>
                        </div>
                    ))
                ) : (
                    <p className="text-sm text-muted-foreground italic">
                        No hay servicios agregados.
                    </p>
                )}
                
                {!adding && (
                    <div className="flex items-center gap-2">
                        {isLimitReached ? (
                             <span className="text-xs text-amber-600 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full flex items-center gap-2">
                                <Tag className="h-3 w-3" /> Límite alcanzado ({maxItems})
                             </span>
                        ) : (
                            <Button 
                                type="button" 
                                variant="outline" 
                                size="sm" 
                                className="rounded-full gap-1 border-dashed text-muted-foreground hover:text-foreground"
                                onClick={() => setAdding(true)}
                            >
                                <Plus className="h-3 w-3" /> Agregar
                            </Button>
                        )}
                        {showSuccess && (
                            <span className="text-green-600 text-xs font-medium flex items-center gap-1 animate-in fade-in zoom-in duration-300">
                                <Check className="h-3 w-3" /> Guardado
                            </span>
                        )}
                    </div>
                )}
            </div>

            {adding && (
                 <div className="flex gap-2 items-center animate-in fade-in zoom-in duration-200">
                    <div className="relative flex-1 max-w-sm">
                        <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <input 
                            autoFocus
                            type="text"
                            value={newItemName}
                            onChange={(e) => setNewItemName(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAdd();
                                }
                            }}
                            placeholder="Ej. Manicura, Frenos..."
                            className="w-full pl-9 pr-4 py-2 rounded-full border border-input bg-background/50 focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm"
                        />
                    </div>
                    <div className="flex gap-1">
                        <Button 
                            type="button" 
                            onClick={(e) => handleAdd(e)} 
                            size="sm" 
                            className="rounded-full" 
                            disabled={loading || !newItemName.trim()}
                        >
                            {loading ? "..." : "Agregar"}
                        </Button>
                        <Button 
                            type="button" 
                            variant="ghost" 
                            size="sm" 
                            className="rounded-full w-8 h-8 p-0 text-muted-foreground hover:text-red-500"
                            onClick={() => {
                                setAdding(false);
                                setNewItemName("");
                            }}
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                 </div>
            )}
        </div>
    );
}
