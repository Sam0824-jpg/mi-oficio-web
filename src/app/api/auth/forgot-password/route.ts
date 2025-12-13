import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { randomBytes } from "crypto";
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY || 're_mock_key');

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      // Return success even if user not found to prevent enumeration
      return NextResponse.json({ message: "If an account exists, a reset email has been sent." });
    }

    // Generate token
    const token = randomBytes(32).toString("hex");
    const expiry = new Date(Date.now() + 3600000); // 1 hour

    // Save to DB
    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetToken: token,
        resetTokenExpiry: expiry
      }
    });

    // Send Email
    const resetLink = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/reset-password?token=${token}`;
    
    // Use our existing email logic or direct resend call
    // For simplicity, using direct resend call here but ideally should use lib/email.ts if we update it to support generic emails
    // Let's use the mock-safe logic from lib/email.ts by importing it if possible, but lib/email.ts has specific functions.
    // We'll just implement the mock check here for now or update lib/email.ts later.
    
    const { getHtmlTemplate } = await import("@/lib/email");
    const body = `
      <p>Has solicitado restablecer tu contraseña.</p>
      <p>Haz clic en el botón de abajo para continuar. Este enlace expira en 1 hora.</p>
    `;
    const html = getHtmlTemplate('Recuperación de Contraseña', body, resetLink, 'Restablecer Contraseña');

    if (!process.env.RESEND_API_KEY) {
        console.log(`[MOCK EMAIL] To: ${email}, Link: ${resetLink}`);
    } else {
        await resend.emails.send({
            from: process.env.EMAIL_FROM || 'FyNe <notificaciones@fyne.mx>',
            to: email,
            subject: 'Restablecer Contraseña',
            html
        });
    }

    return NextResponse.json({ message: "If an account exists, a reset email has been sent." });

  } catch (error) {
    console.error("Forgot Password Error:", error);
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}
