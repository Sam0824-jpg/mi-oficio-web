# DIOS ES BUENO TODO EL TIEMPO, Y TODO EL TIEMPO, DIOS ES BUENO

# FyNe - Find your need

<!-- Last Deployment Trigger: 2026-01-13 11:40 (Force Deploy) -->

Plataforma para conectar profesionales y oficios con clientes en tu ciudad.

## Requisitos Previos

- Node.js 18+
- NPM

## Comandos Principales

### 1. Iniciar Servidor de Desarrollo

Para el día a día, solo necesitas ejecutar este comando. Inicia la aplicación en `http://localhost:3000`.

```bash
npm run dev
```

### 2. Base de Datos (Prisma)

Si es la primera vez que descargas el proyecto o si quieres reiniciar los datos:

**Reiniciar base de datos y cargar datos de prueba (Seed):**

```bash
npx prisma migrate reset
```

_Este comando borra la base de datos, aplica las migraciones y ejecuta el seed automáticamente._

**Solo cargar datos de prueba (si la BD ya existe):**

```bash
npm run seed
```

---

## 📋 Referencia Rápida de Comandos

Aquí tienes una lista completa de los comandos disponibles:

### 🚀 Desarrollo

| Comando        | Descripción                                                  |
| :------------- | :----------------------------------------------------------- |
| `npm run dev`  | Inicia el servidor de desarrollo en `http://localhost:3000`. |
| `npm run lint`       | Ejecuta el linter para encontrar errores de código y estilo. |
| `npm run typecheck`  | Comprueba tipos con TypeScript sin emitir archivos.          |
| `npm run test:e2e`   | Corre Playwright (necesita la app en `localhost:3000`).      |
| `npm run seed:e2e`   | Crea el empleador, el postulante y la vacante de las pruebas. |

### 🛠️ Base de Datos (Prisma)

> ⚠️ El `DATABASE_URL` del `.env` local apunta a la base de datos de **producción** (Supabase).
> Cualquier comando destructivo (`migrate reset`, `db push --force-reset`) borraría datos reales.
> Usa una base de datos aparte antes de ejecutar comandos de desarrollo.

| Comando                     | Descripción                                                                              |
| :-------------------------- | :--------------------------------------------------------------------------------------- |
| `npx prisma studio`         | Abre una interfaz visual en el navegador para ver y editar los datos de la BD.           |
| `npx prisma migrate status` | Compara el historial de `prisma/migrations` con la base de datos. Solo lectura.          |
| `npx prisma migrate deploy` | Aplica las migraciones pendientes. Es el comando para producción y CI.                   |
| `npx prisma migrate dev`    | Crea y aplica una migración nueva. **Solo contra una base de datos de desarrollo.**      |
| `npm run seed`              | Ejecuta el script de llenado de datos (seed) sin borrar la base de datos.                |

#### Cómo cambiar el esquema

El historial de migraciones se reconstruyó desde cero en `prisma/migrations/0_init`, que contiene
el esquema completo tal como existe hoy en producción. A partir de ahora **todo cambio de esquema
debe ir en una migración**:

1. Edita `prisma/schema.prisma`.
2. Genera la migración contra una base de datos de desarrollo con `npx prisma migrate dev --name descripcion_del_cambio`.
3. Revisa el SQL generado en `prisma/migrations/`.
4. Aplícalo a producción con `npx prisma migrate deploy`.

No uses `prisma db push`: aplica cambios sin dejar registro, y es lo que provocó que la base de
datos y el historial de migraciones se desincronizaran (8 tablas existían en producción sin
ninguna migración que las creara).

### Pruebas E2E (Playwright)

CI levanta un Postgres de servicio, aplica las migraciones, siembra dos usuarios de prueba
(`owner@e2e.local` y `applicant@e2e.local`) y corre Playwright contra `localhost:3000`.
Ese flujo **no usa** la base de producción.

En local, `npm run seed:e2e` se niega a correr si `DATABASE_URL` apunta a Supabase.
Para repetir el suite completo necesitas una base Postgres aparte, por ejemplo:

```bash
export DATABASE_URL=postgresql://prisma:prisma@localhost:5432/fyne_test
export DIRECT_URL=$DATABASE_URL
npx prisma migrate deploy
npm run seed:e2e
npm run build && npm start   # en otra terminal: npm run test:e2e
```

`npm run test:e2e` sin esa base solo sirve para las pruebas públicas (`home.spec.ts`);
el login de Playwright espera los usuarios del seed.

### 📦 Producción

| Comando         | Descripción                                                                     |
| :-------------- | :------------------------------------------------------------------------------ |
| `npm run build` | Compila la aplicación para producción (genera carpeta `.next`).                 |
| `npm start`     | Inicia el servidor en modo producción (requiere haber ejecutado `build` antes). |

## Estructura del Proyecto

- `/src/app`: Rutas y páginas de la aplicación (Next.js App Router).
- `/src/components/ui`: Componentes reutilizables (Botones, Inputs, Cards).
- `/src/lib`: Utilidades y configuración (Prisma client, utils).
- `/prisma`: Esquema de base de datos y script de seed.
- `/public`: Imágenes y archivos estáticos.

## Tecnologías

- **Framework:** Next.js 16 (App Router)
- **Estilos:** Tailwind CSS v4 y shadcn/ui
- **Base de datos:** PostgreSQL (Prisma 6, hospedada en Supabase)
- **Autenticación:** NextAuth v5 (Google, Facebook y credenciales)
- **Pagos:** Stripe
- **Imágenes:** Cloudinary
- **Verificación de identidad:** Veriff
- **Correo:** Resend
