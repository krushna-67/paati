import type { Metadata } from "next";
import { CartClient } from "@/components/cart-client";

export const metadata: Metadata = {
  title: "Enquiry List",
  description: "Collect पाटी nameplates and send one enquiry to the studio."
};

export default function CartPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <span className="mb-2 inline-block text-xs font-bold uppercase tracking-[0.14em] text-accent">
        Your Selection
      </span>
      <h1 className="mb-8 font-serif text-4xl font-bold">Enquiry List</h1>
      <CartClient whatsappPhone={process.env.WHATSAPP_PHONE ?? ""} />
    </div>
  );
}
