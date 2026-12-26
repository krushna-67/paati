import type { Metadata } from "next";
import { BRAND_NAME } from "@/lib/config";
import { ContactForm } from "@/components/contact-form";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact the पाटी studio for custom handcrafted nameplate enquiries."
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <span className="mb-2 inline-block text-xs font-bold uppercase tracking-[0.14em] text-accent">
        Contact
      </span>
      <h1 className="mb-2 font-serif text-4xl font-bold">Speak with the {BRAND_NAME} Studio</h1>
      <p className="mb-10 max-w-2xl text-base text-muted">
        Questions about materials, custom sizes, Devanagari lettering, or lead times? Send us an enquiry below.
      </p>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-start">
        <section className="rounded-2xl border border-border bg-surface p-7 md:col-span-7">
          <h2 className="mb-5 font-serif text-xl font-bold">Send an Enquiry</h2>
          <ContactForm />
        </section>
        <aside className="rounded-2xl border border-border bg-ivory-deep p-7 md:col-span-5">
          <span className="mb-1 inline-block text-xs font-bold uppercase tracking-[0.14em] text-accent">
            Studio Details
          </span>
          <h2 className="mb-1 font-serif text-2xl font-bold">{BRAND_NAME}</h2>
          <p className="mb-6 text-sm text-muted">Handcrafted Nameplates · Made to order in India.</p>
          <div className="space-y-4 text-sm">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-muted">Enquiries</div>
              <div>Recorded directly for our studio team</div>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-muted">Currency &amp; Region</div>
              <div>INR (₹) · India (en-IN)</div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
