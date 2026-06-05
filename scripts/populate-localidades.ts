/**
 * Script para poblar los campos localidad/estado de los oficios existentes
 * usando las coordenadas GPS que ya tienen almacenadas.
 *
 * Usa la API de Nominatim (OpenStreetMap) para geocodificación inversa.
 *
 * Uso: npx ts-node scripts/populate-localidades.ts
 *    o: node -r ts-node/register scripts/populate-localidades.ts
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function reverseGeocode(lat: number, lon: number) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=es`;
    const res = await fetch(url, {
      headers: { "User-Agent": "MiOficioWeb/1.0 (admin@fyne.mx)" },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data.address || {};

    const localidad =
      addr.municipality ||
      addr.city ||
      addr.town ||
      addr.village ||
      addr.suburb ||
      addr.county ||
      null;

    const estado = addr.state || addr.region || null;
    const pais = addr.country || "México";

    return localidad ? { localidad, estado, pais } : null;
  } catch (e) {
    console.error("Error geocoding:", e);
    return null;
  }
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  console.log("🚀 Iniciando población de campos localidad/estado...\n");

  // Buscar oficios que tienen coordenadas pero no tienen localidad
  const oficios = await prisma.oficio.findMany({
    where: {
      latitud: { not: null },
      longitud: { not: null },
      localidad: null,   // Solo los que aún no tienen localidad asignada
    },
    select: { id: true, titulo: true, latitud: true, longitud: true },
  });

  console.log(`📍 Encontrados ${oficios.length} oficios para procesar.\n`);

  let updated = 0;
  let failed = 0;

  for (const oficio of oficios) {
    if (!oficio.latitud || !oficio.longitud) continue;

    process.stdout.write(`  [${oficio.id}] ${oficio.titulo.substring(0, 30).padEnd(30)} ... `);

    const result = await reverseGeocode(oficio.latitud, oficio.longitud);

    if (result) {
      await prisma.oficio.update({
        where: { id: oficio.id },
        data: {
          localidad: result.localidad,
          estado: result.estado,
          pais: result.pais,
        },
      });
      console.log(`✅ ${result.localidad}, ${result.estado}`);
      updated++;
    } else {
      console.log(`❌ No se pudo geocodificar`);
      failed++;
    }

    // Respetar el rate limit de Nominatim (máx 1 req/segundo)
    await sleep(1200);
  }

  console.log(`\n✨ Completado: ${updated} actualizados, ${failed} fallidos.\n`);
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
