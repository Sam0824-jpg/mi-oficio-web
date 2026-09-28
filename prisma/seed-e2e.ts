import { PrismaClient, SubscriptionPlan, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import { E2E } from "./e2e-users";

const prisma = new PrismaClient();

function assertSafeDatabase() {
  const url = process.env.DATABASE_URL ?? "";
  const isLocal =
    url.includes("localhost") ||
    url.includes("127.0.0.1") ||
    url.includes("fyne_test") ||
    url.includes("postgres:5432");
  const looksHosted = /supabase\.com|amazonaws\.com|neon\.tech|railway\.app/i.test(url);

  if (looksHosted && !isLocal && process.env.ALLOW_E2E_SEED !== "1") {
    throw new Error(
      "seed-e2e se negó a correr: DATABASE_URL parece de producción. " +
        "Usa una base local o de CI, o pon ALLOW_E2E_SEED=1 si realmente lo quieres."
    );
  }
}

async function main() {
  assertSafeDatabase();

  const password = await bcrypt.hash(E2E.password, 12);

  const category = await prisma.category.upsert({
    where: { slug: E2E.categorySlug },
    update: {},
    create: {
      name: "Carpintería",
      slug: E2E.categorySlug,
      group: "Construcción",
    },
  });

  const owner = await prisma.user.upsert({
    where: { email: E2E.owner.email },
    update: { password, role: UserRole.OWNER, name: E2E.owner.name, emailVerified: new Date(), onboardingComplete: true },
    create: {
      email: E2E.owner.email,
      password,
      role: UserRole.OWNER,
      name: E2E.owner.name,
      emailVerified: new Date(),
      onboardingComplete: true,
    },
  });

  await prisma.subscription.upsert({
    where: { userId: owner.id },
    update: { planType: SubscriptionPlan.PROFESSIONAL_FREE, status: "active" },
    create: {
      userId: owner.id,
      planType: SubscriptionPlan.PROFESSIONAL_FREE,
      status: "active",
    },
  });

  const applicant = await prisma.user.upsert({
    where: { email: E2E.applicant.email },
    update: { password, role: UserRole.USER, name: E2E.applicant.name, emailVerified: new Date(), onboardingComplete: true },
    create: {
      email: E2E.applicant.email,
      password,
      role: UserRole.USER,
      name: E2E.applicant.name,
      emailVerified: new Date(),
      onboardingComplete: true,
    },
  });

  await prisma.subscription.upsert({
    where: { userId: applicant.id },
    update: { planType: SubscriptionPlan.PROFESSIONAL_FREE, status: "active" },
    create: {
      userId: applicant.id,
      planType: SubscriptionPlan.PROFESSIONAL_FREE,
      status: "active",
    },
  });

  let oficio = await prisma.oficio.findFirst({ where: { ownerId: owner.id } });
  if (!oficio) {
    oficio = await prisma.oficio.create({
      data: {
        titulo: E2E.oficioTitulo,
        descripcion: "Oficio de prueba para Playwright.",
        telefono: "4440000000",
        localidad: "Ciudad Fernández",
        estado: "San Luis Potosí",
        pais: "México",
        ownerId: owner.id,
        categories: { connect: { id: category.id } },
      },
    });
  }

  const existingVacante = await prisma.vacante.findFirst({
    where: { oficioId: oficio.id, titulo: E2E.vacanteTitulo },
  });

  if (!existingVacante) {
    await prisma.vacante.create({
      data: {
        titulo: E2E.vacanteTitulo,
        descripcion: "Vacante de prueba para Playwright.",
        tipoHorario: "Tiempo Completo",
        sueldo: "$15,000 MXN",
        isActive: true,
        oficioId: oficio.id,
      },
    });
  }

  console.log("E2E seed listo:", {
    owner: E2E.owner.email,
    applicant: E2E.applicant.email,
    vacante: E2E.vacanteTitulo,
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
