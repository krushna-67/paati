import { NextResponse } from "next/server";
import { shopQuerySchema } from "@/lib/validate";
import { queryPublishedProducts } from "@/lib/storefront";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = shopQuerySchema.safeParse({
      search: searchParams.get("search") ?? "",
      category: searchParams.get("category") ?? "",
      material: searchParams.get("material") ?? "",
      sort: searchParams.get("sort") ?? "newest"
    });
    const query = parsed.success ? parsed.data : { search: "", category: "", material: "", sort: "newest" as const };
    const products = await queryPublishedProducts(query);
    return NextResponse.json({ products, query });
  } catch (err) {
    console.error("Storefront products error:", err);
    return NextResponse.json({ error: "Unable to load products." }, { status: 500 });
  }
}
