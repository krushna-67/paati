import { z } from "zod";
import { isSafeImageUrl } from "./utils";

export const safeImageUrlSchema = z
  .string()
  .trim()
  .min(1, "Image URL is required.")
  .max(2048, "Image URL is too long.")
  .refine(isSafeImageUrl, "Image URL must use http:, https:, or a relative path.");

export const productImageInputSchema = z.object({
  url: safeImageUrlSchema,
  altText: z.string().trim().max(240).optional().default("")
});

export const productStatusSchema = z.enum(["draft", "published", "archived"]);

export const productInputSchema = z.object({
  name: z.string().trim().min(1, "Product name is required.").max(180),
  productType: z.string().trim().min(1, "Product type is required.").max(120),
  sellingPrice: z.coerce.number().finite().min(0, "Selling price must be >= 0."),
  discountPercentage: z.coerce.number().finite().min(0).max(100).default(0),
  description: z.string().trim().max(4000).optional().default(""),
  category: z.string().trim().min(1, "Choose a product category.").max(100),
  material: z.string().trim().max(100).optional().default(""),
  size: z.string().trim().max(100).optional().default(""),
  finish: z.string().trim().max(100).optional().default(""),
  productionLeadTime: z.string().trim().max(120).optional().default(""),
  customisationOptions: z.array(z.string().trim().min(1).max(80)).max(20).optional().default([]),
  variants: z.array(z.string().trim().min(1).max(120)).max(30).optional().default([]),
  seoTitle: z.string().trim().max(180).optional().default(""),
  seoDescription: z.string().trim().max(320).optional().default(""),
  status: productStatusSchema.optional().default("draft"),
  images: z.array(productImageInputSchema).min(1, "At least one product photo is required.").max(20)
});

export const categoryInputSchema = z.object({
  name: z.string().trim().min(1, "Category name is required.").max(80)
});

export const shopQuerySchema = z.object({
  search: z.string().trim().max(120).optional().default(""),
  category: z.string().trim().max(80).optional().default(""),
  material: z.string().trim().max(80).optional().default(""),
  sort: z.enum(["newest", "price_asc", "price_desc", "discount"]).optional().default("newest")
});

export const addCartItemSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1).max(20).default(1),
  selectedVariant: z.string().trim().max(160).optional().default(""),
  customisation: z.record(z.string().trim().min(1).max(80), z.string().trim().max(300)).optional().default({})
});

export const updateCartItemSchema = z.object({
  quantity: z.coerce.number().int().min(0).max(20)
});

export const enquirySchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name.").max(100),
  email: z.string().trim().email("Please enter a valid email address.").max(160),
  phone: z.string().trim().max(30).optional().default(""),
  subject: z.string().trim().max(140).optional().default(""),
  message: z.string().trim().min(10, "Please enter at least 10 characters.").max(2000)
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(160).transform((value) => value.toLowerCase()),
  password: z.string().min(8, "Password must be at least 8 characters.").max(200)
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(100),
  email: z.string().trim().email("Enter a valid email address.").max(160).transform((value) => value.toLowerCase()),
  password: z.string().min(12, "Use at least 12 characters.").max(128)
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(100),
  phone: z.string().trim().regex(/^(?:\+91[ -]?)?[6-9][0-9]{9}$/, "Enter a valid Indian mobile number.").or(z.literal(""))
});

export const addressSchema = z.object({
  label: z.enum(["HOME", "WORK", "OTHER"]).default("HOME"),
  recipientName: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^(?:\+91[ -]?)?[6-9][0-9]{9}$/),
  addressLine1: z.string().trim().min(3).max(160),
  addressLine2: z.string().trim().max(160).optional().default(""),
  landmark: z.string().trim().max(120).optional().default(""),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a valid six digit Indian PIN code."),
  isDefault: z.boolean().default(false)
});

export const passwordResetRequestSchema = z.object({
  email: z.string().trim().email().max(160).transform((value) => value.toLowerCase())
});

export const passwordResetSchema = z.object({
  token: z.string().min(32).max(200),
  password: z.string().min(12, "Use at least 12 characters.").max(128)
});

export function validateVariantAndCustomisation(
  allowedVariants: string[],
  allowedCustomOptions: string[],
  selectedVariant: string,
  customisation: Record<string, string>
): { ok: true } | { ok: false; error: string } {
  if (selectedVariant) {
    if (allowedVariants.length === 0 || !allowedVariants.includes(selectedVariant)) {
      return { ok: false, error: "Selected variant is not valid for this product." };
    }
  }
  const allowedKeys = new Set([...allowedCustomOptions, "Engraving Note"]);
  for (const key of Object.keys(customisation)) {
    if (!allowedKeys.has(key)) {
      return { ok: false, error: `Unknown customisation option: ${key}` };
    }
  }
  return { ok: true };
}
