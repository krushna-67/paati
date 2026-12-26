import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/auth";
import { addressSchema } from "@/lib/validate";
import { verifySameOrigin } from "@/lib/csrf";

export async function GET() {
  const session = await requireCustomer();
  if (!session) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const addresses = await prisma.address.findMany({ where: { userId: session.userId }, orderBy: [{ isDefault: "desc" }, { id: "desc" }] });
  return NextResponse.json({ addresses }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  const session = await requireCustomer();
  if (!session) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const parsed = addressSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid address." }, { status: 400 });

  const address = await prisma.$transaction(async (tx) => {
    const count = await tx.address.count({ where: { userId: session.userId } });
    if (count >= 20) throw new Error("ADDRESS_LIMIT");
    const makeDefault = parsed.data.isDefault || count === 0;
    if (makeDefault) await tx.address.updateMany({ where: { userId: session.userId }, data: { isDefault: false } });
    return tx.address.create({ data: { ...parsed.data, isDefault: makeDefault, userId: session.userId } });
  }).catch((error: unknown) => {
    if (error instanceof Error && error.message === "ADDRESS_LIMIT") return null;
    throw error;
  });
  if (!address) return NextResponse.json({ error: "You can save up to 20 addresses." }, { status: 400 });
  return NextResponse.json({ address }, { status: 201 });
}
