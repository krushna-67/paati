import { NextResponse } from "next/server";
import { getPublishedProductById } from "@/lib/storefront";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id: rawId } = await context.params;
    const id = Number(rawId);
    if (!Number.isInteger(id) || id < 1) {
      return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
    }
    const product = await getPublishedProductById(id);
    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }
    return NextResponse.json({ product });
  } catch (err) {
    console.error("Product detail error:", err);
    return NextResponse.json({ error: "Unable to load product." }, { status: 500 });
  }
}
