import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { categoryInputSchema } from "@/lib/validate";
import { getProductCategories } from "@/lib/category-store";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  return NextResponse.json({ categories: await getProductCategories() }, {
    headers: { "Cache-Control": "no-store" }
  });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }

  try {
    const parsed = categoryInputSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid category." }, { status: 400 });
    }

    const name = parsed.data.name.replace(/\s+/g, " ");
    const existing = await prisma.productCategory.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
      select: { name: true }
    });
    if (existing) return NextResponse.json({ error: "That category already exists." }, { status: 409 });

    const category = await prisma.productCategory.create({ data: { name }, select: { name: true } });
    return NextResponse.json({ category, categories: await getProductCategories() }, { status: 201 });
  } catch (err) {
    console.error("Admin category POST error:", err);
    return NextResponse.json({ error: "Unable to add category." }, { status: 500 });
  }
}
