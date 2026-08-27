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

    return req.headers.get("authorization") === `Bearer ${secret}`;
}
