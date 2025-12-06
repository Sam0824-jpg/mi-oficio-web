import NextAuth from "next-auth"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { getPrisma } from "@/lib/prisma"
import { authConfig } from "./auth.config"
import Credentials from "next-auth/providers/credentials"
import Google from "next-auth/providers/google"
import Facebook from "next-auth/providers/facebook"
import bcrypt from "bcryptjs"

console.log("--- AUTH DEBUG ---");
console.log("AUTH_SECRET loaded:", !!process.env.AUTH_SECRET);
console.log("GOOGLE_CLIENT_ID loaded:", !!process.env.GOOGLE_CLIENT_ID);
console.log("GOOGLE_CLIENT_SECRET loaded:", !!process.env.GOOGLE_CLIENT_SECRET);
console.log("FACEBOOK_CLIENT_ID loaded:", !!process.env.FACEBOOK_CLIENT_ID);
console.log("FACEBOOK_CLIENT_SECRET loaded:", !!process.env.FACEBOOK_CLIENT_SECRET);
console.log("NODE_ENV:", process.env.NODE_ENV);
console.log("NEXTAUTH_URL:", process.env.NEXTAUTH_URL);
console.log("------------------");

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  secret: process.env.AUTH_SECRET, // Explicitly set secret
  trustHost: true, // Trust host for localhost/Vercel
  adapter: PrismaAdapter(getPrisma()),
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
            console.log("Authorize callback reached");
            console.log("AUTH_SECRET present:", !!process.env.AUTH_SECRET);
            
            if (!credentials?.email || !credentials?.password) return null;
            
            const email = credentials.email as string;
            const password = credentials.password as string;

            const prisma = getPrisma();
            const user = await prisma.user.findUnique({ 
                where: { email } 
            });

            if (!user || !user.password) {
                return null;
            }

            const passwordsMatch = await bcrypt.compare(password, user.password);

            if (passwordsMatch) {
                return { ...user, id: String(user.id) };
            }

            console.log("Invalid credentials");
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
    }
  },
  events: {
    async createUser({ user }) {
        // Assign role based on cookie
        const { cookies } = await import("next/headers");
        const cookieStore = await cookies();
        const role = cookieStore.get("registration_role")?.value;

        if (role === "OWNER" || role === "USER") {
            const prisma = getPrisma();
            await prisma.user.update({
                where: { id: parseInt(user.id!) }, // Assuming user.id is stringified int
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                data: { role: role as any }
            });
        }
    }
  }
})
