import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function optimizeImage(url: string, width: number = 500) {
  if (!url) return "";
  if (!url.includes("cloudinary.com")) return url;
  
  // Basic check to see if we can safely inject params
  if (url.includes("/upload/") && !url.includes("/upload/f_auto")) {
      return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width},c_limit/`);
  }
  
  return url;
}

export function normalizeText(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}
