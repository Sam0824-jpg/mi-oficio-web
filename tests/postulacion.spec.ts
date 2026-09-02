import { test, expect } from "@playwright/test";
import { E2E } from "../prisma/e2e-users";

test("flujo de postulación digital contra la API real", async ({ page }) => {
  await page.goto("/empleos");
  await expect(page.getByText(E2E.vacanteTitulo)).toBeVisible({ timeout: 15_000 });

  const applyButton = page.getByRole("button", { name: "Postularme" });
  const waitingButton = page.getByRole("button", { name: "Esperando Respuesta" });
  await expect(applyButton.or(waitingButton)).toBeVisible({ timeout: 15_000 });
  if (await waitingButton.isVisible()) {
    return;
  }

  await applyButton.click();
  await expect(
    page.getByRole("heading", { name: `Postulación para: ${E2E.vacanteTitulo}` })
  ).toBeVisible();

  await page.getByLabel(/Nombre\(s\)/).fill("Ana");
  await page.getByLabel(/^Teléfono/).first().fill("4441234567");
  await page.getByRole("button", { name: "Enviar Solicitud Digital" }).click();

  await expect(page.getByText("¡Solicitud Enviada!")).toBeVisible({ timeout: 15_000 });
});
