"use client";

import { useState } from "react";
import Link from "next/link";
import type { ProductDTO } from "@/lib/storefront";
import { computeFinalPrice, formatINR, safeImageUrl } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { createWhatsAppHref } from "@/lib/whatsapp";

export function ProductDetailClient({ product, whatsappPhone }: { product: ProductDTO; whatsappPhone: string }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState(product.variants[0] ?? "");
  const [quantity, setQuantity] = useState(1);
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [engravingNote, setEngravingNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const finalPrice = computeFinalPrice(product.sellingPrice, product.discountPercentage);
  const activeImage = safeImageUrl(product.images[activeIdx]?.url);
  const customisationLines = Object.entries(customValues)
    .filter(([, value]) => value.trim())
    .map(([key, value]) => `${key}: ${value.trim()}`);
  const productEnquiry = [
    `Hello, I’d like to enquire about ${product.name}.`,
    `Price: ${formatINR(finalPrice)} each`,
    `Quantity: ${quantity}`,
    selectedVariant ? `Variant: ${selectedVariant}` : "",
    ...customisationLines,
    engravingNote.trim() ? `Engraving: ${engravingNote.trim()}` : "",
    "Please confirm availability and final details."
  ].filter(Boolean).join("\n");
  const whatsappHref = createWhatsAppHref(whatsappPhone, productEnquiry);

  async function handleAddToEnquiryList(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);

    const customisation: Record<string, string> = {};
    for (const [k, v] of Object.entries(customValues)) {
      if (v.trim()) customisation[k] = v.trim();
    }
    if (engravingNote.trim()) {
      customisation["Engraving Note"] = engravingNote.trim();
    }

    try {
      const res = await fetch("/api/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          quantity,
          selectedVariant,
          customisation
        })
      });
      const data = (await res.json()) as { error?: string; cart?: { itemCount: number } };
      if (!res.ok) throw new Error(data.error || "Unable to add to your enquiry list.");

      window.dispatchEvent(
        new CustomEvent("paati:cart-updated", { detail: { itemCount: data.cart?.itemCount ?? 0 } })
      );
      setMessage({ type: "success", text: `Added "${product.name}" to your enquiry list.` });
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Unable to add to your enquiry list."
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
      <div className="lg:col-span-7">
        <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-ivory-deep">
          {activeImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={activeImage}
              alt={product.images[activeIdx]?.altText || product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted">No image</div>
          )}
        </div>
        {product.images.length > 1 && (
          <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
            {product.images.map((img, i) => {
              const url = safeImageUrl(img.url);
              return (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveIdx(i)}
                  aria-pressed={i === activeIdx}
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded-md border-2 ${
                    i === activeIdx ? "border-accent" : "border-border"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt={img.altText || product.name} className="h-full w-full object-cover" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-6 lg:col-span-5">
        <div>
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            <Badge>{product.productType}</Badge>
            {product.category && <Badge>{product.category}</Badge>}
            {product.discountPercentage > 0 && (
              <Badge variant="accent">{product.discountPercentage}% off</Badge>
            )}
          </div>
          <h1 className="font-serif text-3xl font-bold text-charcoal">{product.name}</h1>
          <div className="mt-2 flex flex-wrap items-baseline gap-2.5">
            <span className="text-2xl font-bold text-charcoal">{formatINR(finalPrice)}</span>
            {product.discountPercentage > 0 && (
              <span className="text-sm text-muted line-through">{formatINR(product.sellingPrice)}</span>
            )}
            <span className="text-xs text-muted">Indicative price</span>
          </div>
        </div>

        {product.description && (
          <p className="text-sm leading-relaxed text-charcoal-soft">{product.description}</p>
        )}

        <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-ivory p-4 text-sm">
          <div>
            <div className="text-xs uppercase tracking-wider text-muted">Material</div>
            <div className="font-semibold">{product.material || "Handcrafted"}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-muted">Finish</div>
            <div className="font-semibold">{product.finish || "Artisan Finish"}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-muted">Size</div>
            <div className="font-semibold">{product.size || "Standard / Custom"}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-muted">Lead Time</div>
            <div className="font-semibold">{product.productionLeadTime || "Made to order"}</div>
          </div>
        </div>

        {product.variants.length > 0 && (
          <div>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
              Select Variant
            </div>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={selectedVariant === v}
                  onClick={() => setSelectedVariant(v)}
                  className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                    selectedVariant === v
                      ? "border-charcoal bg-charcoal text-ivory"
                      : "border-border-strong bg-white text-charcoal hover:border-charcoal"
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleAddToEnquiryList} className="flex flex-col gap-3.5">
          {product.customisationOptions.map((opt) => (
            <div key={opt} className="flex flex-col gap-1">
              <label htmlFor={`opt-${opt}`} className="text-xs font-semibold text-charcoal-soft">
                {opt}
              </label>
              <Input
                id={`opt-${opt}`}
                value={customValues[opt] ?? ""}
                onChange={(e) => setCustomValues((prev) => ({ ...prev, [opt]: e.target.value }))}
                placeholder={`Enter your ${opt.toLowerCase()}`}
              />
            </div>
          ))}

          <div className="flex flex-col gap-1">
            <label htmlFor="engraving-note" className="text-xs font-semibold text-charcoal-soft">
              Nameplate Engraving / Custom Note (optional)
            </label>
            <Textarea
              id="engraving-note"
              rows={2}
              value={engravingNote}
              onChange={(e) => setEngravingNote(e.target.value)}
              placeholder="Exact Devanagari or English spelling to display…"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="inline-flex items-center overflow-hidden rounded-md border border-border-strong bg-white">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="h-10 w-9 text-lg font-semibold hover:bg-ivory-deep"
              >
                −
              </button>
              <span className="min-w-9 text-center text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                className="h-10 w-9 text-lg font-semibold hover:bg-ivory-deep"
              >
                +
              </button>
            </div>
            <Button type="submit" disabled={submitting} className="flex-1">
              {submitting ? "Adding…" : "Add to Enquiry List"}
            </Button>
          </div>

          {whatsappHref ? (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex justify-center rounded-md bg-[#1b8755] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#146c43]"
            >
              Enquire on WhatsApp
            </a>
          ) : (
            <p className="rounded-md border border-border bg-ivory px-3.5 py-2.5 text-xs text-muted">
              WhatsApp enquiries will be available when the studio number is added to the site settings.
            </p>
          )}

          {message && (
            <div
              role="status"
              className={`rounded-md border px-3.5 py-2.5 text-sm ${
                message.type === "success"
                  ? "border-[#b7dfc8] bg-[#e4f2ea] text-success"
                  : "border-[#f0b8b3] bg-[#fbe8e6] text-danger"
              }`}
            >
              {message.text}{" "}
              {message.type === "success" && (
                <Link href="/cart" className="font-bold underline">
                  View Enquiry List →
                </Link>
              )}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
