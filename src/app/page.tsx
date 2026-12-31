import Link from "next/link";
import { BRAND_NAME } from "@/lib/config";
import { CategoryShowcase } from "@/components/category-showcase";

export default function HomePage() {
  return (
    <>
      <section className="bg-[#fbf4eb]">
        <div className="mx-auto grid max-w-[90rem] grid-cols-1 lg:min-h-[38rem] lg:grid-cols-[minmax(19rem,0.9fr)_minmax(0,1.2fr)]">
          <div className="order-2 flex items-center px-6 py-10 sm:px-10 sm:py-14 lg:order-1 lg:px-16 lg:py-16">
            <div className="max-w-xl">
              <span aria-hidden="true" className="mb-5 block h-px w-12 bg-brand-brown" />
              <h1 className="font-serif text-3xl font-medium leading-[1.12] tracking-[0.01em] text-charcoal sm:text-4xl lg:text-[3.35rem]">
                The last thing you put, and the first thing they see.
              </h1>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-charcoal-soft sm:text-base">
                Handcrafted nameplates for your home.
              </p>
              <Link
                href="/shop"
                className="mt-6 inline-flex items-center gap-3 rounded-sm bg-brand-brown px-5 py-3 text-xs font-medium tracking-[0.04em] text-white transition-colors hover:bg-[#4b3325] sm:mt-8 sm:px-6 sm:py-3.5 sm:text-sm"
              >
                Explore Products <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
          <div
            role="img"
            aria-label="A handcrafted planter nameplate mounted beside a home entrance"
            className="order-1 h-[20rem] bg-cover bg-[position:38%_center] sm:h-[27rem] lg:order-2 lg:h-full lg:min-h-[38rem] lg:rounded-bl-[8rem]"
            style={{ backgroundImage: "url('/images/file_000000009bbc92119ae2d83f76747c7e.png')" }}
          />
        </div>
      </section>

      <CategoryShowcase />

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

      <section className="bg-brand-brown py-10 text-ivory sm:py-16">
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
