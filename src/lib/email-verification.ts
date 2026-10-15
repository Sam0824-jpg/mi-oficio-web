import { getPrisma } from "@/lib/prisma";
import { generateToken, hashToken } from "@/lib/tokens";
import { sendVerificationEmail } from "@/lib/email";

const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Emite un token de verificación y manda el correo.
 *
 * El valor en claro solo vive en el enlace; en la base queda el hash. Si Resend
 * no está configurado el registro no falla: el usuario puede pedir el correo
 * otra vez desde el aviso de la app.
 */
export async function issueVerificationEmail(user: {
  id: number;
  email: string;
  name: string | null;
}, options?: { forApp?: boolean }) {
  const token = generateToken();
  const prisma = getPrisma();
  await prisma.user.update({
    where: { id: user.id },
    data: {
      emailVerifyToken: hashToken(token),
      emailVerifyTokenExpiry: new Date(Date.now() + VERIFY_TTL_MS),
    },
    select: { id: true },
  });
  await sendVerificationEmail(user.email, user.name || "Usuario", token, options?.forApp === true);
}
