import type { Metadata } from "next";
import Link from "next/link";
import { queryPublishedProducts } from "@/lib/storefront";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Explore handcrafted nameplates made for Indian homes."
};

export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  let products = [] as Awaited<ReturnType<typeof queryPublishedProducts>>;
  try {
    if (process.env.DATABASE_URL) products = await queryPublishedProducts({ sort: "newest" });
  } catch {
    products = [];
  }

  return (
    <div className="bg-ivory">
      <section className="mx-auto max-w-7xl px-5 pb-8 pt-12 sm:px-8 sm:pb-10 sm:pt-16 lg:px-12">
        <span className="mb-2 inline-block text-[10px] font-semibold uppercase tracking-[0.2em] text-brass sm:text-xs">
          Made for your doorway
        </span>
        <h1 className="font-serif text-3xl font-normal sm:text-4xl">The gallery</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          A closer look at the details, colours, and lettering that make every nameplate feel personal.
        </p>
      </section>
      {products.length === 0 ? (
        <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 lg:px-12">
          <div className="border border-border bg-surface px-6 py-14 text-center">
            <h2 className="font-serif text-xl font-medium">The gallery is taking shape.</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">Published nameplates will appear here as they are added to the collection.</p>
            <Link href="/shop" className="mt-5 inline-flex bg-accent px-5 py-3 text-xs font-semibold uppercase tracking-[0.1em] text-white hover:bg-accent-hover">
              View products
            </Link>
          </div>
        </section>
      ) : (
        <section aria-label="All published nameplates" className="mx-auto grid max-w-7xl grid-cols-1 gap-x-5 gap-y-8 px-5 pb-16 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 sm:px-8 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-12 lg:px-12">
          {products.map((product) => (
            <Link
              key={product.id}
              href={`/product/${product.id}`}
              aria-label={`${product.name}, ${product.category}`}
              className="group block min-w-0"
            >
              <span className="relative block aspect-[4/3] overflow-hidden bg-ivory-deep">
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  style={{ backgroundImage: `url("${product.images[0]?.url || "/images/file_000000009bbc92119ae2d83f76747c7e.png"}")` }}
                />
              </span>
              <span className="flex items-start justify-between gap-3 pt-3">
                <span className="min-w-0">
                  <span className="mb-1 block text-[10px] font-medium uppercase tracking-[0.14em] text-brass">{product.category}</span>
                  <span className="block line-clamp-2 font-serif text-sm font-normal text-charcoal sm:text-base">{product.name}</span>
                </span>
                <span aria-hidden="true" className="mt-1 shrink-0 text-sm text-muted transition-transform group-hover:translate-x-1">↗</span>
              </span>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
