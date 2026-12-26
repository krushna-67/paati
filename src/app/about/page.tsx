import type { Metadata } from "next";
import Link from "next/link";
import { BRAND_NAME } from "@/lib/config";

export const metadata: Metadata = {
  title: "About",
  description: "Learn about पाटी — our philosophy, Indian craftsmanship, and natural materials."
};

export default function AboutPage() {
  return (
    <>
      <section className="border-b border-border bg-gradient-to-br from-ivory to-[#efe6d8] py-16">
        <div className="mx-auto max-w-3xl px-5">
          <span className="mb-2 inline-block text-xs font-bold uppercase tracking-[0.14em] text-accent">
            About {BRAND_NAME}
          </span>
          <h1 className="mb-4 font-serif text-4xl font-bold">Crafted to greet, built to endure.</h1>
          <p className="text-base text-muted md:text-lg">
            The word <strong>{BRAND_NAME}</strong> evokes the timeless Indian slate and signboard — an object of quiet utility, craft, and presence. We bring that sensibility to contemporary Indian homes.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-5 md:grid-cols-2">
          <div className="space-y-4">
            <span className="inline-block text-xs font-bold uppercase tracking-[0.14em] text-accent">
              Our Philosophy
            </span>
            <h2 className="font-serif text-3xl font-bold">Honest materials &amp; unhurried lettering</h2>
            <p className="text-sm leading-relaxed text-muted md:text-base">
              Every nameplate we make begins with natural surfaces — seasoned teakwood, solid brass, natural stone, and kiln-fired ceramic. We focus on balanced typography in both Devanagari and Latin scripts so every character feels intentional.
            </p>
            <p className="text-sm leading-relaxed text-muted md:text-base">
              Because every nameplate is custom made to order, we never carry mass-produced inventory.
            </p>
          </div>
          <div className="space-y-4 rounded-2xl border border-border bg-surface p-7">
            <span className="inline-block text-xs font-bold uppercase tracking-[0.14em] text-accent">
              What Guides Us
            </span>
            <div>
              <strong className="block text-sm">Native Devanagari Support</strong>
              <p className="text-sm text-muted">Respecting exact matras, conjuncts, and proportions across regional scripts.</p>
            </div>
            <div>
              <strong className="block text-sm">Built for Indian Climate</strong>
              <p className="text-sm text-muted">Thoughtful sealing and finishes suited to monsoon humidity, sun, and dust.</p>
            </div>
            <div>
              <strong className="block text-sm">Made to Order Only</strong>
              <p className="text-sm text-muted">Zero wasted stock. Every nameplate is crafted specifically for the family receiving it.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-ivory-deep py-14 text-center">
        <div className="mx-auto max-w-xl px-5">
          <h2 className="mb-3 font-serif text-2xl font-bold">Ready to design your nameplate?</h2>
          <p className="mb-6 text-sm text-muted">Explore our collection or reach out for custom dimensions and scripts.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/shop" className="rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover">
              Explore Shop
            </Link>
            <Link href="/contact" className="rounded-md border border-border-strong bg-surface px-5 py-2.5 text-sm font-semibold hover:bg-ivory">
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
