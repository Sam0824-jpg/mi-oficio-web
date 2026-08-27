/**
 * In-memory Rate Limiter for Brute Force Protection
 * Note: In Vercel serverless, this memory is ephemeral per edge function instance.
 * However, since bots hit instances rapidly, it is usually enough to block
 * significant brute-force bursts. For a true distributed rate limiter, 
 * Redis (Upstash) is recommended.
 */

interface RateLimitTracker {
    count: number;
    lockoutUntil: number;
}

const loginAttempts = new Map<string, RateLimitTracker>();

const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

export function checkRateLimit(identifier: string): { success: boolean; message?: string; waitTimeMs?: number } {
    const now = Date.now();
    const record = loginAttempts.get(identifier);

    if (record) {
        if (record.lockoutUntil > now) {
            // User is currently locked out
            const waitTimeMs = record.lockoutUntil - now;
            const waitMinutes = Math.ceil(waitTimeMs / 60000);
            return { 
                success: false, 
                message: `Demasiados intentos fallidos. Intenta de nuevo en ${waitMinutes} minutos.`,
                waitTimeMs
            };
        } else if (record.lockoutUntil !== 0 && record.lockoutUntil <= now) {
            // Lockout expired, reset
            loginAttempts.delete(identifier);
        }
    }

    return { success: true };
}

export function recordFailedAttempt(identifier: string) {
    const now = Date.now();
    const record = loginAttempts.get(identifier) || { count: 0, lockoutUntil: 0 };
    
    // Ignore if already locked out
    if (record.lockoutUntil > now) return;

    record.count += 1;

    if (record.count >= MAX_ATTEMPTS) {
        record.lockoutUntil = now + LOCKOUT_DURATION_MS;
    }

    loginAttempts.set(identifier, record);
}

export function resetAttempts(identifier: string) {
    loginAttempts.delete(identifier);
}

/**
 * Limitador por ventana fija para endpoints que deben restringirse por número de
 * peticiones, no por intentos fallidos (recuperación de contraseña, por ejemplo).
 */
interface WindowTracker {
    count: number;
    resetAt: number;
}

const requestWindows = new Map<string, WindowTracker>();

export function checkRequestLimit(
    key: string,
    maxRequests: number,
    windowMs: number
): { success: boolean; retryAfterSeconds?: number } {
    const now = Date.now();
    const record = requestWindows.get(key);

    if (!record || record.resetAt <= now) {
        requestWindows.set(key, { count: 1, resetAt: now + windowMs });
        return { success: true };
    }

    if (record.count >= maxRequests) {
        return { success: false, retryAfterSeconds: Math.ceil((record.resetAt - now) / 1000) };
    }

    record.count += 1;
    return { success: true };
}

/**
 * IP del cliente según las cabeceras del proxy de Vercel. Solo debe usarse para
 * rate limiting: es un dato que el cliente puede falsear si no hay proxy.
 */
export function getClientIp(req: Request): string {
    const forwarded = req.headers.get("x-forwarded-for");
    if (forwarded) return forwarded.split(",")[0].trim();
    return req.headers.get("x-real-ip") || "unknown-ip";
}
