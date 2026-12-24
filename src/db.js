import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { BRAND_NAME, CURRENCY, LOCALE, DEFAULT_DB_PATH } from "./config.js";

export function openDatabase(dbPath = DEFAULT_DB_PATH) {
  const dir = path.dirname(dbPath);
  if (dir && dir !== "." && !fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys = ON;");
  initSchema(db);
  return db;
}

export function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS system_config (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      product_type TEXT NOT NULL,
      selling_price REAL NOT NULL CHECK (selling_price >= 0),
      discount_percentage REAL NOT NULL DEFAULT 0 CHECK (discount_percentage >= 0 AND discount_percentage <= 100),
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT '',
      material TEXT NOT NULL DEFAULT '',
      size TEXT NOT NULL DEFAULT '',
      finish TEXT NOT NULL DEFAULT '',
      production_lead_time TEXT NOT NULL DEFAULT '',
      customisation_options TEXT NOT NULL DEFAULT '[]',
      variants TEXT NOT NULL DEFAULT '[]',
      seo_title TEXT NOT NULL DEFAULT '',
      seo_description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS product_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      url TEXT NOT NULL,
      alt_text TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_production', 'shipped', 'delivered', 'cancelled')),
      total_amount REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
      product_name_snapshot TEXT NOT NULL,
      unit_price_snapshot REAL NOT NULL,
      discount_snapshot REAL NOT NULL DEFAULT 0,
      quantity INTEGER NOT NULL DEFAULT 1,
      customisation_snapshot TEXT NOT NULL DEFAULT '{}'
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      comment TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      discount_percentage REAL NOT NULL CHECK (discount_percentage > 0 AND discount_percentage <= 100),
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS production_jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'in_progress', 'completed')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS carts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token TEXT NOT NULL UNIQUE,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cart_id INTEGER NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      quantity INTEGER NOT NULL CHECK (quantity >= 1 AND quantity <= 20),
      selected_variant TEXT NOT NULL DEFAULT '',
      customisation TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS enquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

export function getDashboardStats(db) {
  const revenueRow = db.prepare(
    "SELECT COALESCE(SUM(total_amount), 0) AS revenue FROM orders WHERE status != 'cancelled'"
  ).get();
  const ordersRow = db.prepare("SELECT COUNT(*) AS count FROM orders").get();
  const pendingOrdersRow = db.prepare("SELECT COUNT(*) AS count FROM orders WHERE status = 'pending'").get();
  const productsRow = db.prepare("SELECT COUNT(*) AS count FROM products WHERE status != 'archived'").get();
  const customersRow = db.prepare("SELECT COUNT(*) AS count FROM customers").get();
  const reviewsRow = db.prepare("SELECT COUNT(*) AS count FROM reviews").get();
  const couponsRow = db.prepare("SELECT COUNT(*) AS count FROM coupons").get();
  const jobsRow = db.prepare("SELECT COUNT(*) AS count FROM production_jobs").get();

  return {
    brandName: BRAND_NAME,
    currency: CURRENCY,
    locale: LOCALE,
    revenue: Number(revenueRow.revenue || 0),
    orders: Number(ordersRow.count || 0),
    pendingOrders: Number(pendingOrdersRow.count || 0),
    products: Number(productsRow.count || 0),
    customers: Number(customersRow.count || 0),
    reviews: Number(reviewsRow.count || 0),
    coupons: Number(couponsRow.count || 0),
    productionJobs: Number(jobsRow.count || 0)
  };
}

function hydrateProduct(db, row) {
  if (!row) return null;
  const images = db.prepare(
    "SELECT id, product_id, url, alt_text, sort_order FROM product_images WHERE product_id = ? ORDER BY sort_order ASC, id ASC"
  ).all(row.id);

  let customisationOptions = [];
  let variants = [];
  try {
    customisationOptions = JSON.parse(row.customisation_options || "[]");
  } catch {
    customisationOptions = [];
  }
  try {
    variants = JSON.parse(row.variants || "[]");
  } catch {
    variants = [];
  }

  return {
    id: row.id,
    name: row.name,
    productType: row.product_type,
    sellingPrice: row.selling_price,
    discountPercentage: row.discount_percentage,
    description: row.description,
    category: row.category,
    material: row.material,
    size: row.size,
    finish: row.finish,
    productionLeadTime: row.production_lead_time,
    customisationOptions,
    variants,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    status: row.status,
    images,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function listProducts(db, { includeArchived = true, publishedOnly = false } = {}) {
  let sql = "SELECT * FROM products";
  if (publishedOnly) {
    sql += " WHERE status = 'published'";
  } else if (!includeArchived) {
    sql += " WHERE status != 'archived'";
  }
  sql += " ORDER BY id DESC";
  const rows = db.prepare(sql).all();
  return rows.map((r) => hydrateProduct(db, r));
}

export function getProductById(db, id) {
  const row = db.prepare("SELECT * FROM products WHERE id = ?").get(id);
  return hydrateProduct(db, row);
}

function syncProductImages(db, productId, images = []) {
  db.prepare("DELETE FROM product_images WHERE product_id = ?").run(productId);
  const insertImg = db.prepare(
    "INSERT INTO product_images (product_id, url, alt_text, sort_order) VALUES (?, ?, ?, ?)"
  );
  images.forEach((img, idx) => {
    if (img && typeof img.url === "string" && img.url.trim()) {
      insertImg.run(productId, img.url.trim(), (img.altText || img.alt_text || "").trim(), idx);
    }
  });
}

export function createProduct(db, data) {
  const images = Array.isArray(data.images) ? data.images : [];
  if (!data.name || !data.name.trim()) {
    throw new Error("Product name is required.");
  }
  if (!data.productType || !data.productType.trim()) {
    throw new Error("Product type is required.");
  }
  if (images.length === 0) {
    throw new Error("At least one product photo is required.");
  }
  const sellingPrice = Number(data.sellingPrice);
  if (!Number.isFinite(sellingPrice) || sellingPrice < 0) {
    throw new Error("Valid selling price is required.");
  }
  const discountPercentage = Number(data.discountPercentage ?? 0);
  if (!Number.isFinite(discountPercentage) || discountPercentage < 0 || discountPercentage > 100) {
    throw new Error("Discount percentage must be between 0 and 100.");
  }

  const status = ["draft", "published", "archived"].includes(data.status) ? data.status : "draft";
  const result = db.prepare(`
    INSERT INTO products (
      name, product_type, selling_price, discount_percentage,
      description, category, material, size, finish, production_lead_time,
      customisation_options, variants, seo_title, seo_description, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.name.trim(),
    data.productType.trim(),
    sellingPrice,
    discountPercentage,
    (data.description || "").trim(),
    (data.category || "").trim(),
    (data.material || "").trim(),
    (data.size || "").trim(),
    (data.finish || "").trim(),
    (data.productionLeadTime || "").trim(),
    JSON.stringify(Array.isArray(data.customisationOptions) ? data.customisationOptions : []),
    JSON.stringify(Array.isArray(data.variants) ? data.variants : []),
    (data.seoTitle || "").trim(),
    (data.seoDescription || "").trim(),
    status
  );

  const productId = Number(result.lastInsertRowid);
  syncProductImages(db, productId, images);
  return getProductById(db, productId);
}

export function updateProduct(db, id, data) {
  const existing = getProductById(db, id);
  if (!existing) return null;

  const images = Array.isArray(data.images) ? data.images : existing.images;
  if (!data.name || !data.name.trim()) {
    throw new Error("Product name is required.");
  }
  if (!data.productType || !data.productType.trim()) {
    throw new Error("Product type is required.");
  }
  if (images.length === 0) {
    throw new Error("At least one product photo is required.");
  }
  const sellingPrice = Number(data.sellingPrice);
  if (!Number.isFinite(sellingPrice) || sellingPrice < 0) {
    throw new Error("Valid selling price is required.");
  }
  const discountPercentage = Number(data.discountPercentage ?? 0);
  if (!Number.isFinite(discountPercentage) || discountPercentage < 0 || discountPercentage > 100) {
    throw new Error("Discount percentage must be between 0 and 100.");
  }

  const status = ["draft", "published", "archived"].includes(data.status) ? data.status : existing.status;

  db.prepare(`
    UPDATE products SET
      name = ?,
      product_type = ?,
      selling_price = ?,
      discount_percentage = ?,
      description = ?,
      category = ?,
      material = ?,
      size = ?,
      finish = ?,
      production_lead_time = ?,
      customisation_options = ?,
      variants = ?,
      seo_title = ?,
      seo_description = ?,
      status = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `).run(
    data.name.trim(),
    data.productType.trim(),
    sellingPrice,
    discountPercentage,
    (data.description ?? existing.description).trim(),
    (data.category ?? existing.category).trim(),
    (data.material ?? existing.material).trim(),
    (data.size ?? existing.size).trim(),
    (data.finish ?? existing.finish).trim(),
    (data.productionLeadTime ?? existing.productionLeadTime).trim(),
    JSON.stringify(Array.isArray(data.customisationOptions) ? data.customisationOptions : existing.customisationOptions),
    JSON.stringify(Array.isArray(data.variants) ? data.variants : existing.variants),
    (data.seoTitle ?? existing.seoTitle).trim(),
    (data.seoDescription ?? existing.seoDescription).trim(),
    status,
    id
  );

  syncProductImages(db, id, images);
  return getProductById(db, id);
}

export function setProductStatus(db, id, status) {
  if (!["draft", "published", "archived"].includes(status)) {
    throw new Error("Invalid product status.");
  }
  const info = db.prepare("UPDATE products SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
  if (info.changes === 0) return null;
  return getProductById(db, id);
}

export function duplicateProduct(db, id) {
  const existing = getProductById(db, id);
  if (!existing) return null;
  return createProduct(db, {
    ...existing,
    name: `${existing.name} (Copy)`,
    status: "draft"
  });
}

export function deleteOrArchiveProduct(db, id) {
  const existing = getProductById(db, id);
  if (!existing) return null;
  const orderRef = db.prepare("SELECT COUNT(*) AS count FROM order_items WHERE product_id = ?").get(id);
  if (Number(orderRef.count) > 0) {
    const archived = setProductStatus(db, id, "archived");
    return { action: "archived", product: archived };
  }
  db.prepare("DELETE FROM products WHERE id = ?").run(id);
  return { action: "deleted", id };
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

// --- Phase 2: Storefront Queries, Cart & Enquiries ---

function computeDiscountedPrice(sellingPrice, discountPercentage) {
  const disc = Math.max(0, Math.min(100, Number(discountPercentage) || 0));
  return Math.round(sellingPrice * (1 - disc / 100));
}

export function queryPublishedProducts(db, { search = "", category = "", material = "", sort = "newest" } = {}) {
  const where = ["status = 'published'"];
  const params = [];

  if (search) {
    where.push("(name LIKE ? OR description LIKE ? OR product_type LIKE ? OR material LIKE ? OR category LIKE ?)");
    const like = `%${search}%`;
    params.push(like, like, like, like, like);
  }
  if (category) {
    where.push("LOWER(category) = LOWER(?)");
    params.push(category);
  }
  if (material) {
    where.push("LOWER(material) = LOWER(?)");
    params.push(material);
  }

  let orderBy = "id DESC";
  if (sort === "price_asc") {
    orderBy = "(selling_price * (1 - discount_percentage / 100.0)) ASC, id DESC";
  } else if (sort === "price_desc") {
    orderBy = "(selling_price * (1 - discount_percentage / 100.0)) DESC, id DESC";
  } else if (sort === "discount") {
    orderBy = "discount_percentage DESC, id DESC";
  }

  const sql = `SELECT * FROM products WHERE ${where.join(" AND ")} ORDER BY ${orderBy}`;
  const rows = db.prepare(sql).all(...params);
  return rows.map((r) => hydrateProduct(db, r));
}

export function getPublishedProductById(db, id) {
  const row = db.prepare("SELECT * FROM products WHERE id = ? AND status = 'published'").get(id);
  return hydrateProduct(db, row);
}

export function getStorefrontFacets(db) {
  const categories = db
    .prepare("SELECT DISTINCT category FROM products WHERE status = 'published' AND TRIM(category) != '' ORDER BY category ASC")
    .all()
    .map((r) => r.category);
  const materials = db
    .prepare("SELECT DISTINCT material FROM products WHERE status = 'published' AND TRIM(material) != '' ORDER BY material ASC")
    .all()
    .map((r) => r.material);
  return { categories, materials };
}

export function getOrCreateCart(db, token) {
  let cart = db.prepare("SELECT * FROM carts WHERE token = ?").get(token);
  if (!cart) {
    const info = db.prepare("INSERT INTO carts (token) VALUES (?)").run(token);
    cart = db.prepare("SELECT * FROM carts WHERE id = ?").get(info.lastInsertRowid);
  }
  return cart;
}

export function getCartSummary(db, token) {
  if (!token) {
    return {
      items: [],
      itemCount: 0,
      subtotalMrp: 0,
      discountTotal: 0,
      total: 0,
      currency: CURRENCY
    };
  }
  const cart = db.prepare("SELECT * FROM carts WHERE token = ?").get(token);
  if (!cart) {
    return {
      items: [],
      itemCount: 0,
      subtotalMrp: 0,
      discountTotal: 0,
      total: 0,
      currency: CURRENCY
    };
  }

  const rows = db.prepare(`
    SELECT ci.id, ci.product_id, ci.quantity, ci.selected_variant, ci.customisation,
           p.name, p.product_type, p.selling_price, p.discount_percentage, p.material,
           p.size, p.finish, p.production_lead_time, p.status
    FROM cart_items ci
    JOIN products p ON p.id = ci.product_id
    WHERE ci.cart_id = ?
    ORDER BY ci.id ASC
  `).all(cart.id);

  let subtotalMrp = 0;
  let total = 0;
  let itemCount = 0;

  const items = rows.map((row) => {
    const unitMrp = Number(row.selling_price);
    const unitDiscountPct = Number(row.discount_percentage) || 0;
    const unitFinal = computeDiscountedPrice(unitMrp, unitDiscountPct);
    const qty = Number(row.quantity);
    const lineMrp = unitMrp * qty;
    const lineTotal = unitFinal * qty;

    const available = row.status === "published";
    if (available) {
      subtotalMrp += lineMrp;
      total += lineTotal;
      itemCount += qty;
    }

    const firstImg = db.prepare(
      "SELECT url, alt_text FROM product_images WHERE product_id = ? ORDER BY sort_order ASC, id ASC LIMIT 1"
    ).get(row.product_id);

    let customisation = {};
    try {
      customisation = JSON.parse(row.customisation || "{}");
    } catch {
      customisation = {};
    }

    return {
      id: row.id,
      productId: row.product_id,
      name: row.name,
      productType: row.product_type,
      material: row.material,
      size: row.size,
      finish: row.finish,
      productionLeadTime: row.production_lead_time,
      available,
      imageUrl: firstImg?.url || "",
      selectedVariant: row.selected_variant,
      customisation,
      quantity: qty,
      unitMrp,
      discountPercentage: unitDiscountPct,
      unitPrice: unitFinal,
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

export function addCartItem(db, token, { productId, quantity, selectedVariant = "", customisation = {} }) {
  const product = getPublishedProductById(db, productId);
  if (!product) {
    const err = new Error("This product is not available for purchase.");
    err.statusCode = 404;
    throw err;
  }

  const cart = getOrCreateCart(db, token);
  const customJson = JSON.stringify(customisation || {});

  const existing = db.prepare(`
    SELECT id, quantity FROM cart_items
    WHERE cart_id = ? AND product_id = ? AND selected_variant = ? AND customisation = ?
  `).get(cart.id, productId, selectedVariant, customJson);

  if (existing) {
    const newQty = Math.min(20, Number(existing.quantity) + quantity);
    db.prepare("UPDATE cart_items SET quantity = ?, updated_at = datetime('now') WHERE id = ?").run(newQty, existing.id);
  } else {
    db.prepare(`
      INSERT INTO cart_items (cart_id, product_id, quantity, selected_variant, customisation)
      VALUES (?, ?, ?, ?, ?)
    `).run(cart.id, productId, quantity, selectedVariant, customJson);
  }

  db.prepare("UPDATE carts SET updated_at = datetime('now') WHERE id = ?").run(cart.id);
  return getCartSummary(db, token);
}

export function updateCartItemQuantity(db, token, itemId, quantity) {
  const cart = db.prepare("SELECT * FROM carts WHERE token = ?").get(token);
  if (!cart) return null;

  const existing = db.prepare("SELECT id FROM cart_items WHERE id = ? AND cart_id = ?").get(itemId, cart.id);
  if (!existing) return null;

  if (quantity === 0) {
    db.prepare("DELETE FROM cart_items WHERE id = ? AND cart_id = ?").run(itemId, cart.id);
  } else {
    db.prepare("UPDATE cart_items SET quantity = ?, updated_at = datetime('now') WHERE id = ? AND cart_id = ?").run(
      quantity,
      itemId,
      cart.id
    );
  }

  db.prepare("UPDATE carts SET updated_at = datetime('now') WHERE id = ?").run(cart.id);
  return getCartSummary(db, token);
}

export function removeCartItem(db, token, itemId) {
  const cart = db.prepare("SELECT * FROM carts WHERE token = ?").get(token);
  if (!cart) return null;

  const info = db.prepare("DELETE FROM cart_items WHERE id = ? AND cart_id = ?").run(itemId, cart.id);
  if (info.changes === 0) return null;

  db.prepare("UPDATE carts SET updated_at = datetime('now') WHERE id = ?").run(cart.id);
  return getCartSummary(db, token);
}

export function createEnquiry(db, { name, email, phone = "", subject = "", message }) {
  const info = db.prepare(`
    INSERT INTO enquiries (name, email, phone, subject, message)
    VALUES (?, ?, ?, ?, ?)
  `).run(name, email, phone, subject, message);
  return db.prepare("SELECT id, name, email, phone, subject, message, created_at FROM enquiries WHERE id = ?").get(
    info.lastInsertRowid
  );
}
