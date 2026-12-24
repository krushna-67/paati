import { mountSharedChrome, renderProductCard } from "./storefront.js";

mountSharedChrome("home");

async function loadFeatured() {
  const root = document.getElementById("catalogue-root");
  try {
    const res = await fetch("/api/storefront/products?sort=newest");
    if (!res.ok) throw new Error("Could not load catalogue.");
    const { products } = await res.json();

    if (!products || products.length === 0) {
      root.innerHTML = `
        <div class="empty-state">
          <h3>No products yet. Add your first handcrafted nameplate.</h3>
          <p>The पाटी studio is preparing its inaugural collection. Once pieces are published, they will appear here automatically.</p>
          <a class="btn btn-primary" href="/contact">Request a Custom Enquiry</a>
        </div>
      `;
      return;
    }

    const featured = products.slice(0, 6);
    root.innerHTML = `<div class="product-grid">${featured.map(renderProductCard).join("")}</div>`;
  } catch {
    root.innerHTML = `
      <div class="status-banner status-error">
        We couldn't load the catalogue right now. Please refresh and try again.
      </div>
    `;
  }
}

loadFeatured();
