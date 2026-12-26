import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { toProductDTO } from "@/lib/storefront";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; action: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }

  const { id: rawId, action } = await context.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }

  try {
    if (action === "publish" || action === "unpublish" || action === "archive") {
      const status = action === "publish" ? "published" : action === "archive" ? "archived" : "draft";
      const updated = await prisma.product.update({
        where: { id },
        data: { status },
        include: { images: { orderBy: { sortOrder: "asc" } } }
      });
      return NextResponse.json({ product: toProductDTO(updated) });
    }

    if (action === "duplicate") {
      const existing = await prisma.product.findUnique({
        where: { id },
        include: { images: { orderBy: { sortOrder: "asc" } } }
      });
      if (!existing) return NextResponse.json({ error: "Product not found." }, { status: 404 });

      const copy = await prisma.product.create({
        data: {
          name: `${existing.name} (Copy)`,
          productType: existing.productType,
          sellingPrice: existing.sellingPrice,
          discountPercentage: existing.discountPercentage,
          description: existing.description,
          category: existing.category,
          material: existing.material,
          size: existing.size,
          finish: existing.finish,
          productionLeadTime: existing.productionLeadTime,
          customisationOptions: existing.customisationOptions ?? [],
          variants: existing.variants ?? [],
          seoTitle: existing.seoTitle,
          seoDescription: existing.seoDescription,
          status: "draft",
          images: {
            create: existing.images.map((img, idx) => ({
              url: img.url,
              altText: img.altText,
              sortOrder: idx
            }))
          }
        },
        include: { images: { orderBy: { sortOrder: "asc" } } }
      });
      return NextResponse.json({ product: toProductDTO(copy) }, { status: 201 });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 404 });
  } catch (err) {
    console.error(`Admin product ${action} error:`, err);
    return NextResponse.json({ error: "Unable to complete action." }, { status: 500 });
  }
}
