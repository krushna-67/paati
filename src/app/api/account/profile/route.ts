import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/auth";
import { profileSchema } from "@/lib/validate";
import { verifySameOrigin } from "@/lib/csrf";

export async function GET() {
  const session = await requireCustomer();
  if (!session) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, customer: { select: { phone: true } } }
  });
  if (!user) return NextResponse.json({ error: "Account not found." }, { status: 404 });
  return NextResponse.json({ profile: { id: user.id, name: user.name || "", email: user.email, phone: user.customer?.phone || "" } }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  if (!verifySameOrigin(request)) return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  const session = await requireCustomer();
  if (!session) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const parsed = profileSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid profile." }, { status: 400 });

  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: session.userId }, data: { name: parsed.data.name } });
    if (session.customerId) {
      await tx.customer.update({ where: { id: session.customerId, userId: session.userId }, data: { name: parsed.data.name, phone: parsed.data.phone } });
    }
  });
  return NextResponse.json({ ok: true });
}
