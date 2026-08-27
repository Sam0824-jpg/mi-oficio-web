import { createHash, randomBytes } from "crypto";

/**
 * Tokens de un solo uso (recuperación de contraseña).
 *
 * En la base de datos se guarda solo el hash: si el token viaja en claro, quien
 * consiga leer la columna `resetToken` —una copia de seguridad, un log, o la
 * fuga que teníamos en los endpoints de postulaciones— puede tomar control de
 * cualquier cuenta. El valor en claro existe únicamente en el correo del usuario.
 *
 * SHA-256 sin sal es suficiente aquí porque el token tiene 256 bits de entropía:
 * no es adivinable por diccionario como una contraseña.
 */
export function generateToken(): string {
    return randomBytes(32).toString("hex");
}

export function hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
}
