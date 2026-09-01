import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getPrisma } from "@/lib/prisma";
import { getUserActivePlan } from "@/lib/permissions";
import { headers } from "next/headers";

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 30;
const RATE_LIMIT_WINDOW = 60 * 1000;

function checkRateLimit(ip: string): { ok: boolean; retryAfter?: number } {
    const now = Date.now();
    const entry = rateLimitMap.get(ip);
    if (!entry || now > entry.resetAt) {
        rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
        return { ok: true };
    }
    if (entry.count >= RATE_LIMIT_MAX) {
        return { ok: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
    }
    entry.count++;
    return { ok: true };
}

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const deg2rad = (deg: number) => deg * (Math.PI / 180);
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return 6371 * c;
}

function normalizeText(text: string): string {
    return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

const STOP_WORDS = ["de", "del", "la", "el", "en", "y", "a", "los", "las", "con", "por", "para", "un", "una", "al", "o", "es", "son", "se"];

function textSearchWhere(query: string): Prisma.OficioWhereInput | null {
    const keywords = normalizeText(query)
        .split(/\s+/)
        .filter((w) => w.length > 0 && !STOP_WORDS.includes(w));
    const terms = keywords.length > 0 ? keywords : [normalizeText(query)];
    if (!terms[0]) return null;

    return {
        AND: terms.map((term) => ({
            OR: [
                { titulo: { contains: term, mode: "insensitive" } },
                { descripcion: { contains: term, mode: "insensitive" } },
                {
                    categories: {
                        some: {
                            OR: [
                                { name: { contains: term, mode: "insensitive" } },
                                { slug: { contains: term, mode: "insensitive" } },
                            ],
                        },
                    },
                },
                {
                    catalog: {
                        some: {
                            OR: [
                                { name: { contains: term, mode: "insensitive" } },
                                { description: { contains: term, mode: "insensitive" } },
                            ],
                        },
                    },
                },
            ],
        })),
    };
}

function isBusinessOpen(scheduleStr: string | null): boolean {
    if (!scheduleStr) return false;
    try {
        const schedule = JSON.parse(scheduleStr);
        const mxTime = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Mexico_City" }));
        const dayMap = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
        const todaySchedule = schedule[dayMap[mxTime.getDay()]];
        if (!todaySchedule?.open || !todaySchedule?.close) return false;
        const [openHour, openMin] = todaySchedule.open.split(":").map(Number);
        const [closeHour, closeMin] = todaySchedule.close.split(":").map(Number);
        const timeInMinutes = mxTime.getHours() * 60 + mxTime.getMinutes();
        return timeInMinutes >= openHour * 60 + openMin && timeInMinutes < closeHour * 60 + closeMin;
    } catch {
        return false;
    }
}

const hydrateInclude = {
    categories: { select: { slug: true, name: true }, take: 1 },
    catalog: { select: { name: true, description: true, price: true } },
    owner: {
        select: {
            subscriptions: {
                select: { planType: true, status: true, currentPeriodEnd: true },
            },
        },
    },
    _count: { select: { reviews: true } },
} as const;

async function trySqlRatingPage({
    prisma,
    where,
    sort,
    page,
    limit,
    userLat,
    userLon,
    canUseLocalidadFallback,
}: {
    prisma: ReturnType<typeof getPrisma>;
    where: Prisma.OficioWhereInput;
    sort: "rating" | "rating_price";
    page: number;
    limit: number;
    userLat: number;
    userLon: number;
    canUseLocalidadFallback: boolean;
}) {
    const totalCount = await prisma.oficio.count({ where });
    if (totalCount === 0 && canUseLocalidadFallback) {
        return null;
    }

    const orderBy: Prisma.OficioOrderByWithRelationInput[] =
        sort === "rating"
            ? [{ avgRating: "desc" }, { id: "desc" }]
            : [{ avgRatingPrice: "desc" }, { id: "desc" }];

    const pageRows = await prisma.oficio.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        select: {
            id: true,
            schedule: true,
            latitud: true,
            longitud: true,
        },
    });

    const pageIds = pageRows.map((o) => o.id);
    const hydrated =
        pageIds.length === 0
            ? []
            : await prisma.oficio.findMany({
                where: { id: { in: pageIds } },
                include: hydrateInclude,
            });
    const byId = new Map(hydrated.map((o) => [o.id, o]));

    const results = pageRows.flatMap((lean) => {
        const oficio = byId.get(lean.id);
        if (!oficio) return [];
        const owner = oficio.owner;
        const activePlan = getUserActivePlan(owner);
        const distance =
            userLat && userLon && lean.latitud && lean.longitud
                ? calculateDistance(userLat, userLon, lean.latitud, lean.longitud)
                : undefined;

        return [
            {
                id: oficio.id,
                ownerId: oficio.ownerId,
                titulo: oficio.titulo,
                logo: oficio.logo,
                descripcion: oficio.descripcion,
                avgRating: oficio.avgRating,
                reviewsCount: oficio._count.reviews,
                localidad: oficio.localidad,
                estado: oficio.estado,
                pais: oficio.pais || "México",
                latitud: oficio.latitud,
                longitud: oficio.longitud,
                distance: distance ? parseFloat(distance.toFixed(2)) : null,
                minPrice: oficio.catalog.reduce((min, item) => Math.min(min, item.price ?? Infinity), Infinity),
                isOpen: isBusinessOpen(lean.schedule),
                canReceiveRequest:
                    activePlan === "PROFESSIONAL_BASIC" || activePlan === "PROFESSIONAL_PREMIUM",
                canReceiveReviews: true,
                verified: oficio.verified || activePlan === "PROFESSIONAL_PREMIUM",
                schedule: oficio.schedule,
                category: oficio.categories[0]
                    ? { slug: oficio.categories[0].slug, name: oficio.categories[0].name }
                    : null,
                catalog: oficio.catalog,
            },
        ];
    });

    const totalPages = Math.ceil(totalCount / limit) || 1;
    return {
        results,
        pagination: {
            page,
            limit,
            totalCount,
            totalPages,
            hasMore: page < totalPages,
        },
    };
}

export async function GET(req: Request) {
    const prisma = getPrisma();
    const { searchParams } = new URL(req.url);

    const headersList = await headers();
    const ip = headersList.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    const rateCheck = checkRateLimit(ip);
    if (!rateCheck.ok) {
        return NextResponse.json(
            { error: "Demasiadas solicitudes. Intenta de nuevo en un momento." },
            { status: 429, headers: { "Retry-After": String(rateCheck.retryAfter) } }
        );
    }

    const categorySlug = searchParams.get("category") || "";
    const sort = searchParams.get("sort") || "";
    const query = searchParams.get("query") || "";
    const isOpen = searchParams.get("open") === "true";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "20", 10) || 20));

    const scope = searchParams.get("scope") || "localidad";
    const localidad = searchParams.get("localidad") || "";
    const estado = searchParams.get("estado") || "";
    const localidadesParam = searchParams.get("localidades") || "";
    const localidades = localidadesParam
        ? localidadesParam.split(",").map((l) => l.trim()).filter(Boolean)
        : localidad
          ? [localidad]
          : [];

    const userLat = parseFloat(searchParams.get("userLat") || "0");
    const userLon = parseFloat(searchParams.get("userLon") || "0");

    try {
        const and: Prisma.OficioWhereInput[] = [];

        if (categorySlug) {
            and.push({ categories: { some: { slug: categorySlug } } });
        }

        if (scope === "localidad" && localidades.length > 0) {
            and.push({
                AND: [
                    { localidad: { not: null } },
                    { localidad: { not: "" } },
                    { OR: localidades.map((loc) => ({ localidad: { contains: loc, mode: "insensitive" as const } })) },
                ],
            });
        } else if (scope === "estado" && estado) {
            and.push({
                AND: [
                    { estado: { not: null } },
                    { estado: { not: "" } },
                    { estado: { contains: estado, mode: "insensitive" } },
                ],
            });
        }

        const textWhere = query.trim() ? textSearchWhere(query.trim()) : null;
        if (textWhere) and.push(textWhere);

        const where: Prisma.OficioWhereInput = and.length > 0 ? { AND: and } : {};

        if (!isOpen && (sort === "rating" || sort === "rating_price")) {
            const sqlPage = await trySqlRatingPage({
                prisma,
                where,
                sort,
                page,
                limit,
                userLat,
                userLon,
                canUseLocalidadFallback: scope === "localidad" && localidades.length > 0 && !!estado,
            });
            if (sqlPage) {
                return NextResponse.json(sqlPage);
            }
        }

        const leanSelect = {
            id: true,
            schedule: true,
            localidad: true,
            estado: true,
            latitud: true,
            longitud: true,
            avgRating: true,
            avgRatingPrice: true,
            avgRatingQuality: true,
            ...(sort === "price" ? { catalog: { select: { price: true } } } : {}),
        } as const;

        const MEMORY_CANDIDATE_CAP = 400;

        let candidates = await prisma.oficio.findMany({
            where,
            select: leanSelect,
            take: MEMORY_CANDIDATE_CAP,
            orderBy: { id: "desc" },
        });

        if (candidates.length === 0 && scope === "localidad" && localidades.length > 0 && estado) {
            const fallbackWhere: Prisma.OficioWhereInput = {
                AND: [
                    ...(categorySlug ? [{ categories: { some: { slug: categorySlug } } }] : []),
                    ...(textWhere ? [textWhere] : []),
                    { estado: { contains: estado, mode: "insensitive" } },
                    { estado: { not: null } },
                ],
            };
            const fallback = await prisma.oficio.findMany({
                where: fallbackWhere,
                select: leanSelect,
                take: MEMORY_CANDIDATE_CAP,
                orderBy: { id: "desc" },
            });
            const locNorms = localidades.map((l) => normalizeText(l));
            candidates = fallback.filter((o) => {
                const oLoc = normalizeText(o.localidad || "");
                if (!oLoc) return false;
                return locNorms.some((ln) => ln && (oLoc.includes(ln) || ln.includes(oLoc)));
            });
        }

        type Lean = (typeof candidates)[number] & { distance?: number; isOpen: boolean; minPrice: number };

        const scored: Lean[] = candidates.map((oficio) => {
            const distance =
                userLat && userLon && oficio.latitud && oficio.longitud
                    ? calculateDistance(userLat, userLon, oficio.latitud, oficio.longitud)
                    : undefined;
            const prices =
                "catalog" in oficio && Array.isArray((oficio as { catalog?: { price: number | null }[] }).catalog)
                    ? (oficio as { catalog: { price: number | null }[] }).catalog.map((i) => i.price ?? Infinity)
                    : [];
            return {
                ...oficio,
                distance,
                isOpen: isBusinessOpen(oficio.schedule),
                minPrice: prices.length ? Math.min(...prices) : Infinity,
            };
        });

        let filtered = isOpen ? scored.filter((o) => o.isOpen) : scored;

        switch (sort) {
            case "rating":
                filtered.sort((a, b) => b.avgRating - a.avgRating);
                break;
            case "rating_price":
                filtered.sort((a, b) => (b.avgRatingPrice || 0) - (a.avgRatingPrice || 0));
                break;
            case "quality_price":
                filtered.sort((a, b) => {
                    const scoreA = ((a.avgRatingQuality || 0) + (a.avgRatingPrice || 0)) / 2;
                    const scoreB = ((b.avgRatingQuality || 0) + (b.avgRatingPrice || 0)) / 2;
                    return scoreB - scoreA;
                });
                break;
            case "price":
                filtered.sort((a, b) => a.minPrice - b.minPrice);
                break;
            case "distance":
                filtered.sort((a, b) => (a.distance || Infinity) - (b.distance || Infinity));
                break;
            default: {
                const selected = [
                    localidad,
                    ...localidades,
                ]
                    .map((l) => normalizeText(l))
                    .filter(Boolean);
                const estadoNorm = normalizeText(estado);
                const localityScore = (o: Lean) => {
                    const resLoc = normalizeText(o.localidad || "");
                    const resEst = normalizeText(o.estado || "");
                    if (selected.some((loc) => loc && resLoc.includes(loc))) return 3;
                    if (estadoNorm && resEst.includes(estadoNorm)) return 2;
                    if (o.localidad || o.estado) return 1;
                    return 0;
                };
                filtered.sort((a, b) => {
                    const diff = localityScore(b) - localityScore(a);
                    if (diff) return diff;
                    if (a.isOpen !== b.isOpen) return a.isOpen ? -1 : 1;
                    return 0;
                });
            }
        }

        const totalCount = filtered.length;
        const totalPages = Math.ceil(totalCount / limit) || 1;
        const pageRows = filtered.slice((page - 1) * limit, page * limit);
        const pageIds = pageRows.map((o) => o.id);

        const hydrated =
            pageIds.length === 0
                ? []
                : await prisma.oficio.findMany({
                      where: { id: { in: pageIds } },
                      include: hydrateInclude,
                  });
        const byId = new Map(hydrated.map((o) => [o.id, o]));

        const results = pageRows.flatMap((lean) => {
            const oficio = byId.get(lean.id);
            if (!oficio) return [];
            const owner = oficio.owner;
            const activePlan = getUserActivePlan(owner);
            const canReceiveRequest =
                activePlan === "PROFESSIONAL_BASIC" || activePlan === "PROFESSIONAL_PREMIUM";

            return [
                {
                    id: oficio.id,
                    ownerId: oficio.ownerId,
                    titulo: oficio.titulo,
                    logo: oficio.logo,
                    descripcion: oficio.descripcion,
                    avgRating: oficio.avgRating,
                    reviewsCount: oficio._count.reviews,
                    localidad: oficio.localidad,
                    estado: oficio.estado,
                    pais: oficio.pais || "México",
                    latitud: oficio.latitud,
                    longitud: oficio.longitud,
                    distance: lean.distance ? parseFloat(lean.distance.toFixed(2)) : null,
                    minPrice: oficio.catalog.reduce((min, item) => Math.min(min, item.price ?? Infinity), Infinity),
                    isOpen: lean.isOpen,
                    canReceiveRequest,
                    canReceiveReviews: true,
                    verified: oficio.verified || activePlan === "PROFESSIONAL_PREMIUM",
                    schedule: oficio.schedule,
                    category: oficio.categories[0]
                        ? { slug: oficio.categories[0].slug, name: oficio.categories[0].name }
                        : null,
                    catalog: oficio.catalog,
                },
            ];
        });

        return NextResponse.json({
            results,
            pagination: {
                page,
                limit,
                totalCount,
                totalPages,
                hasMore: page < totalPages,
            },
        });
    } catch (error) {
        console.error("Error en la búsqueda avanzada:", error);
        return NextResponse.json({ error: "Fallo al procesar la búsqueda." }, { status: 500 });
    }
}
