"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { signIn } from "next-auth/react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { User, Briefcase, ArrowLeft, Loader2, MapPin, Upload, X, Search, Check } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { findMostSimilar } from "@/lib/stringUtils";

const LocationPickerMap = dynamic(() => import('@/components/LocationPickerMap'), {
  ssr: false,
  loading: () => <div className="h-[400px] w-full bg-muted animate-pulse flex items-center justify-center">Cargando mapa...</div>
});

import { SchedulePicker, Schedule } from "@/components/SchedulePicker";
import { processImage } from "@/lib/imageUtils";

interface Category {
  id: number;
  name: string;
  slug: string;
  group?: string;
}

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [role, setRole] = useState<"USER" | "OWNER" | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [showMapModal, setShowMapModal] = useState(false);
  
  // New Category State
  const [searchTerm, setSearchTerm] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [filteredCategories, setFilteredCategories] = useState<Category[]>([]);
  
  const [isAddingNewCategory, setIsAddingNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryGroup, setNewCategoryGroup] = useState("");
  const [availableGroups, setAvailableGroups] = useState<string[]>([]);
  
  // Similarity Check State
  const [showSimilarityDialog, setShowSimilarityDialog] = useState(false);
  const [suggestedCategory, setSuggestedCategory] = useState<Category | null>(null);
  const [pendingNewCategoryName, setPendingNewCategoryName] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [oficioData, setOficioData] = useState({
    categorySlug: "", // Deprecated but kept for type safety if needed temporarily
    categorySlugs: [] as string[],
    titulo: "",
    direccionText: "",
    facebook: "",
    instagram: "",
    telefono: "",
    descripcion: "",
    logo: "",
    lat: "",
    lng: "",
    schedule: {
        mon: { open: "09:00", close: "18:00", active: true },
        tue: { open: "09:00", close: "18:00", active: true },
        wed: { open: "09:00", close: "18:00", active: true },
        thu: { open: "09:00", close: "18:00", active: true },
        fri: { open: "09:00", close: "18:00", active: true },
        sat: { open: "10:00", close: "14:00", active: true },
        sun: { open: "00:00", close: "00:00", active: false }
    },
    servicioDomicilio: false,
    paymentMethods: [] as string[]
  });

  useEffect(() => {
    // Fetch categories for the dropdown
    fetch("/api/categories")
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setCategories(data);
          setFilteredCategories(data);
          // Extract unique groups
          const groups = Array.from(new Set(data.map((c: Category) => c.group).filter(Boolean))) as string[];
          setAvailableGroups(groups.sort());
        }
      })
      .catch(err => console.error("Error loading categories:", err));
  }, []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    setIsDropdownOpen(true);
    
    if (!value.trim()) {
        setFilteredCategories(categories);
        return;
    }

    const filtered = categories.filter(cat => 
        cat.name.toLowerCase().includes(value.toLowerCase())
    );
    setFilteredCategories(filtered);
  };

  const checkSimilarityAndAdd = () => {
    if (!searchTerm.trim()) return;

    // First check if exact match exists
    const exactMatch = categories.find(c => c.name.toLowerCase() === searchTerm.toLowerCase());
    if (exactMatch) {
       selectCategory(exactMatch);
       return;
    }

    // Check for similarity
    const match = findMostSimilar(searchTerm, categories);
    
    if (match) {
        setSuggestedCategory(match.item); // The actual Category object
        setPendingNewCategoryName(searchTerm);
        setShowSimilarityDialog(true);
    } else {
        // No conflict, proceed to add new
        startAddNewCategory(searchTerm);
    }
  };

  const startAddNewCategory = (name: string) => {
    setIsAddingNewCategory(true);
    setNewCategoryName(name);
    setSearchTerm("");
    setIsDropdownOpen(false);
  };

  const selectCategory = (category: Category) => {
    if (!oficioData.categorySlugs.includes(category.slug)) {
        setOficioData(prev => ({
            ...prev,
            categorySlugs: [...prev.categorySlugs, category.slug]
        }));
    }
    setSearchTerm("");
    setIsDropdownOpen(false);
    setIsAddingNewCategory(false);
  };

  const handleRoleSelect = (selectedRole: "USER" | "OWNER") => {
    setRole(selectedRole);
    setStep(2);
    setError(null);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.id]: e.target.value
    });
  };

  const handleOficioChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    if (e.target.id === "categorySelect") {
        const value = e.target.value;
        if (value === "new-category") {
            setIsAddingNewCategory(true);
            return;
        } else if (value) {
            setIsAddingNewCategory(false);
            if (!oficioData.categorySlugs.includes(value)) {
                setOficioData(prev => ({
                    ...prev,
                    categorySlugs: [...prev.categorySlugs, value]
                }));
            }
        }
        return;
    }

    setOficioData({
      ...oficioData,
      [e.target.id]: e.target.value
    });
  };

  const removeCategory = (slug: string) => {
    setOficioData(prev => ({
        ...prev,
        categorySlugs: prev.categorySlugs.filter(s => s !== slug)
    }));
  };

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        try {
            // Optional: Check if it's an image
            if (!file.type.startsWith('image/')) {
                alert("Por favor sube un archivo de imagen válido.");
                return;
            }
            
            // Limit initial file size if needed (e.g. 10MB) to avoid crashing browser
            if (file.size > 10 * 1024 * 1024) {
                alert("La imagen es demasiado pesada (Max 10MB).");
                return;
            }

            // Process image (resize & crop)
            const processedDataUrl = await processImage(file);
            setOficioData(prev => ({ ...prev, logo: processedDataUrl }));
        } catch (error) {
            console.error("Error processing image:", error);
            alert("Error al procesar la imagen.");
        }
    }
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (role === "OWNER") {
      setStep(3);
    } else {
      handleSubmit(e);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const payload: Record<string, unknown> = {
        ...formData,
        role
      };

      let finalCategorySlug = oficioData.categorySlug;

      if (role === "OWNER") {
        let currentSlugs = [...oficioData.categorySlugs];

        if (isAddingNewCategory) {
            if (!newCategoryName || !newCategoryGroup) {
                throw new Error("Por favor completa los datos del nuevo oficio");
            }
            // Create new category
            const catRes = await fetch("/api/categories", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: newCategoryName, group: newCategoryGroup })
            });
            
            if (!catRes.ok) throw new Error("Error al crear la categoría");
            
            const newCat = await catRes.json();
            currentSlugs.push(newCat.slug);
        }

        if (currentSlugs.length === 0) {
            throw new Error("Debes seleccionar al menos un servicio.");
        }

        payload.oficioData = {
            ...oficioData,
            categorySlugs: currentSlugs
        };
      }

      const res = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error al registrarse");
      }

      // Auto-login after registration
      const loginRes = await signIn("credentials", {
        redirect: false,
        email: formData.email,
        password: formData.password
      });

      if (loginRes?.ok && !loginRes.error) {
        // Redirect to profile
        window.location.href = '/profile';
      } else {
        // Fallback if auto-login fails
        router.push("/login?registered=true");
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] py-12 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <div className="flex justify-center mb-4">
              <Image src="/3.png" alt="FyNe Logo" width={80} height={80} className="object-contain dark:invert" />
          </div>
          {step > 1 && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="absolute left-4 top-4" 
              onClick={() => setStep(prev => (prev - 1) as 1 | 2)}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Volver
            </Button>
          )}
          <CardTitle className="text-2xl font-bold text-center pt-2">Crear una cuenta</CardTitle>
          <CardDescription className="text-center">
            {step === 1 && "Selecciona cómo quieres usar FyNe"}
            {step === 2 && "Ingresa tus datos personales"}
            {step === 3 && "Cuéntanos sobre tu negocio"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="p-3 text-sm text-red-500 bg-red-50 rounded-md text-center">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="grid grid-cols-1 gap-4 pt-2">
              <button
                onClick={() => handleRoleSelect("USER")}
                className="flex flex-col items-center justify-center p-6 border-2 rounded-3xl hover:border-primary hover:bg-secondary/50 transition-all duration-200 group"
              >
                <div className="p-4 rounded-full bg-secondary text-primary mb-4 group-hover:scale-110 transition-transform">
                  <User className="h-8 w-8" />
                </div>
                <h3 className="font-bold text-lg">Cliente</h3>
                <p className="text-sm text-muted-foreground text-center mt-1">
                  Busco servicios y profesionales
                </p>
              </button>

              <button
                onClick={() => handleRoleSelect("OWNER")}
                className="flex flex-col items-center justify-center p-6 border-2 rounded-3xl hover:border-primary hover:bg-secondary/50 transition-all duration-200 group"
              >
                <div className="p-4 rounded-full bg-secondary text-primary mb-4 group-hover:scale-110 transition-transform">
                  <Briefcase className="h-8 w-8" />
                </div>
                <h3 className="font-bold text-lg">Profesional</h3>
                <p className="text-sm text-muted-foreground text-center mt-1">
                  Ofrezco mis servicios
                </p>
              </button>
            </div>
          )}

          {step === 2 && (
            <form onSubmit={handleNextStep} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="name" className="text-sm font-medium leading-none">Nombre completo</label>
                <Input 
                  id="name" 
                  placeholder="Juan Pérez" 
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium leading-none">Correo electrónico</label>
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="juan@ejemplo.com" 
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium leading-none">Contraseña</label>
                <Input 
                  id="password" 
                  type="password" 
                  value={formData.password}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <Button className="w-full" disabled={isLoading}>
                {role === "OWNER" ? "Siguiente" : (isLoading ? "Registrando..." : "Registrarse")}
              </Button>

              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">
                    O regístrate con
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                 <Button 
                    type="button"
                    variant="outline" 
                    className="w-full bg-white text-gray-700 hover:bg-gray-50 border border-gray-300 font-medium flex items-center justify-center gap-2"
                    onClick={() => {
                        // Set cookies for registration mode
                        document.cookie = "auth_mode=register; path=/; max-age=3600";
                        document.cookie = `registration_role=${role}; path=/; max-age=3600`;
                        // Import signIn dynamically or use window.location if needed, 
                        // but since we are in a client component we can import it at the top.
                        // However, to avoid adding imports in this replace block if not present, 
                        // let's use the standard next-auth client import if available or just redirect.
                        // Actually, I need to make sure `signIn` is imported. 
                        // It is NOT imported in the original file. I will add the import in a separate step or use a full file replace if needed.
                        // For now, let's assume I'll add the import.
                        import("next-auth/react").then(({ signIn }) => {
                            signIn("google", { callbackUrl: "/profile" });
                        });
                    }}
                >
                    <svg className="h-5 w-5" aria-hidden="true" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                    </svg>
                    Google
                </Button>
                {/* <Button 
                    type="button"
                    className="w-full bg-[#1877F2] text-white hover:bg-[#1877F2]/90"
                    onClick={() => {
                        document.cookie = "auth_mode=register; path=/; max-age=3600";
                        document.cookie = `registration_role=${role}; path=/; max-age=3600`;
                        import("next-auth/react").then(({ signIn }) => {
                            signIn("facebook", { callbackUrl: "/profile" });
                        });
                    }}
                >
                    <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="facebook" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
                        <path fill="currentColor" d="M504 256C504 119 393 8 256 8S8 119 8 256c0 123.78 90.69 226.38 209.25 245V327.69h-63V256h63v-54.64c0-62.15 37-96.48 93.67-96.48 27.14 0 55.52 4.84 55.52 4.84v61h-31.28c-30.8 0-40.41 19.12-40.41 38.73V256h68.78l-11 71.69h-57.78V501C413.31 482.38 504 379.78 504 256z"></path>
                    </svg>
                    Facebook
                </Button> */}
              </div>
            </form>
          )}

          {step === 3 && role === "OWNER" && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="categorySelect" className="text-sm font-medium leading-none">Selecciona tus servicios</label>
                
                <div className="relative">
                    <div className="relative">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Buscar oficio (ej. Plomero, Electricista)..."
                            value={searchTerm}
                            onChange={handleSearchChange}
                            onFocus={() => setIsDropdownOpen(true)}
                            className="pl-9"
                        />
                    </div>

                    {isDropdownOpen && (
                        <div className="absolute z-10 w-full mt-1 bg-popover text-popover-foreground shadow-md rounded-md border max-h-[200px] overflow-auto">
                            {filteredCategories.length > 0 ? (
                                filteredCategories.map((cat) => (
                                    <div 
                                        key={cat.id} 
                                        className="px-4 py-2 hover:bg-accent hover:text-accent-foreground cursor-pointer flex items-center justify-between"
                                        onClick={() => selectCategory(cat)}
                                    >
                                        <span>{cat.name}</span>
                                        {oficioData.categorySlugs.includes(cat.slug) && <Check className="h-4 w-4 opacity-50" />}
                                    </div>
                                ))
                            ) : (
                                <div className="px-4 py-2 text-sm text-muted-foreground">No se encontraron resultados</div>
                            )}
                            
                            {searchTerm.trim() && !categories.some(c => c.name.toLowerCase() === searchTerm.toLowerCase()) && (
                                <div 
                                    className="px-4 py-2 bg-primary/5 hover:bg-primary/10 cursor-pointer text-primary font-medium border-t flex items-center gap-2"
                                    onClick={checkSimilarityAndAdd}
                                >
                                    <span>+ Agregar "{searchTerm}"</span>
                                </div>
                            )}
                        </div>
                    )}
                </div>
                
                {/* Overlay to close dropdown when clicking outside */}
                {isDropdownOpen && (
                    <div className="fixed inset-0 z-0" onClick={() => setIsDropdownOpen(false)} />
                )}

                {/* Selected Categories List */}
                <div className="flex flex-wrap gap-2 mt-2">
                    {oficioData.categorySlugs.map(slug => {
                        const cat = categories.find(c => c.slug === slug);
                        return (
                            <div key={slug} className="bg-primary/10 text-primary px-3 py-1 rounded-full text-sm flex items-center gap-2">
                                <span>{cat ? cat.name : slug}</span>
                                <button 
                                    type="button" 
                                    onClick={() => removeCategory(slug)}
                                    className="hover:text-red-500"
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </div>
                        );
                    })}
                </div>
              </div>

              {isAddingNewCategory && (
                <div className="p-4 border rounded-xl bg-secondary/10 space-y-3 animate-in fade-in slide-in-from-top-2">
                    <h4 className="font-medium text-sm">Nuevo Servicio</h4>
                    <div className="space-y-2">
                        <label className="text-xs font-medium">Sección / Grupo</label>
                        <select
                            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                            value={newCategoryGroup}
                            onChange={(e) => setNewCategoryGroup(e.target.value)}
                            required
                        >
                            <option value="">Selecciona una sección</option>
                            {availableGroups.map(g => (
                                <option key={g} value={g}>{g}</option>
                            ))}
                        </select>
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-medium">Nombre del Servicio</label>
                        <Input 
                            placeholder="Ej. Técnico en Drones"
                            value={newCategoryName}
                            onChange={(e) => setNewCategoryName(e.target.value)}
                            required
                        />
                    </div>
                </div>
              )}


              <div className="space-y-2">
                <label className="text-sm font-medium leading-none">Logo o Foto de Perfil (Opcional)</label>
                <div className="flex items-center gap-4">
                    {oficioData.logo ? (
                        <div className="relative h-20 w-20 rounded-full overflow-hidden border-2 border-primary/20">
                            <img src={oficioData.logo} alt="Logo preview" className="h-full w-full object-cover" />
                            <button 
                                type="button"
                                onClick={() => setOficioData(prev => ({ ...prev, logo: "" }))}
                                className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity"
                            >
                                <X className="h-6 w-6 text-white" />
                            </button>
                        </div>
                    ) : (
                        <div className="h-20 w-20 rounded-full bg-secondary flex items-center justify-center border-2 border-dashed border-muted-foreground/30">
                            <Upload className="h-8 w-8 text-muted-foreground" />
                        </div>
                    )}
                    <div className="flex-1">
                        <Input 
                            id="logo" 
                            type="file" 
                            accept="image/*"
                            onChange={handleLogoChange}
                            className="cursor-pointer"
                        />
                    </div>
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="titulo" className="text-sm font-medium leading-none">Nombre de la empresa</label>
                <Input 
                  id="titulo" 
                  placeholder="Ej. Carpintería Juan" 
                  value={oficioData.titulo}
                  onChange={handleOficioChange}
                  required
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="telefono" className="text-sm font-medium leading-none">Número telefónico</label>
                <Input 
                  id="telefono" 
                  placeholder="555-123-4567" 
                  value={oficioData.telefono}
                  onChange={handleOficioChange}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="facebook" className="text-sm font-medium leading-none">Facebook (Opcional)</label>
                  <Input 
                    id="facebook" 
                    placeholder="Link o usuario" 
                    value={oficioData.facebook}
                    onChange={handleOficioChange}
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="instagram" className="text-sm font-medium leading-none">Instagram (Opcional)</label>
                  <Input 
                    id="instagram" 
                    placeholder="Link o usuario" 
                    value={oficioData.instagram}
                    onChange={handleOficioChange}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="descripcion" className="text-sm font-medium leading-none">Descripción del Negocio (Opcional)</label>
                <textarea 
                  id="descripcion" 
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="Describe tus servicios, experiencia, horarios, etc."
                  value={oficioData.descripcion}
                  onChange={handleOficioChange}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium leading-none">¿Ofreces servicio a domicilio?</label>
                <div className="flex gap-4">
                    <button
                        type="button"
                        onClick={() => setOficioData(prev => ({ ...prev, servicioDomicilio: true }))}
                        className={`flex-1 py-2 px-4 rounded-lg border-2 transition-all ${
                            oficioData.servicioDomicilio 
                                ? "border-primary bg-primary/10 text-primary font-bold" 
                                : "border-muted hover:border-primary/50"
                        }`}
                    >
                        Sí
                    </button>
                    <button
                        type="button"
                        onClick={() => setOficioData(prev => ({ ...prev, servicioDomicilio: false }))}
                        className={`flex-1 py-2 px-4 rounded-lg border-2 transition-all ${
                            !oficioData.servicioDomicilio 
                                ? "border-primary bg-primary/10 text-primary font-bold" 
                                : "border-muted hover:border-primary/50"
                        }`}
                    >
                        No
                    </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium leading-none">Métodos de Pago Aceptados</label>
                <div className="grid grid-cols-2 gap-2">
                    {["Efectivo", "Tarjeta de Crédito/Débito", "Transferencia Bancaria"].map((method) => (
                        <div key={method} className="flex items-center space-x-2 border p-3 rounded-lg hover:bg-accent/5 cursor-pointer" onClick={() => {
                            setOficioData(prev => {
                                const exists = prev.paymentMethods.includes(method);
                                return {
                                    ...prev,
                                    paymentMethods: exists 
                                        ? prev.paymentMethods.filter(m => m !== method)
                                        : [...prev.paymentMethods, method]
                                };
                            });
                        }}>
                            <input 
                                type="checkbox" 
                                checked={oficioData.paymentMethods.includes(method)}
                                onChange={() => {}} // Handled by parent div click
                                className="h-4 w-4 text-primary rounded border-gray-300 focus:ring-primary"
                            />
                            <span className="text-sm">{method}</span>
                        </div>
                    ))}
                </div>
              </div>

              {/* Horario de Atención */}
              <div className="pt-2">
                <SchedulePicker 
                  value={oficioData.schedule as unknown as Schedule}
                  onChange={(newSchedule) => setOficioData(prev => ({ ...prev, schedule: newSchedule }))}
                />
              </div>

              {/* Ubicación GPS */}
              <div className="space-y-3 border-t pt-4">
                <h4 className="font-medium">Ubicación Exacta</h4>
                <p className="text-xs text-muted-foreground">Permite que los clientes te encuentren por cercanía.</p>
                
                <div className="space-y-2">
                    {/* Opción 1: No poner ubicación */}
                    <div className="flex items-center space-x-2 border p-3 rounded-lg hover:bg-accent/5 cursor-pointer" onClick={() => {
                        setOficioData(prev => ({ ...prev, lat: "", lng: "" }));
                    }}>
                        <input 
                            type="radio" 
                            name="locationOption" 
                            checked={!oficioData.lat} 
                            onChange={() => {}}
                            className="h-4 w-4 text-primary"
                        />
                        <span className="text-sm">No poner ubicación</span>
                    </div>

                    {/* Opción 2: Usar mi ubicación actual */}
                    <div className="flex items-center space-x-2 border p-3 rounded-lg hover:bg-accent/5 cursor-pointer" onClick={() => {
                        if (navigator.geolocation) {
                            navigator.geolocation.getCurrentPosition(
                                (position) => {
                                    setOficioData(prev => ({
                                        ...prev,
                                        lat: position.coords.latitude.toString(),
                                        lng: position.coords.longitude.toString()
                                    }));
                                },
                                (error) => alert("No se pudo obtener la ubicación.")
                            );
                        }
                    }}>
                        <input 
                            type="radio" 
                            name="locationOption" 
                            checked={!!oficioData.lat && !showMapModal} // Simple check, logic can be refined
                            onChange={() => {}}
                            className="h-4 w-4 text-primary"
                        />
                        <span className="text-sm">Usar mi ubicación actual</span>
                    </div>

                    {/* Opción 3: Seleccionar ubicación */}
                    <div className="flex items-center space-x-2 border p-3 rounded-lg hover:bg-accent/5 cursor-pointer" onClick={() => setShowMapModal(true)}>
                        <input 
                            type="radio" 
                            name="locationOption" 
                            checked={false} // Always false here, map selection sets coords
                            onChange={() => {}}
                            className="h-4 w-4 text-primary"
                        />
                        <span className="text-sm">Seleccionar ubicación en el mapa</span>
                    </div>
                </div>

                {oficioData.lat && (
                    <p className="text-xs text-green-600 font-medium text-center mt-2">
                        <MapPin className="inline h-3 w-3 mr-1" />
                        Ubicación seleccionada: {parseFloat(oficioData.lat).toFixed(4)}, {parseFloat(oficioData.lng).toFixed(4)}
                    </p>
                )}
              </div>

              {/* Modal del Mapa */}
              {showMapModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-background rounded-xl shadow-xl w-full max-w-2xl overflow-hidden">
                        <div className="p-4 border-b flex justify-between items-center">
                            <h3 className="font-bold text-lg">Seleccionar Ubicación</h3>
                            <Button variant="ghost" size="sm" onClick={() => setShowMapModal(false)}>X</Button>
                        </div>
                        <div className="p-4">
                            <LocationPickerMap 
                                initialLat={oficioData.lat ? parseFloat(oficioData.lat) : undefined}
                                initialLng={oficioData.lng ? parseFloat(oficioData.lng) : undefined}
                                onLocationSelect={(lat, lng) => {
                                    setOficioData(prev => ({
                                        ...prev,
                                        lat: lat.toString(),
                                        lng: lng.toString()
                                    }));
                                    // Don't close immediately, let user confirm visually or click X/Confirm
                                }}
                            />
                            <p className="text-xs text-muted-foreground mt-2 text-center">
                                Haz clic en el mapa para marcar tu ubicación.
                            </p>
                        </div>
                        <div className="p-4 border-t flex justify-end">
                            <Button onClick={() => setShowMapModal(false)}>Confirmar Ubicación</Button>
                        </div>
                    </div>
                </div>
              )}
              
              <Button className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Registrando...
                  </>
                ) : (
                  "Finalizar Registro"
                )}
              </Button>
            </form>
          )}
        </CardContent>
        <CardFooter className="flex flex-col space-y-2">
          <div className="text-sm text-center text-muted-foreground">
            ¿Ya tienes una cuenta?{" "}
            <Link href="/login" className="text-primary hover:underline">
              Inicia sesión
            </Link>
          </div>
        </CardFooter>
      </Card>

      <AlertDialog open={showSimilarityDialog} onOpenChange={setShowSimilarityDialog}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>¿Quizás quisiste decir...?</AlertDialogTitle>
                <AlertDialogDescription>
                    Hemos encontrado un oficio similar al que intentas agregar: <br/>
                    <span className="font-bold text-lg text-primary block mt-2">{suggestedCategory?.name}</span>
                    <br/>
                    Para evitar duplicados, te sugerimos usar este oficio existente.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel onClick={() => {
                    setShowSimilarityDialog(false);
                    startAddNewCategory(pendingNewCategoryName);
                }}>
                    No, es diferente
                </AlertDialogCancel>
                <AlertDialogAction onClick={() => {
                    if (suggestedCategory) {
                        selectCategory(suggestedCategory);
                    }
                    setShowSimilarityDialog(false);
                }}>
                    Sí, usar este
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
