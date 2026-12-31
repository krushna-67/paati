"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { ProductDTO } from "@/lib/storefront";
import { ProductCard } from "@/components/product-card";
import { CatalogueReveal } from "@/components/catalogue-reveal";
import { Button } from "@/components/ui/button";
import { LoadingIndicator } from "@/components/ui/loading-indicator";

export function ShopClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const category = searchParams.get("category") ?? "";
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (category) params.set("category", category);

    setLoading(true);
    setError("");
    fetch(`/api/storefront/products?${params.toString()}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load catalogue.");
        const data = await response.json() as { products?: ProductDTO[] };
        if (!controller.signal.aborted) setProducts(data.products ?? []);
      })
      .catch((fetchError: unknown) => {
        if (controller.signal.aborted) return;
        setError(fetchError instanceof Error ? fetchError.message : "Unable to load catalogue.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [category]);

  return (
    <div>
      {category && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <p className="text-sm text-muted">Showing products in <span className="font-medium text-charcoal">{category}</span></p>
          <Button variant="secondary" size="sm" onClick={() => router.replace("/shop", { scroll: false })}>View all products</Button>
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-md border border-[#f0b8b3] bg-[#fbe8e6] px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingIndicator label="Loading handcrafted nameplates…" className="min-h-40 justify-center" />
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-14 text-center">
          {category ? (
            <>
              <h2 className="mb-2 font-serif text-xl font-medium">No nameplates in this category yet</h2>
              <p className="mx-auto mb-5 max-w-md text-sm text-muted">More handcrafted designs will be added to this collection soon.</p>
              <Button variant="secondary" onClick={() => router.replace("/shop", { scroll: false })}>View all products</Button>
            </>
          ) : (
            <>
              <h2 className="mb-2 font-serif text-xl font-medium">The collection is taking shape.</h2>
              <p className="mx-auto mb-5 max-w-md text-sm text-muted">Our handcrafted nameplates will appear here as they are added to the collection.</p>
              <Link href="/contact" className="inline-flex rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover">Contact the Studio</Link>
            </>
          )}
        </div>
      ) : (
        <>
          <p className="mb-5 text-sm text-muted">{products.length} handcrafted nameplate{products.length === 1 ? "" : "s"}</p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product, index) => (
              <CatalogueReveal key={product.id} index={index}>
                <ProductCard product={product} />
              </CatalogueReveal>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
