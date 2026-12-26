import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedProductById } from "@/lib/storefront";
import { ProductDetailClient } from "@/components/product-detail-client";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1) notFound();

  const product = process.env.DATABASE_URL ? await getPublishedProductById(id).catch(() => null) : null;
  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-5 py-16 text-center">
        <div className="rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-14">
          <h1 className="mb-2 font-serif text-2xl font-bold">Product not found</h1>
          <p className="mx-auto mb-6 max-w-md text-sm text-muted">
            This nameplate is either unpublished, archived, or does not exist.
          </p>
          <Link
            href="/shop"
            className="inline-flex rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            Back to Shop
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <nav className="mb-6 flex flex-wrap gap-2 text-xs text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-accent hover:underline">Home</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-accent hover:underline">Shop</Link>
        <span>/</span>
        <span className="text-charcoal">{product.name}</span>
      </nav>
      <ProductDetailClient product={product} whatsappPhone={process.env.WHATSAPP_PHONE ?? ""} />
    </div>
  );
}
