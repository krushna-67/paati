import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Prisma } from "@prisma/client";
import { initSchema } from "../src/db.js";
import { migrateSqliteToPostgres } from "../scripts/migrate-sqlite-to-postgres.ts";

const migrationTime = new Date("2026-12-24T10:11:12.000Z");
const createdAt = "2025-03-04 05:06:07";

function clone(value) {
  if (value === Prisma.JsonNull) return Prisma.JsonNull;
  if (value instanceof Date) return new Date(value);
  if (Array.isArray(value)) return value.map(clone);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, clone(item)]));
  return value;
}

class MemoryDestination {
  tables = new Map();
  sequences = [];

  table(model) {
    if (!this.tables.has(model)) this.tables.set(model, new Map());
    return this.tables.get(model);
  }

  async findById(model, id) {
    return this.table(model).get(id) ?? null;
  }

  async findByUnique(model, field, value) {
    for (const row of this.table(model).values()) if (row[field] === value) return row;
    return null;
  }

  async create(model, data) {
    const id = model === "systemConfig" ? data.key : data.id;
    if (this.table(model).has(id)) throw new Error(`duplicate ${model} id ${id}`);
    this.table(model).set(id, clone(data));
  }

  async update(model, id, data) {
    if (!this.table(model).has(id)) throw new Error(`missing ${model} id ${id}`);
    this.table(model).set(id, clone(data));
  }

  async count(model) {
    return this.table(model).size;
  }

  async setSequence(table) {
    this.sequences.push(table);
  }
}

async function withDatabase(test) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "paati-migration-test-"));
  const filename = path.join(directory, "legacy.sqlite");
  const writable = new DatabaseSync(filename);
  writable.exec("PRAGMA foreign_keys = ON");
  initSchema(writable);

  writable.prepare("INSERT INTO system_config (key, value) VALUES (?, ?)").run("currency", "INR");
  writable.prepare("INSERT INTO admins (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)").run(7, "admin@paati.test", "salt:hash", createdAt);
  writable.prepare("INSERT INTO products (id, name, product_type, selling_price, discount_percentage, customisation_options, variants, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .run(11, "Handmade teak plate", "Wooden Nameplate", 2499.50, 10, '["Font Style"]', '["12x6 in"]', "published", createdAt, "2025-03-05 06:07:08");
  writable.prepare("INSERT INTO product_images (id, product_id, url, alt_text, sort_order) VALUES (?, ?, ?, ?, ?)").run(13, 11, "/teak.webp", "Front", 1);
  writable.prepare("INSERT INTO customers (id, name, email, phone, created_at) VALUES (?, ?, ?, ?, ?)").run(17, "Meera", "meera@paati.test", "+919876543210", createdAt);
  writable.prepare("INSERT INTO orders (id, customer_id, status, total_amount, created_at) VALUES (?, ?, ?, ?, ?)").run(19, 17, "in_production", 2249.55, createdAt);
  writable.prepare("INSERT INTO order_items (id, order_id, product_id, product_name_snapshot, unit_price_snapshot, discount_snapshot, quantity, customisation_snapshot) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(23, 19, 11, "Handmade teak plate (historical)", 2499.50, 10, 1, '{"engraving":"घर"}');
  writable.prepare("INSERT INTO order_items (id, order_id, product_id, product_name_snapshot, unit_price_snapshot, discount_snapshot, quantity, customisation_snapshot) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(24, 19, null, "Retired bespoke plate", 1200, 0, 2, "null");
  writable.prepare("INSERT INTO reviews (id, product_id, customer_id, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(29, 11, 17, 5, "Beautiful work", createdAt);
  writable.prepare("INSERT INTO coupons (id, code, discount_percentage, active, created_at) VALUES (?, ?, ?, ?, ?)").run(31, "PAATI10", 10, 1, createdAt);
  writable.prepare("INSERT INTO production_jobs (id, order_id, status, created_at) VALUES (?, ?, ?, ?)").run(37, 19, "in_progress", createdAt);
  writable.prepare("INSERT INTO carts (id, token, customer_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)").run(41, "cart-linked", 17, createdAt, "2025-03-05 06:07:08");
  writable.prepare("INSERT INTO carts (id, token, customer_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)").run(42, "cart-guest", null, createdAt, createdAt);
  writable.prepare("INSERT INTO cart_items (id, cart_id, product_id, quantity, selected_variant, customisation, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(43, 41, 11, 2, "12x6 in", '{"Font Style":"Classic"}', createdAt, "2025-03-05 06:07:08");
  writable.prepare("INSERT INTO enquiries (id, name, email, phone, subject, message, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").run(47, "Asha", "asha@paati.test", "", "Custom plate", "Please share timber choices.", createdAt);
  writable.close();

  try {
    return await test(filename);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

function readOnly(filename) {
  return new DatabaseSync(filename, { readOnly: true });
}

describe("complete SQLite -> PostgreSQL migration (isolated destination)", () => {
  it("imports all legacy tables, preserves IDs, nullable links, snapshots and timestamps, then skips exact reruns", async () => withDatabase(async (filename) => {
    const source = readOnly(filename);
    const before = source.prepare("SELECT COUNT(*) AS count FROM sqlite_master WHERE type='table'").get().count;
    const destination = new MemoryDestination();
    const first = await migrateSqliteToPostgres(source, destination, migrationTime);
    assert.equal(first.status, "completed", JSON.stringify(first.errors));
    assert.equal(Object.values(first.tables).every((table) => table.sourceCount > 0), true);
    assert.deepEqual(first.tables.system_config.imported, ["currency"]);
    assert.deepEqual(first.tables.admins.imported, [7]);
    assert.equal(destination.table("user").get("legacy-admin:7").updatedAt.toISOString(), migrationTime.toISOString());
    assert.equal(destination.table("order").get(19).updatedAt.toISOString(), "2025-03-04T05:06:07.000Z");
    assert.equal(destination.table("orderItem").get(24).productId, null);
    assert.equal(destination.table("orderItem").get(23).productNameSnapshot, "Handmade teak plate (historical)");
    assert.deepEqual(destination.table("orderItem").get(23).customisationSnapshot, { engraving: "घर" });
    assert.equal(destination.table("cart").get(42).customerId, null);
    assert.equal(destination.table("cart").get(41).expiresAt, null);
    assert.equal(destination.table("cartItem").get(43).cartId, 41);
    assert.equal(destination.table("review").get(29).customerId, 17);
    assert.equal(destination.table("productionJob").get(37).orderId, 19);
    assert.deepEqual(destination.sequences, ["products", "product_images", "customers", "orders", "order_items", "reviews", "coupons", "production_jobs", "carts", "cart_items", "enquiries"]);

    const second = await migrateSqliteToPostgres(source, destination, new Date("2027-01-01T00:00:00.000Z"));
    assert.equal(second.status, "completed", JSON.stringify(second.errors));
    assert.equal(Object.values(second.tables).flatMap((table) => table.skipped).length, 15);
    assert.equal(Object.values(second.tables).flatMap((table) => table.imported).length, 0);
    assert.equal(destination.table("systemConfig").get("currency").updatedAt.toISOString(), migrationTime.toISOString());
    assert.equal(source.prepare("SELECT COUNT(*) AS count FROM sqlite_master WHERE type='table'").get().count, before);
    source.close();
  }));

  it("updates records with verified natural identities and reports each disposition", async () => withDatabase(async (filename) => {
    const source = readOnly(filename);
    const destination = new MemoryDestination();
    const imported = await migrateSqliteToPostgres(source, destination, migrationTime);
    assert.equal(imported.status, "completed");
    destination.table("systemConfig").get("currency").value = "USD";
    destination.table("customer").get(17).phone = "old-phone";
    const updated = await migrateSqliteToPostgres(source, destination, migrationTime);
    assert.equal(updated.status, "completed", JSON.stringify(updated.errors));
    assert.deepEqual(updated.tables.system_config.updated, ["currency"]);
    assert.deepEqual(updated.tables.customers.updated, [17]);
    assert.equal(updated.tables.products.skipped.includes(11), true);
    source.close();
  }));

  it("preflights destination ID conflicts and writes nothing when identity is uncertain", async () => withDatabase(async (filename) => {
    const source = readOnly(filename);
    const destination = new MemoryDestination();
    destination.table("product").set(11, { id: 11, name: "Unrelated destination product" });
    const report = await migrateSqliteToPostgres(source, destination, migrationTime);
    assert.equal(report.status, "failed");
    assert.equal(report.tables.products.conflicting.length, 1);
    assert.equal(report.tables.products.conflicting[0].id, 11);
    assert.equal(report.tables.system_config.imported.length, 0);
    assert.equal(destination.table("customer").size, 0);
    source.close();
  }));

  it("preflights destination unique-key conflicts even when primary IDs differ", async () => withDatabase(async (filename) => {
    const source = readOnly(filename);
    const destination = new MemoryDestination();
    destination.table("customer").set(999, { id: 999, name: "Different person", email: "meera@paati.test", phone: "", createdAt: new Date(createdAt.replace(" ", "T") + "Z") });
    const report = await migrateSqliteToPostgres(source, destination, migrationTime);
    assert.equal(report.status, "failed");
    assert.equal(report.tables.customers.conflicting.length, 1);
    assert.ok(report.tables.customers.conflicting[0].reason.includes("unique email"));
    assert.equal(destination.table("product").size, 0);
    source.close();
  }));

  it("fails preflight on orphaned foreign keys without writing records", async () => withDatabase(async (filename) => {
    const writable = new DatabaseSync(filename);
    writable.exec("PRAGMA foreign_keys = OFF");
    writable.prepare("INSERT INTO carts (id, token, customer_id) VALUES (?, ?, ?)").run(99, "broken-cart", 123456);
    writable.close();
    const source = readOnly(filename);
    const destination = new MemoryDestination();
    const report = await migrateSqliteToPostgres(source, destination, migrationTime);
    assert.equal(report.status, "failed");
    assert.ok(report.errors.some((error) => error.includes("carts row 99")));
    assert.equal(destination.table("product").size, 0);
    source.close();
  }));

  it("reports the historical ten-table SQLite schema without silently skipping absent Phase 2 tables", async () => withDatabase(async (filename) => {
    const writable = new DatabaseSync(filename);
    writable.exec("PRAGMA foreign_keys = ON; DROP TABLE cart_items; DROP TABLE carts; DROP TABLE enquiries;");
    writable.close();
    const source = readOnly(filename);
    const destination = new MemoryDestination();
    const report = await migrateSqliteToPostgres(source, destination, migrationTime);
    assert.equal(report.status, "completed", JSON.stringify(report.errors));
    assert.equal(report.tables.carts.sourceTablePresent, false);
    assert.equal(report.tables.cart_items.sourceTablePresent, false);
    assert.equal(report.tables.enquiries.sourceTablePresent, false);
    assert.equal(report.tables.carts.sourceCount, 0);
    assert.equal(report.warnings.length, 3);
    assert.equal(report.tables.products.imported.length, 1);
    source.close();
  }));

  it("normalizes binary floating-point artifacts and reports meaningful scale loss", async () => withDatabase(async (filename) => {
    const writable = new DatabaseSync(filename);
    writable.prepare("UPDATE products SET selling_price = ? WHERE id = 11").run(2499.5000000000005);
    writable.close();
    let source = readOnly(filename);
    const destination = new MemoryDestination();
    const accepted = await migrateSqliteToPostgres(source, destination, migrationTime);
    assert.equal(accepted.status, "completed", JSON.stringify(accepted.errors));
    assert.equal(destination.table("product").get(11).sellingPrice, "2499.50");
    source.close();

    const writableAgain = new DatabaseSync(filename);
    writableAgain.prepare("UPDATE products SET selling_price = ? WHERE id = 11").run(2499.501);
    writableAgain.close();
    source = readOnly(filename);
    const rejected = await migrateSqliteToPostgres(source, new MemoryDestination(), migrationTime);
    assert.equal(rejected.status, "failed");
    assert.ok(rejected.tables.products.failed.some((item) => item.id === 11 && item.reason.includes("exceeds target scale 2")));
    source.close();
  }));
});
