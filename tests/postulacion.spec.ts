import { test, expect } from '@playwright/test';

test('Flujo completo: Solicitar empleo subiendo CV o solicitud escaneada', async ({ page }) => {
  // 1. Iniciar sesión real
  // Reemplaza estas credenciales con un usuario válido en tu base de datos local de prueba
  const testEmail = 'tu_usuario_de_prueba@ejemplo.com';
  const testPassword = 'tu_contraseña';

  await page.goto('/login');
  await page.fill('#email', testEmail);
  await page.fill('#password', testPassword);
  await page.getByRole('button', { name: 'Ingresar' }).click();

  // Esperar a ser redirigido al dashboard o asegurarnos de que el login terminó
  await page.waitForURL('**/profile');

  // 2. Mock de la API de vacantes para asegurar que siempre haya al menos una vacante disponible
  await page.route('**/api/vacantes', route => {
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          id: 999,
          titulo: 'Carpintero Experto (Prueba)',
          descripcion: 'Vacante de prueba para Playwright',
          tipoHorario: 'Tiempo Completo',
          rangoHoras: null,
          diasLaborales: '["Lunes","Martes","Miércoles","Jueves","Viernes"]',
          sueldo: '$15,000 MXN',
          creadoEn: new Date().toISOString(),
          oficio: {
            titulo: 'Carpintería',
            localidad: 'Ciudad Prueba',
            estado: 'Estado Prueba',
            ownerId: 2,
            logo: null
          }
        }
      ])
    });
  });

  // 3. Mock de subida de archivo para evitar la carga real y habilitar el botón
  await page.route('**/api/upload', async route => {
    if (route.request().method() === 'POST') {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ url: 'https://ejemplo.com/fake-cv.pdf' })
      });
    } else {
      route.continue();
    }
  });

  // 4. Mock de la petición POST para interceptar el envío y no llenar la base de datos de basura
  await page.route('**/api/applications', async route => {
    if (route.request().method() === 'POST') {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, applicationId: 1 })
      });
    } else {
      route.continue();
    }
  });

  // --- COMIENZA EL FLUJO DE LA PRUEBA ---

  // Paso 1: Visitar la página de la bolsa de trabajo
  await page.goto('/empleos');

  // Paso 2: Esperar a que la vacante aparezca en la pantalla
  await expect(page.getByText('Carpintero Experto (Prueba)')).toBeVisible();

  // Paso 3: Hacer clic en el botón de "Postularme"
  await page.getByRole('button', { name: 'Postularme' }).click();

  // Paso 4: Verificar que se abrió el modal de postulación correctamente
  await expect(page.getByRole('heading', { name: 'Postulación para: Carpintero Experto (Prueba)' })).toBeVisible();

  // Paso 5: Cambiar a la pestaña de "Subir Solicitud" (donde se sube el CV o foto)
  await page.getByRole('tab', { name: 'Subir Solicitud' }).click();

  // Paso 6: Subir el archivo
  // Buscamos el input oculto de tipo 'file' y le inyectamos un archivo falso
  const fileInput = page.locator('input[type="file"]');
  await fileInput.setInputFiles({
    name: 'mi_curriculum.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('Contenido falso de un PDF de prueba')
  });

  // Opcional: Verificar que la UI haya reaccionado (por ejemplo si aparece un botón de limpiar archivo o similar)
  // Dependiendo de tu componente de FileUpload

  // Paso 7: Hacer clic en "Enviar Archivo"
  await page.getByRole('button', { name: 'Enviar Archivo' }).click();

  // Paso 8: Verificar que aparezca la pantalla de éxito
  await expect(page.getByText('¡Solicitud Enviada!')).toBeVisible();

  // Paso 9: El modal debería cerrarse automáticamente después de unos segundos, lo verificamos
  await expect(page.getByRole('heading', { name: 'Postulación para: Carpintero Experto (Prueba)' })).toBeHidden({ timeout: 5000 });
});
