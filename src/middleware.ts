import NextAuth from "next-auth"
import { authConfig } from "./auth.config"
import { hasValidSession } from "./lib/session-guard"
import { NextResponse } from "next/server"

const { auth } = NextAuth(authConfig)

export default auth((req) => {
  // Comprobación afirmativa en lugar de `!!req.auth`: ver src/lib/session-guard.ts
  const isLoggedIn = hasValidSession(req.auth)
  const pathname = req.nextUrl.pathname
  const isPublicProfile = /^\/profile\/\d+\/?$/.test(pathname)
  const isOnProtectedPath =
    ["/publicar", "/messages"].some((path) => pathname.startsWith(path)) ||
    (pathname.startsWith("/profile") && !isPublicProfile)

  let response = NextResponse.next();

  if (isOnProtectedPath && !isLoggedIn) {
    const loginUrl = new URL("/login", req.nextUrl);
    loginUrl.searchParams.set("callbackUrl", pathname + req.nextUrl.search);
    response = NextResponse.redirect(loginUrl)
  }

  // Interceptar peticiones preflight (OPTIONS)
  if (req.method === "OPTIONS") {
    response = new NextResponse(null, { status: 200 });
  }

  // === POLÍTICAS DE SEGURIDAD (CORS & HEADERS) ===
  const origin = req.headers.get("origin") ?? "";
  
  // Dominios confiables (Localhost y producción)
  const allowedOrigins = [
      "http://localhost:3000",
      "https://mi-oficio-web.vercel.app", 
      process.env.NEXT_PUBLIC_APP_URL || ""
  ].filter(Boolean);

  // Si hay origen y pertenece a nuestros dominios permitidos, lo dejamos pasar
  if (origin && allowedOrigins.includes(origin)) {
      response.headers.set("Access-Control-Allow-Origin", origin);
  } else if (!origin) {
      // Peticiones server-to-server o same-origin a veces no envían 'origin', las permitimos
      response.headers.set("Access-Control-Allow-Origin", "*");
  } else {
      // Origen bloqueado por CORS
      response.headers.set("Access-Control-Allow-Origin", "null");
  }

  response.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, Stripe-Signature");
  
  // Encabezados de seguridad recomendados por OWASP
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY"); // Evita que incrusten tu app en iFrames (Clickjacking)
  // X-XSS-Protection se retiró: los navegadores modernos la ignoran y su
  // auditor original introdujo fugas de información. La sustituye la CSP, que se
  // define en next.config.ts.
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

  return response;
})

export const config = {
  matcher: [
    /*
     * AHORA INCLUIMOS /api PARA PROTEGERLO CON CORS
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}