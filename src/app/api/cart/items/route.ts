import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { CART_COOKIE_NAME } from "@/lib/config";
import { addCartItemSchema, validateVariantAndCustomisation } from "@/lib/validate";
import { getCartSummaryByToken, getPublishedProductById } from "@/lib/storefront";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifySameOrigin } from "@/lib/csrf";
import { getSession } from "@/lib/auth";

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }

  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`cart:${ip}`, { limit: 40, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many cart updates. Please slow down." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = addCartItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid cart item." },
        { status: 400 }
      );
    }

    const { productId, quantity, selectedVariant, customisation } = parsed.data;
    const product = await getPublishedProductById(productId);
    if (!product) {
      return NextResponse.json({ error: "This product is not available for purchase." }, { status: 404 });
    }

    const optionCheck = validateVariantAndCustomisation(
      product.variants,
      product.customisationOptions,
      selectedVariant,
      customisation
    );
    if (!optionCheck.ok) {
      return NextResponse.json({ error: optionCheck.error }, { status: 400 });
    }

    const cookieStore = await cookies();
    let token = cookieStore.get(CART_COOKIE_NAME)?.value;
    let isNewToken = !token || !/^[a-f0-9]{32,64}$/.test(token);
    if (isNewToken) {
      token = crypto.randomBytes(24).toString("hex");
    }

    const session = await getSession();
    if (session?.customerId && token) {
      const currentCart = await prisma.cart.findUnique({ where: { token }, select: { customerId: true } });
      if (currentCart?.customerId && currentCart.customerId !== session.customerId) {
        token = crypto.randomBytes(24).toString("hex");
        isNewToken = true;
      }
    }

    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
    const cart = await prisma.cart.upsert({
      where: { token: token! },
      update: { expiresAt, ...(session?.customerId ? { customerId: session.customerId } : {}) },
      create: { token: token!, expiresAt, customerId: session?.customerId ?? null }
    });

    const existingItems = await prisma.cartItem.findMany({
      where: { cartId: cart.id, productId, selectedVariant }
    });
    const serializedCustom = JSON.stringify(customisation);
    const match = existingItems.find((it) => JSON.stringify(it.customisation ?? {}) === serializedCustom);

    if (match) {
      await prisma.cartItem.update({
        where: { id: match.id },
        data: { quantity: Math.min(20, match.quantity + quantity) }
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId,
          quantity,
          selectedVariant,
          customisation
        }
      });
    }

    const summary = await getCartSummaryByToken(token);
    const res = NextResponse.json({ cart: summary }, { status: 201 });
    if (isNewToken) {
      res.cookies.set({
        name: CART_COOKIE_NAME,
        value: token!,
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 30
      });
    }
    return res;
  } catch (err) {
    console.error("Cart POST error:", err);
    return NextResponse.json({ error: "Unable to add item to cart." }, { status: 500 });
  }
}
