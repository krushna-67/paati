import { NextResponse } from "next/server";
import { getStorefrontFacets } from "@/lib/storefront";

export async function GET() {
  try {
    const facets = await getStorefrontFacets();
    return NextResponse.json(facets);
  } catch (err) {
    console.error("Storefront facets error:", err);
    return NextResponse.json({ error: "Unable to load categories." }, { status: 500 });
  }
}
