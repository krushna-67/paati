import {
  mountSharedChrome,
  escapeHtml,
  safeImageUrl,
  formatINR,
  computeFinalPrice,
  updateCartBadge,
  showToast
} from "./storefront.js";

mountSharedChrome("shop");

function resolveProductId() {
  const pathMatch = window.location.pathname.match(/^\/product\/(\d+)$/);
  if (pathMatch) return Number(pathMatch[1]);
  const params = new URLSearchParams(window.location.search);
  const id = Number(params.get("id"));
  return Number.isInteger(id) && id > 0 ? id : null;
}

const root = document.getElementById("product-root");
const crumbName = document.getElementById("crumb-name");
const productId = resolveProductId();

if (!productId) {
  root.innerHTML = `
    <div class="empty-state">
      <h2>Product not found</h2>
      <p>The nameplate you are looking for could not be found or is no longer available.</p>
      <a class="btn btn-primary" href="/shop">Back to Shop</a>
    </div>
  `;
} else {
  loadProduct(productId);
}

async function loadProduct(id) {
  try {
    const res = await fetch(`/api/storefront/products/${id}`);
    if (res.status === 404) {
      root.innerHTML = `
        <div class="empty-state">
          <h2>Product not found</h2>
          <p>This nameplate is either unpublished, archived, or does not exist.</p>
          <a class="btn btn-primary" href="/shop">Browse Available Nameplates</a>
        </div>
      `;
      return;
    }
    if (!res.ok) throw new Error("Could not load product details.");

    const { product } = await res.json();
    document.title = `${product.seoTitle || product.name} | पाटी | Handcrafted Nameplates`;
    crumbName.textContent = product.name;

    const images = Array.isArray(product.images) ? product.images : [];
    const primaryUrl = safeImageUrl(images[0]?.url);
    const finalPrice = computeFinalPrice(product.sellingPrice, product.discountPercentage);
    const variants = Array.isArray(product.variants) ? product.variants.filter(Boolean) : [];
    const customOptions = Array.isArray(product.customisationOptions)
      ? product.customisationOptions.filter(Boolean)
      : [];

    let selectedVariant = variants[0] || "";
    let quantity = 1;

    root.innerHTML = `
      <div class="pdp-grid">
        <div>
          <div class="gallery-main">
            ${primaryUrl ? `<img id="pdp-main-img" src="${primaryUrl}" alt="${escapeHtml(product.name)}" />` : ""}
          </div>
          ${
            images.length > 1
              ? `<div class="gallery-thumbs" role="group" aria-label="Product image gallery">
                  ${images
                    .map((img, i) => {
                      const url = safeImageUrl(img.url);
                      return `
                        <button type="button" class="gallery-thumb" data-img-src="${url}" data-img-alt="${escapeHtml(img.alt_text || product.name)}" aria-pressed="${i === 0}">
                          <img src="${url}" alt="${escapeHtml(img.alt_text || product.name)}" />
                        </button>
                      `;
                    })
                    .join("")}
                </div>`
              : ""
          }
        </div>

        <div class="pdp-panel">
          <div>
            <div style="display:flex;gap:0.4rem;flex-wrap:wrap;margin-bottom:0.6rem;">
              <span class="badge">${escapeHtml(product.productType)}</span>
              ${product.category ? `<span class="badge">${escapeHtml(product.category)}</span>` : ""}
              ${product.discountPercentage > 0 ? `<span class="badge badge-accent">${escapeHtml(product.discountPercentage)}% off</span>` : ""}
            </div>
            <h1 style="font-size:clamp(1.7rem,3vw,2.3rem);margin-bottom:0.6rem;">${escapeHtml(product.name)}</h1>
            <div class="price-row">
              <span class="price-current" style="font-size:1.45rem;">${formatINR(finalPrice)}</span>
              ${product.discountPercentage > 0 ? `<span class="price-mrp">${formatINR(product.sellingPrice)}</span>` : ""}
              <span class="muted" style="font-size:0.84rem;">Inclusive of GST</span>
            </div>
          </div>

          ${product.description ? `<p style="margin:0;color:var(--charcoal-soft);">${escapeHtml(product.description)}</p>` : ""}

          <div class="specs-list">
            <div>
              <div class="spec-label">Material</div>
              <div class="spec-value">${escapeHtml(product.material || "Handcrafted")}</div>
            </div>
            <div>
              <div class="spec-label">Finish</div>
              <div class="spec-value">${escapeHtml(product.finish || "Artisan Finish")}</div>
            </div>
            <div>
              <div class="spec-label">Size</div>
              <div class="spec-value">${escapeHtml(product.size || "Standard / Custom")}</div>
            </div>
            <div>
              <div class="spec-label">Lead Time</div>
              <div class="spec-value">${escapeHtml(product.productionLeadTime || "Made to order")}</div>
            </div>
          </div>

          ${
            variants.length > 0
              ? `<div>
                  <div class="spec-label" style="margin-bottom:0.45rem;">Select Variant</div>
                  <div class="variant-group" role="group" aria-label="Product variants">
                    ${variants
                      .map(
                        (v, i) => `
                          <button type="button" class="variant-pill" data-variant="${escapeHtml(v)}" aria-pressed="${i === 0}">
                            ${escapeHtml(v)}
                          </button>
                        `
                      )
                      .join("")}
                  </div>
                </div>`
              : ""
          }

          <form id="add-to-cart-form" style="display:flex;flex-direction:column;gap:0.9rem;">
            ${customOptions
              .map(
                (opt, i) => `
                  <div class="field">
                    <label for="custom-opt-${i}">${escapeHtml(opt)}</label>
                    <input id="custom-opt-${i}" data-custom-key="${escapeHtml(opt)}" placeholder="Enter your ${escapeHtml(opt.toLowerCase())}" />
                  </div>
                `
              )
              .join("")}

            <div class="field">
              <label for="custom-name-note">Nameplate Engraving / Custom Note (optional)</label>
              <textarea id="custom-name-note" rows="2" placeholder="Exact Devanagari or English spelling to display on your nameplate…"></textarea>
            </div>

            <div style="display:flex;gap:0.85rem;align-items:center;flex-wrap:wrap;">
              <div class="qty-stepper" aria-label="Quantity selector">
                <button type="button" id="qty-dec" aria-label="Decrease quantity">−</button>
                <span id="qty-val" aria-live="polite">1</span>
                <button type="button" id="qty-inc" aria-label="Increase quantity">+</button>
              </div>
              <button type="submit" class="btn btn-primary" style="flex:1;min-width:180px;" id="add-cart-btn">
                Add to Cart — ${formatINR(finalPrice)}
              </button>
            </div>
            <div id="pdp-feedback" role="status" aria-live="polite"></div>
          </form>

          <div class="note-box" style="margin-top:0;">
            <strong>Made-to-Order Assurance:</strong> Every पाटी nameplate is individually crafted after order confirmation. Cart pricing is always verified by the server.
          </div>
        </div>
      </div>
    `;

    // Gallery thumbnail switching
    const mainImg = document.getElementById("pdp-main-img");
    root.querySelectorAll(".gallery-thumb").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (mainImg) {
          mainImg.src = btn.dataset.imgSrc;
          mainImg.alt = btn.dataset.imgAlt;
        }
        root.querySelectorAll(".gallery-thumb").forEach((b) => b.setAttribute("aria-pressed", "false"));
        btn.setAttribute("aria-pressed", "true");
      });
    });

    // Variant selection
    root.querySelectorAll("[data-variant]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedVariant = btn.dataset.variant;
        root.querySelectorAll("[data-variant]").forEach((b) => b.setAttribute("aria-pressed", "false"));
        btn.setAttribute("aria-pressed", "true");
      });
    });

    // Quantity stepper
    const qtyVal = document.getElementById("qty-val");
    const addBtn = document.getElementById("add-cart-btn");
    const updateQtyDisplay = () => {
      qtyVal.textContent = String(quantity);
      addBtn.textContent = `Add to Cart — ${formatINR(finalPrice * quantity)}`;
    };
    document.getElementById("qty-dec").addEventListener("click", () => {
      if (quantity > 1) {
        quantity -= 1;
        updateQtyDisplay();
      }
    });
    document.getElementById("qty-inc").addEventListener("click", () => {
      if (quantity < 20) {
        quantity += 1;
        updateQtyDisplay();
      }
    });

    // Add to cart
    document.getElementById("add-to-cart-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const feedback = document.getElementById("pdp-feedback");
      feedback.innerHTML = "";
      addBtn.disabled = true;

      const customisation = {};
      root.querySelectorAll("[data-custom-key]").forEach((input) => {
        if (input.value.trim()) {
          customisation[input.dataset.customKey] = input.value.trim();
        }
      });
      const note = document.getElementById("custom-name-note").value.trim();
      if (note) customisation["Engraving Note"] = note;

      try {
        const resp = await fetch("/api/cart/items", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId: product.id,
            quantity,
            selectedVariant,
            customisation
          })
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || "Could not add to cart.");

        updateCartBadge(data.cart.itemCount);
        showToast(`Added "${product.name}" to your cart.`);
        feedback.innerHTML = `
          <div class="status-banner status-success" style="margin-bottom:0;">
            Added to cart! <a href="/cart" style="font-weight:700;text-decoration:underline;">View Cart →</a>
          </div>
        `;
      } catch (err) {
        feedback.innerHTML = `
          <div class="status-banner status-error" style="margin-bottom:0;">
            ${escapeHtml(err.message)}
          </div>
        `;
      } finally {
        addBtn.disabled = false;
      }
    });
  } catch (err) {
    root.innerHTML = `
      <div class="status-banner status-error">
        Unable to load nameplate details: ${escapeHtml(err.message)}
      </div>
    `;
  }
}
