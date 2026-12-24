import {
  mountSharedChrome,
  escapeHtml,
  safeImageUrl,
  formatINR,
  updateCartBadge,
  showToast
} from "./storefront.js";

mountSharedChrome("cart");

const root = document.getElementById("cart-root");

async function loadCart() {
  try {
    const res = await fetch("/api/cart");
    if (!res.ok) throw new Error("Failed to load cart.");
    const { cart } = await res.json();
    renderCart(cart);
  } catch (err) {
    root.innerHTML = `<div class="status-banner status-error">${escapeHtml(err.message)}</div>`;
  }
}

function renderCart(cart) {
  updateCartBadge(cart?.itemCount || 0);

  if (!cart || !cart.items || cart.items.length === 0) {
    root.innerHTML = `
      <div class="empty-state">
        <h2>Your cart is empty</h2>
        <p>Explore our handcrafted nameplates to choose your preferred material, variant, and custom lettering.</p>
        <a class="btn btn-primary" href="/shop">Explore Shop</a>
      </div>
    `;
    return;
  }

  root.innerHTML = `
    <div class="cart-layout">
      <div>
        ${cart.items
          .map((item) => {
            const img = safeImageUrl(item.imageUrl);
            const customEntries = Object.entries(item.customisation || {});
            return `
              <article class="cart-item" data-item-id="${escapeHtml(item.id)}">
                <div>
                  ${img ? `<img class="cart-item-img" src="${img}" alt="${escapeHtml(item.name)}" />` : `<div class="cart-item-img"></div>`}
                </div>
                <div>
                  <div style="display:flex;justify-content:space-between;gap:0.75rem;flex-wrap:wrap;">
                    <a href="/product/${escapeHtml(item.productId)}" class="product-card-title">${escapeHtml(item.name)}</a>
                    <strong class="price-current">${formatINR(item.lineTotal)}</strong>
                  </div>
                  <div class="muted" style="font-size:0.84rem;">
                    ${escapeHtml(item.productType)}${item.material ? ` · ${escapeHtml(item.material)}` : ""}
                    · ${formatINR(item.unitPrice)} each
                    ${item.discountPercentage > 0 ? `<span class="price-mrp" style="margin-left:0.35rem;">${formatINR(item.unitMrp)}</span>` : ""}
                  </div>
                  ${!item.available ? `<div class="badge badge-archived" style="margin-top:0.35rem;">No longer available</div>` : ""}
                  <div class="cart-item-meta">
                    ${item.selectedVariant ? `<span class="badge">Variant: ${escapeHtml(item.selectedVariant)}</span>` : ""}
                    ${customEntries
                      .map(([k, v]) => `<span class="badge badge-accent">${escapeHtml(k)}: ${escapeHtml(v)}</span>`)
                      .join("")}
                  </div>
                  <div class="cart-item-controls">
                    <div class="qty-stepper">
                      <button type="button" data-dec="${escapeHtml(item.id)}" data-qty="${escapeHtml(item.quantity)}" aria-label="Decrease quantity">−</button>
                      <span>${escapeHtml(item.quantity)}</span>
                      <button type="button" data-inc="${escapeHtml(item.id)}" data-qty="${escapeHtml(item.quantity)}" aria-label="Increase quantity">+</button>
                    </div>
                    <button type="button" class="btn btn-sm" data-remove="${escapeHtml(item.id)}">Remove</button>
                  </div>
                </div>
              </article>
            `;
          })
          .join("")}
      </div>

      <aside class="summary-card" aria-label="Order summary">
        <h2 style="font-size:1.3rem;margin-bottom:1rem;">Order Summary</h2>
        <div class="summary-row">
          <span class="muted">Items (${escapeHtml(cart.itemCount)})</span>
          <span>${formatINR(cart.subtotalMrp)}</span>
        </div>
        ${
          cart.discountTotal > 0
            ? `<div class="summary-row">
                <span class="muted">Discount Savings</span>
                <span style="color:var(--success);font-weight:600;">−${formatINR(cart.discountTotal)}</span>
              </div>`
            : ""
        }
        <div class="summary-row summary-total">
          <span>Total (INR)</span>
          <span>${formatINR(cart.total)}</span>
        </div>
        <div class="note-box">
          Totals are calculated server-side from live catalogue pricing. Online checkout &amp; payment integration will be enabled in the next phase.
        </div>
        <div style="display:flex;flex-direction:column;gap:0.6rem;margin-top:1.1rem;">
          <a class="btn btn-primary" href="/contact">Enquire About This Order</a>
          <a class="btn" href="/shop">Continue Shopping</a>
        </div>
      </aside>
    </div>
  `;

  root.querySelectorAll("[data-dec]").forEach((btn) => {
    btn.addEventListener("click", () => updateQty(Number(btn.dataset.dec), Number(btn.dataset.qty) - 1));
  });
  root.querySelectorAll("[data-inc]").forEach((btn) => {
    btn.addEventListener("click", () => updateQty(Number(btn.dataset.inc), Math.min(20, Number(btn.dataset.qty) + 1)));
  });
  root.querySelectorAll("[data-remove]").forEach((btn) => {
    btn.addEventListener("click", () => removeItem(Number(btn.dataset.remove)));
  });
}

async function updateQty(itemId, nextQty) {
  const res = await fetch(`/api/cart/items/${itemId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ quantity: nextQty })
  });
  const data = await res.json();
  if (!res.ok) {
    showToast(data.error || "Could not update quantity.");
    return;
  }
  renderCart(data.cart);
}

async function removeItem(itemId) {
  const res = await fetch(`/api/cart/items/${itemId}`, { method: "DELETE" });
  const data = await res.json();
  if (!res.ok) {
    showToast(data.error || "Could not remove item.");
    return;
  }
  renderCart(data.cart);
  showToast("Removed item from cart.");
}

loadCart();
