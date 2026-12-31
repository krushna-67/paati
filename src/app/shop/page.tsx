import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopClient } from "@/components/shop-client";

export const metadata: Metadata = {
  title: "Products",
  description: "Explore handcrafted, made-to-order nameplates by पाटी. Filter by category, material, and price."
};

export default function ShopPage() {
  return (
    <div className="w-full px-4 py-7 sm:px-6 sm:py-9 lg:px-10">
      <span className="mb-1 inline-block text-[10px] font-semibold uppercase tracking-[0.2em] text-brass sm:text-xs">
        Products
      </span>
      <h1 className="mb-2 font-serif text-2xl font-medium sm:text-3xl">Handcrafted nameplates</h1>
      <p className="mb-5 max-w-2xl text-sm text-muted sm:mb-7">
        Every piece is made to order in India with custom Devanagari or Latin lettering and natural finishes.
      </p>
      <Suspense fallback={<p className="text-sm text-muted">Loading shop…</p>}>
        <ShopClient />
      </Suspense>
    </div>
  );
}
