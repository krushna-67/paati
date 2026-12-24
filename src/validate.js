// Zero-dependency runtime schema validation helpers (mirrors Zod strict parsing semantics).

export function validatePositiveInt(value, fieldName) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1) {
    throw new Error(`${fieldName} must be a positive integer.`);
  }
  return num;
}

export function validateShopQuery(searchParams) {
  const search = String(searchParams.get("search") || "").trim().slice(0, 120);
  const category = String(searchParams.get("category") || "").trim().slice(0, 80);
  const material = String(searchParams.get("material") || "").trim().slice(0, 80);
  const rawSort = String(searchParams.get("sort") || "newest").trim();
  const allowedSorts = ["newest", "price_asc", "price_desc", "discount"];
  const sort = allowedSorts.includes(rawSort) ? rawSort : "newest";
  return { search, category, material, sort };
}

export function validateAddCartItem(body) {
  if (!body || typeof body !== "object") {
    throw new Error("Invalid request body.");
  }
  const productId = validatePositiveInt(body.productId, "productId");
  const rawQty = body.quantity === undefined ? 1 : Number(body.quantity);
  if (!Number.isInteger(rawQty) || rawQty < 1 || rawQty > 20) {
    throw new Error("Quantity must be an integer between 1 and 20.");
  }
  const selectedVariant =
    body.selectedVariant === undefined || body.selectedVariant === null
      ? ""
      : String(body.selectedVariant).trim().slice(0, 160);

  let customisation = {};
  if (body.customisation !== undefined && body.customisation !== null) {
    if (typeof body.customisation !== "object" || Array.isArray(body.customisation)) {
      throw new Error("Customisation must be an object of option/value pairs.");
    }
    const entries = Object.entries(body.customisation).slice(0, 20);
    for (const [k, v] of entries) {
      const key = String(k).trim().slice(0, 80);
      if (!key) continue;
      customisation[key] = String(v ?? "").trim().slice(0, 300);
    }
  }

  // Note: Any client-supplied price/discount/total fields are intentionally ignored.
  return {
    productId,
    quantity: rawQty,
    selectedVariant,
    customisation
  };
}

export function validateUpdateCartItem(body) {
  if (!body || typeof body !== "object") {
    throw new Error("Invalid request body.");
  }
  const quantity = Number(body.quantity);
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 20) {
    throw new Error("Quantity must be an integer between 0 and 20.");
  }
  return { quantity };
}

export function validateEnquiry(body) {
  if (!body || typeof body !== "object") {
    throw new Error("Invalid request body.");
  }
  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim();
  const phone = String(body.phone || "").trim().slice(0, 30);
  const subject = String(body.subject || "").trim().slice(0, 140);
  const message = String(body.message || "").trim();

  if (name.length < 2 || name.length > 100) {
    throw new Error("Please enter your full name (2–100 characters).");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    throw new Error("Please enter a valid email address.");
  }
  if (message.length < 10 || message.length > 2000) {
    throw new Error("Please enter a message (10–2000 characters).");
  }

  return { name, email, phone, subject, message };
}
