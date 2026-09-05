import NextAuth from "next-auth"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { getPrisma } from "@/lib/prisma"
import { authConfig } from "./auth.config"
import Credentials from "next-auth/providers/credentials"
import Google from "next-auth/providers/google"
import bcrypt from "bcryptjs"
import { checkRateLimit, getRequestIp, recordFailedAttempt, resetAttempts } from "@/lib/rate-limit"
import { resolveInitialPlan } from "@/lib/plans"
import { OAUTH_INTENT_COOKIE, verifyOAuthIntent } from "@/lib/oauth-intent"

async function readOAuthIntent() {
  const { cookies } = await import("next/headers");
  const store = await cookies();
  return verifyOAuthIntent(store.get(OAUTH_INTENT_COOKIE)?.value);
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  secret: process.env.AUTH_SECRET, // Explicitly set secret
  trustHost: true, // Trust host for localhost/Vercel
  adapter: PrismaAdapter(getPrisma()),
  session: { strategy: "jwt" }, // Force JWT strategy to avoid DB session lookup
  providers: [
    Google({
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
    Credentials({
        async authorize(credentials) {
            if (!credentials?.email || !credentials?.password) return null;
            
            const email = (credentials.email as string).trim();
            const password = credentials.password as string;

            // El bloqueo va por (IP, correo) y por IP, nunca por correo solo:
            // indexar solo el correo dejaba a la víctima fuera 15 minutos con
            // cinco contraseñas incorrectas enviadas desde cualquier sitio.
            const ip = await getRequestIp();
            const pairKey = `login:${ip}:${email.toLowerCase()}`;
            const ipKey = `login-ip:${ip}`;
            const pairLimit = await checkRateLimit(pairKey);
            const ipLimit = await checkRateLimit(ipKey);
            if (!pairLimit.success || !ipLimit.success) {
                throw new Error(pairLimit.message || ipLimit.message);
            }

            const prisma = getPrisma();
            const user = await prisma.user.findUnique({
                where: { email },
                select: { id: true, email: true, name: true, role: true, password: true },
            });

            if (!user || !user.password) {
                await recordFailedAttempt(pairKey);
                // 20 fallos desde la misma IP, da igual el correo: credential stuffing.
                await recordFailedAttempt(ipKey, 20);
                return null;
            }

            const passwordsMatch = await bcrypt.compare(password, user.password);

            if (passwordsMatch) {
                await resetAttempts(pairKey);
                await resetAttempts(ipKey);
                return { id: String(user.id), email: user.email, name: user.name, role: user.role };
            }

            await recordFailedAttempt(pairKey);
            await recordFailedAttempt(ipKey, 20);
            return null;
        },
    })
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account, profile }) {
      console.log("SignIn Callback:", { provider: account?.provider });
      
      if (account?.provider === "google") {
        if (!user.email) {
            console.log("SignIn Error: Email missing");
            return "/login?error=EmailRequired"; // Handle missing email
        }

        const prisma = getPrisma();
        const existingUser = await prisma.user.findUnique({
          where: { email: user.email }
        });

        if (existingUser) {
          console.log("SignIn: User exists, allowing login");
          return true;
        }

        const intent = await readOAuthIntent();
        if (intent?.mode === "register") {
          return true;
        }

        console.log("SignIn: Blocking unregistered user");
        return "/login?error=UnregisteredAccount";
      }
      
      return true;
    },
    // We need to re-declare these to ensure they are used with the adapter context if needed,
    // although merging ...authConfig.callbacks should work for jwt/session.
    // However, the signIn callback above overrides the one in authConfig (if it existed).
    async jwt({ token, user }) {
        if (user) {
            token.id = user.id;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            token.role = (user as any).role;
        }
        return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (session.user as any).id = token.sub;
        if (token.role) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (session.user as any).role = token.role;
        }
      }
      return session;
    },
  },
  events: {
    async createUser({ user }) {
        // Rol y plan ya no vienen de cookies: el usuario elige después, con
        // sesión. Aquí solo se crea la misma suscripción gratuita que el
        // registro por email. Un cookie forjado ya no puede conceder OWNER.
        const userId = parseInt(user.id!);
        if (!userId) return;

        const prisma = getPrisma();
        // Google ya comprobó el correo. Facebook está en pausa hasta que Meta
        // verifique la app; las cuentas nuevas por OAuth no pasan por el enlace.
        await prisma.user.update({
            where: { id: userId },
            data: { emailVerified: new Date() },
            select: { id: true },
        });
        await prisma.subscription.upsert({
            where: { userId },
            update: {},
            create: {
                userId,
                planType: resolveInitialPlan(undefined),
                status: "active",
            },
        });
    }
  }
})
