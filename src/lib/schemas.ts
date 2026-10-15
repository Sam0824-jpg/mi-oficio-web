import { z } from "zod";
import {
  HOST_LABEL,
  safeExternalUrl,
  whatsappHref,
  type ExternalUrlKind,
} from "@/lib/external-url";
import { isCloudinaryUrl } from "@/lib/media";
import { PASSWORD_MIN_LENGTH } from "@/lib/password-policy";

const optionalText = z.string().nullish();

const optionalCloudinaryUrl = z
  .string()
  .max(2048)
  .nullish()
  .refine(
    (value) => value == null || value.trim() === "" || isCloudinaryUrl(value),
    { message: "La imagen debe estar en Cloudinary" },
  );

const boundedJson = (maxBytes: number) =>
  z.unknown().nullish().refine((value) => {
    if (value == null) return true;
    try {
      return JSON.stringify(value).length <= maxBytes;
    } catch {
      return false;
    }
  }, { message: "Los datos son demasiado grandes" });

/**
 * Campo de enlace externo con allowlist de esquema y dominio.
 *
 * Un valor vacío se acepta porque el formulario envía "" al borrar el campo.
 */
const externalUrlField = (kind: ExternalUrlKind, max: number) =>
  z
    .string()
    .max(max)
    .nullish()
    .refine(
      (value) =>
        value == null ||
        value.trim() === "" ||
        (kind === "whatsapp" ? whatsappHref(value) : safeExternalUrl(value, kind)) !== null,
      { message: `Introduce un enlace de ${HOST_LABEL[kind]} válido (https://...)` },
    );
const positiveId = z.coerce.number().int().positive();
const optionalPositiveId = z.preprocess(
  (val) => (val == null || val === "" ? undefined : val),
  positiveId.optional()
);

export const createPostBody = z.object({
  content: z.string().trim().min(1).max(4000),
  imageUrl: optionalCloudinaryUrl,
  images: z.array(z.string().refine(isCloudinaryUrl, "La imagen debe estar en Cloudinary")).max(12).nullish(),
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
  digitalData: boundedJson(50_000),
  fileUrl: optionalCloudinaryUrl,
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
  applicationConfig: boundedJson(20_000),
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
  proposedDates: boundedJson(4_000),
  scheduledDate: z.union([z.string(), z.number()]).nullish(),
  notificationPreferences: boundedJson(4_000),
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
  applicationConfig: boundedJson(20_000),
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
  imageUrl: optionalCloudinaryUrl,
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
  price: z.union([z.string(), z.number()]).nullish(),
  description: optionalText,
  imageUrl: z.string().max(2048).nullish(),
  id: z.unknown().optional(),
  isTemp: z.boolean().optional(),
});

const categorySlugsField = z.array(z.string().trim().min(1).max(80)).max(20).nullish();

export const createOficioBody = z.object({
  titulo: z.string().max(200).nullish(),
  descripcion: z.string().max(8000).nullish(),
  telefono: z.string().max(40).nullish(),
  direccionText: z.string().max(500).nullish(),
  googleMapsUrl: externalUrlField("maps", 500),
  facebook: externalUrlField("facebook", 200),
  instagram: externalUrlField("instagram", 200),
  whatsapp: externalUrlField("whatsapp", 200),
  logo: optionalText,
  schedule: boundedJson(8_000),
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
  googleMapsUrl: externalUrlField("maps", 500),
  facebook: externalUrlField("facebook", 200),
  instagram: externalUrlField("instagram", 200),
  whatsapp: externalUrlField("whatsapp", 200),
  logo: optionalText,
  schedule: boundedJson(8_000),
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
  password: z.string().min(PASSWORD_MIN_LENGTH).max(200),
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
    schedule: boundedJson(8_000),
    servicioDomicilio: z.boolean().nullish(),
    paymentMethods: z.array(z.string().max(40)).max(20).nullish(),
    lat: optionalCoord,
    lng: optionalCoord,
  }).nullish(),
});

export const createCategoryBody = z.object({
  // Escribe en la taxonomía global, así que el nombre se acota: longitud
  // razonable para un oficio y al menos una letra, para que no entren nombres
  // hechos solo de signos o emoji.
  name: z
    .string()
    .trim()
    .min(3)
    .max(60)
    .regex(/\p{L}/u, "El nombre debe contener letras"),
  group: z.string().trim().min(1).max(80),
});

export const forgotPasswordBody = z.object({
  email: z.string().trim().email().max(200),
  client: z.enum(["app"]).optional(),
});

export const accessTokenBody = z.object({
  email: z.string().trim().email().max(200),
  password: z.string().min(1).max(200),
});

export const verifyEmailBody = z.object({
  token: z.string().trim().min(1).max(200),
});

export const verifyEmailResendBody = z.object({
  client: z.enum(["app"]).optional(),
});

export const browserHandoffBody = z.object({
  planType: z.enum(["PROFESSIONAL_BASIC", "PROFESSIONAL_PREMIUM", "MERCADITO_PLUS"]),
});

export const deleteMeBody = z.object({
  email: z.string().trim().email().max(200),
  confirm: z.literal("ELIMINAR"),
  password: z.string().min(1).max(200).optional(),
});

export const resetPasswordBody = z.object({
  token: z.string().trim().min(1).max(200),
  password: z.string().min(PASSWORD_MIN_LENGTH).max(200),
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
  // Solo se acepta el id del código promocional, nunca un id de cupón suelto.
  // El código promocional es el que lleva las restricciones que Stripe aplica
  // (activo, caducidad, número de canjes, cliente concreto); un cupón las
  // esquiva todas, así que quien averiguara un id de cupón podía aplicarlo.
  promotionCodeId: z.string().trim().min(1).max(200),
});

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
