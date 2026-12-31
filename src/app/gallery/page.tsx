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
      <section className="mx-auto max-w-none px-4 pb-8 pt-10 sm:px-6 sm:pb-10 sm:pt-14 lg:px-9">
        <span className="mb-2 inline-block text-[10px] font-semibold uppercase tracking-[0.2em] text-brass sm:text-xs">
          Made for your doorway
        </span>
        <h1 className="font-serif text-3xl font-medium sm:text-4xl">The gallery</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          A closer look at the details, colours, and lettering that make every nameplate feel personal.
        </p>
      </section>
      {products.length === 0 ? (
        <section className="px-4 pb-16 sm:px-6 lg:px-9">
          <div className="border border-border bg-surface px-6 py-14 text-center">
            <h2 className="font-serif text-xl font-medium">The gallery is taking shape.</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">Published nameplates will appear here as they are added to the collection.</p>
            <Link href="/shop" className="mt-5 inline-flex bg-accent px-5 py-3 text-xs font-semibold uppercase tracking-[0.1em] text-white hover:bg-accent-hover">
              View products
            </Link>
          </div>
        </section>
      ) : (
        <section aria-label="All published nameplates" className="mx-auto grid max-w-none auto-rows-[11rem] grid-cols-2 gap-2 px-2 pb-12 sm:auto-rows-[14rem] sm:gap-3 sm:px-3 sm:pb-16 lg:auto-rows-[17rem] lg:grid-cols-4 lg:gap-4 lg:px-4">
          {products.map((product, index) => (
            <Link
              key={product.id}
              href={`/product/${product.id}`}
              aria-label={`${product.name}, ${product.category}`}
              className={`group relative isolate flex overflow-hidden bg-ivory-deep ${index % 5 === 1 || index % 7 === 4 ? "row-span-2" : ""}`}
            >
              <span
                aria-hidden="true"
                className="absolute inset-0 -z-10 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                style={{ backgroundImage: `url("${product.images[0]?.url || "/images/file_000000009bbc92119ae2d83f76747c7e.png"}")` }}
              />
              <span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
              <span className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] bg-surface/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-charcoal sm:left-4 sm:top-4 sm:text-xs">
                {product.category}
              </span>
              <span className="mt-auto flex w-full items-end justify-between gap-2 p-3 text-white sm:p-4">
                <span className="line-clamp-2 font-serif text-sm sm:text-base">{product.name}</span>
                <span aria-hidden="true" className="shrink-0 text-lg">↗</span>
              </span>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
