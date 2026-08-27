import { test, expect } from '@playwright/test';

test('has title', async ({ page }) => {
  await page.goto('/');

  // Expect a title "to contain" a substring.
  // Modifica esto según el título real de tu aplicación
  await expect(page).toHaveTitle(/Mi Oficio/i);
});

test('check main heading', async ({ page }) => {
  await page.goto('/');

  // Revisa que exista un encabezado principal o un elemento clave en tu página de inicio
  // Ajusta el selector según tu código
  // const heading = page.getByRole('heading', { name: /Bienvenido/i });
  // await expect(heading).toBeVisible();
});
