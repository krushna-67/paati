import Link from "next/link";
import type { ProductDTO } from "@/lib/storefront";
import { computeFinalPrice, formatINR, safeImageUrl } from "@/lib/utils";

export function ProductCard({ product }: { product: ProductDTO }) {
  const imgUrl = safeImageUrl(product.images[0]?.url);
  const finalPrice = computeFinalPrice(product.sellingPrice, product.discountPercentage);

  return (
    <article className="group flex min-w-0 flex-col">
      <Link
        href={`/product/${product.id}`}
        className="block aspect-square overflow-hidden bg-ivory-deep"
        aria-label={product.name}
      >
        {imgUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imgUrl}
            alt={product.images[0]?.altText || product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-muted">
            No image
          </div>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-1 px-0 pt-3 sm:gap-1.5 sm:pt-3.5">
        <Link
          href={`/product/${product.id}`}
          className="line-clamp-2 text-sm font-medium leading-snug text-charcoal hover:text-accent sm:text-base"
        >
          {product.name}
        </Link>
        <div className="mt-auto flex flex-wrap items-baseline gap-1.5 pt-1 sm:gap-2">
          <span className="text-sm text-charcoal sm:text-base">{formatINR(finalPrice)}</span>
          {product.discountPercentage > 0 && (
            <span className="text-sm text-muted line-through">{formatINR(product.sellingPrice)}</span>
          )}
        </div>
      </div>
    </article>
  );
}
