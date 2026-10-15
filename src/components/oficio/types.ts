import type { PublicMenuItem } from "@/components/menu/types";

export interface OficioProfile {
  id: number;
  titulo: string;
  descripcion: string;
  logo: string | null;
  telefono: string;
  direccionText: string | null;
  googleMapsUrl: string | null;
  facebook: string | null;
  instagram: string | null;
  whatsapp: string | null;
  categories: { name: string; slug: string }[];
  fotos: { id: number; url: string; category?: string | null }[];
  servicioDomicilio: boolean;
  latitud: number | null;
  longitud: number | null;
  localidad?: string | null;
  estado?: string | null;
  paymentMethods: string[];
  factura?: boolean;
  aceptaVales?: boolean;
  reviewsVisible: boolean;
  showContact: boolean;
  showLocation: boolean;
  showSchedule: boolean;
  showSocial: boolean;
  showGallery: boolean;
  showCatalog: boolean;
  showOwnerName?: boolean;
  verified?: boolean;
  avgRating?: number;
  _count?: { followers: number; reviews?: number };
  catalog?: PublicMenuItem[] | null;
  schedule?: string | null;
  reviews: {
    id: number;
    rating: number;
    ratingService: number;
    ratingPrice: number;
    ratingQuality: number;
    comentario: string | null;
    createdAt: string;
    author: { name: string };
  }[];
}
