import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function fix() {
  const oficios = await prisma.oficio.findMany();
  let updatedCount = 0;
  for (const oficio of oficios) {
    if (oficio.paymentMethods && oficio.paymentMethods.length > 0) {
      let changed = false;
      const newMethods = oficio.paymentMethods.map(m => {
        if (m === 'Transferencia') { changed = true; return 'Transferencia Bancaria'; }
        if (m === 'Transferencia bancaria') { changed = true; return 'Transferencia Bancaria'; }
        if (m === 'Tarjeta') { changed = true; return 'Tarjeta de Crédito/Débito'; }
        return m;
      });
      // deduplicate
      const uniqueMethods = Array.from(new Set(newMethods));
      if (changed || uniqueMethods.length !== oficio.paymentMethods.length) {
        await prisma.oficio.update({
          where: { id: oficio.id },
          data: { paymentMethods: uniqueMethods }
        });
        updatedCount++;
        console.log(`Updated Oficio ${oficio.id}: [${oficio.paymentMethods.join(', ')}] -> [${uniqueMethods.join(', ')}]`);
      }
    }
  }
  console.log(`Updated ${updatedCount} oficios.`);
}

fix().catch(console.error).finally(() => prisma.$disconnect());
