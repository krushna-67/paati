"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { categoryPreviewImage, PRODUCT_CATEGORIES } from "@/lib/categories";

export function CategoryShowcase() {
  const [categories, setCategories] = useState<string[]>([...PRODUCT_CATEGORIES]);
  const [activeCategory, setActiveCategory] = useState<string>(PRODUCT_CATEGORIES[0]);
  const activeHref = `/shop?category=${encodeURIComponent(activeCategory)}`;

  useEffect(() => {
    let active = true;
    fetch("/api/storefront/categories")
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { categories?: string[] } | null) => {
        if (!active || !data?.categories?.length) return;
        setCategories(data.categories);
        setActiveCategory((current) => data.categories?.includes(current) ? current : data.categories?.[0] ?? current);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  return (
    <section className="grid grid-cols-1 bg-[#f3f0e9] lg:min-h-[48rem] lg:grid-cols-[minmax(21rem,0.9fr)_minmax(0,1.45fr)]">
      <div className="order-2 min-w-0 px-5 pb-8 pt-5 sm:px-8 sm:pb-10 lg:order-1 lg:px-10 lg:pb-12 lg:pt-[8.2rem]">
        <div className="category-scroll h-[19rem] space-y-5 overflow-y-auto overscroll-contain pr-2 sm:h-[23rem] sm:space-y-6 lg:h-[42rem]">
          {categories.map((category, index) => {
            const selected = activeCategory === category;
            return (
              <Link
                key={category}
                href={`/shop?category=${encodeURIComponent(category)}`}
                onMouseEnter={() => setActiveCategory(category)}
                onFocus={() => setActiveCategory(category)}
                aria-current={selected ? "true" : undefined}
                className={`group flex min-h-[10rem] items-center gap-4 px-2 py-3 transition-colors sm:min-h-[11rem] sm:gap-5 ${selected ? "bg-white/70" : "hover:bg-white/50"}`}
              >
                <span className="relative h-36 w-28 shrink-0 overflow-hidden sm:h-40 sm:w-32">
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 bg-cover bg-center transition-transform duration-700 ease-out group-hover:scale-110"
                    style={{ backgroundImage: `url("${categoryPreviewImage(category)}")` }}
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="mb-1 block text-[10px] tracking-[0.15em] text-muted">{String(index + 1).padStart(2, "0")}</span>
                  <span className="block font-serif text-base text-charcoal sm:text-lg">{category}</span>
                </span>
                <ArrowUpRight className={`mr-2 h-4 w-4 shrink-0 transition-transform ${selected ? "translate-x-0 text-brass" : "-translate-x-1 text-muted group-hover:translate-x-0"}`} aria-hidden="true" />
              </Link>
            );
          })}
        </div>
      </div>

      <div className="order-1 min-w-0 px-5 pt-8 sm:px-8 sm:pt-10 lg:order-2 lg:px-10 lg:pt-10">
        <h2 className="mb-5 font-display text-4xl font-normal leading-[1.05] tracking-[-0.035em] text-charcoal sm:mb-7 sm:text-5xl lg:text-6xl">
          Shop by <span className="italic text-brand-brown">category</span>
        </h2>
        <div className="relative aspect-[6/5] min-h-[24rem] overflow-hidden bg-charcoal sm:min-h-[30rem] lg:aspect-auto lg:h-[42rem] lg:min-h-0">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: "url('/images/category-showcase-reference.jpg')" }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/15" />
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 p-6 text-white sm:flex-row sm:items-end sm:justify-between sm:p-9 lg:p-12">
            <div>
              <h3 className="font-serif text-3xl font-medium sm:text-4xl">{activeCategory}</h3>
            </div>
            <Link
              href={activeHref}
              className="inline-flex w-fit items-center gap-2 border border-white/70 px-4 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-colors hover:bg-white hover:text-charcoal"
            >
              Explore collection <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
