import NextAuth from "next-auth"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { getPrisma } from "@/lib/prisma"
import { authConfig } from "./auth.config"
import Credentials from "next-auth/providers/credentials"
import Google from "next-auth/providers/google"
import Facebook from "next-auth/providers/facebook"
import bcrypt from "bcryptjs"
import { checkRateLimit, recordFailedAttempt, resetAttempts } from "@/lib/rate-limit"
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
    Facebook({
        clientId: process.env.FACEBOOK_CLIENT_ID,
        clientSecret: process.env.FACEBOOK_CLIENT_SECRET,
        authorization: {
            params: {
                scope: "email public_profile",
            },
        },
    }),
    Credentials({
        async authorize(credentials) {
            if (!credentials?.email || !credentials?.password) return null;
            
            const email = credentials.email as string;
            const password = credentials.password as string;

            // Simple identifier based on email since we don't have req object easily here for IP
            const identifier = `nextauth-${email}`;
            const rateLimit = checkRateLimit(identifier);
            if (!rateLimit.success) {
                console.log(`[RateLimit] Blocked login attempt for ${email}`);
                throw new Error(rateLimit.message);
            }

            const prisma = getPrisma();
            const user = await prisma.user.findUnique({ 
                where: { email } 
            });

            if (!user || !user.password) {
                recordFailedAttempt(identifier);
                return null;
            }

            const passwordsMatch = await bcrypt.compare(password, user.password);

            if (passwordsMatch) {
                resetAttempts(identifier);
                return { ...user, id: String(user.id) };
            }

            console.log("Invalid credentials");
            recordFailedAttempt(identifier);
            return null;
        },
    })
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account, profile }) {
      console.log("SignIn Callback:", { email: user.email, provider: account?.provider });
      
      if (account?.provider === "google" || account?.provider === "facebook") {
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
