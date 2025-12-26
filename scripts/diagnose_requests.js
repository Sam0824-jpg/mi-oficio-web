
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('--- USERS (Last 5) ---');
  const users = await prisma.user.findMany({ take: 5, orderBy: { id: 'desc' }, include: { oficios: true } });
  users.forEach(u => {
      console.log(`User ID: ${u.id}, Name: ${u.name}, Role: ${u.role}, Email: ${u.email}`);
      console.log(`   Owned Oficios: ${u.oficios.map(o => `${o.id} (${o.titulo})`).join(', ')}`);
  });

  console.log('\n--- SERVICE REQUESTS (Last 5) ---');
  const requests = await prisma.serviceRequest.findMany({ 
      take: 5, 
      orderBy: { id: 'desc' },
      include: { 
          client: true,
          oficio: { include: { owner: true } }
      }
  });

  requests.forEach(r => {
      console.log(`Request ID: ${r.id}, Status: ${r.status}`);
      console.log(`   Client: ${r.client.id} (${r.client.email})`);
      console.log(`   Oficio: ${r.oficio.id} (${r.oficio.titulo}), Owner: ${r.oficio.owner.id} (${r.oficio.owner.email})`);
  });
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
