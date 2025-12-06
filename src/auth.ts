import NextAuth from "next-auth"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { getPrisma } from "@/lib/prisma"
import { authConfig } from "./auth.config"

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(getPrisma()),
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
