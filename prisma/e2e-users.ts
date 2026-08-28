/** Credenciales y textos fijos de las pruebas E2E. Sin I/O ni Prisma. */
export const E2E = {
  password: "E2ePassword123!",
  owner: {
    email: "owner@e2e.local",
    name: "Empleador E2E",
  },
  applicant: {
    email: "applicant@e2e.local",
    name: "Postulante E2E",
  },
  categorySlug: "carpinteria",
  oficioTitulo: "Taller E2E",
  vacanteTitulo: "Carpintero Experto (Prueba E2E)",
} as const;
