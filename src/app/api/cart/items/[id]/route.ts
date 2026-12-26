import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { CART_COOKIE_NAME } from "@/lib/config";
import { updateCartItemSchema } from "@/lib/validate";
import { getCartSummaryByToken } from "@/lib/storefront";
import { verifySameOrigin } from "@/lib/csrf";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(CART_COOKIE_NAME)?.value;
    if (!token) return NextResponse.json({ error: "Cart item not found." }, { status: 404 });

    const { id: rawId } = await context.params;
    const itemId = Number(rawId);
    if (!Number.isInteger(itemId) || itemId < 1) {
      return NextResponse.json({ error: "Invalid cart item ID." }, { status: 400 });
    }

    const body = await request.json();
    const parsed = updateCartItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid quantity." }, { status: 400 });
    }

    const cart = await prisma.cart.findUnique({ where: { token } });
    if (!cart) return NextResponse.json({ error: "Cart item not found." }, { status: 404 });

    const existing = await prisma.cartItem.findFirst({ where: { id: itemId, cartId: cart.id } });
    if (!existing) return NextResponse.json({ error: "Cart item not found." }, { status: 404 });

    if (parsed.data.quantity === 0) {
      await prisma.cartItem.delete({ where: { id: itemId } });
    } else {
      await prisma.cartItem.update({ where: { id: itemId }, data: { quantity: parsed.data.quantity } });
    }

    const summary = await getCartSummaryByToken(token);
    return NextResponse.json({ cart: summary });
  } catch (err) {
    console.error("Cart PATCH error:", err);
    return NextResponse.json({ error: "Unable to update cart item." }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(CART_COOKIE_NAME)?.value;
    if (!token) return NextResponse.json({ error: "Cart item not found." }, { status: 404 });

    const { id: rawId } = await context.params;
    const itemId = Number(rawId);
    if (!Number.isInteger(itemId) || itemId < 1) {
      return NextResponse.json({ error: "Invalid cart item ID." }, { status: 400 });
    }

    const cart = await prisma.cart.findUnique({ where: { token } });
    if (!cart) return NextResponse.json({ error: "Cart item not found." }, { status: 404 });

    const deleted = await prisma.cartItem.deleteMany({ where: { id: itemId, cartId: cart.id } });
    if (deleted.count === 0) {
      return NextResponse.json({ error: "Cart item not found." }, { status: 404 });
    }

    const summary = await getCartSummaryByToken(token);
    return NextResponse.json({ cart: summary });
  } catch (err) {
    console.error("Cart DELETE error:", err);
    return NextResponse.json({ error: "Unable to remove cart item." }, { status: 500 });
  }
}
