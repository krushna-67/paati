import Link from "next/link";
import { BRAND_NAME } from "@/lib/config";
import { CATEGORY_PREVIEW_IMAGES, PRODUCT_CATEGORIES } from "@/lib/categories";

export default function HomePage() {
  return (
    <>
      <section className="px-0 py-0">
        <div
          className="relative mx-auto min-h-[28rem] overflow-hidden bg-cover bg-no-repeat bg-[position:75%_22%] sm:min-h-[34rem] lg:aspect-[16/5] lg:min-h-0 lg:bg-[length:auto_120%] lg:bg-[position:0%_40%]"
          style={{
            backgroundImage:
              "linear-gradient(90deg, rgba(248,246,240,.04) 0%, rgba(248,246,240,.08) 42%, rgba(248,246,240,.78) 68%, rgba(248,246,240,.96) 100%), url('/images/file_000000009bbc92119ae2d83f76747c7e.png')"
          }}
        >
          <div className="relative mx-auto grid min-h-[28rem] max-w-7xl grid-cols-1 items-center px-5 py-8 sm:min-h-[34rem] sm:px-10 lg:h-full lg:min-h-0 lg:grid-cols-12 lg:px-12 lg:py-12">
            <div className="max-w-xl rounded-lg bg-ivory/90 p-5 shadow-sm backdrop-blur-sm sm:p-8 lg:col-span-4 lg:col-start-9 lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none">
              <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-brass sm:text-xs">Made for the threshold</p>
              <h1 className="max-w-lg font-serif text-3xl font-medium leading-[1.12] tracking-tight text-charcoal sm:text-4xl md:text-5xl">
                The last thing you put. The first thing they see.
              </h1>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-charcoal-soft sm:text-base">
                A nameplate that makes coming home feel like yours.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-7 sm:gap-3">
                <Link
                  href="/shop"
                  className="inline-flex rounded-sm bg-accent px-5 py-3 text-xs font-semibold uppercase tracking-[0.1em] text-white transition-colors hover:bg-accent-hover sm:px-7 sm:py-3.5 sm:text-sm"
                >
                  Shop Nameplates
                </Link>
                <Link
                  href="/about"
                  className="hidden rounded-sm border border-border-strong bg-surface/70 px-6 py-3 text-sm font-semibold text-charcoal transition-colors hover:bg-ivory-deep sm:inline-flex"
                >
                  Our Craft Story
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-surface py-10 sm:py-14 md:py-16">
        <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-9">
          <div className="mb-7 text-center sm:mb-10">
            <span className="mb-2 inline-block text-[10px] font-semibold uppercase tracking-[0.2em] text-brass sm:text-xs">
              Find your style
            </span>
            <h2 className="font-serif text-2xl font-medium sm:text-3xl">Shop by category</h2>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
            {PRODUCT_CATEGORIES.map((category, index) => (
              <Link
                key={category}
                href={`/shop?category=${encodeURIComponent(category)}`}
                className="group relative isolate flex aspect-[4/5] items-end overflow-hidden bg-ivory-deep"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 -z-10 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                  style={{ backgroundImage: `url("${CATEGORY_PREVIEW_IMAGES[category]}")` }}
                />
                <span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                <span className="absolute left-3 top-3 text-[10px] font-semibold tracking-[0.18em] text-white/80 sm:left-4 sm:top-4 sm:text-xs">
                  0{index + 1}
                </span>
                <span className="flex w-full items-center justify-between gap-2 px-3 pb-3 font-serif text-sm font-medium text-white sm:px-4 sm:pb-4 sm:text-base">
                  {category}
                  <span aria-hidden="true" className="text-lg transition-transform group-hover:translate-x-1">→</span>
                </span>
              </Link>
            ))}
          </div>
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
            Materials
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
