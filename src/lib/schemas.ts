import { z } from "zod";

const optionalText = z.string().nullish();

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
