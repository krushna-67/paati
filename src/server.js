import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import {
  BRAND_NAME,
  WEBSITE_TITLE,
  CURRENCY,
  LOCALE,
  DEFAULT_PORT,
  DEFAULT_DB_PATH
} from "./config.js";
import {
  openDatabase,
  getDashboardStats,
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  setProductStatus,
  duplicateProduct,
  deleteOrArchiveProduct,
  queryPublishedProducts,
  getPublishedProductById,
  getStorefrontFacets,
  getCartSummary,
  addCartItem,
  updateCartItemQuantity,
  removeCartItem,
  createEnquiry
} from "./db.js";
import {
  validateShopQuery,
  validateAddCartItem,
  validateUpdateCartItem,
  validateEnquiry
} from "./validate.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, "../public");
const CART_COOKIE_NAME = "paati_cart";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp"
};

function setSecurityHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
}

function sendJson(res, statusCode, payload) {
  setSecurityHeaders(res);
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store"
  });
  res.end(body);
}

function parseCookies(req) {
  const header = req.headers.cookie;
  const cookies = {};
  if (!header) return cookies;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    cookies[key] = decodeURIComponent(val);
  }
  return cookies;
}

function getCartToken(req) {
  const cookies = parseCookies(req);
  const token = cookies[CART_COOKIE_NAME];
  if (token && /^[a-f0-9]{32,64}$/.test(token)) {
    return token;
  }
  return null;
}

function ensureCartToken(req, res) {
  const existing = getCartToken(req);
  if (existing) return existing;
  const token = crypto.randomBytes(24).toString("hex");
  res.setHeader(
    "Set-Cookie",
    `${CART_COOKIE_NAME}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${60 * 60 * 24 * 30}`
  );
  return token;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let bytes = 0;
    const MAX_BYTES = 1024 * 1024; // 1 MB limit
    req.on("data", (chunk) => {
      bytes += chunk.length;
      if (bytes > MAX_BYTES) {
        reject(Object.assign(new Error("Request payload too large."), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON body."));
      }
    });
    req.on("error", reject);
  });
}

function serveStaticFile(res, filePath) {
  if (!fs.existsSync(filePath)) {
    setSecurityHeaders(res);
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
    return;
  }
  setSecurityHeaders(res);
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const content = fs.readFileSync(filePath);
  res.writeHead(200, { "Content-Type": contentType });
  res.end(content);
}

export function createAppServer({ dbPath = DEFAULT_DB_PATH } = {}) {
  const db = openDatabase(dbPath);

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    const pathname = url.pathname;
    const method = req.method || "GET";

    try {
      // --- Config ---
      if (pathname === "/api/config" && method === "GET") {
        return sendJson(res, 200, {
          brandName: BRAND_NAME,
          websiteTitle: WEBSITE_TITLE,
          currency: CURRENCY,
          locale: LOCALE
        });
      }

      // --- Storefront APIs (Published products ONLY) ---
      if (pathname === "/api/storefront/products" && method === "GET") {
        const query = validateShopQuery(url.searchParams);
        const products = queryPublishedProducts(db, query);
        return sendJson(res, 200, { products, query });
      }

      const storeProductMatch = pathname.match(/^\/api\/storefront\/products\/(\d+)$/);
      if (storeProductMatch && method === "GET") {
        const id = Number(storeProductMatch[1]);
        const product = getPublishedProductById(db, id);
        if (!product) return sendJson(res, 404, { error: "Product not found." });
        return sendJson(res, 200, { product });
      }

      if (pathname === "/api/storefront/categories" && method === "GET") {
        return sendJson(res, 200, getStorefrontFacets(db));
      }

      // --- Cart APIs (Trusted server-side pricing) ---
      if (pathname === "/api/cart" && method === "GET") {
        const token = getCartToken(req);
        return sendJson(res, 200, { cart: getCartSummary(db, token) });
      }

      if (pathname === "/api/cart/items" && method === "POST") {
        const token = ensureCartToken(req, res);
        const body = await readJsonBody(req);
        const validated = validateAddCartItem(body);
        const cart = addCartItem(db, token, validated);
        return sendJson(res, 201, { cart });
      }

      const cartItemMatch = pathname.match(/^\/api\/cart\/items\/(\d+)$/);
      if (cartItemMatch && method === "PATCH") {
        const token = getCartToken(req);
        if (!token) return sendJson(res, 404, { error: "Cart item not found." });
        const itemId = Number(cartItemMatch[1]);
        const body = await readJsonBody(req);
        const { quantity } = validateUpdateCartItem(body);
        const cart = updateCartItemQuantity(db, token, itemId, quantity);
        if (!cart) return sendJson(res, 404, { error: "Cart item not found." });
        return sendJson(res, 200, { cart });
      }

      if (cartItemMatch && method === "DELETE") {
        const token = getCartToken(req);
        if (!token) return sendJson(res, 404, { error: "Cart item not found." });
        const itemId = Number(cartItemMatch[1]);
        const cart = removeCartItem(db, token, itemId);
        if (!cart) return sendJson(res, 404, { error: "Cart item not found." });
        return sendJson(res, 200, { cart });
      }

      // --- Contact Enquiries API ---
      if (pathname === "/api/enquiries" && method === "POST") {
        const body = await readJsonBody(req);
        const validated = validateEnquiry(body);
        const enquiry = createEnquiry(db, validated);
        return sendJson(res, 201, {
          enquiry: { id: enquiry.id, createdAt: enquiry.created_at },
          message: "Thank you for reaching out to पाटी. We have received your enquiry."
        });
      }

      // --- Admin APIs ---
      if (pathname === "/api/admin/stats" && method === "GET") {
        return sendJson(res, 200, getDashboardStats(db));
      }

      if (pathname === "/api/admin/products" && method === "GET") {
        const products = listProducts(db, { includeArchived: true });
        return sendJson(res, 200, { products });
      }

      if (pathname === "/api/admin/products" && method === "POST") {
        const body = await readJsonBody(req);
        const created = createProduct(db, body);
        return sendJson(res, 201, { product: created });
      }

      const productMatch = pathname.match(/^\/api\/admin\/products\/(\d+)(?:\/(publish|unpublish|archive|duplicate))?$/);
      if (productMatch) {
        const id = Number(productMatch[1]);
        const action = productMatch[2];

        if (!action && method === "GET") {
          const product = getProductById(db, id);
          if (!product) return sendJson(res, 404, { error: "Product not found." });
          return sendJson(res, 200, { product });
        }

        if (!action && method === "PUT") {
          const body = await readJsonBody(req);
          const updated = updateProduct(db, id, body);
          if (!updated) return sendJson(res, 404, { error: "Product not found." });
          return sendJson(res, 200, { product: updated });
        }

        if (!action && method === "DELETE") {
          const result = deleteOrArchiveProduct(db, id);
          if (!result) return sendJson(res, 404, { error: "Product not found." });
          return sendJson(res, 200, result);
        }

        if (action === "publish" && method === "POST") {
          const product = setProductStatus(db, id, "published");
          if (!product) return sendJson(res, 404, { error: "Product not found." });
          return sendJson(res, 200, { product });
        }

        if (action === "unpublish" && method === "POST") {
          const product = setProductStatus(db, id, "draft");
          if (!product) return sendJson(res, 404, { error: "Product not found." });
          return sendJson(res, 200, { product });
        }

        if (action === "archive" && method === "POST") {
          const product = setProductStatus(db, id, "archived");
          if (!product) return sendJson(res, 404, { error: "Product not found." });
          return sendJson(res, 200, { product });
        }

        if (action === "duplicate" && method === "POST") {
          const product = duplicateProduct(db, id);
          if (!product) return sendJson(res, 404, { error: "Product not found." });
          return sendJson(res, 201, { product });
        }
      }

      if (pathname === "/api/admin/orders" && method === "GET") {
        const orders = db.prepare("SELECT * FROM orders ORDER BY id DESC").all();
        return sendJson(res, 200, { orders });
      }

      if (pathname === "/api/admin/reviews" && method === "GET") {
        const reviews = db.prepare("SELECT * FROM reviews ORDER BY id DESC").all();
        return sendJson(res, 200, { reviews });
      }

      if (pathname === "/api/admin/coupons" && method === "GET") {
        const coupons = db.prepare("SELECT * FROM coupons ORDER BY id DESC").all();
        return sendJson(res, 200, { coupons });
      }

      // --- Page routes ---
      if (pathname === "/" || pathname === "/index.html") {
        return serveStaticFile(res, path.join(PUBLIC_DIR, "index.html"));
      }
      if (pathname === "/shop" || pathname === "/shop.html") {
        return serveStaticFile(res, path.join(PUBLIC_DIR, "shop.html"));
      }
      if (pathname === "/product" || pathname === "/product.html" || /^\/product\/\d+$/.test(pathname)) {
        return serveStaticFile(res, path.join(PUBLIC_DIR, "product.html"));
      }
      if (pathname === "/cart" || pathname === "/cart.html") {
        return serveStaticFile(res, path.join(PUBLIC_DIR, "cart.html"));
      }
      if (pathname === "/about" || pathname === "/about.html") {
        return serveStaticFile(res, path.join(PUBLIC_DIR, "about.html"));
      }
      if (pathname === "/contact" || pathname === "/contact.html") {
        return serveStaticFile(res, path.join(PUBLIC_DIR, "contact.html"));
      }
      if (pathname === "/admin" || pathname === "/admin.html") {
        return serveStaticFile(res, path.join(PUBLIC_DIR, "admin.html"));
      }

      const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, "");
      const candidate = path.join(PUBLIC_DIR, safePath);
      if (candidate.startsWith(PUBLIC_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return serveStaticFile(res, candidate);
      }

      return sendJson(res, 404, { error: "Not found." });
    } catch (err) {
      return sendJson(res, err.statusCode || 400, { error: err.message || "Bad request." });
    }
  });

  server.db = db;
  return server;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const server = createAppServer();
  server.listen(DEFAULT_PORT, () => {
    console.log(`${WEBSITE_TITLE} running at http://localhost:${DEFAULT_PORT}`);
  });
}
