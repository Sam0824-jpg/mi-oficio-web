"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, Search, MapPin, Star, Briefcase } from "lucide-react";
import { Card } from "@/components/ui/card";
import { CategoryIcon } from "@/components/CategoryIcon";
import { cn, normalizeText } from "@/lib/utils";
import { RequestServiceButton } from "@/components/RequestServiceButton";

interface Category {
  slug: string;
  nombre: string;
  cantidad: number;
}

interface OficioResult {
  id: number;
  ownerId: number;
  titulo: string;
  descripcion: string;
  avgRating: number;
  minPrice: number;
}

interface CategoryListProps {
  groupedCategories: Record<string, Category[]>;
  groupOrder: string[];
}

export function CategoryList({ groupedCategories, groupOrder }: CategoryListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    [groupOrder[0]]: true
  });
  const [recentCategories, setRecentCategories] = useState<Category[]>([]);
  const [showAllRecents, setShowAllRecents] = useState(false);
  
  // Business Search State
  const [matchingOficios, setMatchingOficios] = useState<OficioResult[]>([]);
  const [isSearchingOficios, setIsSearchingOficios] = useState(false);

  // Search Effect
  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchTerm.length > 2) {
        setIsSearchingOficios(true);
        try {
          const res = await fetch(`/api/search?query=${encodeURIComponent(searchTerm)}`);
          if (res.ok) {
            const data = await res.json();
            setMatchingOficios(data);
          }
        } catch (error) {
          console.error("Error searching oficios:", error);
        } finally {
          setIsSearchingOficios(false);
        }
      } else {
        setMatchingOficios([]);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm]);

  // Load recents from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("recent_categories");
    if (saved) {
      try {
        setRecentCategories(JSON.parse(saved));
      } catch (e) {
        console.error("Error parsing recent categories", e);
      }
    }
  }, []);

  const saveRecent = (cat: Category) => {
    // Store up to 20 recent items, but only show 5 by default
    const newRecents = [cat, ...recentCategories.filter(c => c.slug !== cat.slug)].slice(0, 20);
    setRecentCategories(newRecents);
    localStorage.setItem("recent_categories", JSON.stringify(newRecents));
  };

  const toggleGroup = (groupName: string) => {
    setOpenGroups(prev => ({
      ...prev,
      [groupName]: !prev[groupName]
    }));
  };

  // Filter logic
  const filteredGroups = groupOrder.map(groupName => {
    const cats = groupedCategories[groupName] || [];
    if (!searchTerm) return { groupName, cats, hasMatch: true };

    const filteredCats = cats.filter(cat => 
      normalizeText(cat.nombre).includes(normalizeText(searchTerm))
    );
    
    return {
      groupName,
      cats: filteredCats,
      hasMatch: filteredCats.length > 0
    };
  }).filter(group => group.hasMatch && group.cats.length > 0);

  // Hardcoded popular categories
  const popularCategories = [
    { slug: "plomero", nombre: "Plomero", cantidad: 0 },
    { slug: "electricista", nombre: "Electricista", cantidad: 0 },
    { slug: "mecanico", nombre: "Mecánico", cantidad: 0 },
    { slug: "limpieza", nombre: "Limpieza", cantidad: 0 },
    { slug: "carpintero", nombre: "Carpintero", cantidad: 0 },
  ];

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      
      {/* Search Bar */}
      <div className="relative max-w-2xl mx-auto mb-8">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-5 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Buscar una categoría..."
              className="w-full pl-12 pr-4 py-4 rounded-full border border-border/40 bg-secondary/30 text-foreground placeholder:text-muted-foreground/70 shadow-sm focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50 transition-all text-base"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button 
            className="px-8 py-4 rounded-full bg-foreground text-background font-medium hover:opacity-90 transition-opacity shadow-md min-w-[120px]"
            onClick={() => {}} 
          >
            Buscar
          </button>
        </div>
      </div>

      {/* Favorites & Recents Section (Only show when not searching) */}
      {!searchTerm && (
        <div className="grid md:grid-cols-2 gap-8 mb-12">
            {/* Most Searched */}
            <div className="space-y-4">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                    <span className="text-yellow-500">★</span> Más Buscados
                </h3>
                <div className="flex flex-wrap gap-2">
                    {popularCategories.slice(0, 3).map(cat => (
                        <Link 
                            key={cat.slug} 
                            href={`/oficios/${cat.slug}`}
                            onClick={() => saveRecent(cat)}
                            className="px-4 py-2 rounded-full bg-secondary/50 hover:bg-primary/10 hover:text-primary transition-colors text-sm font-medium border border-transparent hover:border-primary/20"
                        >
                            {cat.nombre}
                        </Link>
                    ))}
                </div>
            </div>

            {/* Recents */}
            {recentCategories.length > 0 && (
                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <h3 className="font-semibold text-lg flex items-center gap-2">
                            <span className="text-blue-500">↺</span> Recientes
                        </h3>
                        {recentCategories.length > 5 && (
                            <button 
                                onClick={() => setShowAllRecents(!showAllRecents)}
                                className="text-xs text-primary hover:underline font-medium"
                            >
                                {showAllRecents ? "Ver menos" : "Ver todos"}
                            </button>
                        )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {(showAllRecents ? recentCategories : recentCategories.slice(0, 5)).map(cat => (
                            <Link 
                                key={cat.slug} 
                                href={`/oficios/${cat.slug}`}
                                onClick={() => saveRecent(cat)} // Update order on click
                                className="px-4 py-2 rounded-full bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors text-sm border border-border/50"
                            >
                                {cat.nombre}
                            </Link>
                        ))}
                    </div>
                </div>
            )}
        </div>
      )}

      <div className="space-y-4">
        
        {/* Business Results Section */}
        {searchTerm && matchingOficios.length > 0 && (
            <div className="mb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <Briefcase className="h-5 w-5 text-primary" />
                    Profesionales / Negocios
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {matchingOficios.map((oficio) => (
                        <Card key={oficio.id} className="h-full hover:shadow-lg transition-all duration-300 border-border/40 hover:border-primary/50 group overflow-hidden flex flex-col">
                            <div className="p-5 space-y-3 flex-1">
                                <Link href={`/profile/${oficio.ownerId}`} className="block">
                                    <div className="flex justify-between items-start">
                                        <h3 className="font-bold text-lg group-hover:text-primary transition-colors line-clamp-1">{oficio.titulo}</h3>
                                        <div className="flex items-center gap-1 text-xs font-bold bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full">
                                            <Star className="h-3 w-3 fill-current" /> {oficio.avgRating.toFixed(1)}
                                        </div>
                                    </div>
                                    <p className="text-sm text-muted-foreground line-clamp-2 mt-2">{oficio.descripcion}</p>
                                </Link>
                            </div>
                            <div className="p-4 pt-0 mt-auto flex gap-2 items-center border-t border-border/40 bg-secondary/5">
                                <div className="flex-1">
                                    <RequestServiceButton oficioId={oficio.id} oficioName={oficio.titulo} />
                                </div>
                                <Link href={`/profile/${oficio.ownerId}`} className="text-xs font-medium text-muted-foreground hover:text-primary whitespace-nowrap px-2">
                                    Ver Perfil →
                                </Link>
                            </div>
                        </Card>
                    ))}
                </div>
                <div className="my-6 border-b border-border/40"></div>
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <Search className="h-5 w-5 text-primary" />
                    Categorías Coincidentes
                </h2>
            </div>
        )}

        {filteredGroups.map(({ groupName, cats }) => {
          // If searching, always open. Otherwise use state.
          const isOpen = searchTerm ? true : openGroups[groupName];

          return (
            <div key={groupName} className="border border-border/40 rounded-3xl overflow-hidden bg-card/50 shadow-sm transition-all duration-200 hover:border-border/80">
              <button
                onClick={() => !searchTerm && toggleGroup(groupName)}
                className={cn(
                  "w-full flex items-center justify-between p-5 md:p-6 text-left transition-colors",
                  !searchTerm && "hover:bg-accent/5",
                  searchTerm && "cursor-default"
                )}
              >
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "h-10 w-10 rounded-full flex items-center justify-center transition-colors shrink-0",
                    isOpen ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                  )}>
                    {searchTerm ? <Search className="h-5 w-5" /> : (isOpen ? <ChevronUp className="h-6 w-6" /> : <ChevronDown className="h-6 w-6" />)}
                  </div>
                  <h2 className="text-lg md:text-xl font-bold tracking-tight">{groupName}</h2>
                </div>
                <span className="text-xs font-medium bg-secondary/80 text-secondary-foreground px-3 py-1.5 rounded-full ml-2 shrink-0">
                  {cats.length} oficios
                </span>
              </button>

              {isOpen && (
                <div className="p-6 pt-0 animate-in slide-in-from-top-2 duration-200">
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 mt-2">
                    {cats.map((cat) => (
                      <Link 
                        key={cat.slug} 
                        href={`/oficios/${cat.slug}`} 
                        onClick={() => saveRecent(cat)}
                        className="group"
                      >
                        <Card className="h-full bg-background/50 border-border/40 hover:border-primary/50 hover:bg-accent/5 transition-all duration-200 flex items-center p-4 gap-4 rounded-2xl">
                          <div className="p-2.5 rounded-full bg-secondary/50 text-foreground group-hover:scale-110 group-hover:bg-primary/10 group-hover:text-primary transition-all duration-200 shrink-0">
                            <CategoryIcon slug={cat.slug} className="h-5 w-5" />
                          </div>
                          <div className="overflow-hidden">
                            <h3 className="font-semibold text-sm capitalize truncate group-hover:text-primary transition-colors">{cat.nombre}</h3>
                            <p className="text-xs text-muted-foreground truncate">{cat.cantidad} profesionales</p>
                          </div>
                        </Card>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        
        {filteredGroups.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            No se encontraron categorías que coincidan con &quot;{searchTerm}&quot;
          </div>
        )}
      </div>
    </div>
  );
}
