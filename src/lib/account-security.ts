import crypto from "node:crypto";

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

export function createPasswordResetSecret(): { token: string; tokenHash: string } {
  const token = crypto.randomBytes(32).toString("base64url");
  return { token, tokenHash: hashPasswordResetSecret(token) };
}

export function hashPasswordResetSecret(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function passwordResetTokenIsUsable(expiresAt: Date, usedAt: Date | null, now = new Date()): boolean {
  return usedAt === null && expiresAt.getTime() > now.getTime();
}

export function sessionIsActive(expiresAt: Date, now = new Date()): boolean {
  return expiresAt.getTime() > now.getTime();
}

export function customerOwnsResource(sessionUserId: string, role: string, resourceUserId: string): boolean {
  return role === "CUSTOMER" && sessionUserId === resourceUserId;
}

export interface CartLineIdentity {
  productId: number;
  selectedVariant: string;
  customisation: unknown;
}

export function cartLinesMatch(left: CartLineIdentity, right: CartLineIdentity): boolean {
  return left.productId === right.productId &&
    left.selectedVariant === right.selectedVariant &&
    canonicalJson(left.customisation) === canonicalJson(right.customisation);
}

export function mergedCartQuantity(existing: number, incoming: number): number {
  return Math.min(20, existing + incoming);
}
