import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";

// Run with `npx tsx --test tests/migration.test.mjs` or import TS directly via tsx
import {
  productInputSchema,
  safeImageUrlSchema,
  addCartItemSchema,
  enquirySchema,
  validateVariantAndCustomisation
} from "../src/lib/validate.ts";
import {
  hashPassword,
  verifyPassword
} from "../src/lib/auth.ts";
import { checkRateLimit } from "../src/lib/rate-limit.ts";
import { verifySameOrigin } from "../src/lib/csrf.ts";
import { computeFinalPrice, formatINR } from "../src/lib/utils.ts";

describe("Phase 2.5 Next.js + Prisma + Security Migration Tests", () => {
  it("Brand formatting and trusted price computation", () => {
    assert.equal(computeFinalPrice(3000, 10), 2700);
    assert.equal(computeFinalPrice(1999, 150), 0);
    assert.equal(computeFinalPrice(1999, -5), 1999);
    assert.equal(formatINR(2700), "₹2,700");
  });

  it("Zod rejects dangerous image URLs (javascript:, data:) and accepts http/https/relative", () => {
    assert.equal(safeImageUrlSchema.safeParse("https://example.com/plate.jpg").success, true);
    assert.equal(safeImageUrlSchema.safeParse("/images/plate.jpg").success, true);
    assert.equal(safeImageUrlSchema.safeParse("javascript:alert(1)").success, false);
    assert.equal(safeImageUrlSchema.safeParse("data:text/html,<script>alert(1)</script>").success, false);
    assert.equal(safeImageUrlSchema.safeParse("//evil.com/x.png").success, false);
  });

  it("Zod product schema validates required fields and images", () => {
    const valid = productInputSchema.safeParse({
      name: "Teakwood Nameplate",
      productType: "Wooden Nameplate",
      sellingPrice: 2499,
      discountPercentage: 10,
      images: [{ url: "https://example.com/teak.jpg", altText: "Front" }]
    });
    assert.equal(valid.success, true);

    const invalid = productInputSchema.safeParse({
      name: "",
      productType: "Wooden",
      sellingPrice: -10,
      images: []
    });
    assert.equal(invalid.success, false);
  });

  it("Cart schema & variant/customisation allowlist reject unexpected options", () => {
    const parsed = addCartItemSchema.safeParse({
      productId: 1,
      quantity: 2,
      selectedVariant: "16x8 in",
      customisation: { "Font Style": "Classic Devanagari" },
      unitPrice: 1 // intentionally ignored
    });
    assert.equal(parsed.success, true);
    assert.equal("unitPrice" in parsed.data, false);

    assert.equal(
      validateVariantAndCustomisation(["12x6 in", "16x8 in"], ["Font Style"], "16x8 in", {
        "Font Style": "Classic",
        "Engraving Note": "पाटी"
      }).ok,
      true
    );

    assert.equal(
      validateVariantAndCustomisation(["12x6 in"], ["Font Style"], "FAKE_VARIANT", {}).ok,
      false
    );

    assert.equal(
      validateVariantAndCustomisation(["12x6 in"], ["Font Style"], "12x6 in", {
        InjectedKey: "evil"
      }).ok,
      false
    );
  });

  it("Auth password hashing verifies only the correct password", () => {
    const hash = hashPassword("StrongPaatiPass123!");
    assert.equal(verifyPassword("StrongPaatiPass123!", hash), true);
    assert.equal(verifyPassword("wrong-password", hash), false);
  });

  it("Rate limiter enforces per-key window", () => {
    const key = `test-rl-${Date.now()}`;
    assert.equal(checkRateLimit(key, { limit: 2, windowMs: 10_000 }).allowed, true);
    assert.equal(checkRateLimit(key, { limit: 2, windowMs: 10_000 }).allowed, true);
    const blocked = checkRateLimit(key, { limit: 2, windowMs: 10_000 });
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds >= 1);
  });

  it("CSRF helper blocks cross-origin mutations and allows same-origin", () => {
    const cross = new Request("https://paati.in/api/cart/items", {
      method: "POST",
      headers: { host: "paati.in", origin: "https://evil.example" }
    });
    assert.equal(verifySameOrigin(cross), false);

    const same = new Request("https://paati.in/api/cart/items", {
      method: "POST",
      headers: { host: "paati.in", origin: "https://paati.in" }
    });
    assert.equal(verifySameOrigin(same), true);
  });

  it("Enquiry schema enforces valid email and message length", () => {
    assert.equal(
      enquirySchema.safeParse({ name: "A", email: "bad", message: "short" }).success,
      false
    );
    assert.equal(
      enquirySchema.safeParse({
        name: "Meera Kulkarni",
        email: "meera@example.com",
        message: "Interested in a handcrafted teakwood nameplate."
      }).success,
      true
    );
  });

  it("SQLite backup exists and contains zero commerce records", () => {
    assert.equal(fs.existsSync("./backups/paati.db.bak"), true);
    const db = new DatabaseSync("./backups/paati.db.bak", { readOnly: true });
    const count = (t) => db.prepare(`SELECT COUNT(*) AS c FROM ${t}`).get().c;
    assert.equal(count("products"), 0);
    assert.equal(count("orders"), 0);
    assert.equal(count("customers"), 0);
    assert.equal(count("reviews"), 0);
    assert.equal(count("coupons"), 0);
    db.close();
  });
});
