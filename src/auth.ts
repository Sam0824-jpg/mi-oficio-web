import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import Facebook from "next-auth/providers/facebook"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { getPrisma } from "@/lib/prisma"

// Simple custom adapter to avoid installing @auth/prisma-adapter (which sometimes has version conflicts)
// or we can install it. Let's try to install it in the next step if needed, but for now let's define the config.
// Actually, for NextAuth v5, it's better to use the official adapter.
// Let's assume we will install @auth/prisma-adapter.

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: PrismaAdapter(getPrisma()),
  providers: [
    Google({
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
    Facebook({
        clientId: process.env.FACEBOOK_CLIENT_ID,
        clientSecret: process.env.FACEBOOK_CLIENT_SECRET,
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      // Allow OAuth without checks if it's not a new user creation flow?
      // Actually, we need to check if the user exists in the DB.
      // If user exists, allow login.
      // If user does not exist, check auth_mode cookie.
      
      if (account?.provider === "google" || account?.provider === "facebook") {
        if (!user.email) {
            return "/login?error=EmailRequired"; // Handle missing email
        }

        const prisma = getPrisma();
        const existingUser = await prisma.user.findUnique({
          where: { email: user.email }
        });

        if (existingUser) {
          return true; // User exists, allow login
        }

        // User does not exist, check if we are in registration mode
        const { cookies } = await import("next/headers");
        const cookieStore = await cookies();
        const authMode = cookieStore.get("auth_mode")?.value;

        if (authMode === "register") {
          return true; // Allow registration
        } else {
          // Block login for unregistered users
          return "/login?error=UnregisteredAccount";
        }
      }
      
      return true;
    },
    async session({ session, token, user }) {
      // Add userId to session
      if (session.user && token.sub) {
        // session.user.id = token.sub; // TypeScript might complain, we'll fix types later
        // We can also attach the role here if we want it in the session
        if (token.role) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (session.user as any).role = token.role;
        }
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (session.user as any).id = token.sub;
      }
      return session;
    },
    async jwt({ token, user, account }) {
        if (user) {
            token.id = user.id;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            token.role = (user as any).role;
        }
        return token;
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
  },
  pages: {
    signIn: '/login',
    error: '/login', // Error code passed in query string as ?error=
  },
  session: { strategy: "jwt" } // Use JWT for simplicity with existing flow
})
