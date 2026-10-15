import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { Resend } from 'resend';
import { getHtmlTemplate } from "@/lib/email";
import { safeHtml } from "@/lib/html-escape";
import { generateToken, hashToken } from "@/lib/tokens";
import { checkRequestLimit, getClientIp } from "@/lib/rate-limit";
import { parseBody } from "@/lib/parse-body";
import { forgotPasswordBody } from "@/lib/schemas";

const resend = new Resend(process.env.RESEND_API_KEY || 're_mock_key');

const MAX_REQUESTS_PER_IP = 5;
const WINDOW_MS = 15 * 60 * 1000;

export async function POST(req: Request) {
  try {
    // El límite por usuario de más abajo no protege de nada si se prueban emails
    // distintos: sin esto se podía usar el endpoint para mandar correos en masa.
    const limit = await checkRequestLimit(`forgot-password:${getClientIp(req)}`, MAX_REQUESTS_PER_IP, WINDOW_MS);
    if (!limit.success) {
      return NextResponse.json(
        { error: "Demasiadas solicitudes. Intenta de nuevo más tarde." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds ?? 60) } }
      );
    }

    const parsed = parseBody(forgotPasswordBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const { email, client } = parsed.data;

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, resetTokenExpiry: true },
    });

    // La misma respuesta y el mismo retardo, exista o no la cuenta, y aunque
    // el correo se omita por el enfriamiento: el 429 anterior delataba quién
    // está registrado.
    const generic = { message: "If an account exists, a reset email has been sent." };
    const recentlyRequested = Boolean(
      user?.resetTokenExpiry &&
        user.resetTokenExpiry.getTime() - Date.now() > 55 * 60 * 1000,
    );

    if (!user || recentlyRequested) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      return NextResponse.json(generic);
    }

    // Generate token
    const token = generateToken();
    const expiry = new Date(Date.now() + 3600000); // 1 hour

    // En BD solo se guarda el hash; el valor en claro viaja únicamente al correo.
    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetToken: hashToken(token),
        resetTokenExpiry: expiry
      }
    });

    // Send Email
    const resetLink = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/reset-password?token=${token}${client === "app" ? "&client=app" : ""}`;
    
    const body = safeHtml`
      <p>Hola <strong>${user.name || 'Usuario'}</strong>,</p>
      <p>Hemos recibido una solicitud para restablecer la contraseña de tu cuenta en <strong>FyNe</strong>.</p>
      <p>Para crear una nueva contraseña, haz clic en el siguiente enlace:</p>
      <div class="quote" style="background:#f0f9ff; border-left-color:#0284c7;">
        Este enlace es válido por <strong>1 hora</strong> y solo puede usarse una vez.
      </div>
      <p>Si no solicitaste este cambio, puedes ignorar este correo de forma segura.</p>
    `;
    
    const emailHtml = getHtmlTemplate('Restablecer Contraseña', body, resetLink, 'Crear Nueva Contraseña');

    if (!process.env.RESEND_API_KEY) {
        console.log(`[AUTH] Reset email skipped (no RESEND_API_KEY) for user ${user.id}`);
    } else {
        await resend.emails.send({
            from: process.env.EMAIL_FROM || 'FyNe <notificaciones@fyne.mx>',
            to: email,
            subject: 'Recuperación de Contraseña - FyNe',
            html: emailHtml
        });
    }

    return NextResponse.json(generic);

  } catch (error) {
    console.error("Forgot Password Error:", error);
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}
