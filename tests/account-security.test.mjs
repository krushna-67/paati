import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "../src/lib/auth.ts";
import {
  createPasswordResetSecret,
  hashPasswordResetSecret,
  passwordResetTokenIsUsable,
  sessionIsActive,
  customerOwnsResource,
  cartLinesMatch,
  mergedCartQuantity
} from "../src/lib/account-security.ts";
import { loginSchema, passwordResetSchema, registerSchema } from "../src/lib/validate.ts";

describe("customer account security helpers", () => {
  it("validates registration and normalizes account email addresses", () => {
    const result = registerSchema.safeParse({ name: "  Meera  ", email: "MEERA@example.in", password: "a secure passphrase" });
    assert.equal(result.success, true);
    assert.deepEqual(result.data, { name: "Meera", email: "meera@example.in", password: "a secure passphrase" });
    assert.equal(registerSchema.safeParse({ name: "M", email: "bad", password: "short" }).success, false);
  });

  it("validates login, password hashing and rejects incorrect passwords", () => {
    const credentials = loginSchema.parse({ email: "CUSTOMER@example.in", password: "correct horse battery" });
    assert.equal(credentials.email, "customer@example.in");
    const hash = hashPassword(credentials.password);
    assert.equal(verifyPassword(credentials.password, hash), true);
    assert.equal(verifyPassword("incorrect password", hash), false);
  });

  it("checks database session expiry", () => {
    const now = new Date("2026-12-24T00:00:00Z");
    assert.equal(sessionIsActive(new Date("2026-12-24T00:00:01Z"), now), true);
    assert.equal(sessionIsActive(now, now), false);
  });

  it("limits customer access to resources owned by that customer", () => {
    assert.equal(customerOwnsResource("u1", "CUSTOMER", "u1"), true);
    assert.equal(customerOwnsResource("u1", "CUSTOMER", "u2"), false);
    assert.equal(customerOwnsResource("u1", "ADMIN", "u1"), false);
  });

  it("creates one-use reset secrets without storing raw tokens", () => {
    const reset = createPasswordResetSecret();
    assert.notEqual(reset.token, reset.tokenHash);
    assert.equal(hashPasswordResetSecret(reset.token), reset.tokenHash);
    assert.equal(passwordResetTokenIsUsable(new Date("2026-12-24T00:01:00Z"), null, new Date("2026-12-24T00:00:00Z")), true);
    assert.equal(passwordResetTokenIsUsable(new Date("2026-12-24T00:01:00Z"), new Date(), new Date("2026-12-24T00:00:00Z")), false);
    assert.equal(passwordResetSchema.safeParse({ token: reset.token, password: "a secure new passphrase" }).success, true);
  });

  it("matches cart lines by product, variant and canonical customisation and caps merged quantities", () => {
    assert.equal(cartLinesMatch(
      { productId: 1, selectedVariant: "12x6", customisation: { font: "Classic", note: "Home" } },
      { productId: 1, selectedVariant: "12x6", customisation: { note: "Home", font: "Classic" } }
    ), true);
    assert.equal(cartLinesMatch(
      { productId: 1, selectedVariant: "12x6", customisation: {} },
      { productId: 1, selectedVariant: "16x8", customisation: {} }
    ), false);
    assert.equal(mergedCartQuantity(5, 3), 8);
    assert.equal(mergedCartQuantity(18, 5), 20);
  });
});
