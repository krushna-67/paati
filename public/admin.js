const formatINR = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(amount);

const formPanel = document.getElementById("product-form-panel");
const productForm = document.getElementById("product-form");
const imageListEl = document.getElementById("image-list");
const confirmDialog = document.getElementById("confirm-dialog");

let currentImages = [];
let pendingDeleteId = null;

function renderImageRows() {
  imageListEl.innerHTML = currentImages
    .map(
      (img, idx) => `
      <div class="image-row">
        <input type="url" required placeholder="https://example.com/photo.jpg" value="${img.url || ""}" data-idx="${idx}" class="img-url-input" />
        <button type="button" class="btn btn-sm" data-move-up="${idx}" ${idx === 0 ? "disabled" : ""}>Up</button>
        <button type="button" class="btn btn-sm" data-move-down="${idx}" ${idx === currentImages.length - 1 ? "disabled" : ""}>Down</button>
        <button type="button" class="btn btn-sm btn-danger" data-remove-img="${idx}">Remove</button>
      </div>
    `
    )
    .join("");
}

imageListEl.addEventListener("input", (e) => {
  if (e.target.classList.contains("img-url-input")) {
    const idx = Number(e.target.dataset.idx);
    currentImages[idx].url = e.target.value;
  }
});

imageListEl.addEventListener("click", (e) => {
  if (e.target.dataset.moveUp !== undefined) {
    const idx = Number(e.target.dataset.moveUp);
    if (idx > 0) {
      [currentImages[idx - 1], currentImages[idx]] = [currentImages[idx], currentImages[idx - 1]];
      renderImageRows();
    }
  } else if (e.target.dataset.moveDown !== undefined) {
    const idx = Number(e.target.dataset.moveDown);
    if (idx < currentImages.length - 1) {
      [currentImages[idx + 1], currentImages[idx]] = [currentImages[idx], currentImages[idx + 1]];
      renderImageRows();
    }
  } else if (e.target.dataset.removeImg !== undefined) {
    const idx = Number(e.target.dataset.removeImg);
    currentImages.splice(idx, 1);
    renderImageRows();
  }
});

document.getElementById("add-image-btn").addEventListener("click", () => {
  currentImages.push({ url: "" });
  renderImageRows();
});

function openCreateForm() {
  document.getElementById("form-title").textContent = "Add Product";
  document.getElementById("product-id").value = "";
  productForm.reset();
  document.getElementById("discountPercentage").value = 0;
  currentImages = [{ url: "" }];
  renderImageRows();
  formPanel.hidden = false;
}

function openEditForm(product) {
  document.getElementById("form-title").textContent = `Edit Product #${product.id}`;
  document.getElementById("product-id").value = product.id;
  document.getElementById("name").value = product.name;
  document.getElementById("productType").value = product.productType;
  document.getElementById("sellingPrice").value = product.sellingPrice;
  document.getElementById("discountPercentage").value = product.discountPercentage;
  document.getElementById("category").value = product.category || "";
  document.getElementById("material").value = product.material || "";
  document.getElementById("size").value = product.size || "";
  document.getElementById("finish").value = product.finish || "";
  document.getElementById("productionLeadTime").value = product.productionLeadTime || "";
  document.getElementById("status").value = product.status || "draft";
  document.getElementById("description").value = product.description || "";
  document.getElementById("customisationOptions").value = (product.customisationOptions || []).join(", ");
  document.getElementById("variants").value = (product.variants || []).join(", ");
  document.getElementById("seoTitle").value = product.seoTitle || "";
  document.getElementById("seoDescription").value = product.seoDescription || "";
  currentImages = (product.images || []).map((img) => ({ url: img.url, altText: img.alt_text || "" }));
  if (currentImages.length === 0) currentImages = [{ url: "" }];
  renderImageRows();
  formPanel.hidden = false;
  formPanel.scrollIntoView({ behavior: "smooth" });
}

document.getElementById("new-product-btn").addEventListener("click", openCreateForm);
document.getElementById("cancel-form-btn").addEventListener("click", () => {
  formPanel.hidden = true;
});

productForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("product-id").value;
  const splitCsv = (val) => val.split(",").map((s) => s.trim()).filter(Boolean);

  const payload = {
    name: document.getElementById("name").value,
    productType: document.getElementById("productType").value,
    sellingPrice: Number(document.getElementById("sellingPrice").value),
    discountPercentage: Number(document.getElementById("discountPercentage").value),
    category: document.getElementById("category").value,
    material: document.getElementById("material").value,
    size: document.getElementById("size").value,
    finish: document.getElementById("finish").value,
    productionLeadTime: document.getElementById("productionLeadTime").value,
    status: document.getElementById("status").value,
    description: document.getElementById("description").value,
    customisationOptions: splitCsv(document.getElementById("customisationOptions").value),
    variants: splitCsv(document.getElementById("variants").value),
    seoTitle: document.getElementById("seoTitle").value,
    seoDescription: document.getElementById("seoDescription").value,
    images: currentImages.filter((img) => img.url && img.url.trim())
  };

  const url = id ? `/api/admin/products/${id}` : "/api/admin/products";
  const method = id ? "PUT" : "POST";

  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const err = await res.json();
    alert(err.error || "Failed to save product.");
    return;
  }

  formPanel.hidden = true;
  await refreshAll();
});

async function loadStats() {
  const res = await fetch("/api/admin/stats");
  const stats = await res.json();
  const cards = [
    { label: "Revenue", value: formatINR(stats.revenue) },
    { label: "Orders", value: stats.orders },
    { label: "Products", value: stats.products },
    { label: "Customers", value: stats.customers },
    { label: "Reviews", value: stats.reviews },
    { label: "Coupons", value: stats.coupons },
    { label: "Production jobs", value: stats.productionJobs },
    { label: "Pending orders", value: stats.pendingOrders }
  ];
  document.getElementById("stats-grid").innerHTML = cards
    .map(
      (c) => `
      <div class="stat-card">
        <div class="stat-label">${c.label}</div>
        <div class="stat-value">${c.value}</div>
      </div>
    `
    )
    .join("");
}

async function loadProducts() {
  const root = document.getElementById("products-root");
  const res = await fetch("/api/admin/products");
  const { products } = await res.json();

  if (!products || products.length === 0) {
    root.innerHTML = `
      <div class="empty-state">
        <h3>No products yet. Add your first handcrafted nameplate.</h3>
        <button class="btn btn-primary" type="button" id="empty-add-product-btn">+ Add Product</button>
      </div>
    `;
    document.getElementById("empty-add-product-btn").addEventListener("click", openCreateForm);
    return;
  }

  root.innerHTML = `<div class="product-grid">${products
    .map((p) => {
      const primaryImg = p.images?.[0]?.url || "";
      const badgeClass = p.status === "published" ? "badge-published" : p.status === "archived" ? "badge-archived" : "";
      return `
        <article class="product-card" data-product-id="${p.id}">
          ${primaryImg ? `<img src="${primaryImg}" alt="${p.name}" />` : ""}
          <div class="product-card-body">
            <div><span class="badge ${badgeClass}">${p.status}</span> <span class="badge">${p.productType}</span></div>
            <h3>${p.name}</h3>
            <div><strong>${formatINR(p.sellingPrice)}</strong> ${p.discountPercentage > 0 ? `(${p.discountPercentage}% off)` : ""}</div>
            <div class="card-actions">
              <button class="btn btn-sm" data-edit="${p.id}">Edit</button>
              ${p.status !== "published" ? `<button class="btn btn-sm" data-publish="${p.id}">Publish</button>` : `<button class="btn btn-sm" data-unpublish="${p.id}">Unpublish</button>`}
              <button class="btn btn-sm" data-duplicate="${p.id}">Duplicate</button>
              ${p.status !== "archived" ? `<button class="btn btn-sm" data-archive="${p.id}">Archive</button>` : ""}
              <button class="btn btn-sm btn-danger" data-delete="${p.id}">Delete</button>
            </div>
          </div>
        </article>
      `;
    })
    .join("")}</div>`;

  root.querySelectorAll("[data-edit]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      const r = await fetch(`/api/admin/products/${btn.dataset.edit}`);
      const { product } = await r.json();
      openEditForm(product);
    })
  );

  root.querySelectorAll("[data-publish]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      await fetch(`/api/admin/products/${btn.dataset.publish}/publish`, { method: "POST" });
      await refreshAll();
    })
  );

  root.querySelectorAll("[data-unpublish]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      await fetch(`/api/admin/products/${btn.dataset.unpublish}/unpublish`, { method: "POST" });
      await refreshAll();
    })
  );

  root.querySelectorAll("[data-duplicate]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      await fetch(`/api/admin/products/${btn.dataset.duplicate}/duplicate`, { method: "POST" });
      await refreshAll();
    })
  );

  root.querySelectorAll("[data-archive]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      await fetch(`/api/admin/products/${btn.dataset.archive}/archive`, { method: "POST" });
      await refreshAll();
    })
  );

  root.querySelectorAll("[data-delete]").forEach((btn) =>
    btn.addEventListener("click", () => {
      pendingDeleteId = btn.dataset.delete;
      confirmDialog.showModal();
    })
  );
}

document.getElementById("confirm-cancel").addEventListener("click", () => {
  pendingDeleteId = null;
  confirmDialog.close();
});

document.getElementById("confirm-ok").addEventListener("click", async () => {
  if (pendingDeleteId) {
    await fetch(`/api/admin/products/${pendingDeleteId}`, { method: "DELETE" });
    pendingDeleteId = null;
    confirmDialog.close();
    await refreshAll();
  }
});

async function loadEmptySection(endpoint, rootId, emptyText) {
  const res = await fetch(endpoint);
  const data = await res.json();
  const items = Object.values(data)[0] || [];
  const root = document.getElementById(rootId);
  if (items.length === 0) {
    root.innerHTML = `<div class="empty-state"><p>${emptyText}</p></div>`;
  } else {
    root.innerHTML = `<p>${items.length} record(s) found.</p>`;
  }
}

async function refreshAll() {
  await Promise.all([
    loadStats(),
    loadProducts(),
    loadEmptySection("/api/admin/orders", "orders-root", "No orders have been received yet."),
    loadEmptySection("/api/admin/reviews", "reviews-root", "No customer reviews yet."),
    loadEmptySection("/api/admin/coupons", "coupons-root", "No coupons created yet.")
  ]);
}

refreshAll();
