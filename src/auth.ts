import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import Facebook from "next-auth/providers/facebook"
// import { PrismaAdapter } from "@auth/prisma-adapter" // We'll implement a custom adapter or use manual linking to avoid dependency issues for now, or install @auth/prisma-adapter
import { getPrisma } from "@/lib/prisma"

// Simple custom adapter to avoid installing @auth/prisma-adapter (which sometimes has version conflicts)
// or we can install it. Let's try to install it in the next step if needed, but for now let's define the config.
// Actually, for NextAuth v5, it's better to use the official adapter.
// Let's assume we will install @auth/prisma-adapter.

export const { handlers, signIn, signOut, auth } = NextAuth({
  // adapter: PrismaAdapter(getPrisma()), // Commented out until we install the adapter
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
    async session({ session, token, user }) {
      // Add userId to session
      if (session.user && token.sub) {
        // session.user.id = token.sub; // TypeScript might complain, we'll fix types later
      }
      return session;
    },
    async jwt({ token, user, account }) {
        if (user) {
            token.id = user.id;
        }
        return token;
    }
  },
  pages: {
    signIn: '/login',
    error: '/login', // Error code passed in query string as ?error=
  },
  session: { strategy: "jwt" } // Use JWT for simplicity with existing flow
})
