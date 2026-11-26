import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { prisma } from "@/lib/prisma";

// Preserve the explicitly configured callback origin, including for local production builds.
if (!process.env.NEXTAUTH_URL && (process.env.VERCEL || process.env.NODE_ENV === 'production')) {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || 'nexus-code-theta.vercel.app';
  process.env.NEXTAUTH_URL = host.startsWith('http') ? host : `https://${host}`;
}

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

const handler = NextAuth({
  secret: process.env.NEXTAUTH_SECRET || "super-secret-key-for-local-dev-only",
  session: {
    strategy: "jwt",
  },
  providers: [
    ...(googleClientId && googleClientSecret
      ? [GoogleProvider({ clientId: googleClientId, clientSecret: googleClientSecret })]
      : []),
  ],
  callbacks: {
    async signIn({ user }) {
      if (!user?.email) return false;

      try {
        await prisma.user.upsert({
          where: { email: user.email },
          update: {
            name: user.name || 'Participant',
            image: user.image || undefined,
          },
          create: {
            email: user.email,
            name: user.name || 'Participant',
            image: user.image || undefined,
            role: 'PARTICIPANT',
          },
        });
      } catch (error) {
        console.error('Error upserting user on sign in:', error);
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user && user.email) {
        try {
          const dbUser = await prisma.user.findUnique({
            where: { email: user.email },
          });
          if (dbUser) {
            token.id = dbUser.id;
          }
        } catch (e) {
          console.error('Error fetching dbUser for token:', e);
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token) {
        (session.user as any).id = token.id || token.sub;
      }
      return session;
    },
  },
  pages: {
    signIn: '/',
    error: '/',
  },
});

export { handler as GET, handler as POST };


