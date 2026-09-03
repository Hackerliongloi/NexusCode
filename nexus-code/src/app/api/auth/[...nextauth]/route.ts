import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";

// Ensure NEXTAUTH_URL is dynamically resolved in Vercel/Production
if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
  const host = process.env.NEXTAUTH_URL && !process.env.NEXTAUTH_URL.includes('localhost')
    ? process.env.NEXTAUTH_URL
    : (process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || 'cs-club-platform.vercel.app');
  process.env.NEXTAUTH_URL = host.startsWith('http') ? host : `https://${host}`;
}

const handler = NextAuth({
  secret: process.env.NEXTAUTH_SECRET,
  session: {
    strategy: "jwt",
  },
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "mock-client-id",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "mock-client-secret",
    }),
    CredentialsProvider({
      name: "Email & Name",
      credentials: {
        email: { label: "Email", type: "email" },
        name: { label: "Name", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email) return null;
        const email = credentials.email.trim().toLowerCase();
        const name = credentials.name ? credentials.name.trim() : 'Participant';

        try {
          const user = await prisma.user.upsert({
            where: { email },
            update: {
              name: name || undefined,
            },
            create: {
              email,
              name: name || 'Participant',
              role: 'PARTICIPANT',
            },
          });

          return {
            id: user.id,
            name: user.name,
            email: user.email,
          };
        } catch (err) {
          console.error('Error authorizing credentials user:', err);
          return null;
        }
      },
    }),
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


