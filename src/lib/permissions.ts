// FEATURE FLAGS & LIMIT CONFIGURATION

// Define plans locally to avoid importing server-side Prisma Client in client-shared code
export const SubscriptionPlans = {
  PROFESSIONAL_FREE: 'PROFESSIONAL_FREE',
  PROFESSIONAL_BASIC: 'PROFESSIONAL_BASIC',
  PROFESSIONAL_PREMIUM: 'PROFESSIONAL_PREMIUM',
  MERCADITO_FREE: 'MERCADITO_FREE',
  MERCADITO_BASIC: 'MERCADITO_BASIC',    // Deprecated — maps to MERCADITO_FREE features
  MERCADITO_PLUS: 'MERCADITO_PLUS',      // New: replaces MERCADITO_PREMIUM
  MERCADITO_PREMIUM: 'MERCADITO_PREMIUM' // Deprecated — maps to MERCADITO_PLUS features
} as const;

export type SubscriptionPlanType = keyof typeof SubscriptionPlans;

export const SUBSCRIPTION_FEATURES = {
  [SubscriptionPlans.PROFESSIONAL_FREE]: {
    maxOficios: 1,
    maxJobsPerWeek: 0,
    canPostJobs: false,
    canReceiveReviews: false,
    canHaveGallery: false,
    galleryLimit: 1, 
    canUseAgenda: false,
    isVerified: false,
    priority: 0,
    maxProfiles: 1,
    mercaditoEnabled: false,
    maxProducts: 5, 
    canUseChat: false,
    maxCategories: 1,
    canCreatePosts: false,
    canVerifyProfile: false,
    maxProductUploadsPerWeek: 2,
  },
  [SubscriptionPlans.PROFESSIONAL_BASIC]: { // $69/mo
    maxOficios: 3,
    maxJobsPerWeek: 999,
    canPostJobs: true,
    canReceiveReviews: true,
    canHaveGallery: true,
    galleryLimit: 5,
    canUseAgenda: true,
    isVerified: false,
    priority: 1,
    maxProfiles: 2,
    mercaditoEnabled: false,
    maxProducts: 10, 
    canUseChat: true,
    maxCategories: 3,
    canCreatePosts: true,
    maxPostsPerWeek: 1,
    imagesPerPost: 1,
    canVerifyProfile: false,
    maxProductUploadsPerWeek: 5,
  },
  [SubscriptionPlans.PROFESSIONAL_PREMIUM]: { // $119/mo
    maxOficios: 999, 
    maxJobsPerWeek: 999,
    canPostJobs: true,
    canReceiveReviews: true,
    canHaveGallery: true,
    galleryLimit: 999,
    canUseAgenda: true,
    isVerified: true,
    priority: 2,
    maxProfiles: 999,
    mercaditoEnabled: false,
    // Mercadito Limits (Matches MERCADITO_BASIC)
    maxProducts: 999,
    canUseChat: true,
    maxCategories: 999,
    canCreatePosts: true,
    maxPostsPerWeek: 999,
    imagesPerPost: 999,
    canVerifyProfile: true,
    maxProductUploadsPerWeek: 15,
  },
  // MERCADITO_FREE — now includes old MERCADITO_BASIC benefits (free tier improved)
  [SubscriptionPlans.MERCADITO_FREE]: {
    maxOficios: 1, 
    maxJobsPerWeek: 0,
    canPostJobs: false,
    maxProfiles: 1,
    maxPostsPerWeek: 3,       // Upgraded from 1
    imagesPerPost: 5,         // Upgraded from 2
    galleryLimit: 3,          // Upgraded from 0
    isVerified: false,
    priority: 0,
    mercaditoEnabled: true,
    canReceiveReviews: true,  // Upgraded from false
    canUseAgenda: false,
    canHaveGallery: true,     // Upgraded from false
    maxProducts: 5,           // Upgraded from 1
    canUseChat: true, 
    maxCategories: 3,
    canCreatePosts: true,     // Upgraded from false
    canVerifyProfile: false,
    maxProductUploadsPerWeek: 15,
  },
  // MERCADITO_BASIC — Deprecated: kept for historical data. Uses MERCADITO_FREE features.
  [SubscriptionPlans.MERCADITO_BASIC]: { // Deprecated ($50/mo) — same as MERCADITO_FREE now
    maxOficios: 1,
    maxJobsPerWeek: 0,
    canPostJobs: false,
    maxProfiles: 1,
    maxPostsPerWeek: 3, 
    imagesPerPost: 5,
    galleryLimit: 3,
    isVerified: false,
    priority: 0,
    mercaditoEnabled: true,
    canReceiveReviews: true,
    canUseAgenda: false,
    canHaveGallery: true,
    maxProducts: 5,
    canUseChat: true,
    maxCategories: 3,
    canCreatePosts: true,
    canVerifyProfile: false,
    maxProductUploadsPerWeek: 15,
  },
  // MERCADITO_PLUS — New plan ($89/mo), replaces old MERCADITO_PREMIUM
  [SubscriptionPlans.MERCADITO_PLUS]: { // $89/mo
    maxOficios: 3,
    maxJobsPerWeek: 0,
    canPostJobs: false,
    maxProfiles: 3,
    maxPostsPerWeek: 999,
    imagesPerPost: 999,
    galleryLimit: 999,
    isVerified: true,
    priority: 2,
    mercaditoEnabled: true,
    canReceiveReviews: true,
    canUseAgenda: false,
    canHaveGallery: true,
    maxProducts: 999,
    canUseChat: true,
    maxCategories: 3,
    canCreatePosts: true,
    canVerifyProfile: true,
    maxProductUploadsPerWeek: 999,
  },

  [SubscriptionPlans.MERCADITO_PREMIUM]: { // $100/mo
    maxOficios: 3,
    maxJobsPerWeek: 0,
    canPostJobs: false,
    maxProfiles: 3,
    maxPostsPerWeek: 999,
    imagesPerPost: 999,
    galleryLimit: 999,
    isVerified: true,
    priority: 2,
    mercaditoEnabled: true,
    canReceiveReviews: true,
    canUseAgenda: false,
    canHaveGallery: true,
    maxProducts: 999,
    canUseChat: true,
    maxCategories: 3,
    canCreatePosts: true,
    canVerifyProfile: true,
    maxProductUploadsPerWeek: 999,
  },
};

export function getSubscriptionFeatures(plan: string) {
  return SUBSCRIPTION_FEATURES[plan as SubscriptionPlanType] || SUBSCRIPTION_FEATURES[SubscriptionPlans.PROFESSIONAL_FREE];
}

// Ensure migration for existing users defaults to FREE

export const PLAN_PRIORITY: Record<string, number> = {
  [SubscriptionPlans.MERCADITO_PLUS]: 50,
  [SubscriptionPlans.PROFESSIONAL_PREMIUM]: 40,
  [SubscriptionPlans.MERCADITO_PREMIUM]: 50,   // Deprecated, same priority as PLUS
  [SubscriptionPlans.MERCADITO_BASIC]: 10,      // Deprecated, same priority as FREE
  [SubscriptionPlans.PROFESSIONAL_BASIC]: 20,
  [SubscriptionPlans.MERCADITO_FREE]: 10,
  [SubscriptionPlans.PROFESSIONAL_FREE]: 0,
};

export function getUserActivePlan(user: any): SubscriptionPlanType {
  if (!user || !user.subscriptions || user.subscriptions.length === 0) {
    return SubscriptionPlans.PROFESSIONAL_FREE;
  }

  const now = new Date();

  // 1. Filtrar suscripciones VERDADERAMENTE activas:
  //    - Status debe ser 'active' o 'trialing'
  //    - currentPeriodEnd debe ser null (planes gratuitos) O estar en el futuro
  const validSubs = user.subscriptions.filter((s: any) => {
    const isActiveStatus = s.status === 'active' || s.status === 'trialing';
    const notExpired = !s.currentPeriodEnd || new Date(s.currentPeriodEnd) > now;
    return isActiveStatus && notExpired;
  });

  // 2. Si hay suscripciones válidas, ordenar por prioridad de plan y retornar la mejor.
  if (validSubs.length > 0) {
    validSubs.sort((a: any, b: any) => {
      const priorityA = PLAN_PRIORITY[a.planType] || 0;
      const priorityB = PLAN_PRIORITY[b.planType] || 0;
      return priorityB - priorityA;
    });
    return validSubs[0].planType as SubscriptionPlanType;
  }

  // 3. Sin suscripción válida → plan gratuito.
  //    'incomplete' nunca otorga features premium.
  return SubscriptionPlans.PROFESSIONAL_FREE;
}
