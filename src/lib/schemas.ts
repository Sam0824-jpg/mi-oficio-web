import { z } from "zod";

const optionalText = z.string().nullish();
const positiveId = z.coerce.number().int().positive();
const optionalPositiveId = z.preprocess(
  (val) => (val == null || val === "" ? undefined : val),
  positiveId.optional()
);

export const createPostBody = z.object({
  content: z.string().trim().min(1).max(4000),
  imageUrl: optionalText,
  images: z.array(z.string()).nullish(),
  oficioId: z.coerce.number().int().positive().optional(),
});

export const patchPostBody = z.object({
  content: z.string().trim().min(1).max(4000),
});

export const createReviewBody = z.object({
  oficioId: z.coerce.number().int().positive(),
  ratingService: z.coerce.number().int().min(1).max(5),
  ratingPrice: z.coerce.number().int().min(1).max(5),
  ratingQuality: z.coerce.number().int().min(1).max(5),
  comentario: z.string().max(2000).nullish(),
});

export const createApplicationBody = z.object({
  vacanteId: z.coerce.number().int().positive(),
  type: z.enum(["DIGITAL", "UPLOAD"]),
  digitalData: z.unknown().nullish(),
  fileUrl: optionalText,
});

export const applicationStatusBody = z.object({
  status: z.enum(["ACCEPTED", "REJECTED"]),
});

export const createVacanteBody = z.object({
  titulo: z.string().trim().min(1).max(200),
  descripcion: z.string().trim().min(1).max(8000),
  tipoHorario: z.string().trim().min(1).max(80),
  rangoHoras: z.string().max(120).nullish(),
  diasLaborales: z.union([z.array(z.string()), z.string()]),
  sueldo: z.string().max(120).nullish(),
  applicationConfig: z.unknown().nullish(),
  oficioId: optionalPositiveId,
});

export const upgradePlanBody = z.object({
  planType: z.enum(["PROFESSIONAL_FREE", "MERCADITO_FREE"]),
});

export const demandRespondBody = z.object({
  oficioId: z.coerce.number().int().positive(),
  status: z.enum(["ACCEPTED", "REJECTED"]),
  responseNote: optionalText,
});

export const updateRequestBody = z.object({
  status: z.enum(["ACCEPTED", "REJECTED", "PROPOSED", "SCHEDULED", "COMPLETED", "CANCELLED"]),
  proposedDates: z.unknown().nullish(),
  scheduledDate: z.union([z.string(), z.number()]).nullish(),
  notificationPreferences: z.unknown().nullish(),
});

export const createMessageBody = z.object({
  content: z.string().trim().min(1).max(4000),
});

export const catalogItemNameBody = z.object({
  name: z.string().trim().min(1).max(200),
});

export const updateVacanteBody = z.object({
  titulo: z.string().trim().min(1).max(200).optional(),
  descripcion: z.string().trim().min(1).max(8000).optional(),
  tipoHorario: z.string().trim().min(1).max(80).optional(),
  rangoHoras: z.string().max(120).nullish(),
  diasLaborales: z.union([z.array(z.string()), z.string()]).optional(),
  sueldo: z.string().max(120).nullish(),
  applicationConfig: z.unknown().nullish(),
  isActive: z.boolean().optional(),
});

export const savePostBody = z.object({
  postId: positiveId,
});

export const saveVacanteBody = z.object({
  vacanteId: positiveId,
});

export const toggleFollowBody = z.object({
  oficioId: positiveId,
});

export const updateFollowPrefsBody = z.object({
  oficioId: positiveId,
  notifyJobs: z.boolean().optional(),
  notifyPosts: z.boolean().optional(),
});

export const createConversationBody = z.object({
  targetUserId: positiveId,
  oficioId: optionalPositiveId,
});

export const createRequestBody = z.object({
  oficioId: positiveId,
  description: z.string().trim().min(1).max(4000),
});

export const createDemandBody = z.object({
  description: z.string().trim().min(1).max(4000),
  imageUrl: optionalText,
  scope: z.enum(["localidad", "estado", "pais"]).nullish(),
  localidades: z.array(z.string().max(120)).max(50).nullish(),
  estado: optionalText,
  pais: optionalText,
  categoryIds: z.array(z.string().trim().min(1).max(80)).min(1).max(20),
});

export const galleryPhotoBody = z.object({
  url: z.string().min(1).max(2048),
  oficioId: optionalPositiveId,
  category: z.enum(["WORK", "MENU", "CERTIFICATION"]).or(z.literal("")).nullish(),
});

export const updateNotificationsBody = z.object({
  markAllAsRead: z.boolean().optional(),
  notificationIds: z.array(positiveId).nullish(),
  read: z.boolean().optional(),
});

const optionalCoord = z.preprocess(
  (val) => (val == null || val === "" ? undefined : val),
  z.coerce.number().finite().optional()
);

const catalogKeyword = z.object({
  name: z.string().trim().min(1).max(200),
  price: z.union([z.string(), z.number()]).optional(),
  description: optionalText,
  id: z.unknown().optional(),
  isTemp: z.boolean().optional(),
});

const categorySlugsField = z.array(z.string().trim().min(1).max(80)).max(20).nullish();

export const createOficioBody = z.object({
  titulo: z.string().max(200).nullish(),
  descripcion: z.string().max(8000).nullish(),
  telefono: z.string().max(40).nullish(),
  direccionText: z.string().max(500).nullish(),
  googleMapsUrl: z.string().max(500).nullish(),
  facebook: z.string().max(200).nullish(),
  instagram: z.string().max(200).nullish(),
  whatsapp: z.string().max(40).nullish(),
  logo: optionalText,
  schedule: z.unknown().nullish(),
  servicioDomicilio: z.boolean().nullish(),
  paymentMethods: z.array(z.string().max(40)).max(20).nullish(),
  factura: z.boolean().nullish(),
  aceptaVales: z.boolean().nullish(),
  categorySlugs: categorySlugsField,
  lat: optionalCoord,
  lng: optionalCoord,
  catalog: z.array(catalogKeyword).max(50).nullish(),
  catalogItems: z.array(catalogKeyword).max(50).nullish(),
  galleryImages: z.array(z.string().max(2048)).max(30).nullish(),
  reviewsVisible: z.boolean().nullish(),
  showContact: z.boolean().nullish(),
  showLocation: z.boolean().nullish(),
  showSchedule: z.boolean().nullish(),
  showSocial: z.boolean().nullish(),
  showGallery: z.boolean().nullish(),
  showCatalog: z.boolean().nullish(),
  showOwnerName: z.boolean().nullish(),
});

export const updateOficioBody = z.object({
  titulo: z.string().max(200).nullish(),
  descripcion: z.string().max(8000).nullish(),
  telefono: z.string().max(40).nullish(),
  direccionText: z.string().max(500).nullish(),
  googleMapsUrl: z.string().max(500).nullish(),
  facebook: z.string().max(200).nullish(),
  instagram: z.string().max(200).nullish(),
  whatsapp: z.string().max(40).nullish(),
  logo: optionalText,
  schedule: z.unknown().nullish(),
  servicioDomicilio: z.boolean().nullish(),
  paymentMethods: z.array(z.string().max(40)).max(20).nullish(),
  factura: z.boolean().nullish(),
  aceptaVales: z.boolean().nullish(),
  categorySlugs: categorySlugsField,
  lat: optionalCoord,
  lng: optionalCoord,
  catalog: z.array(catalogKeyword).max(50).nullish(),
  reviewsVisible: z.boolean().nullish(),
  showContact: z.boolean().nullish(),
  showLocation: z.boolean().nullish(),
  showSchedule: z.boolean().nullish(),
  showSocial: z.boolean().nullish(),
  showGallery: z.boolean().nullish(),
  showCatalog: z.boolean().nullish(),
  showOwnerName: z.boolean().nullish(),
});

export const registerBody = z.object({
  email: z.string().trim().email().max(200),
  password: z.string().min(8).max(200),
  role: z.enum(["USER", "OWNER"]),
  name: z.string().trim().min(1).max(120),
  planType: z.string().max(80).nullish(),
  oficioData: z.object({
    titulo: z.string().trim().min(1).max(200),
    telefono: z.string().trim().min(1).max(40),
    descripcion: z.string().max(8000).nullish(),
    direccionText: z.string().max(500).nullish(),
    googleMapsUrl: z.string().max(500).nullish(),
    facebook: z.string().max(200).nullish(),
    instagram: z.string().max(200).nullish(),
    whatsapp: z.string().max(40).nullish(),
    logo: optionalText,
    categorySlug: z.string().trim().min(1).max(80).nullish(),
    categorySlugs: categorySlugsField,
    schedule: z.unknown().nullish(),
    servicioDomicilio: z.boolean().nullish(),
    paymentMethods: z.array(z.string().max(40)).max(20).nullish(),
    lat: optionalCoord,
    lng: optionalCoord,
  }).nullish(),
});

export const createCategoryBody = z.object({
  name: z.string().trim().min(1).max(80),
  group: z.string().trim().min(1).max(80),
});

export const forgotPasswordBody = z.object({
  email: z.string().trim().email().max(200),
});

export const resetPasswordBody = z.object({
  token: z.string().trim().min(1).max(200),
  password: z.string().min(8).max(200),
});

export const oauthIntentBody = z.object({
  mode: z.enum(["register", "login"]),
});

export const updateMeOficioBody = z.object({
  oficioId: optionalPositiveId,
  descripcion: z.string().max(8000).nullish(),
  reviewsVisible: z.boolean().optional(),
  categorySlugs: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
  showContact: z.boolean().optional(),
  showLocation: z.boolean().optional(),
  showSchedule: z.boolean().optional(),
  showSocial: z.boolean().optional(),
  showGallery: z.boolean().optional(),
  paymentMethods: z.array(z.string().max(40)).max(20).optional(),
});

export const stripeCheckoutBody = z.object({
  planType: z.enum(["PROFESSIONAL_BASIC", "PROFESSIONAL_PREMIUM", "MERCADITO_PLUS"]),
  priceId: z.string().max(200).nullish(),
});

export const stripeCouponBody = z.object({
  code: z.string().trim().min(1).max(50),
});

export const stripeUpdateSubBody = z.object({
  subscriptionId: z.string().trim().min(1).max(200),
  promotionCodeId: z.string().trim().min(1).max(200).nullish(),
  couponId: z.string().trim().min(1).max(200).nullish(),
}).refine((data) => Boolean(data.promotionCodeId || data.couponId));

export const stripeFinalizeBody = z.object({
  subscriptionId: z.string().trim().min(1).max(200),
});

export const stripeForceSyncBody = z.object({
  subscriptionId: z.string().trim().min(1).max(200).nullish(),
});

export const veriffSessionBody = z.object({
  oficioId: optionalPositiveId,
});

export const veriffReuseBody = z.object({
  targetOficioId: z.coerce.number().int().positive(),
});
