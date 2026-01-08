// src/app/api/search/route.ts

import { NextResponse } from 'next/server';
import { getPrisma } from '@/lib/prisma';
import { Category, Oficio, CatalogItem } from '@prisma/client';

const EARTH_RADIUS_KM = 6371; // Radio de la Tierra en kilómetros

// Función para calcular la distancia Haversine (usada para ordenar por cercanía)
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const deg2rad = (deg: number) => deg * (Math.PI / 180);
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    
    const a = 
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return EARTH_RADIUS_KM * c;
}

type OficioWithRelations = Oficio & { categories: Category[], catalog: CatalogItem[] };
type OficioWithDistance = OficioWithRelations & { distance?: number, owner: any };

// Función auxiliar para normalizar texto (quitar acentos y minúsculas)
function normalizeText(text: string): string {
    return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function isBusinessOpen(scheduleStr: string | null): boolean {
    if (!scheduleStr) return false; // Default closed if no schedule? Or true? Usually Closed logic safer for filtering.

    try {
        const schedule = JSON.parse(scheduleStr);
        // Get current time in Mexico City
        const now = new Date();
        const mxTime = new Date(now.toLocaleString("en-US", { timeZone: "America/Mexico_City" }));
        
        const dayMap = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
        const currentDay = dayMap[mxTime.getDay()];
        
        const todaySchedule = schedule[currentDay];
        
        if (!todaySchedule || !todaySchedule.open || !todaySchedule.close) {
             return false; // Closed today
        }

        // Parse HH:mm
        const [openHour, openMin] = todaySchedule.open.split(':').map(Number);
        const [closeHour, closeMin] = todaySchedule.close.split(':').map(Number);
        
        const currentHour = mxTime.getHours();
        const currentMin = mxTime.getMinutes();
        
        const timeInMinutes = currentHour * 60 + currentMin;
        const openInMinutes = openHour * 60 + openMin;
        const closeInMinutes = closeHour * 60 + closeMin;
        
        return timeInMinutes >= openInMinutes && timeInMinutes < closeInMinutes;

    } catch (e) {
        return false; // Error parsing schedule
    }
}

export async function GET(req: Request) {
    const prisma = getPrisma();
    const { searchParams } = new URL(req.url);

    // Parámetros de la URL
    const categorySlug = searchParams.get('category') as string;
    const userLat = parseFloat(searchParams.get('userLat') || '0');
    const userLon = parseFloat(searchParams.get('userLon') || '0');
    const sort = searchParams.get('sort') as string; // 'rating', 'price', 'distance'
    const query = searchParams.get('query') as string; // Búsqueda de producto/nombre
    const isOpen = searchParams.get('open') === 'true';
    const maxDistance = parseFloat(searchParams.get('maxDistance') || '0');

    try {
        // 1. Configuración de los filtros base (Solo filtros exactos que Prisma maneja bien)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        // 1. Configuración de los filtros base (Solo filtros exactos que Prisma maneja bien)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const whereClause: any = {};
        
        // REMOVED: isOpen strict filter to allow "Soft Sort" (Open items first)
        
        if (categorySlug) {
            whereClause.categories = {
                some: { slug: categorySlug },
            };
        }

        // 2. Obtener candidatos iniciales de la BD
        const allOficios = await prisma.oficio.findMany({ // eslint-disable-line
            where: whereClause,
            include: {
                categories: true,
                catalog: true,
                owner: {
                    include: { subscriptions: true }
                }
            },
        }) as (OficioWithRelations & { owner: any })[];

        // 3. Filtrado Avanzado en Memoria (Insensitive + Acentos + Distancia)
        let filteredOficios = allOficios;

        // Calcular distancias primero si tenemos ubicación
        let oficiosWithDistance: OficioWithDistance[] = allOficios.map(oficio => {
            if (userLat && userLon && oficio.latitud && oficio.longitud) {
                return { 
                    ...oficio, 
                    distance: calculateDistance(userLat, userLon, oficio.latitud, oficio.longitud) 
                };
            }
            return { ...oficio, distance: undefined };
        });

        // Filtrar por distancia si se requiere
        if (maxDistance > 0 && userLat && userLon) {
            oficiosWithDistance = oficiosWithDistance.filter(o => (o.distance || Infinity) <= maxDistance);
        }

        filteredOficios = oficiosWithDistance;

        if (query) {
            const STOP_WORDS = ["de", "del", "la", "el", "en", "y", "a", "los", "las", "con", "por", "para", "un", "una", "al", "o", "es", "son", "se"];
            const normalizedQueryFull = normalizeText(query);
            const keywords = normalizedQueryFull.split(/\s+/).filter(w => !STOP_WORDS.includes(w) && w.length > 0);
            const searchTerms = keywords.length > 0 ? keywords : [normalizedQueryFull];
            
            filteredOficios = filteredOficios.filter(oficio => {
                const titleNorm = normalizeText(oficio.titulo);
                const descNorm = normalizeText(oficio.descripcion);
                
                // Pre-calculate mapped arrays for performance if list is huge, but here it's fine
                const categoriesNorm = oficio.categories.map(c => normalizeText(c.name));
                const catalogNorm = oficio.catalog.map(i => ({ 
                    name: normalizeText(i.name), 
                    desc: i.description ? normalizeText(i.description) : "" 
                }));

                // Logic: MATCH if ALL keywords are present in the "document" (any field)
                // This allows searching "Plomero Centro" -> Matches Title "Plomero" and Address/Desc "Centro"
                return searchTerms.every(term => {
                    if (titleNorm.includes(term)) return true;
                    if (descNorm.includes(term)) return true;
                    if (categoriesNorm.some(c => c.includes(term))) return true;
                    if (catalogNorm.some(i => i.name.includes(term) || i.desc.includes(term))) return true;
                    return false;
                });
            });
        }

        // 4. Aplicar ordenamiento avanzado (ORDER BY)
        let sortedOficios: OficioWithDistance[] = filteredOficios;

        // Apply primary sort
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
                // Ya tenemos la distancia calculada, solo ordenar
                sortedOficios.sort((a, b) => (a.distance || Infinity) - (b.distance || Infinity));
                break;
        }

        // 5. Formatear la respuesta (Calculando isOpen dinámicamente)
        const results = sortedOficios.map(oficio => {
            const calculatedIsOpen = isBusinessOpen(oficio.schedule);
            
            // Calculate if user can accept requests (Agenda)
            // Use 'owner' relation, but need to cast or access via 'any' temporarily if type is complex,
            // or better yet, assume 'owner' is present due to include.
            const owner = (oficio as any).owner;
            let canReceiveRequest = false;

            // Only check plan permissions if owner exists
            if (owner) {
                let activePlan = 'PROFESSIONAL_FREE';
                if (owner.subscriptions && owner.subscriptions.length > 0) {
                     const activeSub = owner.subscriptions.find((s: any) => s.status === 'active');
                     if (activeSub) activePlan = activeSub.planType;
                }
                
                // Agenda blocked for FREE plans
                if (activePlan !== 'PROFESSIONAL_FREE' && activePlan !== 'MERCADITO_FREE' && activePlan !== 'MERCADITO_BASIC') {
                     // Normally allow for Paid
                }

                if (activePlan === 'PROFESSIONAL_BASIC' || activePlan === 'PROFESSIONAL_PREMIUM') {
                    canReceiveRequest = true;
                }
            }

            // Calculate Reviews Permission
            // Only PROFESSIONAL_FREE is blocked. All others including Mercadito can receive reviews?
            // Checking permissions.ts: PROFESSIONAL_FREE is false. All others true.
            let canReceiveReviews = true;
            if (owner) {
                 // Re-using logic or just check activePlan if defined above scope (it was inside if)
                 // Need to extract activePlan logic to be accessible or repeat it.
                 // Repeating for safety as scope was inside. 
                 let activePlan = 'PROFESSIONAL_FREE';
                 if (owner.subscriptions && owner.subscriptions.length > 0) {
                      const activeSub = owner.subscriptions.find((s: any) => s.status === 'active');
                      if (activeSub) activePlan = activeSub.planType;
                 }
                 if (activePlan === 'PROFESSIONAL_FREE') {
                     canReceiveReviews = false;
                 }
            }

            return {
                id: oficio.id,
                ownerId: oficio.ownerId,
                titulo: oficio.titulo,
                logo: oficio.logo,
                descripcion: oficio.descripcion,
                avgRating: oficio.avgRating,
                distance: oficio.distance ? parseFloat(oficio.distance.toFixed(2)) : null,
                latitud: oficio.latitud,
                longitud: oficio.longitud,
                minPrice: oficio.catalog.reduce((min, item) => Math.min(min, item.price ?? Infinity), Infinity),
                isOpen: calculatedIsOpen, // Use dynamic calculation
                canReceiveRequest: canReceiveRequest, // NEW FLAG
                canReceiveReviews: canReceiveReviews, // NEW FLAG
                verified: owner?.verified ?? false, // Add Verified Status
                schedule: oficio.schedule,
                category: oficio.categories[0] ? {
                    slug: oficio.categories[0].slug,
                    name: oficio.categories[0].name
                } : null,
                catalog: oficio.catalog
            };
        });

        // 6. Filtrar por "Abierto Ahora" si se solicita (Post-Calculation)
        const finalResults = isOpen 
            ? results.filter(r => r.isOpen)
            : results;
            
        // 7. Sort by Open Status for "Soft Sort" (Open first) if not strictly filtering
        if (!isOpen && sort === 'none') { // optional: nice to have open ones top
             finalResults.sort((a, b) => {
                if (a.isOpen === b.isOpen) return 0;
                return a.isOpen ? -1 : 1;
             });
        }

        return NextResponse.json(finalResults);

    } catch (error) {
        console.error("Error en la búsqueda avanzada:", error);
        return NextResponse.json({ error: "Fallo al procesar la búsqueda." }, { status: 500 });
    }
}