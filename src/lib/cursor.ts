/**
 * Cursor opaco para paginación estable (id + timestamp).
 * Evita `skip`, que se desordena cuando llegan filas nuevas entre páginas.
 */
export function encodeCursor(id: number, at: Date | string): string {
    return Buffer.from(
        JSON.stringify({ id, t: new Date(at).toISOString() }),
        "utf8"
    ).toString("base64url");
}

export function decodeCursor(raw: string | null | undefined): { id: number; t: Date } | null {
    if (!raw) return null;
    try {
        const data = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as {
            id: unknown;
            t: unknown;
        };
        if (typeof data.id !== "number" || typeof data.t !== "string") return null;
        const t = new Date(data.t);
        if (Number.isNaN(t.getTime())) return null;
        return { id: data.id, t };
    } catch {
        return null;
    }
}

export function clampLimit(raw: string | null, fallback = 50, max = 100): number {
    const n = parseInt(raw || "", 10);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(1, n));
}

/** Filtro Prisma para la página siguiente (más antigua) de un orden desc por tiempo + id. */
export function olderThanCursor(
    raw: string | null | undefined,
    field: string
): Record<string, unknown> {
    const cursor = decodeCursor(raw);
    if (!cursor) return {};
    return {
        OR: [
            { [field]: { lt: cursor.t } },
            { AND: [{ [field]: cursor.t }, { id: { lt: cursor.id } }] },
        ],
    };
}

export function takePage<T>(
    rows: T[],
    limit: number,
    cursorOf: (row: T) => { id: number; at: Date | string }
): { items: T[]; hasMore: boolean; nextCursor: string | null } {
    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    const last = items.at(-1);
    return {
        items,
        hasMore,
        nextCursor: hasMore && last ? encodeCursor(cursorOf(last).id, cursorOf(last).at) : null,
    };
}
