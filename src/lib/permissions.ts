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
    maxOficios: 1, // Default to 1
    maxJobsPerWeek: 0,
    canPostJobs: false,
    maxProfiles: 1,
    maxPostsPerWeek: 1, // "Solo podra hacer 1 publicacion por semana"
    imagesPerPost: 2,
    galleryLimit: 0, // "No podra subir imágenes al perfil"
    isVerified: false,
    priority: 0,
    mercaditoEnabled: true,
    canReceiveReviews: true,
    canUseAgenda: false,
    canHaveGallery: false,
  },
  [SubscriptionPlan.MERCADITO_BASIC]: { // $50/mo
    maxOficios: 1,
    maxJobsPerWeek: 0,
    canPostJobs: false,
    maxProfiles: 1,
    maxPostsPerWeek: 999, 
    imagesPerPost: 10,
    galleryLimit: 3,
    isVerified: false,
    priority: 1,
    mercaditoEnabled: true,
    canReceiveReviews: true,
    canUseAgenda: false,
    canHaveGallery: true,
  },
  [SubscriptionPlan.MERCADITO_PREMIUM]: { // $100/mo
    maxOficios: 3,
    maxJobsPerWeek: 0,
    canPostJobs: false,
    maxProfiles: 3,
    maxPostsPerWeek: 999,
    imagesPerPost: 20,
    galleryLimit: 6,
    isVerified: true,
    priority: 2,
    mercaditoEnabled: true,
    canReceiveReviews: true,
    canUseAgenda: false,
    canHaveGallery: true,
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
