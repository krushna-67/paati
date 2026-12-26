import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/auth";

export async function GET() {
  const session = await requireCustomer();
  if (!session) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!session.customerId) return NextResponse.json({ orders: [] }, { headers: { "Cache-Control": "no-store" } });
  const orders = await prisma.order.findMany({
    where: { customerId: session.customerId },
    orderBy: { createdAt: "desc" },
    include: {
      items: {
        orderBy: { id: "asc" },
        select: { id: true, productId: true, productNameSnapshot: true, unitPriceSnapshot: true, discountSnapshot: true, quantity: true, customisationSnapshot: true }
      }
    }
  });
  return NextResponse.json({ orders }, { headers: { "Cache-Control": "no-store" } });
}
