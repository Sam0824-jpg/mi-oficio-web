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
import { User, Briefcase, ArrowLeft, Loader2, MapPin, Upload, X, Search, Check, Store } from "lucide-react";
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

import { LocationSection } from "@/components/profile/LocationSection";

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
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [role, setRole] = useState<"USER" | "OWNER" | null>(null);
  const [isMercadito, setIsMercadito] = useState(false);
  const [plan, setPlan] = useState<string>(""); // NEW STATE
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
    googleMapsUrl: "", // NEW FIELD
    facebook: "",
    instagram: "",
    telefono: "",
    whatsapp: "",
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

  const handleRoleSelect = (selectedRole: "USER" | "OWNER" | "MERCADITO") => {
    if (selectedRole === "MERCADITO") {
        setRole("OWNER");
        setIsMercadito(true);
        setStep(2); // Go to Plan Selection
    } else {
        setRole(selectedRole);
        setIsMercadito(false);
        if (selectedRole === "OWNER") {
            setStep(2); // Go to Plan Selection
        } else {
            setStep(3); // Go to Account Details (User skips Plan)
        }
    }
    setError(null);
  };

  const handlePlanSelect = (selectedPlan: string) => {
      setPlan(selectedPlan);
      // Set cookie for Google Auth fallback
      document.cookie = `registration_plan=${selectedPlan}; path=/; max-age=3600`;
      setStep(3); // Go to Account Details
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
      setStep(4); // Go to Profile Setup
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
        role,
        planType: plan // Send selected plan
      };

      if (role === "OWNER") {
        let currentSlugs = [...oficioData.categorySlugs];

        // Logic for Mercadito: Auto-assign "Ventas" (or similar)
        if (isMercadito) {
             // Ensure mi-mercadito tag is present without removing user selections
             if (!currentSlugs.includes("mi-mercadito")) {
                 currentSlugs.push("mi-mercadito");
             }
        } else {
            // Normal Professional Logic
            if (isAddingNewCategory) {
                if (!newCategoryName || !newCategoryGroup) {
                    throw new Error("Por favor completa los datos del nuevo oficio");
                }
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
        }

        payload.oficioData = {
            ...oficioData,
            categorySlugs: currentSlugs,
            isMercadito // Optional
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

      // Auto-login
      const loginRes = await signIn("credentials", {
        redirect: false,
        email: formData.email,
        password: formData.password
      });

      if (loginRes?.ok && !loginRes.error) {
        // PAYMENT LOGIC: Check if selected plan requires payment
        const planPriceMap: Record<string, string | undefined> = {
            "PROFESSIONAL_BASIC": process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_BASIC,
            "PROFESSIONAL_PREMIUM": process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_PREMIUM,
            "MERCADITO_BASIC": process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_BASIC,
            "MERCADITO_PREMIUM": process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_PREMIUM,
        };

        console.log("DEBUG: Plan Selected:", plan);
        console.log("DEBUG: Env Var MERCADITO_BASIC:", process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_BASIC);
        
        const priceId = planPriceMap[plan];
        console.log("DEBUG: Resolved PriceID:", priceId);

        if (priceId) {
            try {
                // Create Stripe Checkout Session
                const stripeRes = await fetch("/api/stripe/checkout", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ priceId, planType: plan })
                });
                
                const stripeData = await stripeRes.json();
                
                if (stripeData.url) {
                    window.location.href = stripeData.url;
                    return; // Stop execution to allow redirect
                } else {
                    console.error("No Stripe URL returned");
                    throw new Error("Error al iniciar el pago: No se recibió enlace de pago.");
                }
            } catch (stripeError) {
                console.error("Stripe Checkout Error:", stripeError);
                // If payment fails, we shouldn't just redirect to profile for paid plans
                // We should probably alert the user
                throw new Error("Error al procesar el pago. Por favor intenta más tarde o contacta soporte.");
            }
        } else if (plan && plan !== "PROFESSIONAL_FREE" && plan !== "MERCADITO_FREE") {
            // Paid plan selected but no Price ID configured
            console.error("Missing Stripe Price ID for plan:", plan);
            throw new Error("Error de configuración del sistema de pagos. Por favor selecione un plan gratuito por ahora o contacte soporte.");
        }

        // Default Redirect (Free plans or error)
        window.location.href = '/profile';
      } else {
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
              onClick={() => setStep(prev => (prev - 1) as 1 | 2 | 3)}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Volver
            </Button>
          )}
          <CardTitle className="text-2xl font-bold text-center pt-2">Crear una cuenta</CardTitle>
          <CardDescription className="text-center">
            {step === 1 && "Selecciona cómo quieres usar FyNe"}
            {step === 2 && "Elige el plan ideal para ti"}
            {step === 3 && "Ingresa tus datos personales"}
            {step === 4 && (isMercadito ? "Configura tu Mercadito" : "Cuéntanos sobre tu negocio")}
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

              <button
                onClick={() => handleRoleSelect("MERCADITO")}
                className="flex flex-col items-center justify-center p-6 border-2 rounded-3xl hover:border-primary hover:bg-secondary/50 transition-all duration-200 group"
              >
                <div className="p-4 rounded-full bg-secondary text-primary mb-4 group-hover:scale-110 transition-transform">
                  <Store className="h-8 w-8" />
                </div>
                <h3 className="font-bold text-lg">Mi Mercadito</h3>
                <p className="text-sm text-muted-foreground text-center mt-1">
                  Vende tus productos
                </p>
              </button>
            </div>
          )}



          {step === 2 && role === "OWNER" && (
            <div className="space-y-4 pt-2">
                {isMercadito ? (
                    // PLANES MERCADITO
                    <div className="grid gap-4">
                        <div 
                            onClick={() => handlePlanSelect("MERCADITO_FREE")}
                            className="border-2 rounded-xl p-4 cursor-pointer hover:border-primary hover:bg-secondary/10 transition-all"
                        >
                            <div className="flex justify-between items-center mb-2">
                                <h3 className="font-bold text-lg">Mercadito Gratis</h3>
                                <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full font-bold">GRATIS</span>
                            </div>
                            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                                <li>Publica hasta 5 productos</li>
                                <li>Perfil básico</li>
                                <li>1 Publicación por semana</li>
                                <li>Máx 2 imágenes por publicación</li>
                                <li>Sin galería de perfil</li>
                            </ul>
                        </div>
                        <div 
                            onClick={() => handlePlanSelect("MERCADITO_BASIC")}
                            className="border-2 rounded-xl p-4 cursor-pointer hover:border-primary hover:bg-secondary/10 transition-all"
                        >
                            <div className="flex justify-between items-center mb-2">
                                <h3 className="font-bold text-lg">Mercadito Básico</h3>
                                <span className="text-primary font-bold">$50 / mes</span>
                            </div>
                            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                                <li>Sin botón de empleos/inicio</li>
                                <li>10 imágenes por semana</li>
                                <li>Galería de 3 imágenes</li>
                                <li>Publica hasta 20 productos</li>
                            </ul>
                        </div>
                        <div 
                            onClick={() => handlePlanSelect("MERCADITO_PREMIUM")}
                            className="border-2 border-primary/20 rounded-xl p-4 cursor-pointer hover:border-primary hover:bg-secondary/10 transition-all relative overflow-hidden"
                        >
                             <div className="absolute top-0 right-0 bg-primary text-primary-foreground text-xs px-3 py-1 rounded-bl-xl font-bold">
                                RECOMENDADO
                            </div>
                            <div className="flex justify-between items-center mb-2">
                                <h3 className="font-bold text-lg">Mercadito Pro</h3>
                                <span className="text-primary font-bold">$100 / mes</span>
                            </div>
                            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                                <li>Perfil Verificado (Palomita Azul)</li>
                                <li>Preferencia en publicaciones</li>
                                <li>20 imágenes por semana</li>
                                <li>Galería de 6 imágenes</li>
                                <li>Productos ilimitados</li>
                            </ul>
                        </div>
                    </div>
                ) : (
                    // PLANES PROFESIONAL
                    <div className="grid gap-4">
                        <div 
                            onClick={() => handlePlanSelect("PROFESSIONAL_FREE")}
                            className="border-2 rounded-xl p-4 cursor-pointer hover:border-primary hover:bg-secondary/10 transition-all"
                        >
                            <div className="flex justify-between items-center mb-2">
                                <h3 className="font-bold text-lg">Profesional Gratis</h3>
                                <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full font-bold">GRATIS</span>
                            </div>
                            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                                <li>Creación de cuenta profesional</li>
                                <li>Aparece en búsquedas</li>
                                <li>Solo 1 oficio en el perfil</li>
                                <li>Sin opción de subir productos</li>
                                <li>No puede publicar anuncios</li>
                                <li>No recibe reseñas</li>
                                <li>Sin galería de imágenes</li>
                                <li>Sin agenda</li>
                            </ul>
                        </div>
                        <div 
                            onClick={() => handlePlanSelect("PROFESSIONAL_BASIC")}
                            className="border-2 rounded-xl p-4 cursor-pointer hover:border-primary hover:bg-secondary/10 transition-all"
                        >
                            <div className="flex justify-between items-center mb-2">
                                <h3 className="font-bold text-lg">Profesional Básico</h3>
                                <span className="text-primary font-bold">$75 / mes</span>
                            </div>
                            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                                <li>Publicar hasta 3 empleos/semana</li>
                                <li>Hasta 3 perfiles de oficio</li>
                                <li>Galería (5 fotos)</li>
                                <li>Chat y Mensajes habilitados</li>
                                <li>Recibir reseñas y comentarios</li>
                                <li>Agenda habilitada</li>
                                <li>Agregar Servicios/Productos</li>
                                <li>2 Perfiles por cuenta</li>
                            </ul>
                        </div>
                         <div 
                            onClick={() => handlePlanSelect("PROFESSIONAL_PREMIUM")}
                            className="border-2 border-primary/20 rounded-xl p-4 cursor-pointer hover:border-primary hover:bg-secondary/10 transition-all relative overflow-hidden"
                        >
                            <div className="absolute top-0 right-0 bg-primary text-primary-foreground text-xs px-3 py-1 rounded-bl-xl font-bold">
                                RECOMENDADO
                            </div>
                            <div className="flex justify-between items-center mb-2">
                                <h3 className="font-bold text-lg">Profesional Pro</h3>
                                <span className="text-primary font-bold">$150 / mes</span>
                            </div>
                            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                                <li>Perfil Verificado (Palomita Azul)</li>
                                <li>Prioridad en búsquedas (Aparece primero)</li>
                                <li>Galería Ilimitada</li>
                                <li>Publicaciones ilimitadas</li>
                                <li>Más de 3 Oficios (Ilimitados)</li>
                                <li>Más de 3 Perfiles por cuenta</li>
                                <li>Incluye cuenta "Mi Mercadito"</li>
                            </ul>
                        </div>
                    </div>
                )}
            </div>
          )}

          {step === 3 && (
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
                        document.cookie = "auth_mode=register; path=/; max-age=3600";
                        document.cookie = `registration_role=${role}; path=/; max-age=3600`;
                        // Ensure plan is set if already selected
                        if (plan) {
                             document.cookie = `registration_plan=${plan}; path=/; max-age=3600`;
                        }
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
              </div>
            </form>
          )}



          {step === 4 && role === "OWNER" && (
            <form onSubmit={handleSubmit} className="space-y-4">
              
                  <div className="space-y-2">
                    <label htmlFor="categorySelect" className="text-sm font-medium leading-none">{isMercadito ? "Selecciona tus productos" : "Selecciona tus servicios"}</label>
                    <div className="relative">
                        <div className="relative">
                            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder={isMercadito ? "Buscar producto (ej. Ropa, Comida)..." : "Buscar oficio (ej. Plomero, Electricista)..."}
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
                    
                     {isDropdownOpen && (
                        <div className="fixed inset-0 z-0" onClick={() => setIsDropdownOpen(false)} />
                    )}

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
                     <h4 className="font-medium text-sm">{isMercadito ? "Nuevo Producto" : "Nuevo Servicio"}</h4>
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
                            <label className="text-xs font-medium">{isMercadito ? "Nombre del Producto" : "Nombre del Servicio"}</label>
                            <Input 
                                placeholder={isMercadito ? "Ej. Ropa Deportiva" : "Ej. Técnico en Drones"}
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
                <label htmlFor="titulo" className="text-sm font-medium leading-none">
                    {isMercadito ? "Nombre de tu Puesto / Tienda" : "Nombre de la empresa"}
                </label>
                <Input 
                  id="titulo" 
                  placeholder={isMercadito ? "Ej. Antojitos Mary" : "Ej. Carpintería Juan"}
                  value={oficioData.titulo}
                  onChange={handleOficioChange}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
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
                  <div className="space-y-2">
                    <label htmlFor="whatsapp" className="text-sm font-medium leading-none">WhatsApp (Opcional)</label>
                    <Input 
                      id="whatsapp" 
                      placeholder="https://wa.me/521..." 
                      value={oficioData.whatsapp}
                      onChange={handleOficioChange}
                    />
                  </div>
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
                <label htmlFor="descripcion" className="text-sm font-medium leading-none">Descripción (Opcional)</label>
                <textarea 
                  id="descripcion" 
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder={isMercadito ? "Vendo ropa..." : "Describe tus servicios, experiencia, horarios, etc."}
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

              <div className="pt-2">
                <SchedulePicker 
                  value={oficioData.schedule as unknown as Schedule}
                  onChange={(newSchedule) => setOficioData(prev => ({ ...prev, schedule: newSchedule }))}
                />
              </div>

              <div className="space-y-3 border-t pt-4">
                <LocationSection 
                    lat={oficioData.lat} 
                    lng={oficioData.lng} 
                    direccionText={oficioData.direccionText}
                    googleMapsUrl={oficioData.googleMapsUrl}
                    onLocationChange={(data: any) => setOficioData((prev: any) => ({ ...prev, ...data }))}
                />
              </div>
              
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
