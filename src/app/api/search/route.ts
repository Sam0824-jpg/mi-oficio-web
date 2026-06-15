// src/app/api/search/route.ts

import { NextResponse } from 'next/server';
import { getPrisma } from '@/lib/prisma';
import { Category, Oficio, CatalogItem } from '@prisma/client';
import { getUserActivePlan } from '@/lib/permissions';
import { headers } from 'next/headers';

// ── Rate Limiting ─────────────────────────────────────────────────────────────
// Simple in-memory rate limiter (no Redis needed).
// Resets automatically every window. Works well for single-instance deployments.
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 30;   // requests
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute in ms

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

// Función para calcular la distancia Haversine (usada para ordenar internamente si hay coords)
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

// Scoring: 3 = exact localidad match, 2 = estado match, 1 = pais, 0 = no match
function getLocalityScore(
    result: { localidad?: string | null; estado?: string | null },
    userLocalidad: string,
    userEstado: string
): number {
    const norm = (s?: string | null) =>
        (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const resLocalidad = norm(result.localidad);
    const resEstado = norm(result.estado);
    if (userLocalidad && resLocalidad && resLocalidad.includes(userLocalidad)) return 3;
    if (userEstado && resEstado && resEstado.includes(userEstado)) return 2;
    if (result.localidad || result.estado) return 1;
    return 0;
}

type OficioWithRelations = Oficio & { categories: Category[], catalog: CatalogItem[] };
type OficioWithDistance = OficioWithRelations & { distance?: number, owner: any };

function normalizeText(text: string): string {
    return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function isBusinessOpen(scheduleStr: string | null): boolean {
    if (!scheduleStr) return false;

    try {
        const schedule = JSON.parse(scheduleStr);
        const now = new Date();
        const mxTime = new Date(now.toLocaleString("en-US", { timeZone: "America/Mexico_City" }));
        const dayMap = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
        const currentDay = dayMap[mxTime.getDay()];
        const todaySchedule = schedule[currentDay];
        if (!todaySchedule || !todaySchedule.open || !todaySchedule.close) return false;

        const [openHour, openMin] = todaySchedule.open.split(':').map(Number);
        const [closeHour, closeMin] = todaySchedule.close.split(':').map(Number);
        const timeInMinutes = mxTime.getHours() * 60 + mxTime.getMinutes();
        const openInMinutes = openHour * 60 + openMin;
        const closeInMinutes = closeHour * 60 + closeMin;
        return timeInMinutes >= openInMinutes && timeInMinutes < closeInMinutes;
    } catch {
        return false;
    }
}

export async function GET(req: Request) {
    const prisma = getPrisma();
    const { searchParams } = new URL(req.url);

    // ── Rate Limit ─────────────────────────────────────────────────────────────
    const headersList = await headers();
    const ip = headersList.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const rateCheck = checkRateLimit(ip);
    if (!rateCheck.ok) {
        return NextResponse.json(
            { error: 'Demasiadas solicitudes. Intenta de nuevo en un momento.' },
            { status: 429, headers: { 'Retry-After': String(rateCheck.retryAfter) } }
        );
    }

    // Parámetros de búsqueda base
    const categorySlug = searchParams.get('category') as string;
    const sort = searchParams.get('sort') as string;
    const query = searchParams.get('query') as string;
    const isOpen = searchParams.get('open') === 'true';

    // Paginación
    const page  = Math.max(1, parseInt(searchParams.get('page')  || '1'));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20')));

    // Parámetros de ubicación por localidad (NUEVO SISTEMA)
    const scope = searchParams.get('scope') || 'localidad'; // 'localidad' | 'estado' | 'pais'
    const localidad = searchParams.get('localidad') || '';
    const estado = searchParams.get('estado') || '';
    // localidades adicionales (vecinas) separadas por coma
    const localidadesParam = searchParams.get('localidades') || '';
    const localidades = localidadesParam
        ? localidadesParam.split(',').map(l => l.trim()).filter(Boolean)
        : localidad ? [localidad] : [];

    // Coordenadas del usuario (solo para ordenar por cercanía si se piden)
    const userLat = parseFloat(searchParams.get('userLat') || '0');
    const userLon = parseFloat(searchParams.get('userLon') || '0');

    try {
        // 1. Filtros base de Prisma
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const whereClause: any = {};

        if (categorySlug) {
            whereClause.categories = { some: { slug: categorySlug } };
        }

        // 2. Filtro geográfico a nivel de DB
        // Construir la cláusula WHERE directamente en Prisma para evitar
        // cargar TODOS los negocios en memoria cuando hay filtro activo.
        // Los negocios sin localidad/estado registrada quedan excluidos automáticamente.
        if (scope === 'localidad' && localidades.length > 0) {
            whereClause.AND = [
                { localidad: { not: null } },
                { localidad: { not: '' } },
                {
                    OR: localidades.map(loc => ({
                        localidad: { contains: loc, mode: 'insensitive' as const }
                    }))
                }
            ];
        } else if (scope === 'estado' && estado) {
            whereClause.AND = [
                { estado: { not: null } },
                { estado: { not: '' } },
                { estado: { contains: estado, mode: 'insensitive' as const } }
            ];
        }

        // 3. Obtener candidatos de la BD (ya filtrados geográficamente)
        const allOficios = await prisma.oficio.findMany({
            where: whereClause,
            include: {
                categories: true,
                catalog: true,
                owner: {
                    include: { subscriptions: true }
                },
                _count: {
                    select: { reviews: true }
                }
            },
        }) as (OficioWithRelations & { owner: any; _count: { reviews: number } })[];

        // 4. Thin in-memory fallback para casos edge (variaciones de acentos en Nominatim)
        // Solo se activa si el filtro DB no encontró nada pero hay localidades solicitadas.
        let filteredByLocation = allOficios;
        if (allOficios.length === 0 && scope === 'localidad' && localidades.length > 0) {
            // Eliminar filtro de localidad y re-fetch solo por estado (más amplio)
            if (estado) {
                const fallbackWhere: any = { ...whereClause };
                delete fallbackWhere.AND;
                fallbackWhere.estado = { contains: estado, mode: 'insensitive' as const };
                fallbackWhere.estado = { not: null };
                const fallbackOficios = await prisma.oficio.findMany({
                    where: fallbackWhere,
                    include: {
                        categories: true, catalog: true,
                        owner: { include: { subscriptions: true } },
                        _count: { select: { reviews: true } }
                    },
                }) as (OficioWithRelations & { owner: any; _count: { reviews: number } })[];
                // Filter in memory with accent normalization
                const locNorms = localidades.map(l => normalizeText(l));
                filteredByLocation = fallbackOficios.filter(o => {
                    const oLoc = normalizeText(o.localidad || '');
                    if (!oLoc) return false;
                    return locNorms.some(ln => ln && (oLoc.includes(ln) || ln.includes(oLoc)));
                });
            }
        }


        // 4. Calcular distancias si tenemos coords (para orden interno)
        let oficiosWithDistance: OficioWithDistance[] = filteredByLocation.map(oficio => {
            if (userLat && userLon && oficio.latitud && oficio.longitud) {
                return {
                    ...oficio,
                    distance: calculateDistance(userLat, userLon, oficio.latitud, oficio.longitud)
                };
            }
            return { ...oficio, distance: undefined };
        });

        // 4. Filtro de texto (nombre, descripción, categoría, catálogo)
        if (query) {
            const STOP_WORDS = ["de", "del", "la", "el", "en", "y", "a", "los", "las", "con", "por", "para", "un", "una", "al", "o", "es", "son", "se"];
            const normalizedQueryFull = normalizeText(query);
            const keywords = normalizedQueryFull.split(/\s+/).filter(w => !STOP_WORDS.includes(w) && w.length > 0);
            const searchTerms = keywords.length > 0 ? keywords : [normalizedQueryFull];

            oficiosWithDistance = oficiosWithDistance.filter(oficio => {
                const titleNorm = normalizeText(oficio.titulo);
                const descNorm = normalizeText(oficio.descripcion);
                const categoriesNorm = oficio.categories.map(c => normalizeText(c.name));
                const catalogNorm = oficio.catalog.map(i => ({
                    name: normalizeText(i.name),
                    desc: i.description ? normalizeText(i.description) : ""
                }));

                return searchTerms.every(term => {
                    if (titleNorm.includes(term)) return true;
                    if (descNorm.includes(term)) return true;
                    if (categoriesNorm.some(c => c.includes(term))) return true;
                    if (catalogNorm.some(i => i.name.includes(term) || i.desc.includes(term))) return true;
                    return false;
                });
            });
        }

        // 5. Ordenamiento
        let sortedOficios: OficioWithDistance[] = oficiosWithDistance;

        switch (sort) {
            case 'rating':
                sortedOficios.sort((a, b) => b.avgRating - a.avgRating);
                break;
            case 'rating_price':
                sortedOficios.sort((a, b) => (b.avgRatingPrice || 0) - (a.avgRatingPrice || 0));
                break;
            case 'quality_price':
                sortedOficios.sort((a, b) => {
                    const scoreA = ((a.avgRatingQuality || 0) + (a.avgRatingPrice || 0)) / 2;
                    const scoreB = ((b.avgRatingQuality || 0) + (b.avgRatingPrice || 0)) / 2;
                    return scoreB - scoreA;
                });
                break;
            case 'price':
                sortedOficios.sort((a, b) => {
                    const minPriceA = a.catalog.reduce((min, item) => Math.min(min, item.price ?? Infinity), Infinity);
                    const minPriceB = b.catalog.reduce((min, item) => Math.min(min, item.price ?? Infinity), Infinity);
                    return minPriceA - minPriceB;
                });
                break;
            case 'distance':
                sortedOficios.sort((a, b) => (a.distance || Infinity) - (b.distance || Infinity));
                break;
        }

        // 6. Formatear respuesta
        const results = sortedOficios.map(oficio => {
            const calculatedIsOpen = isBusinessOpen(oficio.schedule);
            const owner = (oficio as any).owner;
            const activePlan = getUserActivePlan(owner);

            let canReceiveRequest = false;
            if (activePlan === 'PROFESSIONAL_BASIC' || activePlan === 'PROFESSIONAL_PREMIUM') {
                canReceiveRequest = true;
            }

            // canReceiveReviews: siempre true en resultados de búsqueda
            // para que las tarjetas del plan gratuito muestren la misma info
            // (calificación, ubicación, etc.) que las de los planes de paga.
            // La única diferencia es el botón (Mensaje vs Solicitar Servicio).
            const canReceiveReviews = true;

            return {
                id: oficio.id,
                ownerId: oficio.ownerId,
                titulo: oficio.titulo,
                logo: oficio.logo,
                descripcion: oficio.descripcion,
                avgRating: oficio.avgRating,
                reviewsCount: (oficio as any)._count?.reviews || 0,
                // Ubicación textual (NUEVO) — ya no retornamos distancia como dato principal
                localidad: (oficio as any).localidad || null,
                estado: (oficio as any).estado || null,
                pais: (oficio as any).pais || 'México',
                // Coordenadas (siguen disponibles para mapa)
                latitud: oficio.latitud,
                longitud: oficio.longitud,
                // Distancia (solo si el usuario tiene coords, para orden interno)
                distance: oficio.distance ? parseFloat(oficio.distance.toFixed(2)) : null,
                minPrice: oficio.catalog.reduce((min, item) => Math.min(min, item.price ?? Infinity), Infinity),
                isOpen: calculatedIsOpen,
                canReceiveRequest,
                canReceiveReviews,
                verified: (owner?.verified === true) || (activePlan === 'PROFESSIONAL_PREMIUM'),
                schedule: oficio.schedule,
                category: oficio.categories[0] ? {
                    slug: oficio.categories[0].slug,
                    name: oficio.categories[0].name
                } : null,
                catalog: oficio.catalog
            };
        });

        // 7. Filtrar abiertos si se solicita
        let finalResults = isOpen ? results.filter(r => r.isOpen) : results;

        // 8. Ordenar: localidad(es) seleccionadas primero
        if (sort === 'none' || !sort) {
            const userLocalidadNorm = localidad
                ? localidad.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
                : '';
            const userEstadoNorm = estado
                ? estado.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
                : '';
            const allSelectedLocalidades = [
                userLocalidadNorm,
                ...localidades.map(l => l.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase())
            ].filter(Boolean);

            const getMultiLocalityScore = (result: { localidad?: string | null; estado?: string | null }) => {
                const norm = (s?: string | null) =>
                    (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                const resLocalidad = norm(result.localidad);
                const resEstado = norm(result.estado);
                if (allSelectedLocalidades.some(loc => loc && resLocalidad && resLocalidad.includes(loc))) return 3;
                if (userEstadoNorm && resEstado && resEstado.includes(userEstadoNorm)) return 2;
                if (result.localidad || result.estado) return 1;
                return 0;
            };

            finalResults.sort((a, b) => {
                const scoreA = getMultiLocalityScore(a);
                const scoreB = getMultiLocalityScore(b);
                if (scoreA !== scoreB) return scoreB - scoreA;
                if (a.isOpen !== b.isOpen) return a.isOpen ? -1 : 1;
                return 0;
            });
        }

        // 9. Paginación
        const totalCount = finalResults.length;
        const totalPages = Math.ceil(totalCount / limit);
        const start = (page - 1) * limit;
        const paginatedResults = finalResults.slice(start, start + limit);

        return NextResponse.json({
            results: paginatedResults,
            pagination: {
                page,
                limit,
                totalCount,
                totalPages,
                hasMore: page < totalPages
            }
        });

    } catch (error) {
        console.error("Error en la búsqueda avanzada:", error);
        return NextResponse.json({ error: "Fallo al procesar la búsqueda." }, { status: 500 });
    }
}