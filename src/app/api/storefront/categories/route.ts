import { NextResponse } from "next/server";
import { getStorefrontFacets } from "@/lib/storefront";
import { getProductCategories } from "@/lib/category-store";

export async function GET() {
  try {
    const [facets, categories] = await Promise.all([getStorefrontFacets(), getProductCategories()]);
    return NextResponse.json({ ...facets, categories }, {
      headers: { "Cache-Control": "no-store" }
    });
  } catch (err) {
    console.error("Storefront facets error:", err);
    return NextResponse.json({ error: "Unable to load categories." }, { status: 500 });
  }
}
