"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, MessageCircle } from "lucide-react";
import { BRAND_NAME } from "@/lib/config";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/brand-logo";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/account", label: "Account" }
];

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    let active = true;
    const loadCartCount = async () => {
      try {
        const res = await fetch("/api/cart", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { cart?: { itemCount?: number } };
        if (active) setCartCount(data.cart?.itemCount ?? 0);
      } catch {
        // Non-fatal
      }
    };
    loadCartCount();
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ itemCount: number }>).detail;
      if (typeof detail?.itemCount === "number") setCartCount(detail.itemCount);
      else loadCartCount();
    };
    window.addEventListener("paati:cart-updated", handler);
    return () => {
      active = false;
      window.removeEventListener("paati:cart-updated", handler);
    };
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-ivory/95 backdrop-blur-md">
      <div className="bg-[#858b6b] px-4 py-2 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-white sm:text-xs">
        Made to order in India · Personalised for your home
      </div>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
        <Link href="/" className="flex items-baseline gap-2.5 text-charcoal no-underline" aria-label={`${BRAND_NAME} Home`}>
          <BrandLogo className="text-4xl text-accent" />
          <span className="hidden text-xs font-medium tracking-wider text-muted sm:inline">
            Handcrafted Nameplates
          </span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
          {NAV_LINKS.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                "border-b-2 py-1 font-serif text-sm font-medium transition-colors",
                  active
                    ? "border-accent text-accent"
                    : "border-transparent text-charcoal-soft hover:border-accent hover:text-accent"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href="/cart"
            className="inline-flex items-center gap-2 rounded-full border border-border-strong bg-surface px-3.5 py-1.5 text-sm font-semibold text-charcoal transition-colors hover:border-accent hover:bg-ivory-deep"
            aria-label="Enquiry list"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Enquiry List</span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold text-white">
              {cartCount}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border-strong bg-surface text-charcoal md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="mobile-nav" className="border-t border-border bg-surface px-5 py-3 md:hidden" aria-label="Mobile">
          <div className="flex flex-col">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="border-b border-ivory-deep py-3 text-sm font-medium text-charcoal"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/cart"
              onClick={() => setMenuOpen(false)}
              className="py-3 text-sm font-medium text-charcoal"
            >
              Enquiry List ({cartCount})
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
