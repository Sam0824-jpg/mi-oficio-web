import { test, expect } from "@playwright/test";
import { E2E } from "../prisma/e2e-users";

test("el postulante autenticado ve la vacante de prueba", async ({ page }) => {
  await page.goto("/empleos");
  await expect(page.getByText(E2E.vacanteTitulo)).toBeVisible({ timeout: 15_000 });
});
