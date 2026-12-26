import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/auth";
import { addressSchema } from "@/lib/validate";
import { verifySameOrigin } from "@/lib/csrf";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifySameOrigin(request)) return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  const session = await requireCustomer();
  if (!session) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ error: "Invalid address ID." }, { status: 400 });
  const parsed = addressSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid address." }, { status: 400 });

  const owned = await prisma.address.findFirst({ where: { id, userId: session.userId }, select: { id: true } });
  if (!owned) return NextResponse.json({ error: "Address not found." }, { status: 404 });
  const address = await prisma.$transaction(async (tx) => {
    if (parsed.data.isDefault) await tx.address.updateMany({ where: { userId: session.userId, id: { not: id } }, data: { isDefault: false } });
    return tx.address.update({ where: { id, userId: session.userId }, data: parsed.data });
  });
  return NextResponse.json({ address });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifySameOrigin(request)) return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  const session = await requireCustomer();
  if (!session) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ error: "Invalid address ID." }, { status: 400 });
  const deleted = await prisma.address.deleteMany({ where: { id, userId: session.userId } });
  if (deleted.count === 0) return NextResponse.json({ error: "Address not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
