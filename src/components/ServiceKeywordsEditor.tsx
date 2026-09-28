import { useState, useRef, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge"; // Ensure this import works
import { X, Plus, Tag, Check, Sparkles, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";
import { ConfirmDialog } from "@/components/ConfirmDialog";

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
    const [error, setError] = useState<string | null>(null);
    const [itemToDelete, setItemToDelete] = useState<number | null>(null);
    const [deleting, setDeleting] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const addBusyRef = useRef(false);
    const deleteBusyRef = useRef(false);

    const isLimitReached = initialKeywords.length >= maxItems;

    useEffect(() => {
        if (adding && inputRef.current) {
            inputRef.current.focus();
        }
    }, [adding]);

    const handleAdd = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        if (loading || addBusyRef.current) return;
        setError(null);
        
        if (isLimitReached) {
            setError(`Límite de ${maxItems} alcanzado.`);
            return;
        }

        const name = newItemName.trim();
        if (!name) return;

        // Check duplicates
        if (initialKeywords.some(k => k.name.toLowerCase() === name.toLowerCase())) {
            setError("Ya existe en tu lista.");
            return;
        }

        if (mode === "controlled") {
            const tempItem: CatalogItem = {
                id: Date.now(),
                name: name,
                isTemp: true
            };
            onUpdate([...initialKeywords, tempItem]);
            setNewItemName("");
            // Keep input open for rapid entry
            inputRef.current?.focus();
            return;
        }

        // Direct Mode (API)
        if (!oficioId) return;
        addBusyRef.current = true;
        setLoading(true);
        try {
            const res = await fetch(`/api/oficios/${oficioId}/catalog`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name })
            });

            if (res.status === 401) {
                window.location.href = loginWithCallback();
                return;
            }
            if (res.ok) {
                const newItem = await res.json();
                onUpdate([...initialKeywords, newItem]);
                setNewItemName("");
                inputRef.current?.focus();
            } else {
                const data = await res.json().catch(() => ({}));
                const message = typeof data.error === "string" ? data.error : "Error al guardar.";
                setError(message);
                toast.error(message);
            }
        } catch (error) {
            console.error(error);
            setError("Error de conexión.");
            toast.error("Error de conexión.");
        } finally {
            addBusyRef.current = false;
            setLoading(false);
        }
    };

    const handleDelete = async (itemId: number) => {
        if (mode === "controlled") {
             onUpdate(initialKeywords.filter(i => i.id !== itemId));
             return;
        }

        if (!oficioId || deleting || deleteBusyRef.current) return;

        deleteBusyRef.current = true;
        const previous = [...initialKeywords];
        onUpdate(initialKeywords.filter(i => i.id !== itemId));
        setDeleting(true);

        try {
            const res = await fetch(`/api/oficios/${oficioId}/catalog?itemId=${itemId}`, {
                method: "DELETE"
            });
            if (res.status === 401) {
                onUpdate(previous);
                window.location.href = loginWithCallback();
                return;
            }
            if (!res.ok) {
                onUpdate(previous);
                const data = await res.json().catch(() => ({}));
                toast.error(typeof data.error === "string" ? data.error : "Error al eliminar");
            } else {
                setItemToDelete(null);
            }
        } catch (error) {
            console.error(error);
            onUpdate(previous);
            toast.error("Error al eliminar");
        } finally {
            deleteBusyRef.current = false;
            setDeleting(false);
        }
    };

    return (
        <div className="bg-card border rounded-xl p-4 shadow-sm space-y-4 transition-all hover:border-primary/20">
             {/* Header / Counter */}
             <div className="flex justify-between items-center text-xs text-muted-foreground px-1">
                <span className="flex items-center gap-1 font-medium">
                    <Sparkles className="h-3 w-3 text-yellow-500" />
                    Tus Servicios Destacados
                </span>
                <span className={cn("px-2 py-0.5 rounded-full border", 
                    isLimitReached ? "bg-red-50 text-red-600 border-red-100" : "bg-secondary text-secondary-foreground border-transparent"
                )}>
                    {maxItems >= 999 ? "Ilimitado" : `${initialKeywords.length} / ${maxItems}`}
                </span>
             </div>

             {/* Tags Area */}
             <div className="flex flex-wrap gap-2 min-h-[60px] content-start">
                {initialKeywords.length > 0 ? (
                    initialKeywords.map((item) => (
                        <Badge 
                            key={item.id} 
                            variant="secondary"
                            className="pl-3 pr-1 py-1.5 h-auto text-sm font-normal rounded-lg gap-2 hover:bg-secondary/80 group transition-all"
                        >
                            {item.name}
                            <button 
                                type="button" 
                                onClick={() => mode === "controlled" ? handleDelete(item.id) : setItemToDelete(item.id)}
                                className="h-5 w-5 rounded-full flex items-center justify-center text-muted-foreground/50 hover:bg-background/80 hover:text-red-500 transition-colors"
                            >
                                <X className="h-3 w-3" />
                            </button>
                        </Badge>
                    ))
                ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center py-6 border-2 border-dashed rounded-lg text-muted-foreground/60 bg-muted/20 gap-2">
                        <Tag className="h-8 w-8 opacity-20" />
                        <p className="text-sm">Aún no has agregado servicios.</p>
                        <Button 
                            variant="link" 
                            size="sm" 
                            className="text-primary h-auto p-0"
                            onClick={() => setAdding(true)}
                        >
                            Comenzar a agregar
                        </Button>
                    </div>
                )}
            </div>

            {/* Input Area */}
            <div className="relative">
                {error && (
                    <div className="absolute -top-8 left-0 right-0 flex justify-center animate-in fade-in slide-in-from-bottom-2">
                         <span className="bg-red-100 text-red-600 text-xs px-3 py-1 rounded-full flex items-center gap-1 shadow-sm border border-red-200">
                             <AlertCircle className="h-3 w-3" /> {error}
                         </span>
                    </div>
                )}

                <div className="relative group">
                    <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                        <Plus className={cn("h-4 w-4 transition-colors", adding ? "text-primary" : "text-muted-foreground")} />
                    </div>
                    <input 
                        ref={inputRef}
                        type="text"
                        value={newItemName}
                        onChange={(e) => {
                            setNewItemName(e.target.value);
                            setError(null);
                        }}
                        onFocus={() => setAdding(true)}
                        onBlur={() => !newItemName && setAdding(false)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAdd();
                            }
                            if (e.key === 'Escape') {
                                setNewItemName("");
                                setAdding(false);
                                inputRef.current?.blur();
                            }
                        }}
                        placeholder={initialKeywords.length === 0 ? "Escribe un servicio (ej. Corte de Pelo)" : "Agregar otro..."}
                        className={cn(
                            "w-full pl-9 pr-20 py-2.5 rounded-full bg-secondary/30 border border-transparent transition-all outline-none",
                            "focus:bg-background focus:border-primary/30 focus:ring-4 focus:ring-primary/10",
                            "placeholder:text-muted-foreground/70 text-sm"
                        )}
                        disabled={isLimitReached}
                    />
                    <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                        {newItemName && (
                             <Button 
                                type="button"
                                size="sm" 
                                className="h-7 w-7 rounded-full p-0" 
                                onClick={handleAdd}
                                disabled={loading}
                             >
                                 {loading ? <span className="animate-spin text-xs">...</span> : <Check className="h-3.5 w-3.5" />}
                             </Button>
                        )}
                    </div>
                </div>
                
                {adding && (
                    <p className="text-[10px] text-muted-foreground text-center mt-2 animate-in fade-in">
                        Presiona <kbd className="font-sans px-1 rounded bg-muted border">Enter</kbd> para guardar
                    </p>
                )}
            </div>

            <ConfirmDialog
                open={itemToDelete !== null}
                onOpenChange={(open) => { if (!open) setItemToDelete(null); }}
                title="¿Eliminar este servicio?"
                description="Se quitará de tu lista de servicios destacados."
                confirmLabel="Eliminar"
                loading={deleting}
                onConfirm={() => { if (itemToDelete !== null) void handleDelete(itemToDelete); }}
            />
        </div>
    );
}
