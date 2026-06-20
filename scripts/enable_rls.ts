import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function enableRLS() {
  try {
    await prisma.$executeRaw`ALTER TABLE "public"."DemandRequest" ENABLE ROW LEVEL SECURITY;`;
    await prisma.$executeRaw`ALTER TABLE "public"."DemandResponse" ENABLE ROW LEVEL SECURITY;`;
    console.log("RLS enabled successfully for DemandRequest and DemandResponse.");
  } catch (e) {
    console.error("Error enabling RLS:", e);
  } finally {
    await prisma.$disconnect();
  }
}

enableRLS();
