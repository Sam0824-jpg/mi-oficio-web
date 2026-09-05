/**
 * Rate limiting compartido.
 *
 * Si existen UPSTASH_REDIS_REST_URL y UPSTASH_REDIS_REST_TOKEN, el contador
 * vive en Redis (todas las lambdas de Vercel ven el mismo techo). Si no, se
 * usa un Map en memoria: sirve en local y como respaldo si Redis no responde.
 */

import { Redis } from "@upstash/redis";

interface RateLimitTracker {
    count: number;
    lockoutUntil: number;
}

const loginAttempts = new Map<string, RateLimitTracker>();

const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

let redisClient: Redis | null | undefined;

function getRedis(): Redis | null {
    if (redisClient !== undefined) return redisClient;
    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;
    if (!url || !token) {
        redisClient = null;
        return null;
    }
    redisClient = new Redis({ url, token });
    return redisClient;
}

function lockMessage(waitTimeMs: number) {
    const waitMinutes = Math.max(1, Math.ceil(waitTimeMs / 60000));
    return `Demasiados intentos fallidos. Intenta de nuevo en ${waitMinutes} minutos.`;
}

export async function checkRateLimit(identifier: string): Promise<{
    success: boolean;
    message?: string;
    waitTimeMs?: number;
}> {
    const redis = getRedis();
    if (redis) {
        try {
            const lockoutUntil = await redis.get<number>(`lock:${identifier}`);
            if (typeof lockoutUntil === "number" && lockoutUntil > Date.now()) {
                const waitTimeMs = lockoutUntil - Date.now();
                return { success: false, message: lockMessage(waitTimeMs), waitTimeMs };
            }
            return { success: true };
        } catch (error) {
            console.error("[rate-limit] Redis no disponible, se usa memoria:", error);
        }
    }

    const now = Date.now();
    const record = loginAttempts.get(identifier);

    if (record) {
        if (record.lockoutUntil > now) {
            const waitTimeMs = record.lockoutUntil - now;
            return { success: false, message: lockMessage(waitTimeMs), waitTimeMs };
        }
        if (record.lockoutUntil !== 0 && record.lockoutUntil <= now) {
            loginAttempts.delete(identifier);
        }
    }

    return { success: true };
}

export async function recordFailedAttempt(
    identifier: string,
    maxAttempts: number = MAX_ATTEMPTS,
    lockoutMs: number = LOCKOUT_DURATION_MS,
) {
    const redis = getRedis();
    if (redis) {
        try {
            const failKey = `fail:${identifier}`;
            const count = await redis.incr(failKey);
            if (count === 1) {
                await redis.pexpire(failKey, lockoutMs);
            }
            if (count >= maxAttempts) {
                await redis.set(`lock:${identifier}`, Date.now() + lockoutMs, { px: lockoutMs });
            }
            return;
        } catch (error) {
            console.error("[rate-limit] Redis no disponible, se usa memoria:", error);
        }
    }

    const now = Date.now();
    const record = loginAttempts.get(identifier) || { count: 0, lockoutUntil: 0 };
    if (record.lockoutUntil > now) return;

    record.count += 1;
    if (record.count >= maxAttempts) {
        record.lockoutUntil = now + lockoutMs;
    }
    loginAttempts.set(identifier, record);
}

export async function resetAttempts(identifier: string) {
    const redis = getRedis();
    if (redis) {
        try {
            await redis.del(`fail:${identifier}`, `lock:${identifier}`);
        } catch (error) {
            console.error("[rate-limit] Redis no disponible, se usa memoria:", error);
        }
    }
    loginAttempts.delete(identifier);
}

interface WindowTracker {
    count: number;
    resetAt: number;
}

const requestWindows = new Map<string, WindowTracker>();

export async function checkRequestLimit(
    key: string,
    maxRequests: number,
    windowMs: number
): Promise<{ success: boolean; retryAfterSeconds?: number }> {
    const redis = getRedis();
    if (redis) {
        try {
            const redisKey = `rl:${key}`;
            const count = await redis.incr(redisKey);
            if (count === 1) {
                await redis.pexpire(redisKey, windowMs);
            }
            if (count > maxRequests) {
                const ttlMs = await redis.pttl(redisKey);
                return {
                    success: false,
                    retryAfterSeconds: Math.max(1, Math.ceil((ttlMs > 0 ? ttlMs : windowMs) / 1000)),
                };
            }
            return { success: true };
        } catch (error) {
            console.error("[rate-limit] Redis no disponible, se usa memoria:", error);
        }
    }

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
 * IP del cliente según las cabeceras del proxy.
 *
 * `X-Forwarded-For` la puede prefijar quien llama; en Vercel la cabecera de
 * confianza es `x-vercel-forwarded-for`, que la plataforma reescribe. Fuera de
 * Vercel se usa `x-real-ip` y, en último caso, el primer salto de
 * `x-forwarded-for`. Solo debe usarse para rate limiting.
 */
export function ipFromHeaders(headers: Headers): string {
    const vercel = headers.get("x-vercel-forwarded-for");
    if (vercel) {
        const first = vercel.split(",")[0]?.trim();
        if (first) return first;
    }
    const realIp = headers.get("x-real-ip")?.trim();
    if (realIp) return realIp;
    const forwarded = headers.get("x-forwarded-for");
    if (forwarded) {
        const first = forwarded.split(",")[0]?.trim();
        if (first) return first;
    }
    return "unknown-ip";
}

export function getClientIp(req: Request): string {
    return ipFromHeaders(req.headers);
}

/** Misma IP cuando no hay `Request` (Auth.js `authorize`, por ejemplo). */
export async function getRequestIp(): Promise<string> {
    const { headers } = await import("next/headers");
    return ipFromHeaders(await headers());
}
