import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { CART_COOKIE_NAME } from "@/lib/config";
import { getCartSummaryByToken } from "@/lib/storefront";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(CART_COOKIE_NAME)?.value ?? null;
    const cart = await getCartSummaryByToken(token);
    return NextResponse.json({ cart });
  } catch (err) {
    console.error("Cart GET error:", err);
    return NextResponse.json({ error: "Unable to load cart." }, { status: 500 });
  }
}
