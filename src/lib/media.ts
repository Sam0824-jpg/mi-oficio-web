/**
 * Valida que una URL de imagen apunte a nuestra cuenta de Cloudinary.
 *
 * Los endpoints que guardan URLs enviadas por el cliente aceptaban cualquier
 * cadena, así que se podía inyectar `javascript:` o incrustar imágenes remotas
 * (rastreo de IPs) en la galería de un perfil.
 */
export function isCloudinaryUrl(value: unknown): value is string {
    if (typeof value !== "string" || value.length > 2048) return false;

    let parsed: URL;
    try {
        parsed = new URL(value);
    } catch {
        return false;
    }

    if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com") {
        return false;
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    return !cloudName || parsed.pathname.startsWith(`/${cloudName}/`);
}
