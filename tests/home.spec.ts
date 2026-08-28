import { test, expect } from "@playwright/test";

test("la portada carga con el título de FyNe", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/FyNe/i);
});

test("una ruta protegida redirige al login si no hay sesión", async ({ page }) => {
  await page.goto("/profile");
  await expect(page).toHaveURL(/\/login/);
});
