import { NextResponse } from "next/server";
import { getStorefrontFacets } from "@/lib/storefront";
import { PRODUCT_CATEGORIES } from "@/lib/categories";

export async function GET() {
  try {
    const facets = await getStorefrontFacets();
    return NextResponse.json({ ...facets, categories: PRODUCT_CATEGORIES });
  } catch (err) {
    console.error("Storefront facets error:", err);
    return NextResponse.json({ error: "Unable to load categories." }, { status: 500 });
  }
}
