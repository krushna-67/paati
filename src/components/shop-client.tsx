"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { ProductDTO } from "@/lib/storefront";
import { ProductCard } from "@/components/product-card";
import { CatalogueReveal } from "@/components/catalogue-reveal";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PRODUCT_CATEGORIES } from "@/lib/categories";

export function ShopClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [category, setCategory] = useState(searchParams.get("category") ?? "");
  const [material, setMaterial] = useState(searchParams.get("material") ?? "");
  const [sort, setSort] = useState(searchParams.get("sort") ?? "newest");

  const [categories, setCategories] = useState<string[]>([...PRODUCT_CATEGORIES]);
  const [materials, setMaterials] = useState<string[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/storefront/categories")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { categories?: string[]; materials?: string[] } | null) => {
        if (data?.categories) setCategories(data.categories);
        if (data?.materials) setMaterials(data.materials);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (category) params.set("category", category);
      if (material) params.set("material", material);
      if (sort) params.set("sort", sort);

      const qs = params.toString();
      router.replace(qs ? `/shop?${qs}` : "/shop", { scroll: false });

      setLoading(true);
      setError("");
      try {
        const res = await fetch(`/api/storefront/products?${qs}`, { cache: "no-store" });
        if (!res.ok) throw new Error("Unable to load catalogue.");
        const data = (await res.json()) as { products: ProductDTO[] };
        setProducts(data.products ?? []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load catalogue.");
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [search, category, material, sort, router]);

  const hasFilters = Boolean(search.trim() || category || material);

  return (
    <div>
      <form
        className="mb-6 grid grid-cols-2 gap-x-3 gap-y-3 border-b border-border pb-5 sm:mb-7 sm:gap-x-5 md:grid-cols-4 md:items-end"
        role="search"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="col-span-2 flex flex-col gap-1.5 md:col-span-1">
          <label htmlFor="shop-search" className="text-xs font-semibold text-charcoal-soft">
            Search
          </label>
          <Input
            id="shop-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, material, or style…"
            className="rounded-none border-0 border-b border-border-strong bg-transparent px-0 focus:border-accent focus:ring-0"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="shop-category" className="text-xs font-semibold text-charcoal-soft">
            Category
          </label>
          <select
            id="shop-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-none border-0 border-b border-border-strong bg-transparent px-0 py-2 text-sm text-charcoal focus:border-accent focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="shop-material" className="text-xs font-semibold text-charcoal-soft">
            Material
          </label>
          <select
            id="shop-material"
            value={material}
            onChange={(e) => setMaterial(e.target.value)}
            className="w-full rounded-none border-0 border-b border-border-strong bg-transparent px-0 py-2 text-sm text-charcoal focus:border-accent focus:outline-none"
          >
            <option value="">All Materials</option>
            {materials.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="shop-sort" className="text-xs font-semibold text-charcoal-soft">
            Sort by
          </label>
          <select
            id="shop-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="w-full rounded-none border-0 border-b border-border-strong bg-transparent px-0 py-2 text-sm text-charcoal focus:border-accent focus:outline-none"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="discount">Biggest Discount</option>
          </select>
        </div>
      </form>

      {error && (
        <div className="mb-6 rounded-md border border-[#f0b8b3] bg-[#fbe8e6] px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted">Loading handcrafted nameplates…</p>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-14 text-center">
          {hasFilters ? (
            <>
              <h2 className="mb-2 font-serif text-xl font-bold">No matching nameplates found</h2>
              <p className="mx-auto mb-5 max-w-md text-sm text-muted">
                No published nameplates match your current search or filter selection.
              </p>
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch("");
                  setCategory("");
                  setMaterial("");
                  setSort("newest");
                }}
              >
                Clear Filters
              </Button>
            </>
          ) : (
            <>
              <h2 className="mb-2 font-serif text-xl font-bold">
                No products yet. Add your first handcrafted nameplate.
              </h2>
              <p className="mx-auto mb-5 max-w-md text-sm text-muted">
                Our online catalogue is currently empty while our studio prepares its collection.
              </p>
              <Link
                href="/contact"
                className="inline-flex rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                Contact the Studio
              </Link>
            </>
          )}
        </div>
      ) : (
        <>
          <p className="mb-4 text-sm text-muted">Showing {products.length} handcrafted nameplate(s)</p>
          <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 sm:gap-y-9 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((p, index) => (
              <CatalogueReveal key={p.id} index={index}>
                <ProductCard product={p} />
              </CatalogueReveal>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
