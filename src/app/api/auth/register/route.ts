import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validate";
import { createSession, hashPassword, sessionCookieOptions } from "@/lib/auth";
import { mergeGuestCartIntoAccount } from "@/lib/account-cart";
import { CART_COOKIE_NAME } from "@/lib/config";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifySameOrigin } from "@/lib/csrf";

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid registration details." }, { status: 400 });

  const limit = checkRateLimit(`register:${getClientIp(request.headers)}`, { limit: 5, windowMs: 60_000 });
  if (!limit.allowed) return NextResponse.json({ error: "Too many registration attempts. Please try again later." }, { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } });

  try {
    const existingUser = await prisma.user.findUnique({ where: { email: parsed.data.email }, select: { id: true } });
    if (existingUser) return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: { name: parsed.data.name, email: parsed.data.email, passwordHash: hashPassword(parsed.data.password), role: "CUSTOMER" }
      });
      // Do not claim a legacy customer with a matching email before ownership is verified.
      const legacyCustomer = await tx.customer.findUnique({ where: { email: parsed.data.email }, select: { id: true } });
      if (!legacyCustomer) {
        await tx.customer.create({ data: { userId: created.id, name: parsed.data.name, email: parsed.data.email } });
      }
      return created;
    });

    const cookieStore = await cookies();
    const guestToken = cookieStore.get(CART_COOKIE_NAME)?.value;
    const mergedCartToken = await mergeGuestCartIntoAccount(user.id, guestToken);
    const session = await createSession(user.id);
    const response = NextResponse.json({ user: { id: user.id, name: user.name, email: user.email }, redirectTo: "/account" }, { status: 201 });
    response.cookies.set({ ...sessionCookieOptions(), value: session.token });
    if (mergedCartToken) {
      response.cookies.set({ name: CART_COOKIE_NAME, value: mergedCartToken, httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
    }
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }
    console.error("Registration error:", error instanceof Error ? error.name : "unknown");
    return NextResponse.json({ error: "Unable to create your account right now." }, { status: 500 });
  }
}
