/**
 * Script de migración: Poblar localidad/estado en negocios que ya tienen coords GPS.
 * 
 * Uso: npx ts-node --project tsconfig.json scripts/migrate-localidad.ts
 *   o: npx tsx scripts/migrate-localidad.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

async function reverseGeocode(lat: number, lng: number): Promise<{ localidad: string; estado: string; pais: string } | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=es`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'mi-oficio-web/1.0 (migration-script)' }
    });

    if (!res.ok) return null;
    const data = await res.json();
    const addr = data.address || {};

    const localidad =
      addr.city ||
      addr.town ||
      addr.municipality ||
      addr.village ||
      addr.county ||
      null;

    const estado = addr.state || null;
    const pais = addr.country || 'México';

    if (!localidad && !estado) return null;
    return { localidad: localidad || '', estado: estado || '', pais };
  } catch (err) {
    console.error('  ⚠ Nominatim error:', err);
    return null;
  }
}

async function main() {
  console.log('🔍 Buscando negocios con coords pero sin localidad/estado...\n');

  const oficios = await prisma.oficio.findMany({
    where: {
      latitud: { not: null },
      longitud: { not: null },
      OR: [
        { localidad: null },
        { localidad: '' },
        { estado: null },
        { estado: '' },
      ]
    },
    select: { id: true, titulo: true, latitud: true, longitud: true }
  });

  console.log(`📋 Encontrados: ${oficios.length} negocios a migrar\n`);

  let success = 0;
  let failed = 0;

  for (const oficio of oficios) {
    process.stdout.write(`  ⚙ [${oficio.id}] ${oficio.titulo} (${oficio.latitud?.toFixed(4)}, ${oficio.longitud?.toFixed(4)})... `);

    const geo = await reverseGeocode(oficio.latitud!, oficio.longitud!);

    if (geo) {
      await prisma.oficio.update({
        where: { id: oficio.id },
        data: {
          localidad: geo.localidad,
          estado: geo.estado,
          pais: geo.pais,
        }
      });
      console.log(`✅ ${geo.localidad}, ${geo.estado}`);
      success++;
    } else {
      console.log('❌ No se pudo geocodificar');
      failed++;
    }

    // Respetar rate limit de Nominatim (1 req/s)
    await new Promise(r => setTimeout(r, 1100));
  }

  console.log(`\n✅ Migrados correctamente: ${success}`);
  console.log(`❌ Fallidos: ${failed}`);
  console.log('\n🎉 Migración completada.');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
