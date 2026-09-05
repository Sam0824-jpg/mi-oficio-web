import { timingSafeEqual } from "crypto";

/**
 * Autorización de los endpoints de cron.
 *
 * Vercel Cron envía automáticamente `Authorization: Bearer $CRON_SECRET` cuando
 * la variable CRON_SECRET existe en el proyecto, así que el mismo check sirve
 * para las ejecuciones programadas y para bloquear a cualquier tercero.
 *
 * Si CRON_SECRET no está definido, se deniega el acceso (fail closed).
 */
export function isAuthorizedCron(req: Request): boolean {
    const secret = process.env.CRON_SECRET;
    if (!secret) {
        console.error("[Cron] CRON_SECRET no está definido: petición denegada.");
        return false;
    }

    return bearerMatches(req.headers.get("authorization"), secret);
}

/** Comparación en tiempo constante. Exportada para las comprobaciones de helpers. */
export function bearerMatches(header: string | null, secret: string): boolean {
    if (!header) return false;
    const expected = `Bearer ${secret}`;
    const a = Buffer.from(header);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
}
