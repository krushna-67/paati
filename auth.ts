import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE_NAME } from "@/lib/config";

const googleConfigured = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

export const { handlers, auth } = NextAuth({
  adapter: PrismaAdapter(prisma),
  secret: process.env.AUTH_SECRET,
  session: { strategy: "database", maxAge: 60 * 60 * 24 * 7 },
  providers: googleConfigured ? [Google] : [],
  pages: { signIn: "/login" },
  cookies: {
    sessionToken: {
      name: SESSION_COOKIE_NAME,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production"
      }
    }
  },
  events: {
    async signIn({ user, account }) {
      if (account?.provider !== "google" || !user.id || !user.email) return;
      await prisma.$transaction(async (tx) => {
        const dbUser = await tx.user.findUnique({ where: { id: user.id }, include: { customer: true } });
        if (!dbUser || dbUser.role !== "CUSTOMER" || dbUser.customer) return;
        const existingCustomer = await tx.customer.findUnique({ where: { email: dbUser.email } });
        if (existingCustomer) {
          if (!existingCustomer.userId) {
            await tx.customer.update({ where: { id: existingCustomer.id }, data: { userId: dbUser.id } });
          }
          return;
        }
        await tx.customer.create({
          data: { userId: dbUser.id, name: dbUser.name || dbUser.email, email: dbUser.email }
        });
      });
    }
  }
});
