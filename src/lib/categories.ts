export const PRODUCT_CATEGORIES = [
  "Planter nameplate",
  "Chafa nameplate",
  "Family nameplate",
  "Hand painted nameplate"
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const CATEGORY_PREVIEW_IMAGES: Record<string, string> = {
  "Planter nameplate": "/images/WhatsApp Image 2026-12-24 at 21.04.00.jpeg",
  "Chafa nameplate": "/images/WhatsApp Image 2026-12-24 at 21.04.00 (1).jpeg",
  "Family nameplate": "/images/WhatsApp Image 2026-12-24 at 21.04.01.jpeg",
  "Hand painted nameplate": "/images/WhatsApp Image 2026-12-24 at 21.04.01 (1).jpeg"
};

export const CATEGORY_PREVIEW_FALLBACK = "/images/WhatsApp Image 2026-12-24 at 21.04.00.jpeg";

export function categoryPreviewImage(category: string): string {
  return CATEGORY_PREVIEW_IMAGES[category] ?? CATEGORY_PREVIEW_FALLBACK;
}
