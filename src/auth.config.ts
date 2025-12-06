import type { NextAuthConfig } from "next-auth"

export const authConfig = {
  pages: {
    signIn: '/login',
    error: '/login',
  },
  session: { strategy: "jwt" },
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  providers: [],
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
