import NextAuth, { CredentialsSignin, type Session } from "next-auth"
import type { JWT } from "next-auth/jwt"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { decodeAccessToken, readBearerToken } from "@/lib/access-token"
import { hasValidSession } from "@/lib/session-guard"
import { getPrisma } from "@/lib/prisma"
import { authConfig } from "./auth.config"
import Credentials from "next-auth/providers/credentials"
import Google from "next-auth/providers/google"
import bcrypt from "bcryptjs"
import { checkRateLimit, getRequestIp, recordFailedAttempt, resetAttempts } from "@/lib/rate-limit"
import { OAUTH_INTENT_COOKIE, verifyOAuthIntent } from "@/lib/oauth-intent"

class LoginRateLimited extends CredentialsSignin {
  code = "rate_limited"
}

async function readOAuthIntent() {
  const { cookies } = await import("next/headers");
  const store = await cookies();
  return verifyOAuthIntent(store.get(OAUTH_INTENT_COOKIE)?.value);
}

const nextAuth = NextAuth({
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
                throw new LoginRateLimited();
            }

            const prisma = getPrisma();
            const user = await prisma.user.findUnique({
                where: { email },
                select: { id: true, email: true, name: true, role: true, password: true, sessionVersion: true, onboardingComplete: true },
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
                return {
                    id: String(user.id),
                    email: user.email,
                    name: user.name,
                    role: user.role,
                    sessionVersion: user.sessionVersion,
                    onboardingComplete: user.onboardingComplete,
                };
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
        return refreshStoredToken(token, user);
    },
    async session({ session, token }) {
      if (token.error) {
        // Sin identidad usable: hasValidSession exige id o email no vacíos.
        session.user = { ...session.user, id: "", email: "", name: "" };
        return session;
      }
      if (session.user && token.sub) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (session.user as any).id = token.sub;
        if (token.role) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (session.user as any).role = token.role;
        }
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (session.user as any).onboardingComplete = token.onboardingComplete === true;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (session.user as any).emailVerified = token.emailVerified === true;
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
            data: { emailVerified: new Date(), onboardingComplete: false },
            select: { id: true },
        });
        // Sin suscripción ni rol de cliente: eligen eso después, en /register.
        // Un cookie de OAuth ya no puede conceder OWNER ni cerrar el alta.
    }
  }
})

export const handlers = nextAuth.handlers
export const signIn = nextAuth.signIn
export const signOut = nextAuth.signOut

async function refreshStoredToken(token: JWT, user?: { id?: string } | null) {
    const rawId = user?.id ?? token.id ?? token.sub;
    const userId = parseInt(String(rawId ?? ""), 10);
    if (!userId) return token;

    const prisma = getPrisma();
    const dbUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true, sessionVersion: true, onboardingComplete: true, emailVerified: true },
    });

    if (!dbUser) {
        return { ...token, error: "InvalidSession" };
    }

    // Login fresco: se copia la versión actual. Los JWT emitidos antes de
    // este campo se tratan como versión 0, el default de la columna.
    if (user) {
        token.id = String(dbUser.id);
        token.role = dbUser.role;
        token.sessionVersion = dbUser.sessionVersion;
        token.onboardingComplete = dbUser.onboardingComplete;
        token.emailVerified = Boolean(dbUser.emailVerified);
        delete token.error;
        return token;
    }

    const knownVersion = typeof token.sessionVersion === "number" ? token.sessionVersion : 0;
    if (knownVersion !== dbUser.sessionVersion) {
        return { ...token, error: "SessionRevoked" };
    }

    token.id = String(dbUser.id);
    token.role = dbUser.role;
    token.sessionVersion = dbUser.sessionVersion;
    token.onboardingComplete = dbUser.onboardingComplete;
    token.emailVerified = Boolean(dbUser.emailVerified);
    return token;
}

function sessionFromToken(token: JWT): Session | null {
    if (token.error || typeof token.sub !== "string" || token.sub.trim() === "") {
        return null;
    }
    const expires = typeof token.exp === "number"
        ? new Date(token.exp * 1000).toISOString()
        : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    return {
        expires,
        user: {
            id: token.sub,
            name: typeof token.name === "string" ? token.name : null,
            email: typeof token.email === "string" ? token.email : null,
            image: typeof token.picture === "string" ? token.picture : null,
            role: token.role,
            onboardingComplete: token.onboardingComplete === true,
            emailVerified: token.emailVerified === true,
        },
    } as Session;
}

async function sessionFromAccessToken(raw: string) {
    const payload = await decodeAccessToken(raw);
    if (!payload || payload.purpose === "browser-handoff") return null;
    const token = await refreshStoredToken(payload);
    return sessionFromToken(token);
}

// La web sigue leyendo la cookie. Un cliente sin cookies manda el mismo JWT
// en Authorization y entra por aquí cuando la cookie no trae sesión.
export const auth: typeof nextAuth.auth = (async (...args: unknown[]) => {
    if (args.length > 0) {
        return (nextAuth.auth as (...inner: unknown[]) => ReturnType<typeof nextAuth.auth>)(...args);
    }
    const session = await nextAuth.auth();
    if (hasValidSession(session)) return session;

    const { headers } = await import("next/headers");
    const headerList = await headers();
    const raw = readBearerToken(headerList.get("authorization"));
    if (!raw) return session;
    return (await sessionFromAccessToken(raw)) ?? session;
}) as typeof nextAuth.auth
