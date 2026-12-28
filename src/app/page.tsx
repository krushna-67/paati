import Link from "next/link";
import { BRAND_NAME } from "@/lib/config";
import { queryPublishedProducts } from "@/lib/storefront";
import { ProductCard } from "@/components/product-card";
import { CatalogueReveal } from "@/components/catalogue-reveal";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let featured = [] as Awaited<ReturnType<typeof queryPublishedProducts>>;
  try {
    if (process.env.DATABASE_URL) {
      featured = await queryPublishedProducts({ sort: "newest" });
    }
  } catch {
    featured = [];
  }

  return (
    <>
      <section className="px-3 py-4 sm:px-5 sm:py-8 md:py-10">
        <div
          className="mx-auto max-w-7xl overflow-hidden rounded-lg border border-border bg-cover bg-[position:45%_center] shadow-sm lg:aspect-[16/7] lg:bg-[length:126%_auto] lg:bg-[position:74%_15%]"
          style={{
            backgroundImage:
              "linear-gradient(90deg, rgba(250,246,239,.04) 0%, rgba(250,246,239,.12) 48%, rgba(250,246,239,.94) 72%, rgba(250,246,239,.98) 100%), url('/images/file_000000009bbc92119ae2d83f76747c7e.png')"
          }}
        >
          <div className="mx-auto grid min-h-[25rem] max-w-6xl grid-cols-1 items-center gap-5 px-3 sm:min-h-[30rem] sm:gap-12 sm:px-8 lg:h-full lg:min-h-0 lg:grid-cols-12">
            <div className="max-w-xl rounded-xl bg-ivory/90 p-4 shadow-sm backdrop-blur-sm sm:rounded-2xl sm:bg-ivory/85 sm:p-8 lg:col-span-6 lg:col-start-7 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none">
              <h1 className="max-w-lg font-sans text-2xl font-semibold leading-tight tracking-tight text-charcoal sm:text-3xl md:text-5xl">
                The last thing you put. The first thing they see.
              </h1>
              <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-7 sm:gap-3">
                <Link
                  href="/shop"
                  className="inline-flex rounded-md bg-accent px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-accent-hover sm:px-6 sm:py-3 sm:text-sm"
                >
                  Shop Nameplates
                </Link>
                <Link
                  href="/about"
                  className="hidden rounded-md border border-border-strong bg-surface px-6 py-3 text-sm font-semibold text-charcoal transition-colors hover:bg-ivory-deep sm:inline-flex"
                >
                  Our Craft Story
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-9 sm:py-14 md:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-5">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-8 sm:gap-4">
            <div>
              <span className="mb-1 inline-block text-xs font-bold uppercase tracking-[0.14em] text-accent">
                The Collection
              </span>
              <h2 className="font-serif text-2xl font-bold sm:text-3xl">Nameplates for your home</h2>
              <p className="mt-1.5 text-xs text-muted sm:mt-2 sm:text-sm">Browse our full collection of handcrafted designs.</p>
            </div>
            <Link
              href="/shop"
              className="inline-flex rounded-md border border-border-strong bg-surface px-3 py-2 text-xs font-semibold hover:bg-ivory-deep sm:px-4 sm:text-sm"
            >
              Shop All
            </Link>
          </div>
          {featured.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-14 text-center">
              <h3 className="mb-2 font-serif text-xl font-bold">Our collection is being prepared.</h3>
              <p className="mx-auto mb-5 max-w-md text-sm text-muted">
                Get in touch and we’ll help you create a nameplate for your home.
              </p>
              <Link href="/contact" className="inline-flex rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover">
                Request a Custom Design
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
              {featured.map((p, index) => (
                <CatalogueReveal key={p.id} index={index}>
                  <ProductCard product={p} />
                </CatalogueReveal>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="py-10 sm:py-16">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-6 px-4 sm:gap-10 sm:px-5 md:grid-cols-2">
          <div>
            <span className="mb-2 inline-block text-xs font-bold uppercase tracking-[0.14em] text-accent">
              Brand Story
            </span>
            <h2 className="mb-3 font-serif text-2xl font-bold sm:text-3xl">
              An heirloom object, not a disposable sign.
            </h2>
            <p className="text-sm leading-relaxed text-muted md:text-base">
              In Indian tradition, the doorway holds memory, warmth, and identity. Every {BRAND_NAME} nameplate is individually prepared, finished by hand, and built to weather seasons gracefully.
            </p>
            <Link
              href="/about"
              className="mt-5 inline-flex rounded-md border border-border-strong bg-surface px-5 py-2.5 text-sm font-semibold hover:bg-ivory-deep"
            >
              Read About {BRAND_NAME}
            </Link>
          </div>
          <div className="rounded-xl border border-border bg-ivory-deep p-5 sm:rounded-2xl sm:p-8">
            <span className="mb-2 inline-block text-xs font-bold uppercase tracking-[0.14em] text-accent">
              Our Promise
            </span>
            <h3 className="mb-2 font-serif text-xl font-bold">Crafted one order at a time</h3>
            <p className="text-sm text-charcoal-soft">
              No mass-printed stock. Every nameplate begins only after you choose its material, finish, lettering, and size.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-ivory-deep py-10 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-5">
          <span className="mb-2 inline-block text-xs font-bold uppercase tracking-[0.14em] text-accent">
            Material Categories
          </span>
          <h2 className="mb-5 font-serif text-2xl font-bold sm:mb-8 sm:text-3xl">
            Chosen for texture, grain &amp; longevity
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {[
              { idx: "01", title: "Timber & Teakwood", mat: "Teakwood", desc: "Warm grain, carved lettering, sealed for indoor and covered outdoor entrances." },
              { idx: "02", title: "Brass & Metal", mat: "Brass", desc: "Timeless brushed or antique finishes that develop a dignified patina." },
              { idx: "03", title: "Stone & Slate", mat: "Stone", desc: "Architectural weight and mineral texture, deeply etched for clarity." },
              { idx: "04", title: "Ceramic & Hand-Painted", mat: "Ceramic", desc: "Kiln-fired colour and artisan brushwork inspired by Indian signage." }
            ].map((m) => (
              <Link
                key={m.idx}
                href={`/shop?material=${encodeURIComponent(m.mat)}`}
                className="flex flex-col gap-1.5 rounded-lg border border-border bg-surface p-4 transition-all hover:-translate-y-0.5 hover:border-brass hover:shadow-sm sm:rounded-xl sm:p-6"
              >
                <span className="text-xs font-bold tracking-widest text-brass">{m.idx}</span>
                <h3 className="font-serif text-lg font-bold">{m.title}</h3>
                <p className="text-sm text-muted">{m.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-charcoal py-10 sm:py-16 text-ivory">
        <div className="mx-auto max-w-6xl px-4 sm:px-5">
          <span className="mb-2 inline-block text-xs font-bold uppercase tracking-[0.14em] text-[#d6b173]">
            Craftsmanship
          </span>
          <h2 className="mb-5 font-serif text-2xl font-bold sm:mb-8 sm:text-3xl">
            How a {BRAND_NAME} nameplate comes to life
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-3">
            {[
              { step: "Step 01", title: "Material Selection", body: "We inspect each slab, board, or sheet for grain balance and outdoor suitability." },
              { step: "Step 02", title: "Custom Lettering", body: "Names are proportioned in Devanagari or Latin script for crisp visual rhythm." },
              { step: "Step 03", title: "Hand Finishing", body: "Edges are softened, surfaces sealed, and lettering highlighted by hand." }
            ].map((s) => (
              <div key={s.step} className="border-t border-ivory/20 pt-5">
                <span className="text-xs font-bold uppercase tracking-widest text-[#d6b173]">{s.step}</span>
                <h3 className="mt-1 mb-2 font-serif text-xl font-bold text-ivory">{s.title}</h3>
                <p className="text-sm text-[#c8bfb2]">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

    </>
  );
}
