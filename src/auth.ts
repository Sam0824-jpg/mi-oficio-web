import NextAuth from "next-auth"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { getPrisma } from "@/lib/prisma"
import { authConfig } from "./auth.config"
import Credentials from "next-auth/providers/credentials"
import Google from "next-auth/providers/google"
import Facebook from "next-auth/providers/facebook"
import bcrypt from "bcryptjs"
import { checkRateLimit, recordFailedAttempt, resetAttempts } from "@/lib/rate-limit"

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

          // CHECK FOR UPGRADE/PLAN SELECTION FOR EXISTING USERS
          const { cookies } = await import("next/headers");
          const cookieStore = await cookies();
          const authMode = cookieStore.get("auth_mode")?.value;

          if (authMode === "register") {
              const role = cookieStore.get("registration_role")?.value;
              const plan = cookieStore.get("registration_plan")?.value;
              
              if (role === "OWNER" && plan) {
                   console.log("SignIn: Upgrading existing user to OWNER with plan", plan);
                   
                   // Update Role if needed
                   if (existingUser.role !== "OWNER") {
                        await prisma.user.update({
                            where: { id: existingUser.id },
                            data: { role: "OWNER" }
                        });
                   }
                   
                   // Check active subscription
                   // eslint-disable-next-line @typescript-eslint/no-explicit-any
                   const activeSub = await prisma.subscription.findFirst({
                       where: { userId: existingUser.id, status: 'active', planType: plan as any }
                   });
                   
                   if (!activeSub) {
                        const isFreePlan = plan === "PROFESSIONAL_FREE" || plan === "MERCADITO_FREE";
                        const status = isFreePlan ? 'active' : 'incomplete';

                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        await prisma.subscription.create({
                            data: {
                                userId: existingUser.id,
                                planType: plan as any,
                                status: status
                            }
                        });
                   }
              }
          }
          
          return true; // User exists, allow login
        }

        // User does not exist, check if we are in registration mode
        const { cookies } = await import("next/headers");
        const cookieStore = await cookies();
        const authMode = cookieStore.get("auth_mode")?.value;
        
        console.log("SignIn: User does not exist. AuthMode cookie:", authMode);

        if (authMode === "register") {
          return true; // Allow registration
        } else {
          // Block login for unregistered users
          console.log("SignIn: Blocking unregistered user");
          return "/login?error=UnregisteredAccount";
        }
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
        // Assign role based on cookie
        const { cookies } = await import("next/headers");
        const cookieStore = await cookies();
        const role = cookieStore.get("registration_role")?.value;

        if (role === "OWNER" || role === "USER") {
            const prisma = getPrisma();
            
            // 1. Update Role
            await prisma.user.update({
                where: { id: parseInt(user.id!) }, 
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                data: { role: role as any }
            });

            // 2. Create Subscription (if OWNER/MERCADITO)
            const planCookie = cookieStore.get("registration_plan")?.value;
            let initialPlan = planCookie;

            if (!initialPlan) {
                // Fallback defaults
                if (role === "OWNER") initialPlan = "PROFESSIONAL_FREE";
            }

            if (initialPlan) {
                 const isFreePlan = initialPlan === "PROFESSIONAL_FREE" || initialPlan === "MERCADITO_FREE";
                 const status = isFreePlan ? 'active' : 'incomplete';

                 await prisma.subscription.create({
                    data: {
                        userId: parseInt(user.id!),
                        planType: initialPlan as any, // Cast to enum
                        status: status
                    }
                });
            }
        }
    }
  }
})
