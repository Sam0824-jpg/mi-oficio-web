import type { NextAuthConfig } from "next-auth"
import Google from "next-auth/providers/google"
import Facebook from "next-auth/providers/facebook"

export const authConfig = {
  pages: {
    signIn: '/login',
    error: '/login',
  },
  session: { strategy: "jwt" },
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
  ],
  callbacks: {
    // Basic callbacks that don't need Prisma can go here if needed for middleware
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
  }
} satisfies NextAuthConfig;
