"use client";

import { Check, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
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
    onSelect?: (planType: string) => void;
}

export function SubscriptionPlans({ type, currentPlan, onSelect }: SubscriptionPlansProps) {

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
                { text: "Sin publicación de anuncios", included: true },
                { text: "Sin recepción de reseñas", included: true },
                { text: "Sin galería de imágenes", included: true },
                { text: "Sin agenda de citas", included: true },
            ]
        },
        {
            name: "Básico",
            price: "$75/mes",
            description: "Impulsa tu negocio",
            planType: "PROFESSIONAL_BASIC",
            priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_BASIC || "", 
            recommended: true,
            features: [
                { text: "Publicación de empleos habilitada", included: true },
                { text: "Hasta 3 oficios por perfil", included: true },
                { text: "3 Anuncios semanales", included: true },
                { text: "Recepción de reseñas y calificaciones", included: true },
                { text: "Galería de 5 imágenes", included: true },
                { text: "Hasta 2 perfiles por cuenta", included: true },
                { text: "Agenda para gestión de citas", included: true },
                { text: "Catálogo de servicios y productos", included: true },
            ]
        },
        {
            name: "Premium",
            price: "$150/mes",
            description: "Máxima visibilidad y confianza",
            planType: "PROFESSIONAL_PREMIUM",
            priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_PREMIUM || "",
            features: [
                { text: "Perfil Verificado (Palomita Azul)", included: true },
                { text: "Prioridad destacada en búsquedas", included: true },
                { text: "Galería de imágenes ilimitada", included: true },
                { text: "Anuncios ilimitados", included: true },
                { text: "Oficios ilimitados por perfil", included: true },
                { text: "Perfiles ilimitados por cuenta", included: true },
                { text: "Incluye suscripción Mi Mercadito Básico", included: true },
            ]
        }
    ];

    const MERCADITO_PLANS: PlanTier[] = [
        {
            name: "Gratis",
            price: "$0",
            description: "Ventas ocasionales",
            planType: "MERCADITO_FREE",
            priceId: "",
            features: [
                { text: "Cuenta de Vendedor Básica", included: true },
                { text: "Sin reseñas ni calificaciones", included: true },
                { text: "1 Publicación semanal", included: true },
                { text: "Máx. 2 imágenes por publicación", included: true },
            ]
        },
        {
            name: "Básico",
            price: "$50/mes",
            description: "Vendedor constante",
            planType: "MERCADITO_BASIC",
            priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_BASIC || "",
            features: [
                { text: "5 Imágenes por publicación", included: true },
                { text: "3 Publicaciones semanales", included: true },
                { text: "Recepción de reseñas y calificaciones", included: true },
                { text: "Galería de perfil (3 imágenes)", included: true },
            ]
            ]
        },
        {
            name: "Premium",
            price: "$100/mes",
            description: "Vendedor profesional",
            planType: "MERCADITO_PREMIUM",
            priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_PREMIUM || "",
            recommended: true,
            features: [
                { text: "Perfil Verificado (Palomita Azul)", included: true },
                { text: "Prioridad destacada en búsquedas", included: true },
                { text: "Publicaciones ilimitadas", included: true },
                { text: "Imágenes ilimitadas por publicación", included: true },
                { text: "Galería de perfil ilimitada", included: true },
            ]
        }
    ];

    const plans = type === 'PROFESSIONAL' ? PROFESSIONAL_PLANS : MERCADITO_PLANS;

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 py-6">
            {plans.map((plan) => (
                <Card key={plan.name} className={cn("flex flex-col relative", plan.recommended && "border-primary shadow-md scale-105 z-10")}>
                    {plan.recommended && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-xs font-bold px-3 py-1 rounded-full">
                            RECOMENDADO
                        </div>
                    )}
                    <CardHeader>
                        <CardTitle className="text-xl">{plan.name}</CardTitle>
                        <div className="text-3xl font-bold mt-2">{plan.price}</div>
                        <CardDescription>{plan.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1">
                        <ul className="space-y-3">
                            {plan.features.map((feature, i) => (
                                <li key={i} className="flex items-start gap-2 text-sm">
                                    {feature.included ? (
                                        <Check className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                                    ) : (
                                        <X className="h-4 w-4 text-muted-foreground/50 mt-0.5 shrink-0" />
                                    )}
                                    <span className={cn(!feature.included && "text-muted-foreground line-through decoration-muted-foreground/50")}>
                                        {feature.text}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </CardContent>
                    <CardFooter>
                        {onSelect ? (
                            <Button 
                                className="w-full" 
                                variant={plan.recommended ? "default" : "outline"}
                                onClick={() => onSelect(plan.planType)}
                            >
                                Seleccionar Plan
                            </Button>
                        ) : (
                            plan.priceId ? (
                                <SubscriptionButton 
                                    planType={plan.planType} 
                                    priceId={plan.priceId} 
                                    currentPlan={currentPlan === plan.planType ? plan.planType : undefined}
                                    isCurrent={currentPlan === plan.planType}
                                />
                            ) : (
                               currentPlan === plan.planType || !currentPlan ? (
                                   <Button variant="outline" className="w-full" disabled>Plan Actual</Button>
                               ) : (
                                   <Button variant="outline" className="w-full" disabled>Incluido</Button>
                               )
                            )
                        )}
                    </CardFooter>
                </Card>
            ))}
        </div>
    );
}

import { Button } from "@/components/ui/button";
