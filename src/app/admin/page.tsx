import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getDashboardStats, toProductDTO } from "@/lib/storefront";
import { AdminDashboardClient } from "@/components/admin-dashboard-client";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const admin = await requireAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  const [stats, productRows] = await Promise.all([
    getDashboardStats(),
    prisma.product.findMany({
      include: { images: { orderBy: { sortOrder: "asc" } } },
      orderBy: { id: "desc" }
    })
  ]);

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <AdminDashboardClient
        initialStats={stats}
        initialProducts={productRows.map(toProductDTO)}
      />
    </div>
  );
}
