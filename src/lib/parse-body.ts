import { NextResponse } from "next/server";
import { z } from "zod";

export function parseBody<T>(schema: z.ZodType<T>, data: unknown):
  | { ok: true; data: T }
  | { ok: false; response: NextResponse } {
  const result = schema.safeParse(data);
  if (!result.success) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Datos inválidos." }, { status: 400 }),
    };
  }
  return { ok: true, data: result.data };
}
