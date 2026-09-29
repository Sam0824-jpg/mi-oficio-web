import type { PublicMenuItem } from "@/components/menu/types";

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

export interface OficioProfile {
  id: number;
  titulo: string;
  logo: string | null;
  descripcion: string;
  telefono: string | null;
  direccionText: string | null;
  googleMapsUrl: string | null;
  showOwnerName?: boolean;
  schedule: string | null;
  facebook: string | null;
  instagram: string | null;
  whatsapp: string | null;
  _count: { followers: number; reviews?: number };
  categories: { name: string; slug: string }[];
  fotos: { id: number; url: string }[];
  avgRating: number;
  paymentMethods: string[];
  latitud: number | null;
  longitud: number | null;
  servicioDomicilio: boolean;
  reviewsVisible: boolean;
  verified: boolean;
  showCatalog?: boolean;
  catalog?: PublicMenuItem[] | null;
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
