import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { productInputSchema } from "@/lib/validate";
import { toProductDTO } from "@/lib/storefront";
import { getProductCategories } from "@/lib/category-store";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  try {
    const rows = await prisma.product.findMany({
      include: { images: { orderBy: { sortOrder: "asc" } } },
      orderBy: { id: "desc" }
    });
    return NextResponse.json({ products: rows.map(toProductDTO) });
  } catch (err) {
    console.error("Admin products GET error:", err);
    return NextResponse.json({ error: "Unable to load products." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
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

    const { images, ...fields } = parsed.data;
    const created = await prisma.product.create({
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

    return NextResponse.json({ product: toProductDTO(created) }, { status: 201 });
  } catch (err) {
    console.error("Admin product POST error:", err);
    return NextResponse.json({ error: "Unable to create product." }, { status: 500 });
  }
}
