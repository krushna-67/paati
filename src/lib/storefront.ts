import { prisma } from "./prisma";
import { BRAND_NAME, CURRENCY, LOCALE } from "./config";
import { computeFinalPrice } from "./utils";
import type { Prisma } from "@prisma/client";

export interface ProductDTO {
  id: number;
  name: string;
  productType: string;
  sellingPrice: number;
  discountPercentage: number;
  description: string;
  category: string;
  material: string;
  size: string;
  finish: string;
  productionLeadTime: string;
  customisationOptions: string[];
  variants: string[];
  seoTitle: string;
  seoDescription: string;
  status: "draft" | "published" | "archived";
  images: Array<{ id: number; url: string; altText: string; sortOrder: number }>;
  createdAt: string;
  updatedAt: string;
}

type ProductWithImages = Prisma.ProductGetPayload<{ include: { images: true } }>;

export function toProductDTO(p: ProductWithImages): ProductDTO {
  return {
    id: p.id,
    name: p.name,
    productType: p.productType,
    sellingPrice: Number(p.sellingPrice),
    discountPercentage: Number(p.discountPercentage),
    description: p.description,
    category: p.category,
    material: p.material,
    size: p.size,
    finish: p.finish,
    productionLeadTime: p.productionLeadTime,
    customisationOptions: Array.isArray(p.customisationOptions) ? (p.customisationOptions as string[]) : [],
    variants: Array.isArray(p.variants) ? (p.variants as string[]) : [],
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    status: p.status,
    images: [...p.images]
      .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)
      .map((img) => ({
        id: img.id,
        url: img.url,
        altText: img.altText,
        sortOrder: img.sortOrder
      })),
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString()
  };
}

export async function queryPublishedProducts(opts: {
  search?: string;
  category?: string;
  material?: string;
  sort?: "newest" | "price_asc" | "price_desc" | "discount";
}): Promise<ProductDTO[]> {
  const where: Prisma.ProductWhereInput = { status: "published" };

  if (opts.search) {
    where.OR = [
      { name: { contains: opts.search, mode: "insensitive" } },
      { description: { contains: opts.search, mode: "insensitive" } },
      { productType: { contains: opts.search, mode: "insensitive" } },
      { material: { contains: opts.search, mode: "insensitive" } },
      { category: { contains: opts.search, mode: "insensitive" } }
    ];
  }
  if (opts.category) {
    where.category = { equals: opts.category, mode: "insensitive" };
  }
  if (opts.material) {
    where.material = { equals: opts.material, mode: "insensitive" };
  }

  const rows = await prisma.product.findMany({
    where,
    include: { images: { orderBy: { sortOrder: "asc" } } },
    orderBy: opts.sort === "discount" ? { discountPercentage: "desc" } : { id: "desc" }
  });

  const dtos = rows.map(toProductDTO);

  if (opts.sort === "price_asc") {
    dtos.sort(
      (a, b) =>
        computeFinalPrice(a.sellingPrice, a.discountPercentage) -
        computeFinalPrice(b.sellingPrice, b.discountPercentage)
    );
  } else if (opts.sort === "price_desc") {
    dtos.sort(
      (a, b) =>
        computeFinalPrice(b.sellingPrice, b.discountPercentage) -
        computeFinalPrice(a.sellingPrice, a.discountPercentage)
    );
  }
  return dtos;
}

export async function getPublishedProductById(id: number): Promise<ProductDTO | null> {
  const row = await prisma.product.findFirst({
    where: { id, status: "published" },
    include: { images: { orderBy: { sortOrder: "asc" } } }
  });
  return row ? toProductDTO(row) : null;
}

export async function getStorefrontFacets(): Promise<{ categories: string[]; materials: string[] }> {
  const rows = await prisma.product.findMany({
    where: { status: "published" },
    select: { category: true, material: true }
  });
  const categories = [...new Set(rows.map((r) => r.category.trim()).filter(Boolean))].sort();
  const materials = [...new Set(rows.map((r) => r.material.trim()).filter(Boolean))].sort();
  return { categories, materials };
}

export async function getDashboardStats() {
  const [revenueAgg, orders, pendingOrders, products, customers, reviews, coupons, productionJobs] =
    await Promise.all([
      prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: { status: { not: "cancelled" } }
      }),
      prisma.order.count(),
      prisma.order.count({ where: { status: "pending" } }),
      prisma.product.count({ where: { status: { not: "archived" } } }),
      prisma.customer.count(),
      prisma.review.count(),
      prisma.coupon.count(),
      prisma.productionJob.count()
    ]);

  return {
    brandName: BRAND_NAME,
    currency: CURRENCY,
    locale: LOCALE,
    revenue: Number(revenueAgg._sum.totalAmount ?? 0),
    orders,
    pendingOrders,
    products,
    customers,
    reviews,
    coupons,
    productionJobs
  };
}

export interface CartSummaryDTO {
  items: Array<{
    id: number;
    productId: number;
    name: string;
    productType: string;
    material: string;
    available: boolean;
    imageUrl: string;
    selectedVariant: string;
    customisation: Record<string, string>;
    quantity: number;
    unitMrp: number;
    discountPercentage: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  itemCount: number;
  subtotalMrp: number;
  discountTotal: number;
  total: number;
  currency: string;
}

export async function getCartSummaryByToken(token: string | null | undefined): Promise<CartSummaryDTO> {
  if (!token) {
    return { items: [], itemCount: 0, subtotalMrp: 0, discountTotal: 0, total: 0, currency: CURRENCY };
  }

  const cart = await prisma.cart.findUnique({
    where: { token },
    include: {
      items: {
        orderBy: { id: "asc" },
        include: {
          product: {
            include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } }
          }
        }
      }
    }
  });

  if (!cart) {
    return { items: [], itemCount: 0, subtotalMrp: 0, discountTotal: 0, total: 0, currency: CURRENCY };
  }
  if (cart.expiresAt && cart.expiresAt.getTime() <= Date.now()) {
    return { items: [], itemCount: 0, subtotalMrp: 0, discountTotal: 0, total: 0, currency: CURRENCY };
  }

  let subtotalMrp = 0;
  let total = 0;
  let itemCount = 0;

  const items = cart.items.map((item) => {
    const unitMrp = Number(item.product.sellingPrice);
    const discountPercentage = Number(item.product.discountPercentage);
    const unitPrice = computeFinalPrice(unitMrp, discountPercentage);
    const lineTotal = unitPrice * item.quantity;
    const available = item.product.status === "published";

    if (available) {
      subtotalMrp += unitMrp * item.quantity;
      total += lineTotal;
      itemCount += item.quantity;
    }

    return {
      id: item.id,
      productId: item.productId,
      name: item.product.name,
      productType: item.product.productType,
      material: item.product.material,
      available,
      imageUrl: item.product.images[0]?.url ?? "",
      selectedVariant: item.selectedVariant,
      customisation:
        item.customisation && typeof item.customisation === "object" && !Array.isArray(item.customisation)
          ? (item.customisation as Record<string, string>)
          : {},
      quantity: item.quantity,
      unitMrp,
      discountPercentage,
      unitPrice,
      lineTotal
    };
  });

  return {
    items,
    itemCount,
    subtotalMrp,
    discountTotal: Math.max(0, subtotalMrp - total),
    total,
    currency: CURRENCY
  };
}
