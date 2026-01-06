import { SubscriptionPlan } from "@prisma/client";

// FEATURE FLAGS & LIMIT CONFIGURATION
export const SUBSCRIPTION_FEATURES = {
  [SubscriptionPlan.PROFESSIONAL_FREE]: {
    maxOficios: 1,
    maxJobsPerWeek: 0,
    canPostJobs: false,
    canReceiveReviews: false,
    canHaveGallery: false,
    galleryLimit: 1, // Only profile pic basically (handled by existing logic, but strictly gallery photos = 0)
    canUseAgenda: false,
    isVerified: false,
    priority: 0,
    maxProfiles: 1, // "Solo un perfil en la cuenta" - Refers to sub-accounts or just Oficios? Assuming Oficios for now.
    mercaditoEnabled: false,
  },
  [SubscriptionPlan.PROFESSIONAL_BASIC]: { // $75/mo
    maxOficios: 3,
    maxJobsPerWeek: 3,
    canPostJobs: true,
    canReceiveReviews: true,
    canHaveGallery: true,
    galleryLimit: 5,
    canUseAgenda: true,
    isVerified: false,
    priority: 1,
    maxProfiles: 2,
    mercaditoEnabled: false,
  },
  [SubscriptionPlan.PROFESSIONAL_PREMIUM]: { // $150/mo
    maxOficios: 999, // "Mas de 3" -> Unlim?
    maxJobsPerWeek: 10,
    canPostJobs: true,
    canReceiveReviews: true,
    canHaveGallery: true,
    galleryLimit: 10,
    canUseAgenda: true,
    isVerified: true,
    priority: 2,
    maxProfiles: 999,
    mercaditoEnabled: true,
  },
  [SubscriptionPlan.MERCADITO_FREE]: {
    maxPostsPerWeek: 1, // "Solo podra hacer 1 publicacion por semana"
    imagesPerPost: 2,
    galleryLimit: 0, // "No podra subir imágenes al perfil"
    isVerified: false,
    priority: 0,
  },
  [SubscriptionPlan.MERCADITO_BASIC]: { // $50/mo
    maxPostsPerWeek: 999, // Unspecified? "Tendra la opcion de subir 10 imágenes por semana (Pueden ser todas en un dia)" -> Global upload limit?
    imagesPerPost: 10, // Ambiguous: "Solo 10 por semana". Maybe means 10 *posts*? Or 10 images total?  "Subir 10 imagenes por semana".
    // Let's assume this limits the *total* number of active posts or images.
    // For now: imagesPerPost limit.
    galleryLimit: 3,
    isVerified: false,
    priority: 1,
  },
  [SubscriptionPlan.MERCADITO_PREMIUM]: { // $100/mo
    maxPostsPerWeek: 999,
    imagesPerPost: 20, // "Subir 20 imágenes por semana"
    galleryLimit: 6,
    isVerified: true,
    priority: 2,
  },
};

export function getSubscriptionFeatures(plan: SubscriptionPlan) {
  return SUBSCRIPTION_FEATURES[plan] || SUBSCRIPTION_FEATURES[SubscriptionPlan.PROFESSIONAL_FREE];
}

// Ensure migration for existing users defaults to FREE

export function getUserActivePlan(user: any): SubscriptionPlan {
  if (!user || !user.subscriptions || user.subscriptions.length === 0) {
    return SubscriptionPlan.PROFESSIONAL_FREE;
  }
  
  const activeSub = user.subscriptions.find((s: any) => s.status === 'active');
  return activeSub ? activeSub.planType : SubscriptionPlan.PROFESSIONAL_FREE;
}
