import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingIndicator } from "@/components/ui/loading-indicator";
import { ShopClient } from "@/components/shop-client";

export const metadata: Metadata = {
  title: "Products",
  description: "Explore handcrafted, made-to-order nameplates by पाटी. Browse the collection by category."
};

export default function ShopPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 sm:py-12 lg:px-12">
      <span className="mb-1 inline-block text-[10px] font-semibold uppercase tracking-[0.2em] text-brass sm:text-xs">
        Products
      </span>
      <h1 className="mb-3 font-serif text-3xl font-normal sm:text-4xl">Handcrafted nameplates</h1>
      <p className="mb-8 max-w-2xl text-sm leading-relaxed text-muted sm:mb-10 sm:text-base">
        Made to order in India with custom Devanagari or Latin lettering and natural finishes.
      </p>
      <Suspense fallback={<LoadingIndicator label="Loading shop…" className="min-h-[40vh] justify-center" />}>
        <ShopClient />
      </Suspense>
    </div>
  );
}
