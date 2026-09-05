import type { NextConfig } from "next";

// Segunda capa frente a la inyección de scripts. Va en Report-Only a propósito:
// el App Router necesita scripts en línea para hidratar, así que mientras la CSP
// no se emita con nonce desde el middleware hace falta 'unsafe-inline', y con
// 'unsafe-inline' la política no bloquea lo que nos interesa. Report-Only sí
// permite medir qué se rompería antes de forzarla, sin riesgo de dejar la app en
// blanco. La defensa real contra los enlaces `javascript:` es la validación de
// src/lib/external-url.ts, que no depende de esto.
const CSP_REPORT_ONLY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com https://*.basemaps.cartocdn.com https://cdnjs.cloudflare.com",
  "font-src 'self' data:",
  "connect-src 'self' https://api.stripe.com https://nominatim.openstreetmap.org",
  "frame-src 'self' https://js.stripe.com https://hooks.stripe.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  experimental: {
    viewTransition: true,
    scrollRestoration: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
  async headers() {
    return [
      {
        // Aplicar estos encabezados a todas las rutas de la app
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'Content-Security-Policy-Report-Only',
            value: CSP_REPORT_ONLY,
          },
          {
            // La app usa geolocalización para el buscador y Stripe para el pago;
            // cámara y micrófono no se usan en ningún punto, porque Veriff ocurre
            // en su propio dominio tras una redirección.
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), usb=(), geolocation=(self), payment=(self)',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains; preload',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
