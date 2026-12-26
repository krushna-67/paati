/**
 * Read-only SQLite -> PostgreSQL data migration.
 *
 * Source timestamps are interpreted as UTC when they have no explicit offset.
 * The legacy schema has no system_config/admin updated_at or order updated_at:
 * system_config and admin updated_at use the UTC migration start time, while
 * order updated_at copies order created_at. Legacy carts have no expiry, so
 * expires_at is NULL. These policies are also covered by the isolated tests.
 *
 * SQLite REAL values are converted through JavaScript's canonical shortest
 * round-trip decimal representation. Values that differ from the target scale
 * only by binary floating-point noise are normalized; meaningful extra decimal
 * places and PostgreSQL precision overflow are reported as errors.
 */
import { DatabaseSync } from "node:sqlite";
import { Prisma, PrismaClient } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

export type MigrationDisposition = "imported" | "updated" | "skipped" | "conflicting" | "failed";

export interface TableReport {
  sourceTablePresent: boolean;
  sourceCount: number;
  imported: Array<string | number>;
  updated: Array<string | number>;
  skipped: Array<string | number>;
  conflicting: Array<{ id: string | number; reason: string }>;
  failed: Array<{ id: string | number; reason: string }>;
  destinationCount?: number;
  validationErrors: string[];
}

export interface MigrationReport {
  startedAt: string;
  finishedAt?: string;
  status: "completed" | "failed";
  tables: Record<string, TableReport>;
  warnings: string[];
  errors: string[];
}

type Row = Record<string, unknown>;
type ModelName =
  | "systemConfig" | "user" | "product" | "productImage" | "customer" | "order"
  | "orderItem" | "review" | "coupon" | "productionJob" | "cart" | "cartItem" | "enquiry";

export interface DestinationAdapter {
  findById(model: ModelName, id: string | number): Promise<Row | null>;
  findByUnique(model: ModelName, field: string, value: unknown): Promise<Row | null>;
  create(model: ModelName, data: Row): Promise<void>;
  update(model: ModelName, id: string | number, data: Row): Promise<void>;
  count(model: ModelName): Promise<number>;
  setSequence(table: string): Promise<void>;
}

interface TableSpec {
  source: string;
  model: ModelName;
  idColumn: string;
  columns: string[];
  uniques: string[];
  map(row: Row, migrationTime: Date): Row;
}

const ident = (value: string | number): string => String(value);

function requiredString(row: Row, field: string): string {
  const value = row[field];
  if (typeof value !== "string") throw new Error(`${field} must be text, got ${String(value)}`);
  return value;
}

function requiredInteger(row: Row, field: string): number {
  const value = row[field];
  if (typeof value !== "number" || !Number.isSafeInteger(value)) {
    throw new Error(`${field} must be a safe integer, got ${String(value)}`);
  }
  return value;
}

function nullableInteger(row: Row, field: string): number | null {
  return row[field] === null ? null : requiredInteger(row, field);
}

function textDefault(row: Row, field: string, fallback = ""): string {
  const value = row[field];
  if (value === null || value === undefined) return fallback;
  if (typeof value !== "string") throw new Error(`${field} must be text`);
  return value;
}

function parseJson(row: Row, field: string): unknown {
  const raw = requiredString(row, field);
  try {
    const value: unknown = JSON.parse(raw);
    // Prisma distinguishes SQL NULL from a JSON literal null.
    if (value === null) return Prisma.JsonNull;
    return value as Prisma.InputJsonValue;
  } catch (error) {
    throw new Error(`${field} contains invalid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function timestamp(row: Row, field: string): Date {
  const raw = requiredString(row, field).trim();
  // Legacy defaults use SQLite datetime('now') (UTC without a suffix).
  const normalized = raw.includes("T") ? raw : raw.replace(" ", "T");
  const withZone = /(?:Z|[+-]\d\d(?::?\d\d)?)$/i.test(normalized) ? normalized : `${normalized}Z`;
  const fraction = withZone.match(/\.(\d+)(?=Z|[+-]\d\d(?::?\d\d)?$)/)?.[1] ?? "";
  if (fraction.length > 3 && /[1-9]/.test(fraction.slice(3))) {
    throw new Error(`${field} has sub-millisecond precision unsupported by PostgreSQL TIMESTAMP(3): ${raw}`);
  }
  const value = new Date(withZone);
  if (!Number.isFinite(value.getTime())) throw new Error(`${field} is not a valid timestamp: ${raw}`);
  return value;
}

function expandExponent(value: string): string {
  if (!/[eE]/.test(value)) return value;
  const [coefficient, exponentText] = value.toLowerCase().split("e");
  const exponent = Number(exponentText);
  const negative = coefficient.startsWith("-");
  const unsigned = negative ? coefficient.slice(1) : coefficient;
  const [whole, fraction = ""] = unsigned.split(".");
  const digits = whole + fraction;
  const point = whole.length + exponent;
  let expanded: string;
  if (point <= 0) expanded = `0.${"0".repeat(-point)}${digits}`;
  else if (point >= digits.length) expanded = `${digits}${"0".repeat(point - digits.length)}`;
  else expanded = `${digits.slice(0, point)}.${digits.slice(point)}`;
  return `${negative ? "-" : ""}${expanded}`;
}

function decimal(row: Row, field: string, precision: number, scale: number): string {
  const value = row[field];
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`${field} must be a finite SQLite REAL`);
  const canonical = expandExponent(Object.is(value, -0) ? "0" : value.toString());
  const factor = 10 ** scale;
  const roundedNumber = Math.round((value + Number.EPSILON * Math.sign(value || 1)) * factor) / factor;
  const noiseTolerance = Math.max(1, Math.abs(value)) * Number.EPSILON * 8;
  let normalized = canonical;
  const fraction = canonical.split(".")[1] ?? "";
  if (fraction.length > scale) {
    if (Math.abs(value - roundedNumber) > noiseTolerance) {
      throw new Error(`${field}=${canonical} exceeds target scale ${scale}`);
    }
    normalized = roundedNumber.toFixed(scale);
  }
  const negative = normalized.startsWith("-");
  const unsigned = negative ? normalized.slice(1) : normalized;
  const [wholeRaw, fractionRaw = ""] = unsigned.split(".");
  const whole = wholeRaw.replace(/^0+(?=\d)/, "");
  if (whole.length > precision - scale || fractionRaw.length > scale) {
    throw new Error(`${field}=${canonical} exceeds PostgreSQL DECIMAL(${precision},${scale})`);
  }
  const fractionPadded = fractionRaw.padEnd(scale, "0");
  return `${negative && (Number(whole) !== 0 || Number(fractionPadded) !== 0) ? "-" : ""}${whole || "0"}${scale ? `.${fractionPadded}` : ""}`;
}

function boundedDecimal(row: Row, field: string, precision: number, scale: number, min: number, max: number): string {
  const converted = decimal(row, field, precision, scale);
  const numeric = Number(converted);
  if (numeric < min || numeric > max) throw new Error(`${field}=${converted} is outside ${min}..${max}`);
  return converted;
}

function enumValue<T extends string>(row: Row, field: string, allowed: readonly T[]): T {
  const value = requiredString(row, field);
  if (!allowed.includes(value as T)) throw new Error(`${field} has unsupported value ${value}`);
  return value as T;
}

function boolFromSqlite(row: Row, field: string): boolean {
  const value = row[field];
  if (value === 0) return false;
  if (value === 1) return true;
  throw new Error(`${field} must be SQLite 0 or 1, got ${String(value)}`);
}

const productStatuses = ["draft", "published", "archived"] as const;
const orderStatuses = ["pending", "in_production", "shipped", "delivered", "cancelled"] as const;
const jobStatuses = ["queued", "in_progress", "completed"] as const;

const specs: TableSpec[] = [
  { source: "system_config", model: "systemConfig", idColumn: "key", columns: ["key", "value"], uniques: [], map: (r, now) => ({ key: requiredString(r, "key"), value: requiredString(r, "value"), updatedAt: now }) },
  { source: "admins", model: "user", idColumn: "id", columns: ["id", "email", "password_hash", "created_at"], uniques: ["email"], map: (r, now) => ({ id: `legacy-admin:${requiredInteger(r, "id")}`, email: requiredString(r, "email"), name: "पाटी Admin", emailVerified: null, image: null, passwordHash: requiredString(r, "password_hash"), role: "ADMIN", createdAt: timestamp(r, "created_at"), updatedAt: now }) },
  { source: "products", model: "product", idColumn: "id", columns: ["id", "name", "product_type", "selling_price", "discount_percentage", "description", "category", "material", "size", "finish", "production_lead_time", "customisation_options", "variants", "seo_title", "seo_description", "status", "created_at", "updated_at"], uniques: [], map: (r) => ({ id: requiredInteger(r, "id"), name: requiredString(r, "name"), productType: requiredString(r, "product_type"), sellingPrice: boundedDecimal(r, "selling_price", 12, 2, 0, Number.MAX_SAFE_INTEGER), discountPercentage: boundedDecimal(r, "discount_percentage", 5, 2, 0, 100), description: textDefault(r, "description"), category: textDefault(r, "category"), material: textDefault(r, "material"), size: textDefault(r, "size"), finish: textDefault(r, "finish"), productionLeadTime: textDefault(r, "production_lead_time"), customisationOptions: parseJson(r, "customisation_options"), variants: parseJson(r, "variants"), seoTitle: textDefault(r, "seo_title"), seoDescription: textDefault(r, "seo_description"), status: enumValue(r, "status", productStatuses), createdAt: timestamp(r, "created_at"), updatedAt: timestamp(r, "updated_at") }) },
  { source: "customers", model: "customer", idColumn: "id", columns: ["id", "name", "email", "phone", "created_at"], uniques: ["email"], map: (r) => ({ id: requiredInteger(r, "id"), name: requiredString(r, "name"), email: requiredString(r, "email"), phone: textDefault(r, "phone"), createdAt: timestamp(r, "created_at") }) },
  { source: "product_images", model: "productImage", idColumn: "id", columns: ["id", "product_id", "url", "alt_text", "sort_order"], uniques: [], map: (r) => ({ id: requiredInteger(r, "id"), productId: requiredInteger(r, "product_id"), url: requiredString(r, "url"), altText: textDefault(r, "alt_text"), sortOrder: requiredInteger(r, "sort_order") }) },
  { source: "orders", model: "order", idColumn: "id", columns: ["id", "customer_id", "status", "total_amount", "created_at"], uniques: [], map: (r) => { const createdAt = timestamp(r, "created_at"); return { id: requiredInteger(r, "id"), customerId: requiredInteger(r, "customer_id"), status: enumValue(r, "status", orderStatuses), totalAmount: decimal(r, "total_amount", 12, 2), createdAt, updatedAt: createdAt }; } },
  { source: "carts", model: "cart", idColumn: "id", columns: ["id", "token", "customer_id", "created_at", "updated_at"], uniques: ["token"], map: (r) => ({ id: requiredInteger(r, "id"), token: requiredString(r, "token"), customerId: nullableInteger(r, "customer_id"), expiresAt: null, createdAt: timestamp(r, "created_at"), updatedAt: timestamp(r, "updated_at") }) },
  { source: "order_items", model: "orderItem", idColumn: "id", columns: ["id", "order_id", "product_id", "product_name_snapshot", "unit_price_snapshot", "discount_snapshot", "quantity", "customisation_snapshot"], uniques: [], map: (r) => ({ id: requiredInteger(r, "id"), orderId: requiredInteger(r, "order_id"), productId: nullableInteger(r, "product_id"), productNameSnapshot: requiredString(r, "product_name_snapshot"), unitPriceSnapshot: boundedDecimal(r, "unit_price_snapshot", 12, 2, 0, Number.MAX_SAFE_INTEGER), discountSnapshot: boundedDecimal(r, "discount_snapshot", 5, 2, 0, 100), quantity: requiredInteger(r, "quantity"), customisationSnapshot: parseJson(r, "customisation_snapshot") }) },
  { source: "reviews", model: "review", idColumn: "id", columns: ["id", "product_id", "customer_id", "rating", "comment", "created_at"], uniques: [], map: (r) => { const rating = requiredInteger(r, "rating"); if (rating < 1 || rating > 5) throw new Error(`rating=${rating} is outside 1..5`); return { id: requiredInteger(r, "id"), productId: requiredInteger(r, "product_id"), customerId: requiredInteger(r, "customer_id"), rating, comment: textDefault(r, "comment"), createdAt: timestamp(r, "created_at") }; } },
  { source: "coupons", model: "coupon", idColumn: "id", columns: ["id", "code", "discount_percentage", "active", "created_at"], uniques: ["code"], map: (r) => ({ id: requiredInteger(r, "id"), code: requiredString(r, "code"), discountPercentage: boundedDecimal(r, "discount_percentage", 5, 2, 0.01, 100), active: boolFromSqlite(r, "active"), createdAt: timestamp(r, "created_at") }) },
  { source: "production_jobs", model: "productionJob", idColumn: "id", columns: ["id", "order_id", "status", "created_at"], uniques: [], map: (r) => ({ id: requiredInteger(r, "id"), orderId: requiredInteger(r, "order_id"), status: enumValue(r, "status", jobStatuses), createdAt: timestamp(r, "created_at") }) },
  { source: "cart_items", model: "cartItem", idColumn: "id", columns: ["id", "cart_id", "product_id", "quantity", "selected_variant", "customisation", "created_at", "updated_at"], uniques: [], map: (r) => { const quantity = requiredInteger(r, "quantity"); if (quantity < 1 || quantity > 20) throw new Error(`quantity=${quantity} is outside 1..20`); return { id: requiredInteger(r, "id"), cartId: requiredInteger(r, "cart_id"), productId: requiredInteger(r, "product_id"), quantity, selectedVariant: textDefault(r, "selected_variant"), customisation: parseJson(r, "customisation"), createdAt: timestamp(r, "created_at"), updatedAt: timestamp(r, "updated_at") }; } },
  { source: "enquiries", model: "enquiry", idColumn: "id", columns: ["id", "name", "email", "phone", "subject", "message", "created_at"], uniques: [], map: (r) => ({ id: requiredInteger(r, "id"), name: requiredString(r, "name"), email: requiredString(r, "email"), phone: textDefault(r, "phone"), subject: textDefault(r, "subject"), message: requiredString(r, "message"), createdAt: timestamp(r, "created_at") }) }
];

const sequenceTables = ["products", "product_images", "customers", "orders", "order_items", "reviews", "coupons", "production_jobs", "carts", "cart_items", "enquiries"];
const optionalLegacyTables = new Set(["carts", "cart_items", "enquiries"]);

function newTableReport(sourceTablePresent: boolean, sourceCount = 0): TableReport {
  return { sourceTablePresent, sourceCount, imported: [], updated: [], skipped: [], conflicting: [], failed: [], validationErrors: [] };
}

function stable(value: unknown): unknown {
  if (value === Prisma.JsonNull) return null;
  if (value instanceof Date) return value.toISOString();
  if (value && typeof value === "object" && "toISOString" in value && typeof (value as { toISOString?: unknown }).toISOString === "function") return (value as Date).toISOString();
  if (value && typeof value === "object" && "toString" in value && value.constructor?.name === "Decimal") return String(value);
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, stable(v)]));
  return value;
}

function sameRecord(existing: Row, data: Row): boolean {
  return Object.entries(data).every(([key, value]) => JSON.stringify(stable(existing[key])) === JSON.stringify(stable(value)));
}

function sameExcept(existing: Row, data: Row, excluded: string): boolean {
  return Object.entries(data).filter(([key]) => key !== excluded).every(([key, value]) => JSON.stringify(stable(existing[key])) === JSON.stringify(stable(value)));
}

function sourceRows(db: DatabaseSync, spec: TableSpec): Row[] {
  if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(spec.source)) return [];
  return db.prepare(`SELECT * FROM "${spec.source}" ORDER BY "${spec.idColumn}" ASC`).all() as Row[];
}

function inspectSchema(db: DatabaseSync): string[] {
  const errors: string[] = [];
  const tables = new Set((db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all() as Array<{ name: string }>).map((r) => r.name));
  const expected = new Set(specs.map((s) => s.source));
  for (const table of expected) if (!tables.has(table) && !optionalLegacyTables.has(table)) errors.push(`Missing legacy table ${table}`);
  for (const table of tables) if (!expected.has(table)) errors.push(`Unsupported legacy table ${table}`);
  for (const spec of specs) {
    if (!tables.has(spec.source)) continue;
    const columns = (db.prepare(`PRAGMA table_info("${spec.source}")`).all() as Array<{ name: string }>).map((r) => r.name);
    for (const col of spec.columns) if (!columns.includes(col)) errors.push(`${spec.source}: missing column ${col}`);
    for (const col of columns) if (!spec.columns.includes(col)) errors.push(`${spec.source}: unsupported column ${col}`);
  }
  const expectedForeignKeys: Array<[string, string, string, string, string]> = [
    ["product_images", "product_id", "products", "id", "CASCADE"], ["orders", "customer_id", "customers", "id", "NO ACTION"],
    ["order_items", "order_id", "orders", "id", "CASCADE"], ["order_items", "product_id", "products", "id", "SET NULL"],
    ["reviews", "product_id", "products", "id", "CASCADE"], ["reviews", "customer_id", "customers", "id", "CASCADE"],
    ["production_jobs", "order_id", "orders", "id", "CASCADE"], ["carts", "customer_id", "customers", "id", "SET NULL"],
    ["cart_items", "cart_id", "carts", "id", "CASCADE"], ["cart_items", "product_id", "products", "id", "CASCADE"]
  ];
  for (const [table, from, parent, to, onDelete] of expectedForeignKeys) {
    if (!tables.has(table)) continue;
    const keys = db.prepare(`PRAGMA foreign_key_list("${table}")`).all() as Array<{ table: string; from: string; to: string; on_delete: string }>;
    if (!keys.some((key) => key.from === from && key.table === parent && key.to === to && key.on_delete.toUpperCase() === onDelete)) {
      errors.push(`${table}: expected foreign key ${from} -> ${parent}.${to} ON DELETE ${onDelete} is missing`);
    }
  }
  const expectedUniqueKeys: Array<[string, string]> = [["admins", "email"], ["customers", "email"], ["coupons", "code"], ["carts", "token"]];
  for (const [table, column] of expectedUniqueKeys) {
    if (!tables.has(table)) continue;
    const indexes = db.prepare(`PRAGMA index_list("${table}")`).all() as Array<{ name: string; unique: number }>;
    const hasUnique = indexes.some((index) => index.unique === 1 && (db.prepare(`PRAGMA index_info("${index.name}")`).all() as Array<{ name: string | null }>).map((part) => part.name).join(",") === column);
    if (!hasUnique) errors.push(`${table}: expected unique constraint on ${column} is missing`);
  }
  const fk = db.prepare("PRAGMA foreign_key_check").all() as Array<{ table: string; rowid: number | null; parent: string; fkid: number }>;
  for (const row of fk) errors.push(`${row.table} row ${String(row.rowid)} has orphaned reference to ${row.parent} (fk ${row.fkid})`);
  return errors;
}

function sourceForeignKeyErrors(db: DatabaseSync): string[] {
  const errors: string[] = [];
  const checks: Array<[string, string, string, string]> = [
    ["product_images", "product_id", "products", "id"], ["orders", "customer_id", "customers", "id"],
    ["order_items", "order_id", "orders", "id"], ["order_items", "product_id", "products", "id"],
    ["reviews", "product_id", "products", "id"], ["reviews", "customer_id", "customers", "id"],
    ["production_jobs", "order_id", "orders", "id"], ["carts", "customer_id", "customers", "id"],
    ["cart_items", "cart_id", "carts", "id"], ["cart_items", "product_id", "products", "id"]
  ];
  for (const [table, column, parent, parentColumn] of checks) {
    if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table)) continue;
    const sql = `SELECT child."${table === "orders" ? "id" : "id"}" AS row_id, child."${column}" AS ref_id FROM "${table}" child LEFT JOIN "${parent}" parent ON parent."${parentColumn}" = child."${column}" WHERE child."${column}" IS NOT NULL AND parent."${parentColumn}" IS NULL`;
    for (const row of db.prepare(sql).all() as Array<{ row_id: number; ref_id: number }>) errors.push(`${table} row ${row.row_id} references missing ${parent} ${row.ref_id}`);
  }
  return errors;
}

async function conflictForRow(adapter: DestinationAdapter, spec: TableSpec, data: Row): Promise<string | null> {
  const rawId = data[spec.idColumn === "key" ? "key" : "id"];
  if (typeof rawId !== "string" && typeof rawId !== "number") return "mapped primary key is missing or invalid";
  const id = rawId;
  const byId = await adapter.findById(spec.model, id);
  let matchedNaturalKey = spec.model === "systemConfig";
  for (const uniqueField of spec.uniques) {
    const mappedField = uniqueField.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
    const existing = await adapter.findByUnique(spec.model, mappedField, data[mappedField]);
    const existingId = existing?.id ?? existing?.key;
    if (existing && ident(String(existingId)) !== ident(id)) {
      return `unique ${mappedField}=${String(data[mappedField])} belongs to destination id ${String(existing.id ?? existing.key)}`;
    }
    if (existing) matchedNaturalKey = true;
  }
  if (byId && !sameRecord(byId, data) && !matchedNaturalKey) {
    return `destination id ${ident(id)} exists with different data and no matching natural key; refusing to overwrite an unverified record`;
  }
  return null;
}

export async function migrateSqliteToPostgres(db: DatabaseSync, adapter: DestinationAdapter, migrationTime = new Date()): Promise<MigrationReport> {
  const report: MigrationReport = { startedAt: migrationTime.toISOString(), status: "failed", tables: {}, warnings: [], errors: [] };
  for (const spec of specs) {
    const present = Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(spec.source));
    report.tables[spec.source] = newTableReport(present);
    if (!present) report.warnings.push(`${spec.source}: legacy table is absent; reported as zero source records and no records were skipped.`);
  }
  const schemaErrors = [...inspectSchema(db), ...sourceForeignKeyErrors(db)];
  if (schemaErrors.length) {
    report.errors.push(...schemaErrors);
    report.finishedAt = new Date().toISOString();
    return report;
  }

  const mappedByTable = new Map<string, Array<{ sourceId: string | number; data: Row }>>();
  // Complete source validation and all destination identity checks before any writes.
  for (const spec of specs) {
    const rows = sourceRows(db, spec);
    const tableReport = report.tables[spec.source];
    tableReport.sourceCount = rows.length;
    const mapped: Array<{ sourceId: string | number; data: Row }> = [];
    for (const row of rows) {
      const sourceId = (row[spec.idColumn] ?? "<unknown>") as string | number;
      try {
        const data = spec.map(row, migrationTime);
        // Preserve a previously assigned synthetic timestamp on an unchanged rerun.
        if ("updatedAt" in data && (spec.model === "systemConfig" || spec.model === "user")) {
          const id = data[spec.idColumn === "key" ? "key" : "id"] as string | number;
          const existing = await adapter.findById(spec.model, id);
          if (existing && sameExcept(existing, data, "updatedAt")) data.updatedAt = existing.updatedAt;
        }
        const conflict = await conflictForRow(adapter, spec, data);
        if (conflict) tableReport.conflicting.push({ id: sourceId, reason: conflict });
        else mapped.push({ sourceId, data });
      } catch (error) {
        tableReport.failed.push({ id: sourceId, reason: error instanceof Error ? error.message : String(error) });
      }
    }
    mappedByTable.set(spec.source, mapped);
  }
  if (Object.values(report.tables).some((t) => t.conflicting.length || t.failed.length)) {
    report.errors.push("Preflight found conflicts or invalid source records; no destination records were written.");
    report.finishedAt = new Date().toISOString();
    return report;
  }

  for (const spec of specs) {
    const tableReport = report.tables[spec.source];
    const mapped = mappedByTable.get(spec.source) ?? [];
    for (const { sourceId, data } of mapped) {
      try {
        const rawId = data[spec.idColumn === "key" ? "key" : "id"];
        if (typeof rawId !== "string" && typeof rawId !== "number") throw new Error("mapped primary key is missing or invalid");
        const id = rawId;
        const existing = await adapter.findById(spec.model, id);
        if (!existing) {
          await adapter.create(spec.model, data);
          tableReport.imported.push(sourceId);
        } else if (sameRecord(existing, data)) {
          tableReport.skipped.push(sourceId);
        } else {
          await adapter.update(spec.model, id, data);
          tableReport.updated.push(sourceId);
        }
      } catch (error) {
        tableReport.failed.push({ id: sourceId, reason: error instanceof Error ? error.message : String(error) });
        report.errors.push(`${spec.source} ${ident(sourceId)}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }

  if (report.errors.length === 0) {
    for (const table of sequenceTables) {
      try { await adapter.setSequence(table); }
      catch (error) { report.errors.push(`${table} sequence: ${error instanceof Error ? error.message : String(error)}`); }
    }
  }

  for (const spec of specs) {
    const tableReport = report.tables[spec.source];
    try {
      const count = await adapter.count(spec.model);
      tableReport.destinationCount = count;
      if (count < tableReport.sourceCount) tableReport.validationErrors.push(`destination count ${count} is below source count ${tableReport.sourceCount}`);
      for (const { sourceId, data } of mappedByTable.get(spec.source) ?? []) {
        const id = data[spec.idColumn === "key" ? "key" : "id"] as string | number;
        const actual = await adapter.findById(spec.model, id);
        if (!actual) tableReport.validationErrors.push(`missing destination record for source id ${ident(sourceId)}`);
        else if (!sameRecord(actual, data)) tableReport.validationErrors.push(`destination values differ for source id ${ident(sourceId)}`);
      }
    } catch (error) {
      tableReport.validationErrors.push(error instanceof Error ? error.message : String(error));
    }
    for (const error of tableReport.validationErrors) report.errors.push(`${spec.source}: ${error}`);
  }
  report.status = report.errors.length === 0 ? "completed" : "failed";
  report.finishedAt = new Date().toISOString();
  return report;
}

const delegates: Record<ModelName, keyof PrismaClient> = {
  systemConfig: "systemConfig", user: "user", product: "product", productImage: "productImage", customer: "customer", order: "order", orderItem: "orderItem", review: "review", coupon: "coupon", productionJob: "productionJob", cart: "cart", cartItem: "cartItem", enquiry: "enquiry"
};

function prismaAdapter(prisma: PrismaClient): DestinationAdapter {
  const delegate = (model: ModelName) => prisma[delegates[model]] as unknown as {
    findUnique(args: unknown): Promise<Row | null>;
    create(args: unknown): Promise<unknown>;
    update(args: unknown): Promise<unknown>;
    count(): Promise<number>;
  };
  return {
    findById: (model, id) => delegate(model).findUnique({ where: model === "systemConfig" ? { key: id } : { id } }),
    findByUnique: (model, field, value) => delegate(model).findUnique({ where: { [field]: value } }),
    create: async (model, data) => { await delegate(model).create({ data }); },
    update: async (model, id, data) => { await delegate(model).update({ where: model === "systemConfig" ? { key: id } : { id }, data }); },
    count: (model) => delegate(model).count(),
    setSequence: async (table) => {
      // table names come only from the static allowlist above.
      await prisma.$queryRawUnsafe(`SELECT setval(pg_get_serial_sequence('"${table}"', 'id'), GREATEST(COALESCE(MAX(id), 1), 1), COUNT(*) > 0) FROM "${table}"`);
    }
  };
}

async function main() {
  const sqlitePath = path.resolve(process.argv[2] || "./backups/paati.db.bak");
  if (!fs.existsSync(sqlitePath)) throw new Error(`SQLite backup not found at ${sqlitePath}`);
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL must be set for the PostgreSQL destination.");
  const sqlite = new DatabaseSync(sqlitePath, { readOnly: true });
  const prisma = new PrismaClient();
  try {
    const report = await migrateSqliteToPostgres(sqlite, prismaAdapter(prisma));
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    if (report.status !== "completed") process.exitCode = 1;
  } finally {
    sqlite.close();
    await prisma.$disconnect();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  main().catch((error) => {
    process.stderr.write(`${JSON.stringify({ status: "failed", errors: [error instanceof Error ? error.message : String(error)] }, null, 2)}\n`);
    process.exitCode = 1;
  });
}
