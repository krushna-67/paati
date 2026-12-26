"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { CartSummaryDTO } from "@/lib/storefront";
import { formatINR, safeImageUrl } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { createWhatsAppHref } from "@/lib/whatsapp";

export function CartClient({ whatsappPhone }: { whatsappPhone: string }) {
  const [cart, setCart] = useState<CartSummaryDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/cart", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Unable to load cart.");
        return (await res.json()) as { cart: CartSummaryDTO };
      })
      .then((data) => {
        if (!active) return;
        setCart(data.cart);
        window.dispatchEvent(
          new CustomEvent("paati:cart-updated", { detail: { itemCount: data.cart.itemCount } })
        );
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Unable to load cart.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function updateQty(itemId: number, quantity: number) {
    const res = await fetch(`/api/cart/items/${itemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity })
    });
    if (!res.ok) return;
    const data = (await res.json()) as { cart: CartSummaryDTO };
    setCart(data.cart);
    window.dispatchEvent(
      new CustomEvent("paati:cart-updated", { detail: { itemCount: data.cart.itemCount } })
    );
  }

  async function removeItem(itemId: number) {
    const res = await fetch(`/api/cart/items/${itemId}`, { method: "DELETE" });
    if (!res.ok) return;
    const data = (await res.json()) as { cart: CartSummaryDTO };
    setCart(data.cart);
    window.dispatchEvent(
      new CustomEvent("paati:cart-updated", { detail: { itemCount: data.cart.itemCount } })
    );
  }

  if (loading) return <p className="text-sm text-muted">Loading your enquiry list…</p>;
  if (error) {
    return (
      <div className="rounded-md border border-[#f0b8b3] bg-[#fbe8e6] px-4 py-3 text-sm text-danger">
        {error}
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-14 text-center">
        <h2 className="mb-2 font-serif text-xl font-bold">Your enquiry list is empty</h2>
        <p className="mx-auto mb-5 max-w-md text-sm text-muted">
          Explore our handcrafted nameplates to select your material, variant, and custom lettering.
        </p>
        <Link
          href="/shop"
          className="inline-flex rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
        >
          Explore Shop
        </Link>
      </div>
    );
  }

  const enquiryMessage = [
    "Hello, I’d like to enquire about these nameplates:",
    ...cart.items.map((item, index) => {
      const details = [
        `${index + 1}. ${item.name}`,
        `   Quantity: ${item.quantity}`,
        `   Price: ${formatINR(item.unitPrice)} each; line total: ${formatINR(item.lineTotal)}`,
        item.selectedVariant ? `   Variant: ${item.selectedVariant}` : "",
        ...Object.entries(item.customisation).map(([key, value]) => `   ${key}: ${value}`)
      ].filter(Boolean);
      return details.join("\n");
    }),
    `Estimated total: ${formatINR(cart.total)}`,
    "Please confirm availability and final details."
  ].join("\n\n");
  const whatsappHref = createWhatsAppHref(whatsappPhone, enquiryMessage);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      <div className="space-y-4 lg:col-span-8">
        {cart.items.map((item) => {
          const imgUrl = safeImageUrl(item.imageUrl);
          return (
            <article
              key={item.id}
              className="grid grid-cols-[92px_1fr] gap-4 rounded-xl border border-border bg-surface p-4"
            >
              <div className="h-20 w-[92px] overflow-hidden rounded-md bg-ivory-deep">
                {imgUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imgUrl} alt={item.name} className="h-full w-full object-cover" />
                )}
              </div>
              <div>
                <div className="flex flex-wrap justify-between gap-2">
                  <Link href={`/product/${item.productId}`} className="font-serif font-bold hover:text-accent">
                    {item.name}
                  </Link>
                  <strong className="text-base">{formatINR(item.lineTotal)}</strong>
                </div>
                <p className="text-xs text-muted">
                  {item.productType} · {formatINR(item.unitPrice)} each
                </p>
                {!item.available && (
                  <div className="mt-1.5"><Badge variant="archived">No longer available</Badge></div>
                )}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {item.selectedVariant && <Badge>Variant: {item.selectedVariant}</Badge>}
                  {Object.entries(item.customisation).map(([k, v]) => (
                    <Badge key={k} variant="accent">{k}: {v}</Badge>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center overflow-hidden rounded-md border border-border-strong bg-white">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => updateQty(item.id, item.quantity - 1)}
                      className="h-8 w-8 font-semibold hover:bg-ivory-deep"
                    >
                      −
                    </button>
                    <span className="min-w-8 text-center text-sm font-semibold">{item.quantity}</span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => updateQty(item.id, Math.min(20, item.quantity + 1))}
                      className="h-8 w-8 font-semibold hover:bg-ivory-deep"
                    >
                      +
                    </button>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => removeItem(item.id)}>
                    Remove
                  </Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <aside className="rounded-2xl border border-border bg-surface p-6 lg:col-span-4">
        <h2 className="mb-4 font-serif text-xl font-bold">Enquiry Summary</h2>
        <div className="flex justify-between py-2 text-sm">
          <span className="text-muted">Selected items ({cart.itemCount})</span>
          <span>{formatINR(cart.subtotalMrp)}</span>
        </div>
        {cart.discountTotal > 0 && (
          <div className="flex justify-between py-2 text-sm">
            <span className="text-muted">Discount Savings</span>
            <span className="font-semibold text-success">−{formatINR(cart.discountTotal)}</span>
          </div>
        )}
        <div className="mt-2 flex justify-between border-t border-border pt-3 text-lg font-bold">
          <span>Estimated total</span>
          <span>{formatINR(cart.total)}</span>
        </div>
        <p className="mt-4 rounded-md border border-border bg-ivory p-3 text-xs text-muted">
          No payment is taken here. Send your selection to the studio to confirm availability and final pricing.
        </p>
        <div className="mt-4 flex flex-col gap-2.5">
          {whatsappHref ? (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex justify-center rounded-md bg-[#1b8755] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#146c43]"
            >
              Enquire About All Items on WhatsApp
            </a>
          ) : (
            <p className="rounded-md border border-border bg-ivory p-3 text-xs text-muted">
              WhatsApp enquiries will be available when the studio number is added to the site settings.
            </p>
          )}
          <Link
            href="/shop"
            className="inline-flex justify-center rounded-md border border-border-strong bg-surface px-4 py-2.5 text-sm font-semibold hover:bg-ivory-deep"
          >
            Add More Designs
          </Link>
        </div>
      </aside>
    </div>
  );
}
