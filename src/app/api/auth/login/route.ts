import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import bcrypt from "bcryptjs"; 
import jwt from "jsonwebtoken";
import { checkRateLimit, recordFailedAttempt, resetAttempts } from "@/lib/rate-limit";

// JWT_SECRET DEBE estar definido en variables de entorno — nunca usar fallback
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) throw new Error('[auth/login] JWT_SECRET no está definido en las variables de entorno.');

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const prisma = getPrisma();
        
        const { email, password } = body;

        // 1. Validación básica
        if (!email || !password) {
            return NextResponse.json(
                { error: "Email y contraseña son obligatorios." },
                { status: 400 }
            );
        }

        // Obtener IP del cliente (fallback a email si falla en Vercel)
        const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown-ip";
        const identifier = `${ip}-${email}`;

        const rateLimit = checkRateLimit(identifier);
        if (!rateLimit.success) {
            return NextResponse.json(
                { error: rateLimit.message },
                { status: 429 } // Too Many Requests
            );
        }

        // 2. Buscar usuario
        const user = await prisma.user.findUnique({
            where: { email },
        });

        if (!user) {
            recordFailedAttempt(identifier);
            return NextResponse.json(
                { error: "Credenciales inválidas (email o contraseña incorrectos)." },
                { status: 401 } 
            );
        }

        // 3. Comparar contraseña hasheada
        // Si el usuario es OAuth (no tiene password), rechazar login manual
        if (!user.password) {
            return NextResponse.json(
                { error: "Esta cuenta usa login social (Google/Facebook). Por favor inicia sesión con ese método." },
                { status: 401 }
            );
        }

        // TypeScript necesita ayuda para entender que password ya no es null
        const userPassword: string = user.password;
        const isPasswordValid = await bcrypt.compare(password, userPassword);

        if (!isPasswordValid) {
            recordFailedAttempt(identifier);
            return NextResponse.json(
                { error: "Credenciales inválidas (email o contraseña incorrectos)." },
                { status: 401 }
            );
        }

        // Si llegó aquí, login exitoso
        resetAttempts(identifier);

        // 4. Creación del Token JWT (Sesión)
        const token = jwt.sign(
            { userId: user.id, role: user.role, email: user.email },
            JWT_SECRET as string,
            { expiresIn: '7d' } // El token expira en 7 días
        );

        // 5. Autenticación exitosa: Devolver token e información clave
        return NextResponse.json({ 
            message: "Inicio de sesión exitoso",
            token: token,
            role: user.role, // Necesario para redirigir al panel correcto en el frontend
            userId: user.id
        });


    } catch (error) {
        console.error("Error POST /auth/login:", error);
        return NextResponse.json(
            { error: `Error interno: ${(error as Error).message}` },
            { status: 500 }
        );
    }
}