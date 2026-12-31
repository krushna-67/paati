import { prisma } from "@/lib/prisma";
import { PRODUCT_CATEGORIES } from "@/lib/categories";

export async function getProductCategories(): Promise<string[]> {
  try {
    const rows = await prisma.productCategory.findMany({ orderBy: { createdAt: "asc" } });
    if (rows.length === 0) return [...PRODUCT_CATEGORIES];
    const names = new Set(rows.map((row) => row.name));
    const defaultNames = PRODUCT_CATEGORIES.filter((name) => names.has(name));
    const defaultSet = new Set<string>(PRODUCT_CATEGORIES);
    const additionalNames = rows.map((row) => row.name).filter((name) => !defaultSet.has(name));
    return [...defaultNames, ...additionalNames];
  } catch {
    return [...PRODUCT_CATEGORIES];
  }
}
