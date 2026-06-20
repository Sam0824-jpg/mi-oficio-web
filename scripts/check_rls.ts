import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkRLS() {
  try {
    const result = await prisma.$queryRaw`
      SELECT relname, relrowsecurity 
      FROM pg_class 
      WHERE relnamespace = 'public'::regnamespace 
      AND relkind = 'r'
      ORDER BY relname;
    `;
    console.log(JSON.stringify(result, null, 2));
  } catch (e) {
    console.error("Error connecting to DB:", e);
  } finally {
    await prisma.$disconnect();
  }
}

checkRLS();
