import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { productInputSchema } from "@/lib/validate";
import { toProductDTO } from "@/lib/storefront";
import { getProductCategories } from "@/lib/category-store";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }

  const row = await prisma.product.findUnique({
    where: { id },
    include: { images: { orderBy: { sortOrder: "asc" } } }
  });
  if (!row) return NextResponse.json({ error: "Product not found." }, { status: 404 });
  return NextResponse.json({ product: toProductDTO(row) });
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = productInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid product input." },
        { status: 400 }
      );
    }
    if (!(await getProductCategories()).includes(parsed.data.category)) {
      return NextResponse.json({ error: "Choose an existing product category." }, { status: 400 });
    }

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Product not found." }, { status: 404 });

    const { images, ...fields } = parsed.data;
    const updated = await prisma.$transaction(async (tx) => {
      await tx.productImage.deleteMany({ where: { productId: id } });
      return tx.product.update({
        where: { id },
        data: {
          ...fields,
          images: {
            create: images.map((img, idx) => ({
              url: img.url,
              altText: img.altText ?? "",
              sortOrder: idx
            }))
          }
        },
        include: { images: { orderBy: { sortOrder: "asc" } } }
      });
    });

    return NextResponse.json({ product: toProductDTO(updated) });
  } catch (err) {
    console.error("Admin product PUT error:", err);
    return NextResponse.json({ error: "Unable to update product." }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }

  try {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Product not found." }, { status: 404 });

    const orderItemCount = await prisma.orderItem.count({ where: { productId: id } });
    if (orderItemCount > 0) {
      const archived = await prisma.product.update({
        where: { id },
        data: { status: "archived" },
        include: { images: { orderBy: { sortOrder: "asc" } } }
      });
      return NextResponse.json({ action: "archived", product: toProductDTO(archived) });
    }

    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ action: "deleted", id });
  } catch (err) {
    console.error("Admin product DELETE error:", err);
    return NextResponse.json({ error: "Unable to delete product." }, { status: 500 });
  }
}
