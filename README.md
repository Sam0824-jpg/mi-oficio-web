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
| `npm run lint` | Ejecuta el linter para encontrar errores de código y estilo. |

### 🛠️ Base de Datos (Prisma)

| Comando                    | Descripción                                                                                 |
| :------------------------- | :------------------------------------------------------------------------------------------ |
| `npx prisma studio`        | Abre una interfaz visual en el navegador para ver y editar los datos de la BD.              |
| `npx prisma migrate dev`   | Crea una nueva migración basada en cambios en `schema.prisma` y la aplica.                  |
| `npx prisma migrate reset` | **¡Cuidado!** Borra toda la base de datos, aplica migraciones desde cero y ejecuta el seed. |
| `npm run seed`             | Ejecuta el script de llenado de datos (seed) sin borrar la base de datos.                   |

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

- **Framework:** Next.js 15
- **Estilos:** Tailwind CSS v4
- **Base de Datos:** SQLite (vía Prisma ORM)
- **Iconos:** Lucide React
- **Autenticación:** JWT (JSON Web Tokens)
