import { test as setup, expect } from "@playwright/test";
import path from "path";
import { E2E } from "../prisma/e2e-users";

const authFile = path.join(__dirname, "../playwright/.auth/applicant.json");

setup("iniciar sesión como postulante", async ({ page }) => {
  await page.goto("/login");
  await page.fill("#email", E2E.applicant.email);
  await page.fill("#password", E2E.password);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await page.waitForURL("**/profile", { timeout: 20_000 });
  await expect(page).toHaveURL(/\/profile/);
  await page.context().storageState({ path: authFile });
});
