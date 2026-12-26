import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE_NAME } from "@/lib/config";
import { sessionIsActive } from "@/lib/account-security";

export interface SessionUser {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  customerId: number | null;
  expiresAt: Date;
}

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex, ...extra] = storedHash.split(":");
  if (!salt || !expectedHex || extra.length > 0 || !/^[a-f0-9]{128}$/i.test(expectedHex)) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

export async function createSession(userId: string): Promise<{ token: string; expiresAt: Date }> {
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);
  await prisma.session.create({ data: { sessionToken: token, userId, expires: expiresAt } });
  return { token, expiresAt };
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token || token.length > 128) return null;

  const session = await prisma.session.findUnique({
    where: { sessionToken: token },
    include: { user: { include: { customer: { select: { id: true } } } } }
  });
  if (!session) return null;
  if (!sessionIsActive(session.expires)) {
    await prisma.session.deleteMany({ where: { id: session.id } });
    return null;
  }
  return {
    userId: session.user.id,
    email: session.user.email,
    name: session.user.name || session.user.email,
    role: session.user.role,
    customerId: session.user.customer?.id ?? null,
    expiresAt: session.expires
  };
}

export async function revokeSession(token: string | undefined | null): Promise<void> {
  if (!token || token.length > 128) return;
  await prisma.session.deleteMany({ where: { sessionToken: token } });
}

export async function requireAdmin(): Promise<SessionUser | null> {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "SUPER_ADMIN")) return null;
  return session;
}

export async function requireSuperAdmin(): Promise<SessionUser | null> {
  const session = await getSession();
  return session?.role === "SUPER_ADMIN" ? session : null;
}

export async function requireCustomer(): Promise<SessionUser | null> {
  const session = await getSession();
  return session?.role === "CUSTOMER" ? session : null;
}

export function sessionCookieOptions(maxAgeSeconds = SESSION_TTL_SECONDS) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds
  };
}
