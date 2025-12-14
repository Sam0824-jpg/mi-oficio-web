import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function optimizeImage(url: string, width: number = 500) {
  if (!url || !url.includes("cloudinary.com")) return url;
  // Inyectar transformaciones: f_auto (formato), q_auto (calidad), w_{width} (ancho), c_limit (no estirar)
  const parts = url.split("/upload/");
  if (parts.length < 2) return url;
  return `${parts[0]}/upload/f_auto,q_auto,w_${width},c_limit/${parts[1]}`;
}

export function normalizeText(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}
