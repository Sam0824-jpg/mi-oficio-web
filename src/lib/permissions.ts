// FEATURE FLAGS & LIMIT CONFIGURATION

// Define plans locally to avoid importing server-side Prisma Client in client-shared code
export const SubscriptionPlans = {
  PROFESSIONAL_FREE: 'PROFESSIONAL_FREE',
  PROFESSIONAL_BASIC: 'PROFESSIONAL_BASIC',
  PROFESSIONAL_PREMIUM: 'PROFESSIONAL_PREMIUM',
  MERCADITO_FREE: 'MERCADITO_FREE',
  MERCADITO_BASIC: 'MERCADITO_BASIC',
  MERCADITO_PREMIUM: 'MERCADITO_PREMIUM'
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
    maxProducts: 0, 
    canUseChat: false,
    maxCategories: 1,
    canCreatePosts: false,
    canVerifyProfile: false,
    maxProductUploadsPerWeek: 2,
  },
  [SubscriptionPlans.PROFESSIONAL_BASIC]: { // $75/mo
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
    maxProducts: 5, 
    canUseChat: true,
    maxCategories: 3,
    canCreatePosts: true,
    maxPostsPerWeek: 3,
    canVerifyProfile: false,
    maxProductUploadsPerWeek: 5,
  },
  [SubscriptionPlans.PROFESSIONAL_PREMIUM]: { // $150/mo
    maxOficios: 999, 
    maxJobsPerWeek: 10,
    canPostJobs: true,
    canReceiveReviews: true,
    canHaveGallery: true,
    galleryLimit: 999,
    canUseAgenda: true,
    isVerified: true,
    priority: 2,
    maxProfiles: 999,
    mercaditoEnabled: true,
    // Mercadito Limits (Matches MERCADITO_BASIC)
    maxProducts: 999,
    canUseChat: true,
    maxCategories: 999,
    canCreatePosts: true,
    maxPostsPerWeek: 3,
    imagesPerPost: 5,
    canVerifyProfile: true,
    maxProductUploadsPerWeek: 15,
  },
  [SubscriptionPlans.MERCADITO_FREE]: {
    maxOficios: 1, 
    maxJobsPerWeek: 0,
    canPostJobs: false,
    maxProfiles: 1,
    maxPostsPerWeek: 1,
    imagesPerPost: 2,
    galleryLimit: 0, 
    isVerified: false,
    priority: 0,
    mercaditoEnabled: true,
    canReceiveReviews: false,
    canUseAgenda: false,
    canHaveGallery: false,
    maxProducts: 5,
    canUseChat: true, 
    maxCategories: 3,
    canCreatePosts: false,
    canVerifyProfile: false,
    maxProductUploadsPerWeek: 2,
  },
  [SubscriptionPlans.MERCADITO_BASIC]: { // $50/mo
    maxOficios: 1,
    maxJobsPerWeek: 0,
    canPostJobs: false,
    maxProfiles: 1,
    maxPostsPerWeek: 3, 
    imagesPerPost: 5,
    galleryLimit: 3,
    isVerified: false,
    priority: 1,
    mercaditoEnabled: true,
    canReceiveReviews: true,
    canUseAgenda: false,
    canHaveGallery: true,
    maxProducts: 20,
    canUseChat: true,
    maxCategories: 3,
    canCreatePosts: false,
    canVerifyProfile: false,
    maxProductUploadsPerWeek: 15,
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
  [SubscriptionPlans.MERCADITO_PREMIUM]: 50,
  [SubscriptionPlans.PROFESSIONAL_PREMIUM]: 40,
  [SubscriptionPlans.MERCADITO_BASIC]: 30,
  [SubscriptionPlans.PROFESSIONAL_BASIC]: 20,
  [SubscriptionPlans.MERCADITO_FREE]: 10,
  [SubscriptionPlans.PROFESSIONAL_FREE]: 0,
};

export function getUserActivePlan(user: any): SubscriptionPlanType {
  if (!user || !user.subscriptions || user.subscriptions.length === 0) {
    return SubscriptionPlans.PROFESSIONAL_FREE;
  }
  
  // Get all active subscriptions
  // FIX: Priority Logic Overhaul
  // 1. First, check for TRULY ACTIVE / TRIALING plans. These ALWAYS win.
  const validSubs = user.subscriptions.filter((s: any) => s.status === 'active' || s.status === 'trialing');

  // 2. If valid active subs exist, sort them by priority and return top one.
  if (validSubs.length > 0) {
       validSubs.sort((a: any, b: any) => {
          const priorityA = PLAN_PRIORITY[a.planType] || 0;
          const priorityB = PLAN_PRIORITY[b.planType] || 0;
          return priorityB - priorityA;
      });
      return validSubs[0].planType as SubscriptionPlanType;
  }

  // 3. Fallback: Check for 'incomplete' plans (only if no active plans exist)
  // This allows users who just paid (but syncing) to access features, 
  // BUT prevents an old incomplete Premium plan from overriding a new Active Basic plan.
  const incompleteSubs = user.subscriptions.filter((s: any) => s.status === 'incomplete');
  
  if (incompleteSubs.length > 0) {
      incompleteSubs.sort((a: any, b: any) => {
          const priorityA = PLAN_PRIORITY[a.planType] || 0;
          const priorityB = PLAN_PRIORITY[b.planType] || 0;
          return priorityB - priorityA;
      });
      return incompleteSubs[0].planType as SubscriptionPlanType;
  }

  return SubscriptionPlans.PROFESSIONAL_FREE;
}
