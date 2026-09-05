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
    // Sin el nombre de la cuenta no hay allowlist: fallar en abierto
    // aceptaría cualquier URL de Cloudinary, incluida la de un atacante.
    if (!cloudName) return false;
    return parsed.pathname.startsWith(`/${cloudName}/`);
}

/** Comprobación de host para pintar, sin depender de variables de entorno. */
export function isCloudinaryHost(value: unknown): value is string {
    if (typeof value !== "string" || value.length > 2048) return false;
    try {
        const parsed = new URL(value);
        return parsed.protocol === "https:" && parsed.hostname === "res.cloudinary.com";
    } catch {
        return false;
    }
}

const HEIF_BRANDS = new Set(["heic", "heix", "hevc", "heim", "heis", "hevm", "hevs", "mif1", "msf1"]);

/**
 * Detecta el tipo real de un archivo por su cabecera.
 *
 * El `Content-Type` de un FormData lo elige el cliente, así que un ejecutable
 * puede anunciarse como "image/png". Comprobar los primeros bytes es lo que
 * impide subir contenido arbitrario a nuestra cuenta de Cloudinary.
 */
export function detectFileType(buffer: Buffer): string | null {
    if (buffer.length < 12) return null;

    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";

    if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
        return "image/png";
    }

    const ascii4 = buffer.subarray(0, 4).toString("ascii");
    if (ascii4 === "GIF8") return "image/gif";
    if (ascii4 === "%PDF") return "application/pdf";
    if (ascii4 === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";

    if (buffer.subarray(4, 8).toString("ascii") === "ftyp"
        && HEIF_BRANDS.has(buffer.subarray(8, 12).toString("ascii"))) {
        return "image/heic";
    }

    return null;
}
