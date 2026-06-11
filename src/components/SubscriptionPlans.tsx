"use client";

import { Check, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SubscriptionButton } from "./SubscriptionButton";
import { cn } from "@/lib/utils";

interface PlanFeature {
    text: string;
    included: boolean;
}

interface PlanTier {
    name: string;
    price: string;
    description: string;
    features: PlanFeature[];
    planType: string;
    priceId: string; // Env var key or direct ID
    recommended?: boolean;
}

interface SubscriptionPlansProps {
    type: 'PROFESSIONAL' | 'MERCADITO';
    currentPlan?: string;
    currentStatus?: string;
    onSelect?: (planType: string) => void;
    isTrialEligible?: boolean;
}

export function SubscriptionPlans({ type, currentPlan, currentStatus, onSelect, isTrialEligible }: SubscriptionPlansProps) {
// ... (existing code) ...


    const PROFESSIONAL_PLANS: PlanTier[] = [
        {
            name: "Gratis",
            price: "$0",
            description: "Para empezar tu presencia digital",
            planType: "PROFESSIONAL_FREE",
            priceId: "", // Free
            features: [
                { text: "Cuenta Profesional Básica", included: true },
                { text: "Visibilidad en resultados de búsqueda", included: true },
                { text: "1 Oficio por perfil", included: true },
                { text: "1 Perfil por cuenta", included: true },
                { text: "Catálogo de hasta 5 servicios/productos", included: true },
                { text: "Sin publicación de anuncios", included: true },
                { text: "Sin recepción de reseñas", included: true },
                { text: "Sin galería de imágenes", included: true },
                { text: "Sin agenda de citas", included: true },
            ]
        },
        {
            name: "Básico",
            price: "$49/mes",
            description: "Impulsa tu negocio",
            planType: "PROFESSIONAL_BASIC",
            priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_BASIC || "", 
            recommended: true,
            features: [
                { text: "Ofertas de empleo ilimitadas", included: true },
                { text: "Hasta 3 oficios por perfil", included: true },
                { text: "1 Anuncio semanal (1 imagen máx)", included: true },
                { text: "Recepción de reseñas y calificaciones", included: true },
                { text: "Galería de 5 imágenes", included: true },
                { text: "Hasta 2 perfiles por cuenta", included: true },
                { text: "Agenda para gestión de citas", included: true },
                { text: "Catálogo de hasta 10 servicios/productos", included: true },
            ]
        },
        {
            name: "Premium",
            price: "$69/mes",
            description: "Máxima visibilidad y confianza",
            planType: "PROFESSIONAL_PREMIUM",
            priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_PREMIUM || "",
            features: [
                { text: "Perfil Verificado (Palomita Azul)", included: true },
                { text: "Prioridad destacada en búsquedas", included: true },
                { text: "Galería de imágenes ilimitada", included: true },
                { text: "Anuncios ilimitados (imágenes ilimitadas)", included: true },
                { text: "Ofertas de empleo ilimitadas", included: true },
                { text: "Oficios ilimitados por perfil", included: true },
                { text: "Perfiles ilimitados por cuenta", included: true },
            ]
        }
    ];

    const MERCADITO_PLANS: PlanTier[] = [
        {
            name: "Gratis",
            price: "$0",
            description: "Para empezar a vender",
            planType: "MERCADITO_FREE",
            priceId: "",
            features: [
                { text: "3 Publicaciones por semana", included: true },
                { text: "5 Imágenes por publicación", included: true },
                { text: "Galería de perfil (3 imágenes)", included: true },
                { text: "Recepción de reseñas y calificaciones", included: true },
                { text: "Catálogo básico de productos", included: true },
                { text: "Perfil Verificado (Palomita Azul)", included: false },
                { text: "Prioridad en publicaciones", included: false },
                { text: "Publicaciones ilimitadas", included: false },
            ]
        },
        {
            name: "Plus",
            price: "$39/mes",
            description: "Para vendedores profesionales",
            planType: "MERCADITO_PLUS",
            priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_PLUS || "",
            recommended: true,
            features: [
                { text: "Perfil Verificado (Palomita Azul)", included: true },
                { text: "Prioridad en publicaciones", included: true },
                { text: "Publicaciones ilimitadas", included: true },
                { text: "Imágenes ilimitadas por publicación", included: true },
                { text: "Galería de perfil ilimitada", included: true },
                { text: "Catálogo de productos ilimitado", included: true },
            ]
        }
    ];

    const plans = type === 'PROFESSIONAL' ? PROFESSIONAL_PLANS : MERCADITO_PLANS;

    return (
        <div className={`grid grid-cols-1 gap-8 py-8 px-4 ${
            type === 'MERCADITO' ? 'md:grid-cols-2 max-w-3xl mx-auto' : 'md:grid-cols-3'
        }`}>
            {plans.map((plan) => {
                const isRecommended = plan.recommended;
                const isCurrent = currentPlan === plan.planType;
                
                return (
                    <div 
                        key={plan.name} 
                        className={cn(
                            "relative flex flex-col p-6 md:p-8 rounded-[2rem] transition-all duration-300",
                            "bg-background border", 
                            isRecommended 
                                ? "border-primary/50 shadow-2xl shadow-primary/10 scale-105 z-10 bg-gradient-to-b from-primary/5 to-background" 
                                : "border-border/40 shadow-xl shadow-black/5 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/10"
                        )}
                    >
                        {isRecommended && (
                            <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-[10px] font-black tracking-widest uppercase px-4 py-1.5 rounded-full shadow-lg">
                                Más Popular
                            </div>
                        )}
                        
                        <div className="mb-6 space-y-2 text-center md:text-left">
                            <div className="flex flex-col items-center md:items-start gap-2">
                                <h3 className="text-lg font-medium text-muted-foreground">{plan.name}</h3>
                                {(plan.planType === 'PROFESSIONAL_BASIC' || plan.planType === 'MERCADITO_PLUS') && isTrialEligible && (
                                    <div className="inline-flex items-center gap-1.5 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-[10px] sm:text-xs font-bold px-2.5 py-1 rounded-full border border-blue-200 dark:border-blue-800">
                                        <span className="relative flex h-2 w-2">
                                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                          <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                                        </span>
                                        PRUEBA GRATIS DE 7 DÍAS
                                    </div>
                                )}
                            </div>
                            <div className="flex items-baseline justify-center md:justify-start gap-1">
                                <span className="text-4xl md:text-5xl font-black tracking-tighter text-foreground">
                                    {plan.price.includes('/') ? plan.price.split('/')[0] : plan.price}
                                </span>
                                {plan.price.includes('/') && (
                                    <span className="text-sm font-medium text-muted-foreground/80">/mes</span>
                                )}
                            </div>
                            <p className="text-sm text-foreground/80 font-medium">{plan.description}</p>
                        </div>
                        
                        <div className="w-full h-px bg-border/50 mb-6" />

                        <ul className="space-y-4 flex-1 mb-8">
                            {plan.features.map((feature, i) => (
                                <li key={i} className="flex items-start gap-3 text-sm group">
                                    <div className={cn(
                                        "mt-0.5 h-5 w-5 rounded-full flex items-center justify-center shrink-0 transition-colors",
                                        feature.included 
                                            ? (isRecommended ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary") 
                                            : "bg-muted text-muted-foreground/50 opacity-40"
                                    )}>
                                        {feature.included ? <Check className="h-3 w-3 stroke-[3]" /> : <X className="h-3 w-3" />}
                                    </div>
                                    <span className={cn(
                                        "leading-tight transition-opacity",
                                        !feature.included && "text-muted-foreground line-through decoration-muted-foreground/30 opacity-60"
                                    )}>
                                        {feature.text}
                                    </span>
                                </li>
                            ))}
                        </ul>

                        <div className="mt-auto pt-4">
                            {/* Logic for button display: 
                                1. Current Plan -> "Plan Actual" (Disabled)
                                2. Higher Plan than Current -> "Seleccionar Plan" (or Subscribe)
                                3. Lower Plan than Current -> "Incluido" (Disabled)
                            */}
                            {(() => {
                                const PLAN_LEVELS: Record<string, number> = {
                                    'PROFESSIONAL_FREE': 0, 
                                    'PROFESSIONAL_BASIC': 1,
                                    'PROFESSIONAL_PREMIUM': 2,
                                    'MERCADITO_FREE': 0,
                                    'MERCADITO_BASIC': 0,   // Deprecated — treated as FREE level
                                    'MERCADITO_PLUS': 1,
                                    'MERCADITO_PREMIUM': 1, // Deprecated — treated as PLUS level
                                };
                                
                                const currentLevel = currentPlan ? (PLAN_LEVELS[currentPlan] ?? -1) : -1;
                                const thisLevel = PLAN_LEVELS[plan.planType] ?? -1;
                                const isIncluded = thisLevel < currentLevel && (plan.planType.split('_')[0] === currentPlan?.split('_')[0]);

                                if (isCurrent) {
                                    // Plan de pago vencido/suspendido → mostrar "Completar Pago"
                                    const isExpiredPaid = !plan.planType.includes('FREE') &&
                                        (currentStatus === 'incomplete' || currentStatus === 'past_due' ||
                                         currentStatus === 'cancelled' || currentStatus === 'canceled' ||
                                         currentStatus === 'unpaid');

                                    if (isExpiredPaid) {
                                        return (
                                            <Button 
                                                variant="outline" 
                                                className="w-full rounded-full h-12 border-yellow-500 text-yellow-600 bg-yellow-50 font-bold hover:bg-yellow-100"
                                                onClick={() => onSelect && onSelect(plan.planType)}
                                            >
                                                Completar Pago
                                            </Button>
                                        );
                                    }

                                    // Plan Actual (FREE o plan activo) → verde, deshabilitado
                                    return (
                                        <Button 
                                            variant="outline" 
                                            className="w-full rounded-full h-12 border-green-500 text-green-600 bg-green-50 font-bold"
                                            disabled
                                        >
                                            Plan Actual
                                        </Button>
                                    );
                                }

                                if (isIncluded) {
                                  return (
                                        <Button 
                                            variant="outline" 
                                            className="w-full rounded-full h-12 border-dashed border-2 font-bold text-muted-foreground bg-transparent"
                                            disabled
                                        >
                                            Incluido
                                        </Button>
                                    );
                                }

                                // Default Action Button
                                return onSelect ? (
                                    <Button 
                                        className={cn(
                                            "w-full rounded-full h-12 text-base font-bold shadow-md transition-all",
                                            isRecommended 
                                                ? "bg-primary hover:bg-primary/90 hover:scale-105 active:scale-95" 
                                                : "bg-secondary/50 hover:bg-secondary text-foreground hover:scale-105 active:scale-95"
                                        )}
                                        variant={isRecommended ? "default" : "secondary"}
                                        onClick={() => onSelect(plan.planType)}
                                    >
                                        Seleccionar Plan
                                    </Button>
                                ) : (
                                    plan.priceId ? (
                                        <div className={cn("w-full transition-transform", isRecommended && "hover:scale-105 active:scale-95")}>
                                            <SubscriptionButton 
                                                planType={plan.planType} 
                                                priceId={plan.priceId} 
                                                currentPlan={undefined} 
                                                isCurrent={false}
                                            />
                                        </div>
                                    ) : (
                                         <Button 
                                            variant="outline" 
                                            className="w-full rounded-full h-12 border-dashed border-2 font-bold text-muted-foreground bg-transparent" 
                                            disabled
                                        >
                                            Incluido
                                        </Button>
                                    )
                                );
                            })()}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}


