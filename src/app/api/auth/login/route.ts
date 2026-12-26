import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validate";
import { createSession, sessionCookieOptions, verifyPassword } from "@/lib/auth";
import { mergeGuestCartIntoAccount } from "@/lib/account-cart";
import { CART_COOKIE_NAME } from "@/lib/config";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifySameOrigin } from "@/lib/csrf";

const dummyPasswordHash = "a".repeat(32) + ":" + "0".repeat(128);

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid email or password format." }, { status: 400 });

  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`login:${ip}:${parsed.data.email}`, { limit: 8, windowMs: 60_000 });
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many login attempts. Please try again later." }, { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      include: { customer: { select: { id: true } } }
    });
    if (body && typeof body === "object" && "adminOnly" in body && body.adminOnly === true &&
      user && user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "This account does not have admin access." }, { status: 403 });
    }
    const passwordOk = user?.passwordHash
      ? verifyPassword(parsed.data.password, user.passwordHash)
      : verifyPassword(parsed.data.password, dummyPasswordHash);
    if (!user || !user.passwordHash || !passwordOk) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const cookieStore = await cookies();
    const guestToken = cookieStore.get(CART_COOKIE_NAME)?.value;
    const mergedCartToken = await mergeGuestCartIntoAccount(user.id, guestToken);
    const session = await createSession(user.id);
    const response = NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name || user.email, role: user.role },
      redirectTo: user.role === "CUSTOMER" ? "/account" : "/admin"
    });
    response.cookies.set({ ...sessionCookieOptions(), value: session.token });
    if (mergedCartToken) {
      response.cookies.set({ name: CART_COOKIE_NAME, value: mergedCartToken, httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
    } else if (user.customer) {
      response.cookies.set({ name: CART_COOKIE_NAME, value: "", httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
    }
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    console.error("Login error:", error instanceof Error ? error.name : "unknown");
    return NextResponse.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
