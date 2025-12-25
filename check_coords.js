const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const total = await prisma.oficio.count();
  const withCoords = await prisma.oficio.count({
    where: {
      latitud: { not: null },
      longitud: { not: null }
    }
  });

  console.log(`Total Oficios: ${total}`);
  console.log(`Oficios with coordinates: ${withCoords}`);
  
  const sample = await prisma.oficio.findFirst({
      where: { latitud: { not: null } },
      select: { titulo: true, latitud: true, longitud: true }
  });
  console.log('Sample:', sample);
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
