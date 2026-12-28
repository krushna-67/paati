import Link from "next/link";
import type { ProductDTO } from "@/lib/storefront";
import { computeFinalPrice, formatINR, safeImageUrl } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export function ProductCard({ product }: { product: ProductDTO }) {
  const imgUrl = safeImageUrl(product.images[0]?.url);
  const finalPrice = computeFinalPrice(product.sellingPrice, product.discountPercentage);
  const specs = [product.material, product.finish].filter(Boolean).join(" · ");

  return (
    <article className="window-top-card group flex flex-col overflow-hidden border border-border bg-surface transition-all hover:-translate-y-0.5 hover:shadow-md">
      <Link
        href={`/product/${product.id}`}
        className="block aspect-[4/3] overflow-hidden bg-ivory-deep"
        aria-label={product.name}
      >
        {imgUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imgUrl}
            alt={product.images[0]?.altText || product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-muted">
            No image
          </div>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-1.5 p-2.5 sm:gap-2 sm:p-4">
        <div className="flex flex-wrap gap-1 sm:gap-1.5">
          <Badge>{product.productType}</Badge>
          {product.discountPercentage > 0 && (
            <Badge variant="accent">{product.discountPercentage}% off</Badge>
          )}
        </div>
        <Link
          href={`/product/${product.id}`}
          className="line-clamp-2 font-serif text-sm font-bold leading-snug text-charcoal hover:text-accent sm:text-lg"
        >
          {product.name}
        </Link>
        {specs && <p className="line-clamp-1 text-[10px] text-muted sm:text-xs">{specs}</p>}
        <div className="mt-auto flex flex-wrap items-baseline gap-1.5 pt-1.5 sm:gap-2 sm:pt-2">
          <span className="text-sm font-bold text-charcoal sm:text-lg">{formatINR(finalPrice)}</span>
          {product.discountPercentage > 0 && (
            <span className="text-sm text-muted line-through">{formatINR(product.sellingPrice)}</span>
          )}
        </div>
      </div>
    </article>
  );
}
