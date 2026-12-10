import { getServerSession, type NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { z } from "zod";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Role } from "@prisma/client";
import { db } from "./db";
import { limit, clientKey } from "./rate";
import { Problem } from "./errors";

export const credentials = z.object({
  email: z.string().trim().email().max(190).toLowerCase(),
  password: z
    .string()
    .min(10)
    .max(72)
    .refine((v) => Buffer.byteLength(v) <= 72, "Use at most 72 bytes."),
});
const authSecret = process.env.NEXTAUTH_SECRET ?? process.env.AUTH_SECRET;

if (process.env.NODE_ENV === "production" && !authSecret) {
  throw new Error(
    "NEXTAUTH_SECRET (or AUTH_SECRET) must be configured in production.",
  );
}

export const authOptions: NextAuthOptions = {
  secret: authSecret,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  pages: { signIn: "/sign-in" },
  providers: [
    Credentials({
      name: "Email and password",
      credentials: { email: {}, password: {} },
      async authorize(raw, req) {
        const key = clientKey(
          new Headers(req.headers as Record<string, string>),
        );
        await limit("login-network", key, 80);
        const data = credentials.safeParse(raw);
        if (!data.success) return null;
        await limit("login-account", data.data.email, 12);
        const user = await db.user.findUnique({
          where: { email: data.data.email },
        });
        const valid = await compare(
          data.data.password,
          user?.hash ??
            "$2b$12$C6UzMDM.H6dfI/f/IKcEe.yrDpj9IZCxR/5KiUcQ2PHBBYc4AV65m",
        );
        if (!user?.active || !valid) return null;
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          version: user.version,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) token.version = (user as { version?: number }).version;
      return token;
    },
    session({ session, token }) {
      Object.assign(session, { uid: token.sub, version: token.version });
      return session;
    },
  },
};
export const currentUser = cache(async function currentUser() {
  const session = (await getServerSession(authOptions)) as {
    uid?: string;
    version?: number;
  } | null;
  if (!session?.uid) return null;
  return db.user.findFirst({
    where: { id: session.uid, active: true, version: session.version ?? -1 },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      phone: true,
      address: true,
      marketingOptIn: true,
    },
  });
});
export type Viewer = NonNullable<Awaited<ReturnType<typeof currentUser>>>;
export async function requireUser(role?: Role) {
  const user = await currentUser();
  if (!user) throw new Problem(401, "Please sign in to continue.");
  if (role && user.role !== role)
    throw new Problem(403, "Your account cannot perform this action.");
  return user;
}
export async function pageUser(path: string, role?: Role) {
  const user = await currentUser();
  if (!user) redirect("/sign-in?next=" + encodeURIComponent(path));
  if (role && user.role !== role) redirect("/profile");
  return user;
}
