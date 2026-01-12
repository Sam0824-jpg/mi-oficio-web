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
                { text: "Creación de cuenta profesional (Se bloqueará la opción de subir o agregar productos o servicios)", included: true },
                { text: "Que aparezca tu usuario en el buscador si te buscan", included: true },
                { text: "Solo un oficio en el perfil", included: true },
                { text: "Solo un perfil en la cuenta", included: true },
                { text: "No puede publicar anuncios", included: true },
                { text: "No puede recibir calificaciones ni reseñas este perfil", included: true },
                { text: "No puede agregar imágenes en el perfil (Solo la foto de perfil)", included: true },
                { text: "No tiene habilitada la función de la agenda", included: true },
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
                { text: "Se habilita la función de publicar empleo", included: true },
                { text: "Se habilita la función de poner 3 oficios por perfil de la cuenta", included: true },
                { text: "Se habilita la función para poder publicar 3 anuncios por semana", included: true },
                { text: "Se habilita la función de habilitar calificaciones y comentarios en el perfil creado", included: true },
                { text: "Se habilita la función para agregar 5 imágenes en el perfil habilitada (Galería)", included: true },
                { text: "Se habilita la función para tener 2 perfiles por cuenta", included: true },
                { text: "Se habilita la función de la agenda", included: true },
                { text: "Se habilita la función para que puedan agregar Servicios / Productos en el perfil", included: true },
            ]
        },
        {
            name: "Premium",
            price: "$150/mes",
            description: "Máxima visibilidad y confianza",
            planType: "PROFESSIONAL_PREMIUM",
            priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_PREMIUM || "",
            features: [
                { text: "Tendrá la verificación del perfil (Con datos como INE, etc) y aparecerá el perfil como Verificado y una palomita azul", included: true },
                { text: "Tendrá preferencia al hacer publicaciones (Que aparezcan primero)", included: true },
                { text: "Se habilita el agregar imágenes ilimitadas en la galería del perfil", included: true },
                { text: "Se habilita la función para publicar anuncios ilimitadas por semana", included: true },
                { text: "Se habilita la función para poner oficios ilimitados por perfil", included: true },
                { text: "Se habilita la función para tener perfiles ilimitados por cuenta", included: true },
                { text: "Se habilita la función para poder agregar una cuenta de Mi Mercadito en el perfil (plan Mi Mercadito Básico)", included: true },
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
                { text: "Creación de cuenta profesional (No podrá subir imágenes al perfil)", included: true },
                { text: "Tampoco puede recibir calificaciones ni reseñas", included: true },
                { text: "Solo podrá hacer 1 publicación por semana", included: true },
                { text: "Solo podrá subir 2 imágenes por publicación", included: true },
            ]
        },
        {
            name: "Básico",
            price: "$50/mes",
            description: "Vendedor constante",
            planType: "MERCADITO_BASIC",
            priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_BASIC || "",
            features: [
                { text: "No tendrá el botón para publicar empleo", included: true },
                { text: "No tendrá el botón de Publicar en el inicio", included: true },
                { text: "Podrá subir 10 imágenes por semana (Pueden ser todas en un día pero solo 10 por semana)", included: true },
                { text: "Tendrá la opción de subir 3 imágenes en el perfil (Galería)", included: true },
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
                { text: "Tendrá la verificación del perfil (Con datos como INE, etc) y aparecerá el perfil como Verificado y una palomita azul", included: true },
                { text: "Tendrá preferencia al hacer publicaciones (Que aparezcan primero)", included: true },
                { text: "Podrá subir 20 imágenes por semana", included: true },
                { text: "Tendrá la opción de subir 6 imágenes en el perfil (Galería)", included: true },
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
