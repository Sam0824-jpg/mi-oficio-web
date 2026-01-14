"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { signIn, useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { User, Briefcase, ArrowLeft, Loader2, Store, Check } from "lucide-react";

import { SubscriptionPlans } from "@/components/SubscriptionPlans";

export default function RegisterPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  
  // Step 1: Auth (Login/Register)
  // Step 2: Role Selection
  // Step 3: Plan Selection (Professional or Mercadito)
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [role, setRole] = useState<"USER" | "OWNER" | null>(null);
  const [isMercadito, setIsMercadito] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auth Form State
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: ""
  });

  // Effect to handle navigation based on session status
  useEffect(() => {
    // Set auth_mode cookie to allow registration via Social Auth
    document.cookie = "auth_mode=register; path=/; max-age=3600";

    if (status === "authenticated") {
        // If logged in, move to Role Selection (Step 2) automatically if strictly on step 1
        if (step === 1) {
            setStep(2);
        }
    }
  }, [status, step]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.id]: e.target.value
    });
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
        // Create basic USER account
        const res = await fetch("/api/users", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...formData, role: "USER" }) 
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
            setStep(2); // Move to Role Selection
        } else {
             // Should not happen if registration worked, but fallback
             router.push("/login");
        }

    } catch (err: any) {
        setError(err.message || "Ocurrió un error");
    } finally {
        setIsLoading(false);
    }
  };

  const handleRoleSelect = (selectedRole: "USER" | "OWNER" | "MERCADITO") => {
    if (selectedRole === "USER") {
         // Client just goes to profile or home
         router.push("/profile");
         return;
    }

    if (selectedRole === "MERCADITO") {
        setRole("OWNER");
        setIsMercadito(true);
    } else {
        setRole("OWNER");
        setIsMercadito(false);
    }
    setStep(3); // Go to Plan Selection
  };

  const handlePlanSelect = async (planType: string) => {
      setIsLoading(true);
      setError(null);

      try {
          // Case 1: FREE Plans -> Upgrade API
          if (planType === "PROFESSIONAL_FREE" || planType === "MERCADITO_FREE") {
              const res = await fetch("/api/users/upgrade", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ 
                      planType,
                      // We also enforce the role update here effectively
                  })
              });
              
              if (!res.ok) throw new Error("Error al actualizar el plan");
              
              // Success -> Go to Profile Dashboard
              window.location.href = "/profile";
              return;
          }

          // Case 2: PAID Plans -> Stripe
          const planPriceMap: Record<string, string | undefined> = {
            "PROFESSIONAL_BASIC": process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_BASIC,
            "PROFESSIONAL_PREMIUM": process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_PREMIUM,
            "MERCADITO_BASIC": process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_BASIC,
            "MERCADITO_PREMIUM": process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_PREMIUM,
          };

          const priceId = planPriceMap[planType];
          
          if (!priceId) throw new Error("Error de configuración de pagos");

          const stripeRes = await fetch("/api/stripe/checkout", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ 
                  priceId, 
                  planType,
                  successUrl: `${window.location.origin}/profile?success=true`,
                  cancelUrl: `${window.location.origin}/register`
              })
          });
          
          const stripeData = await stripeRes.json();
          if (stripeData.url) {
              window.location.href = stripeData.url;
          } else {
              throw new Error("No se recibió enlace de pago");
          }

      } catch (err: any) {
          console.error(err);
          setError(err.message || "Error al procesar la selección");
          setIsLoading(false);
      }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] py-12 px-4">
      <Card className={`w-full shadow-xl border-muted/40 transition-all duration-300 ${step === 3 ? 'max-w-5xl' : 'max-w-md'}`}>
        <CardHeader className="space-y-1">
          <div className="flex justify-center mb-4">
              <Image src="/3.png" alt="FyNe Logo" width={60} height={60} className="object-contain dark:invert" />
          </div>
          
          {/* Back Button Logic */}
          {step > 1 && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="absolute left-4 top-4" 
              onClick={() => {
                  if (step === 2 && !session) setStep(1); // Only go back to 1 if not logged in
                  else if (step === 3) setStep(2);
              }}
              disabled={step === 2 && status === "authenticated"} // Cannot go back to Auth if logged in
              >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Volver
            </Button>
          )}

          <CardTitle className="text-2xl font-bold text-center pt-2">
            {step === 1 && "Crear Cuenta"}
            {step === 2 && "Elige tu Perfil"}
            {step === 3 && (isMercadito ? "Planes Mercadito" : "Planes Profesionales")}
          </CardTitle>
          <CardDescription className="text-center">
            {step === 1 && "Ingresa tus datos o usa Google para comenzar"}
            {step === 2 && "¿Cómo te gustaría usar la plataforma?"}
            {step === 3 && "Selecciona el plan ideal para ti"}
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {error && (
            <div className="p-3 text-sm text-red-500 bg-red-50 rounded-md text-center">
              {error}
            </div>
          )}

          {/* STEP 1: AUTH */}
          {step === 1 && (
            <div className="space-y-4">
                <form onSubmit={handleAuthSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Input 
                            id="name" 
                            placeholder="Nombre completo" 
                            value={formData.name}
                            onChange={handleInputChange}
                            required
                        />
                    </div>
                    {/* Rest of the form is unchanged primarily, just wrapper changed */}
                    <div className="space-y-2">
                        <Input 
                            id="email" 
                            type="email"
                            placeholder="Correo electrónico" 
                            value={formData.email}
                            onChange={handleInputChange}
                            required
                        />
                    </div>
                    <div className="space-y-2">
                        <Input 
                            id="password" 
                            type="password"
                            placeholder="Contraseña" 
                            value={formData.password}
                            onChange={handleInputChange}
                            required
                        />
                    </div>
                    <Button className="w-full" disabled={isLoading}>
                        {isLoading ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : null}
                        Registrarse
                    </Button>
                </form>

                <div className="relative my-4">
                     <div className="absolute inset-0 flex items-center">
                        <span className="w-full border-t" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-background px-2 text-muted-foreground">
                            O continúa con
                        </span>
                    </div>
                </div>

                 <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={() => signIn("google", { callbackUrl: "/register" })}
                >
                    <svg className="h-5 w-5 mr-2" aria-hidden="true" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                         <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                    </svg>
                    Google
                </Button>
                
                <p className="text-center text-sm text-muted-foreground mt-4">
                    ¿Ya tienes cuenta? <Link href="/login" className="text-primary hover:underline">Inicia Sesión</Link>
                </p>
            </div>
          )}

          {/* STEP 2: ROLE SELECTION */}
          {step === 2 && (
            <div className="grid gap-4">
                {[
                    { 
                        id: 'USER', 
                        icon: User, 
                        title: 'Cliente', 
                        desc: 'Solo quiero buscar servicios y productos.',
                        iconClass: 'text-blue-600',
                        bgClass: 'bg-blue-100 dark:bg-blue-900/20'
                    },
                    { 
                        id: 'OWNER', 
                        icon: Briefcase, 
                        title: 'Profesional / Negocio', 
                        desc: 'Ofrezco servicios (ej. Plomero, Abogado, etc.).',
                         iconClass: 'text-purple-600',
                        bgClass: 'bg-purple-100 dark:bg-purple-900/20'
                    },
                    { 
                        id: 'MERCADITO', 
                        icon: Store, 
                        title: 'Mi Mercadito', 
                        desc: 'Quiero vender productos (ej. Ropa, Comida, etc.).',
                        iconClass: 'text-orange-600',
                        bgClass: 'bg-orange-100 dark:bg-orange-900/20'
                    }
                ].map((option) => (
                    <button
                        key={option.id}
                        onClick={() => handleRoleSelect(option.id as "USER" | "OWNER" | "MERCADITO")}
                        className="flex items-center p-5 border border-border rounded-xl bg-card hover:bg-accent/50 hover:border-primary/50 transition-all duration-300 gap-5 text-left group relative shadow-sm hover:shadow-md"
                    >
                        <div className={`p-3 rounded-full ${option.bgClass} flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform`}>
                            <option.icon className={`h-6 w-6 ${option.iconClass}`} />
                        </div>
                        
                        <div className="z-10">
                            <h3 className="font-bold text-lg mb-1">{option.title}</h3>
                            <p className="text-xs text-muted-foreground group-hover:text-foreground/80 leading-relaxed">{option.desc}</p>
                        </div>
                        
                        {/* Selected Indicator (Optional, but nice) */}
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                             <Check className="h-5 w-5 text-primary" />
                        </div>
                    </button>
                ))}
            </div>
          )}

          {/* STEP 3: PLAN SELECTION (UNIFIED) */}
          {step === 3 && (
            <div className="space-y-4">
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground animate-pulse">
                        <Loader2 className="h-12 w-12 animate-spin mb-4 text-primary" />
                        <p className="text-lg">Procesando selección de plan...</p>
                        <p className="text-sm opacity-70">Esto solo tomará un momento</p>
                    </div>
                ) : (
                    <SubscriptionPlans 
                        type={isMercadito ? 'MERCADITO' : 'PROFESSIONAL'} 
                        onSelect={handlePlanSelect} 
                    />
                )}
            </div>
          )}

        </CardContent>
      </Card>
    </div>
  );
}
