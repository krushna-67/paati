import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { CURRENCY, LOCALE } from "./config";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: CURRENCY,
    maximumFractionDigits: 0
  }).format(Number(amount) || 0);
}

export function computeFinalPrice(sellingPrice: number, discountPercentage: number): number {
  const disc = Math.max(0, Math.min(100, Number(discountPercentage) || 0));
  return Math.round(Number(sellingPrice) * (1 - disc / 100));
}

export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function safeImageUrl(url?: string | null): string {
  if (!url) return "";
  return isSafeImageUrl(url) ? url.trim() : "";
}
