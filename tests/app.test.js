import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createAppServer } from "../src/server.js";

describe("पाटी Storefront & Admin Acceptance Criteria", () => {
  let server;
  let baseUrl;
  let tmpDir;
  let dbPath;

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "paati-test-"));
    dbPath = path.join(tmpDir, "test.db");
    server = createAppServer({ dbPath });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("1 & 2. Fresh database contains no commerce records and dashboard displays zero values", async () => {
    const res = await fetch(`${baseUrl}/api/admin/stats`);
    assert.equal(res.status, 200);
    const stats = await res.json();
    assert.equal(stats.brandName, "पाटी");
    assert.equal(stats.currency, "INR");
    assert.equal(stats.locale, "en-IN");
    assert.equal(stats.revenue, 0);
    assert.equal(stats.orders, 0);
    assert.equal(stats.products, 0);
    assert.equal(stats.customers, 0);
    assert.equal(stats.reviews, 0);
    assert.equal(stats.coupons, 0);
    assert.equal(stats.productionJobs, 0);
    assert.equal(stats.pendingOrders, 0);
  });

  it("3 & 10. Storefront and admin render brand name पाटी and empty catalogue state", async () => {
    const homeRes = await fetch(`${baseUrl}/`);
    const homeHtml = await homeRes.text();
    assert.match(homeHtml, /पाटी \| Handcrafted Nameplates/);

    const adminRes = await fetch(`${baseUrl}/admin`);
    const adminHtml = await adminRes.text();
    assert.match(adminHtml, /पाटी/);

    const catRes = await fetch(`${baseUrl}/api/storefront/products`);
    const { products } = await catRes.json();
    assert.deepEqual(products, []);
  });

  it("4, 5, 6, 7. Admin can create, reopen, edit without changing ID, and replace/reorder images", async () => {
    const createRes = await fetch(`${baseUrl}/api/admin/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Teakwood Engraved Nameplate",
        productType: "Wooden Nameplate",
        sellingPrice: 2499,
        discountPercentage: 10,
        images: [
          { url: "https://example.com/img1.jpg", altText: "Front" },
          { url: "https://example.com/img2.jpg", altText: "Side" }
        ],
        status: "published"
      })
    });
    assert.equal(createRes.status, 201);
    const { product: created } = await createRes.json();
    assert.ok(created.id > 0);
    assert.equal(created.images.length, 2);

    // Reorder and replace images, update price & name
    const editRes = await fetch(`${baseUrl}/api/admin/products/${created.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Teakwood Engraved Nameplate (Updated)",
        productType: "Wooden Nameplate",
        sellingPrice: 2799,
        discountPercentage: 15,
        images: [
          { url: "https://example.com/img2.jpg", altText: "Side" },
          { url: "https://example.com/img3-replaced.jpg", altText: "New" }
        ]
      })
    });
    assert.equal(editRes.status, 200);
    const { product: updated } = await editRes.json();
    assert.equal(updated.id, created.id);
    assert.equal(updated.name, "Teakwood Engraved Nameplate (Updated)");
    assert.equal(updated.sellingPrice, 2799);
    assert.equal(updated.images[0].url, "https://example.com/img2.jpg");
    assert.equal(updated.images[1].url, "https://example.com/img3-replaced.jpg");
  });

  it("8 & 9. Archiving removes product from public catalogue while historical order snapshots remain intact", async () => {
    const listRes = await fetch(`${baseUrl}/api/admin/products`);
    const { products } = await listRes.json();
    const target = products[0];

    // Insert a historical order snapshot directly in DB
    const cust = server.db.prepare("INSERT INTO customers (name, email) VALUES (?, ?)").run("Aarav", "aarav@example.com");
    const ord = server.db.prepare("INSERT INTO orders (customer_id, status, total_amount) VALUES (?, ?, ?)").run(
      cust.lastInsertRowid,
      "delivered",
      2379
    );
    server.db.prepare(
      "INSERT INTO order_items (order_id, product_id, product_name_snapshot, unit_price_snapshot, discount_snapshot, quantity) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(ord.lastInsertRowid, target.id, target.name, target.sellingPrice, target.discountPercentage, 1);

    // Attempt delete -> should archive because of historical order
    const delRes = await fetch(`${baseUrl}/api/admin/products/${target.id}`, { method: "DELETE" });
    assert.equal(delRes.status, 200);
    const delBody = await delRes.json();
    assert.equal(delBody.action, "archived");

    // Public catalogue should now be empty
    const pubRes = await fetch(`${baseUrl}/api/storefront/products`);
    const pubBody = await pubRes.json();
    assert.deepEqual(pubBody.products, []);

    // Historical order snapshot remains intact
    const snapshot = server.db.prepare("SELECT * FROM order_items WHERE order_id = ?").get(ord.lastInsertRowid);
    assert.equal(snapshot.product_name_snapshot, target.name);
    assert.equal(snapshot.unit_price_snapshot, target.sellingPrice);
  });

  it("Phase 2: All storefront pages render पाटी with security headers", async () => {
    for (const route of ["/", "/shop", "/product/1", "/cart", "/about", "/contact"]) {
      const res = await fetch(`${baseUrl}${route}`);
      assert.equal(res.status, 200, `Expected 200 for ${route}`);
      assert.equal(res.headers.get("x-content-type-options"), "nosniff");
      assert.equal(res.headers.get("x-frame-options"), "DENY");
      const html = await res.text();
      assert.match(html, /पाटी/);
    }
  });

  it("Phase 2: Shop search, category/material filters, sorting, and published-only visibility", async () => {
    const p1 = await (await fetch(`${baseUrl}/api/admin/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Classic Teak Nameplate",
        productType: "Wooden Nameplate",
        sellingPrice: 3000,
        discountPercentage: 10,
        category: "Residential",
        material: "Teakwood",
        variants: ["12x6 in", "16x8 in"],
        customisationOptions: ["Font Style"],
        images: [{ url: "https://example.com/teak.jpg" }],
        status: "published"
      })
    })).json();

    const p2 = await (await fetch(`${baseUrl}/api/admin/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Brushed Brass Crest",
        productType: "Metal Nameplate",
        sellingPrice: 4500,
        discountPercentage: 20,
        category: "Villa",
        material: "Brass",
        images: [{ url: "https://example.com/brass.jpg" }],
        status: "published"
      })
    })).json();

    const draftRes = await (await fetch(`${baseUrl}/api/admin/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Secret Draft Plate",
        productType: "Stone Nameplate",
        sellingPrice: 1200,
        discountPercentage: 0,
        images: [{ url: "https://example.com/draft.jpg" }],
        status: "draft"
      })
    })).json();

    // Draft is never visible publicly
    const draftPublic = await fetch(`${baseUrl}/api/storefront/products/${draftRes.product.id}`);
    assert.equal(draftPublic.status, 404);

    // Search
    const searchRes = await (await fetch(`${baseUrl}/api/storefront/products?search=Brass`)).json();
    assert.equal(searchRes.products.length, 1);
    assert.equal(searchRes.products[0].id, p2.product.id);

    // Material filter
    const matRes = await (await fetch(`${baseUrl}/api/storefront/products?material=Teakwood`)).json();
    assert.equal(matRes.products.length, 1);
    assert.equal(matRes.products[0].id, p1.product.id);

    // Facets
    const facets = await (await fetch(`${baseUrl}/api/storefront/categories`)).json();
    assert.ok(facets.categories.includes("Residential"));
    assert.ok(facets.materials.includes("Brass"));

    // Sort price_asc: p1 final = 2700, p2 final = 3600
    const ascRes = await (await fetch(`${baseUrl}/api/storefront/products?sort=price_asc`)).json();
    assert.equal(ascRes.products[0].id, p1.product.id);
    assert.equal(ascRes.products[1].id, p2.product.id);

    // Sort discount desc: p2 = 20%, p1 = 10%
    const discRes = await (await fetch(`${baseUrl}/api/storefront/products?sort=discount`)).json();
    assert.equal(discRes.products[0].id, p2.product.id);
  });

  it("Phase 2: Cart retains variants & customisation and enforces server-side pricing", async () => {
    const pub = await (await fetch(`${baseUrl}/api/storefront/products?material=Teakwood`)).json();
    const product = pub.products[0];

    // Send a fake client price — server MUST ignore it!
    const addRes = await fetch(`${baseUrl}/api/cart/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: product.id,
        quantity: 2,
        selectedVariant: "16x8 in",
        customisation: { "Font Style": "Classic Devanagari", "Engraving Note": "पाटी घर" },
        unitPrice: 1,
        total: 2
      })
    });
    assert.equal(addRes.status, 201);
    const cookie = addRes.headers.get("set-cookie").split(";")[0];
    const { cart } = await addRes.json();

    assert.equal(cart.itemCount, 2);
    assert.equal(cart.items[0].selectedVariant, "16x8 in");
    assert.equal(cart.items[0].customisation["Font Style"], "Classic Devanagari");
    assert.equal(cart.items[0].customisation["Engraving Note"], "पाटी घर");
    // Trusted pricing: 3000 * 0.9 = 2700 each, 2 * 2700 = 5400
    assert.equal(cart.items[0].unitPrice, 2700);
    assert.equal(cart.total, 5400);
    assert.equal(cart.discountTotal, 600);

    // Update quantity
    const itemId = cart.items[0].id;
    const patchRes = await fetch(`${baseUrl}/api/cart/items/${itemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ quantity: 1 })
    });
    assert.equal(patchRes.status, 200);
    const patched = await patchRes.json();
    assert.equal(patched.cart.total, 2700);

    // Isolation check: another visitor without cookie sees empty cart
    const otherCart = await (await fetch(`${baseUrl}/api/cart`)).json();
    assert.equal(otherCart.cart.itemCount, 0);

    // Remove item
    const delRes = await fetch(`${baseUrl}/api/cart/items/${itemId}`, {
      method: "DELETE",
      headers: { Cookie: cookie }
    });
    assert.equal(delRes.status, 200);
    const afterDel = await delRes.json();
    assert.equal(afterDel.cart.itemCount, 0);
  });

  it("Phase 2: Contact enquiry validates input and persists safely", async () => {
    const badRes = await fetch(`${baseUrl}/api/enquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "A", email: "not-an-email", message: "short" })
    });
    assert.equal(badRes.status, 400);

    const okRes = await fetch(`${baseUrl}/api/enquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Meera Kulkarni",
        email: "meera@example.com",
        subject: "Custom teakwood nameplate",
        message: "I would like a 14x7 inch teakwood nameplate with Devanagari lettering."
      })
    });
    assert.equal(okRes.status, 201);
    const data = await okRes.json();
    assert.ok(data.enquiry.id > 0);
    assert.match(data.message, /पाटी/);
  });
});
