"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, MessageCircle, ChevronDown } from "lucide-react";
import { BRAND_NAME } from "@/lib/config";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/brand-logo";
import { PRODUCT_CATEGORIES } from "@/lib/categories";

const NAV_LINKS = [
  { href: "/gallery", label: "Gallery" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" }
];

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const [categories, setCategories] = useState<string[]>([...PRODUCT_CATEGORIES]);
  const [cartCount, setCartCount] = useState(0);
  const [cartLoading, setCartLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/storefront/categories")
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { categories?: string[] } | null) => {
        if (active && data?.categories?.length) setCategories(data.categories);
      })
      .catch(() => {});
    const updateCategories = (event: Event) => {
      const detail = (event as CustomEvent<string[]>).detail;
      if (Array.isArray(detail) && detail.length > 0) setCategories(detail);
    };
    window.addEventListener("paati:categories-updated", updateCategories);
    return () => {
      active = false;
      window.removeEventListener("paati:categories-updated", updateCategories);
    };
  }, []);

  useEffect(() => {
    setProductsOpen(false);
    let active = true;
    const loadCartCount = async () => {
      try {
        const res = await fetch("/api/cart", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { cart?: { itemCount?: number } };
        if (active) setCartCount(data.cart?.itemCount ?? 0);
      } catch {
        // Non-fatal
      } finally {
        if (active) setCartLoading(false);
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
    <header className="sticky top-0 z-40 border-b border-border bg-white/95 backdrop-blur-md">
      <div className="hidden bg-brand-brown px-4 py-2 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-white sm:block sm:text-xs">
        Made to order in India · Personalised for your home
      </div>
      <div className="mx-auto flex max-w-none items-center justify-between gap-3 px-4 py-2.5 sm:gap-4 sm:px-6 sm:py-3.5 lg:px-10">
        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href="https://www.instagram.com/paatiforharghar/?hl=en"
            target="_blank"
            rel="noreferrer"
            aria-label="Visit पाटी on Instagram"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-charcoal-soft transition-colors hover:bg-ivory-deep hover:text-accent sm:h-9 sm:w-9"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="17.6" cy="6.6" r="1.1" fill="currentColor" />
            </svg>
          </a>
          <Link href="/" className="flex items-center text-charcoal no-underline" aria-label={`${BRAND_NAME} Home`}>
            <BrandLogo className="h-12 w-20 sm:h-14 sm:w-24 lg:h-16 lg:w-28" />
          </Link>
        </div>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
          <Link
            href="/"
            aria-current={pathname === "/" ? "page" : undefined}
            className={cn(
              "border-b-2 py-1 font-serif text-xs font-medium uppercase tracking-[0.1em] transition-colors",
              pathname === "/" ? "border-accent text-accent" : "border-transparent text-charcoal-soft hover:border-accent hover:text-accent"
            )}
          >
            Home
          </Link>
          <div className="relative py-1">
            <button
              type="button"
              aria-haspopup="true"
              aria-expanded={productsOpen}
              onClick={() => setProductsOpen((open) => !open)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setProductsOpen(false);
              }}
              className={cn(
                "inline-flex items-center gap-1 border-b-2 py-1 font-serif text-xs font-medium uppercase tracking-[0.1em] transition-colors",
                pathname.startsWith("/shop") || productsOpen ? "border-accent text-accent" : "border-transparent text-charcoal-soft hover:border-accent hover:text-accent"
              )}
            >
              Products <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", productsOpen && "rotate-180")} aria-hidden="true" />
            </button>
            {productsOpen && (
            <div className="absolute left-1/2 top-full z-50 max-h-[70vh] w-64 -translate-x-1/2 overflow-y-auto rounded-sm border border-border bg-surface p-2 shadow-lg">
              <Link href="/shop" onClick={() => setProductsOpen(false)} className="block rounded-sm px-3 py-2.5 text-sm font-semibold text-charcoal hover:bg-ivory-deep">All Products</Link>
              <div className="my-1 border-t border-border" />
              {categories.map((category) => (
                <Link
                  key={category}
                  href={`/shop?category=${encodeURIComponent(category)}`}
                  onClick={() => setProductsOpen(false)}
                  className="block rounded-sm px-3 py-2.5 text-sm text-charcoal-soft hover:bg-ivory-deep hover:text-charcoal"
                >
                  {category}
                </Link>
              ))}
            </div>
            )}
          </div>
          {NAV_LINKS.map((link) => {
            const active = pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                "border-b-2 py-1 font-serif text-xs font-medium uppercase tracking-[0.1em] transition-colors",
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
            className="inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-surface px-2.5 py-1.5 text-xs font-semibold text-charcoal transition-colors hover:border-accent hover:bg-ivory-deep sm:gap-2 sm:px-3.5 sm:text-sm"
            aria-label="Enquiry list"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Enquiry List</span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold text-white">
              {cartLoading ? <span aria-hidden="true" className="inline-block h-3 w-3 animate-spin rounded-full border border-white/80 border-t-transparent" /> : cartCount}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border-strong bg-surface text-charcoal md:hidden"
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
            <Link href="/" onClick={() => setMenuOpen(false)} className="border-b border-ivory-deep py-3 text-xs font-medium uppercase tracking-[0.1em] text-charcoal">Home</Link>
            <Link href="/shop" onClick={() => setMenuOpen(false)} className="border-b border-ivory-deep py-3 text-xs font-medium uppercase tracking-[0.1em] text-charcoal">
              Products
            </Link>
            {categories.map((category) => (
              <Link
                key={category}
                href={`/shop?category=${encodeURIComponent(category)}`}
                onClick={() => setMenuOpen(false)}
                className="border-b border-ivory-deep py-2.5 pl-4 text-sm text-charcoal-soft"
              >
                {category}
              </Link>
            ))}
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="border-b border-ivory-deep py-3 text-xs font-medium uppercase tracking-[0.1em] text-charcoal"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/cart"
              onClick={() => setMenuOpen(false)}
              className="py-3 text-xs font-medium uppercase tracking-[0.1em] text-charcoal"
            >
              Enquiry List ({cartCount})
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
