import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { formatINR } from "@/lib/utils";

export const metadata: Metadata = { title: "Order History" };

export default async function AccountOrdersPage() {
  const session = await getSession();
  const orders = session?.customerId
    ? await prisma.order.findMany({
        where: { customerId: session.customerId },
        orderBy: { createdAt: "desc" },
        include: { items: { orderBy: { id: "asc" } } }
      })
    : [];

  return (
    <div>
      <h1 className="mb-2 font-serif text-3xl font-bold">Order history</h1>
      <p className="mb-6 text-sm text-muted">Your previous पाटी orders and their saved item details.</p>
      {orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
          <h2 className="mb-2 font-serif text-xl font-bold">No orders yet</h2>
          <p className="text-sm text-muted">When you place an order, it will appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <article key={order.id} className="rounded-xl border border-border bg-surface p-5">
              <div className="flex flex-wrap justify-between gap-2 border-b border-border pb-3">
                <div><h2 className="font-serif text-lg font-bold">Order #{order.id}</h2><p className="text-xs text-muted">{order.createdAt.toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" })}</p></div>
                <div className="text-right"><span className="rounded-full bg-ivory-deep px-3 py-1 text-xs font-semibold">{order.status.replaceAll("_", " ")}</span><p className="mt-2 font-bold">{formatINR(Number(order.totalAmount))}</p></div>
              </div>
              <ul className="mt-3 space-y-2">
                {order.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-4 text-sm">
                    <span>{item.productNameSnapshot} <span className="text-muted">× {item.quantity}</span></span>
                    <span className="shrink-0">{formatINR(Number(item.unitPriceSnapshot) * item.quantity)}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
