import { Prisma } from "@prisma/client";
import type { getPrisma } from "@/lib/prisma";

const STOP_WORDS = ["de", "del", "la", "el", "en", "y", "a", "los", "las", "con", "por", "para", "un", "una", "al", "o", "es", "son", "se"];

function normalizeText(text: string): string {
    return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function searchTerms(query: string): string[] {
    const keywords = normalizeText(query)
        .split(/\s+/)
        .map((w) => w.replace(/[^a-z0-9]/g, ""))
        .filter((w) => w.length > 0 && !STOP_WORDS.includes(w));
    if (keywords.length > 0) return keywords;
    const fallback = normalizeText(query).replace(/[^a-z0-9]/g, "");
    return fallback ? [fallback] : [];
}

function termClause(term: string): Prisma.Sql {
    const like = `%${term}%`;
    const fts =
        term.length >= 2
            ? Prisma.sql`o.search_vector @@ to_tsquery('spanish', ${`${term}:*`})`
            : Prisma.sql`FALSE`;
    return Prisma.sql`(
        ${fts}
        OR o.titulo ILIKE ${like}
        OR o.descripcion ILIKE ${like}
        OR EXISTS (
            SELECT 1 FROM "_CategoryToOficio" j
            INNER JOIN "Category" c ON c.id = j."A"
            WHERE j."B" = o.id
              AND (c.name ILIKE ${like} OR c.slug ILIKE ${like})
        )
        OR EXISTS (
            SELECT 1 FROM "CatalogItem" i
            WHERE i."oficioId" = o.id
              AND i."isProduct" = FALSE
              AND (i.name ILIKE ${like} OR COALESCE(i.description, '') ILIKE ${like})
        )
    )`;
}

export async function oficioIdsMatchingText(
    prisma: ReturnType<typeof getPrisma>,
    query: string
): Promise<{ ids: number[]; rankById: Map<number, number> }> {
    const terms = searchTerms(query);
    if (terms.length === 0) {
        return { ids: [], rankById: new Map() };
    }

    const ftsPlain = terms.join(" ");
    const rows = await prisma.$queryRaw<{ id: number; rank: number }[]>`
        SELECT o.id,
            COALESCE(ts_rank(o.search_vector, websearch_to_tsquery('spanish', ${ftsPlain})), 0) AS rank
        FROM "Oficio" o
        WHERE ${Prisma.join(terms.map(termClause), " AND ")}
        ORDER BY rank DESC, o.id DESC
        LIMIT 400
    `;

    return {
        ids: rows.map((r) => r.id),
        rankById: new Map(rows.map((r, i) => [r.id, i])),
    };
}
