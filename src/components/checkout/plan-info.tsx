"use client";

import { Crown, Star, Zap } from "lucide-react";

export type CheckoutPlanInfo = {
  name: string;
  price: string;
  priceNumber: string;
  period: string;
  features: string[];
  icon: React.ReactNode;
  color: string;
  gradient: string;
};

export const PLAN_INFO: Record<string, CheckoutPlanInfo> = {
  PROFESSIONAL_BASIC: {
    name: "Profesional Básico",
    price: "$49",
    priceNumber: "49",
    period: "/mes",
    icon: <Zap className="h-5 w-5" />,
    color: "text-blue-600",
    gradient: "from-blue-500/20 to-indigo-500/10",
    features: [
      "Ofertas de empleo ilimitadas",
      "Hasta 3 oficios por perfil",
      "1 Anuncio semanal",
      "Recepción de reseñas",
      "Galería de 5 imágenes",
      "Agenda de citas",
    ],
  },
  PROFESSIONAL_PREMIUM: {
    name: "Profesional Premium",
    price: "$69",
    priceNumber: "69",
    period: "/mes",
    icon: <Crown className="h-5 w-5" />,
    color: "text-amber-600",
    gradient: "from-amber-500/20 to-orange-500/10",
    features: [
      "Perfil Verificado (Palomita Azul)",
      "Prioridad en búsquedas",
      "Galería ilimitada",
      "Anuncios ilimitados",
      "Oficios ilimitados",
      "Perfiles ilimitados",
    ],
  },
  MERCADITO_PLUS: {
    name: "Mercadito Plus",
    price: "$39",
    priceNumber: "39",
    period: "/mes",
    icon: <Star className="h-5 w-5" />,
    color: "text-emerald-600",
    gradient: "from-emerald-500/20 to-teal-500/10",
    features: [
      "Perfil Verificado (Palomita Azul)",
      "Prioridad en publicaciones",
      "Publicaciones ilimitadas",
      "Imágenes ilimitadas",
      "Galería de perfil ilimitada",
      "Catálogo ilimitado",
    ],
  },
};
