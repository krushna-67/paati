import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopClient } from "@/components/shop-client";

export const metadata: Metadata = {
  title: "Shop",
  description: "Explore handcrafted, made-to-order nameplates by पाटी. Filter by category, material, and price."
};

export default function ShopPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <span className="mb-2 inline-block text-xs font-bold uppercase tracking-[0.14em] text-accent">
        Catalogue
      </span>
      <h1 className="mb-2 font-serif text-4xl font-bold">Shop Handcrafted Nameplates</h1>
      <p className="mb-8 max-w-2xl text-base text-muted">
        Every piece is made to order in India with custom Devanagari or Latin lettering and natural finishes.
      </p>
      <Suspense fallback={<p className="text-sm text-muted">Loading shop…</p>}>
        <ShopClient />
      </Suspense>
    </div>
  );
}
