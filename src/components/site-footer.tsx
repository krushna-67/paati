import Link from "next/link";
import { BRAND_NAME } from "@/lib/config";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-brand-brown bg-brand-brown text-[#dcd4c8]">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-5 py-12 sm:grid-cols-3">
        <div>
          <div className="mb-2 font-sans text-4xl font-bold leading-none tracking-[-0.075em] text-[#f3e6cf]">
            {BRAND_NAME}
          </div>
          <p className="max-w-xs text-sm text-[#c8bfb2]">
            Handcrafted Indian nameplates made to order with enduring natural materials and thoughtful Devanagari and Latin lettering.
          </p>
        </div>
        <div>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-[#d6b173]">Explore</h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/" className="hover:text-[#f3e6cf]">Home</Link></li>
            <li><Link href="/shop" className="hover:text-[#f3e6cf]">Shop All Nameplates</Link></li>
            <li><Link href="/gallery" className="hover:text-[#f3e6cf]">Gallery</Link></li>
            <li><Link href="/about" className="hover:text-[#f3e6cf]">Our Story &amp; Craft</Link></li>
            <li><Link href="/contact" className="hover:text-[#f3e6cf]">Contact &amp; Enquiries</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-[#d6b173]">Studio</h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/cart" className="hover:text-[#f3e6cf]">Your Enquiry List</Link></li>
            <li><Link href="/admin" className="hover:text-[#f3e6cf]">Admin Console</Link></li>
          </ul>
        </div>
      </div>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 border-t border-ivory/10 px-5 py-5 text-xs text-[#a99f93]">
        <span>© {new Date().getFullYear()} {BRAND_NAME}. All rights reserved.</span>
        <span>Made to order in India · Prices in INR</span>
      </div>
    </footer>
  );
}
