export const BRAND_NAME = "पाटी";

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function safeImageUrl(url) {
  const s = String(url || "").trim();
  if (!s) return "";
  if (s.startsWith("/") && !s.startsWith("//")) return escapeHtml(s);
  try {
    const parsed = new URL(s);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return escapeHtml(parsed.toString());
    }
  } catch {
    return "";
  }
  return "";
}

export function formatINR(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(Number(amount) || 0);
}

export function computeFinalPrice(sellingPrice, discountPercentage) {
  const disc = Math.max(0, Math.min(100, Number(discountPercentage) || 0));
  return Math.round(Number(sellingPrice) * (1 - disc / 100));
}

export function renderProductCard(product) {
  const primaryImg = safeImageUrl(product.images?.[0]?.url);
  const finalPrice = computeFinalPrice(product.sellingPrice, product.discountPercentage);
  const specs = [product.material, product.finish].filter(Boolean).map(escapeHtml).join(" · ");

  return `
    <article class="product-card" data-product-id="${escapeHtml(product.id)}">
      <a class="product-card-media" href="/product/${escapeHtml(product.id)}" aria-label="${escapeHtml(product.name)}">
        ${primaryImg ? `<img src="${primaryImg}" alt="${escapeHtml(product.name)}" loading="lazy" />` : ""}
      </a>
      <div class="product-card-body">
        <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
          <span class="badge">${escapeHtml(product.productType)}</span>
          ${product.discountPercentage > 0 ? `<span class="badge badge-accent">${escapeHtml(product.discountPercentage)}% off</span>` : ""}
        </div>
        <a class="product-card-title" href="/product/${escapeHtml(product.id)}">${escapeHtml(product.name)}</a>
        ${specs ? `<div class="muted" style="font-size:0.84rem;">${specs}</div>` : ""}
        <div class="price-row" style="margin-top:auto;padding-top:0.5rem;">
          <span class="price-current">${formatINR(finalPrice)}</span>
          ${product.discountPercentage > 0 ? `<span class="price-mrp">${formatINR(product.sellingPrice)}</span>` : ""}
        </div>
      </div>
    </article>
  `;
}

export function showToast(message) {
  let el = document.getElementById("paati-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "paati-toast";
    el.className = "toast";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 2800);
}

export function updateCartBadge(count) {
  const badges = document.querySelectorAll("[data-cart-count]");
  badges.forEach((b) => {
    b.textContent = String(Number(count) || 0);
  });
}

export async function refreshCartBadge() {
  try {
    const res = await fetch("/api/cart");
    if (!res.ok) return;
    const { cart } = await res.json();
    updateCartBadge(cart?.itemCount || 0);
  } catch {
    // Non-fatal
  }
}

export function mountSharedChrome(activePage = "home") {
  const headerSlot = document.getElementById("site-header");
  const footerSlot = document.getElementById("site-footer");

  const links = [
    { id: "home", href: "/", label: "Home" },
    { id: "shop", href: "/shop", label: "Shop" },
    { id: "about", href: "/about", label: "About" },
    { id: "contact", href: "/contact", label: "Contact" }
  ];

  if (headerSlot) {
    headerSlot.innerHTML = `
      <a class="skip-link" href="#main-content">Skip to main content</a>
      <header class="site-header">
        <div class="header-inner">
          <a class="brand" href="/" aria-label="पाटी Home">
            <span class="brand-mark">पाटी</span>
            <span class="brand-sub">Handcrafted Nameplates</span>
          </a>
          <nav class="site-nav" aria-label="Primary">
            ${links
              .map(
                (l) =>
                  `<a href="${l.href}" ${l.id === activePage ? 'aria-current="page"' : ""}>${l.label}</a>`
              )
              .join("")}
          </nav>
          <div class="header-actions">
            <a class="cart-link" href="/cart" ${activePage === "cart" ? 'aria-current="page"' : ""} aria-label="Shopping cart">
              <span>Cart</span>
              <span class="cart-badge" data-cart-count>0</span>
            </a>
            <button type="button" class="menu-toggle" id="mobile-menu-toggle" aria-expanded="false" aria-controls="mobile-menu" aria-label="Toggle navigation menu">
              ☰
            </button>
          </div>
        </div>
        <nav class="mobile-menu" id="mobile-menu" aria-label="Mobile" hidden>
          ${links
            .map(
              (l) =>
                `<a href="${l.href}" ${l.id === activePage ? 'aria-current="page"' : ""}>${l.label}</a>`
            )
            .join("")}
          <a href="/cart" ${activePage === "cart" ? 'aria-current="page"' : ""}>Cart (<span data-cart-count>0</span>)</a>
        </nav>
      </header>
    `;

    const toggle = document.getElementById("mobile-menu-toggle");
    const menu = document.getElementById("mobile-menu");
    if (toggle && menu) {
      toggle.addEventListener("click", () => {
        const isOpen = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!isOpen));
        menu.hidden = isOpen;
      });
    }
  }

  if (footerSlot) {
    footerSlot.innerHTML = `
      <footer class="site-footer">
        <div class="footer-inner">
          <div>
            <div class="footer-brand">पाटी</div>
            <p style="margin:0;font-size:0.9rem;max-width:34ch;">
              Handcrafted Indian nameplates made to order with enduring natural materials and thoughtful lettering.
            </p>
          </div>
          <div>
            <h3 class="footer-heading">Explore</h3>
            <ul class="footer-links">
              <li><a href="/">Home</a></li>
              <li><a href="/shop">Shop All Nameplates</a></li>
              <li><a href="/about">Our Story & Craft</a></li>
              <li><a href="/contact">Contact & Enquiries</a></li>
            </ul>
          </div>
          <div>
            <h3 class="footer-heading">Studio</h3>
            <ul class="footer-links">
              <li><a href="/cart">Your Cart</a></li>
              <li><a href="/admin">Admin Dashboard</a></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© ${new Date().getFullYear()} पाटी. All rights reserved.</span>
          <span>Made to order in India · Prices in INR</span>
        </div>
      </footer>
    `;
  }

  refreshCartBadge();
}
