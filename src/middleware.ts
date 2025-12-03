import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import jwt from 'jsonwebtoken';

// Se debe usar la misma llave secreta que en el login
const JWT_SECRET = process.env.JWT_SECRET || "SECRETO_DE_FALLBACK";

export function middleware(request: NextRequest) {
  // Deshabilitamos la protección por middleware ya que usamos localStorage
  // y la protección se maneja en el cliente (src/app/profile/page.tsx)
  return NextResponse.next();
}

// 4. Configuración para el middleware
export const config = {
  matcher: [
    '/profile/:path*', // Protege /profile y todas sus subrutas
    // '/admin/:path*', // Si tienes rutas de administración
  ],
};