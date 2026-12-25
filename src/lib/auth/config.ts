import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "../db";
import { UserRole } from "@prisma/client";
import { loginSchema } from "./account-validation";
import { authRequestAddress, consumeAuthAttempt } from "./throttle";

class LoginRateLimitError extends CredentialsSignin {
  code = "rate_limited";
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  // Auth.js rewrites requests to this configured canonical URL. Explicitly
  // support NEXTAUTH_URL in production as well as its AUTH_URL replacement.
  trustHost: Boolean(
    process.env.AUTH_URL ||
      process.env.NEXTAUTH_URL ||
      process.env.APP_MODE === "admin" ||
      process.env.APP_MODE === "public" ||
      process.env.NODE_ENV !== "production",
  ),
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const input = loginSchema.safeParse(credentials);
        if (!input.success) return null;
        const { email, password } = input.data;
        const address = authRequestAddress(request);
        const [network, account] = await Promise.all([
          consumeAuthAttempt("login-ip", address, 100, 900000),
          consumeAuthAttempt("login-account", `${address}:${email}`, 15, 900000),
        ]);
        if (!network.allowed || !account.allowed) throw new LoginRateLimitError();
        const user = await db.user.findUnique({
          where: { email },
        }) || await db.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } });

        if (!user || !user.passwordHash || !user.isActive) {
          return null;
        }

        const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

        if (!isPasswordValid) {
          return null;
        }

        let permissions: string[] = [];
        if (user.role === UserRole.STAFF) {
          const staffPerm = await db.staffPermission.findUnique({
            where: { userId: user.id },
          });
          permissions = staffPerm?.permissions || [];
          if (!staffPerm?.isActive) return null;
        }

        return {
          id: user.id,
          name: user.name,
          designation: user.designation,
          email: user.email,
          role: user.role,
          managedCollegeId: user.managedCollegeId,
          permissions,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role || UserRole.STUDENT;
        token.managedCollegeId = (user as any).managedCollegeId;
        token.permissions = (user as any).permissions || [];
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        try {
          const userId = (token.id || token.sub) as string | undefined;
          const userEmail = (token.email || session.user.email) as string | undefined;

          if (!userId && !userEmail) {
            (session as any).user = undefined;
            return session;
          }

          const current = await db.user.findFirst({
            where: userId ? { id: userId } : { email: userEmail },
            include: { staffPermission: true },
          });

          if (!current || !current.isActive || (current.role === "STAFF" && !current.staffPermission?.isActive)) {
            (session as any).user = undefined;
            return session;
          }

          session.user.id = current.id;
          session.user.name = current.name;
          (session.user as any).designation = current.designation;
          session.user.email = current.email;
          (session.user as any).role = current.role;
          (session.user as any).managedCollegeId = current.managedCollegeId;
          (session.user as any).permissions = current.role === "AUTHOR" ? ["blogs", "dashboard"] : current.role === "STAFF" ? current.staffPermission?.permissions || [] : [];
          (session.user as any).assignedCollegeIds = current.staffPermission?.assignedCollegeIds || [];
        } catch (err) {
          console.error("Error in NextAuth session callback:", err);
          (session as any).user = undefined;
        }
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || (process.env.NODE_ENV !== "production" ? "default-secret-dev-random-admissions-hub-key" : undefined),
});

