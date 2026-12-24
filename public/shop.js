import { mountSharedChrome, renderProductCard, escapeHtml } from "./storefront.js";

mountSharedChrome("shop");

const form = document.getElementById("shop-filters");
const searchEl = document.getElementById("filter-search");
const categoryEl = document.getElementById("filter-category");
const materialEl = document.getElementById("filter-material");
const sortEl = document.getElementById("filter-sort");
const root = document.getElementById("shop-root");
const metaEl = document.getElementById("shop-meta");

async function loadFacets(initialCategory, initialMaterial) {
  try {
    const res = await fetch("/api/storefront/categories");
    if (!res.ok) return;
    const { categories, materials } = await res.json();

    categories.forEach((cat) => {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      categoryEl.appendChild(opt);
    });
    materials.forEach((mat) => {
      const opt = document.createElement("option");
      opt.value = mat;
      opt.textContent = mat;
      materialEl.appendChild(opt);
    });

    if (initialCategory) categoryEl.value = initialCategory;
    if (initialMaterial) materialEl.value = initialMaterial;
  } catch {
    // Non-fatal
  }
}

async function fetchProducts() {
  const params = new URLSearchParams();
  if (searchEl.value.trim()) params.set("search", searchEl.value.trim());
  if (categoryEl.value) params.set("category", categoryEl.value);
  if (materialEl.value) params.set("material", materialEl.value);
  if (sortEl.value) params.set("sort", sortEl.value);

  const queryStr = params.toString();
  const nextUrl = queryStr ? `/shop?${queryStr}` : "/shop";
  window.history.replaceState({}, "", nextUrl);

  root.innerHTML = `<p class="muted">Loading products…</p>`;
  try {
    const res = await fetch(`/api/storefront/products?${queryStr}`);
    if (!res.ok) throw new Error("Failed to fetch products");
    const { products } = await res.json();

    const hasFilters = Boolean(searchEl.value.trim() || categoryEl.value || materialEl.value);
    metaEl.textContent = products.length > 0 ? `Showing ${products.length} handcrafted nameplate(s)` : "";

    if (!products || products.length === 0) {
      if (hasFilters) {
        root.innerHTML = `
          <div class="empty-state">
            <h2>No matching nameplates found</h2>
            <p>We couldn't find any published pieces matching your current search or filters.</p>
            <button type="button" class="btn" id="clear-filters-btn">Clear Filters</button>
          </div>
        `;
        document.getElementById("clear-filters-btn").addEventListener("click", () => {
          searchEl.value = "";
          categoryEl.value = "";
          materialEl.value = "";
          sortEl.value = "newest";
          fetchProducts();
        });
      } else {
        root.innerHTML = `
          <div class="empty-state">
            <h2>No products yet. Add your first handcrafted nameplate.</h2>
            <p>Our online catalogue is currently empty while our studio prepares new pieces. Check back soon or send us a custom enquiry.</p>
            <a class="btn btn-primary" href="/contact">Contact the Studio</a>
          </div>
        `;
      }
      return;
    }

    root.innerHTML = `<div class="product-grid">${products.map(renderProductCard).join("")}</div>`;
  } catch (err) {
    root.innerHTML = `
      <div class="status-banner status-error">
        Unable to load the shop catalogue: ${escapeHtml(err.message)}.
      </div>
    `;
  }
}

const initialParams = new URLSearchParams(window.location.search);
searchEl.value = initialParams.get("search") || "";
sortEl.value = initialParams.get("sort") || "newest";

await loadFacets(initialParams.get("category") || "", initialParams.get("material") || "");
await fetchProducts();

let searchTimer;
searchEl.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(fetchProducts, 220);
});
categoryEl.addEventListener("change", fetchProducts);
materialEl.addEventListener("change", fetchProducts);
sortEl.addEventListener("change", fetchProducts);
form.addEventListener("submit", (e) => {
  e.preventDefault();
  fetchProducts();
});
