"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ProductDTO } from "@/lib/storefront";
import { formatINR, safeImageUrl } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

interface DashboardStats {
  revenue: number;
  orders: number;
  products: number;
  customers: number;
  reviews: number;
  coupons: number;
  productionJobs: number;
  pendingOrders: number;
}

export function AdminDashboardClient({
  initialStats,
  initialProducts,
  initialCategories
}: {
  initialStats: DashboardStats;
  initialProducts: ProductDTO[];
  initialCategories: string[];
}) {
  const router = useRouter();
  const [stats, setStats] = useState(initialStats);
  const [products, setProducts] = useState(initialProducts);
  const [categories, setCategories] = useState(initialCategories);
  const [showForm, setShowForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [name, setName] = useState("");
  const [productType, setProductType] = useState("");
  const [sellingPrice, setSellingPrice] = useState("0");
  const [discountPercentage, setDiscountPercentage] = useState("0");
  const [category, setCategory] = useState("");
  const [material, setMaterial] = useState("");
  const [size, setSize] = useState("");
  const [finish, setFinish] = useState("");
  const [productionLeadTime, setProductionLeadTime] = useState("");
  const [status, setStatus] = useState<"draft" | "published" | "archived">("draft");
  const [description, setDescription] = useState("");
  const [customisationOptions, setCustomisationOptions] = useState("");
  const [variants, setVariants] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [images, setImages] = useState<Array<{ url: string; altText: string }>>([{ url: "", altText: "" }]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [imageDropActive, setImageDropActive] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const productFormRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (showForm) {
      productFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [showForm, editingId]);

  async function refresh() {
    const [sRes, pRes, cRes] = await Promise.all([
      fetch("/api/admin/stats", { cache: "no-store" }),
      fetch("/api/admin/products", { cache: "no-store" }),
      fetch("/api/admin/categories", { cache: "no-store" })
    ]);
    if (sRes.ok) setStats(await sRes.json());
    if (pRes.ok) {
      const data = (await pRes.json()) as { products: ProductDTO[] };
      setProducts(data.products);
    }
    if (cRes.ok) {
      const data = (await cRes.json()) as { categories: string[] };
      setCategories(data.categories);
    }
  }

  function openCreate() {
    setEditingId(null);
    setName("");
    setProductType("");
    setSellingPrice("0");
    setDiscountPercentage("0");
    setCategory(categories[0] ?? "");
    setMaterial("");
    setSize("");
    setFinish("");
    setProductionLeadTime("");
    setStatus("draft");
    setDescription("");
    setCustomisationOptions("");
    setVariants("");
    setSeoTitle("");
    setSeoDescription("");
    setImages([{ url: "", altText: "" }]);
    setError("");
    setShowForm(true);
  }

  function openEdit(p: ProductDTO) {
    setEditingId(p.id);
    setName(p.name);
    setProductType(p.productType);
    setSellingPrice(String(p.sellingPrice));
    setDiscountPercentage(String(p.discountPercentage));
    setCategory(categories.find((item) => item === p.category) ?? "");
    setMaterial(p.material);
    setSize(p.size);
    setFinish(p.finish);
    setProductionLeadTime(p.productionLeadTime);
    setStatus(p.status);
    setDescription(p.description);
    setCustomisationOptions(p.customisationOptions.join(", "));
    setVariants(p.variants.join(", "));
    setSeoTitle(p.seoTitle);
    setSeoDescription(p.seoDescription);
    setImages(p.images.length > 0 ? p.images.map((i) => ({ url: i.url, altText: i.altText })) : [{ url: "", altText: "" }]);
    setError("");
    setShowForm(true);
  }

  async function uploadProductImages(files: File[]) {
    const acceptedFiles = files.filter((file) => {
      if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)) {
        setError(`${file.name}: choose a JPG, PNG, WebP, or AVIF image.`);
        return false;
      }
      if (file.size > 10 * 1024 * 1024) {
        setError(`${file.name}: the maximum image size is 10 MB.`);
        return false;
      }
      return true;
    });
    if (acceptedFiles.length === 0) return;

    setError("");
    setUploadingImages(true);
    const uploadedImages: Array<{ url: string; altText: string }> = [];
    const failedUploads: string[] = [];

    for (const file of acceptedFiles) {
      let uploadStage = "requesting a local upload signature";
      try {
        const signResponse = await fetch("/api/admin/uploads/cloudinary/sign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}"
        });
        const signed = (await signResponse.json()) as {
          cloudName?: string;
          apiKey?: string;
          folder?: string;
          timestamp?: number;
          signature?: string;
          error?: string;
        };
        if (!signResponse.ok || !signed.cloudName || !signed.apiKey || !signed.folder || !signed.timestamp || !signed.signature) {
          throw new Error(signed.error || "Unable to prepare the image upload.");
        }

        uploadStage = "sending the image to Cloudinary";
        const formData = new FormData();
        formData.set("file", file);
        formData.set("api_key", signed.apiKey);
        formData.set("folder", signed.folder);
        formData.set("timestamp", String(signed.timestamp));
        formData.set("signature", signed.signature);

        const uploadResponse = await fetch(
          `https://api.cloudinary.com/v1_1/${encodeURIComponent(signed.cloudName)}/image/upload`,
          { method: "POST", body: formData }
        );
        const uploaded = (await uploadResponse.json()) as {
          secure_url?: string;
          error?: { message?: string };
        };
        if (!uploadResponse.ok || !uploaded.secure_url) {
          throw new Error(uploaded.error?.message || "Cloudinary could not upload this image.");
        }
        uploadedImages.push({ url: uploaded.secure_url, altText: "" });
      } catch (uploadError) {
        failedUploads.push(
          `${file.name}: failed while ${uploadStage}${uploadError instanceof Error ? ` (${uploadError.message})` : "."}`
        );
      }
    }

    if (uploadedImages.length > 0) {
      setImages((current) => [...current.filter((image) => image.url.trim()), ...uploadedImages]);
    }
    if (failedUploads.length > 0) setError(failedUploads.join(" "));
    setUploadingImages(false);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const splitCsv = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
    const payload = {
      name,
      productType,
      sellingPrice: Number(sellingPrice),
      discountPercentage: Number(discountPercentage),
      category,
      material,
      size,
      finish,
      productionLeadTime,
      status,
      description,
      customisationOptions: splitCsv(customisationOptions),
      variants: splitCsv(variants),
      seoTitle,
      seoDescription,
      images: images.filter((i) => i.url.trim())
    };

    const url = editingId ? `/api/admin/products/${editingId}` : "/api/admin/products";
    const method = editingId ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error || "Unable to save product.");
      return;
    }
    setShowForm(false);
    await refresh();
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    setCategoryError("");
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCategoryName })
    });
    const data = (await res.json()) as { error?: string; category?: { name: string }; categories?: string[] };
    if (!res.ok) {
      setCategoryError(data.error || "Unable to add category.");
      return;
    }
    if (data.categories) setCategories(data.categories);
    if (data.categories) window.dispatchEvent(new CustomEvent("paati:categories-updated", { detail: data.categories }));
    if (data.category?.name && showForm) setCategory(data.category.name);
    setNewCategoryName("");
    setShowCategoryForm(false);
  }

  async function runAction(id: number, action: "publish" | "unpublish" | "archive" | "duplicate") {
    await fetch(`/api/admin/products/${id}/${action}`, { method: "POST" });
    await refresh();
  }

  async function confirmDelete() {
    if (!confirmDeleteId) return;
    await fetch(`/api/admin/products/${confirmDeleteId}`, { method: "DELETE" });
    setConfirmDeleteId(null);
    await refresh();
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  const statCards = [
    { label: "Revenue", value: formatINR(stats.revenue) },
    { label: "Orders", value: stats.orders },
    { label: "Products", value: stats.products },
    { label: "Customers", value: stats.customers },
    { label: "Reviews", value: stats.reviews },
    { label: "Coupons", value: stats.coupons },
    { label: "Production jobs", value: stats.productionJobs },
    { label: "Pending orders", value: stats.pendingOrders }
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold">पाटी Admin Console</h1>
          <p className="text-sm text-muted">Live metrics calculated from PostgreSQL records.</p>
        </div>
        <div className="flex gap-2.5">
          <Button variant="secondary" onClick={() => { setCategoryError(""); setShowCategoryForm((open) => !open); }}>+ Add Category</Button>
          <Button onClick={openCreate}>+ Add Product</Button>
          <Button variant="secondary" onClick={handleLogout}>Sign Out</Button>
        </div>
      </div>

      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {statCards.map((c) => (
          <div key={c.label} className="rounded-xl border border-border bg-surface p-4">
            <div className="text-xs text-muted">{c.label}</div>
            <div className="mt-1 text-2xl font-bold text-charcoal">{c.value}</div>
          </div>
        ))}
      </section>

      {showCategoryForm && (
        <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
          <h2 className="mb-1 font-serif text-xl font-bold">Add a product category</h2>
          <p className="mb-4 text-sm text-muted">New categories become available in the product form, Products menu, filters, and home page category list.</p>
          {categoryError && <div className="mb-4 rounded-md border border-[#f0b8b3] bg-[#fbe8e6] px-4 py-2.5 text-sm text-danger">{categoryError}</div>}
          <form onSubmit={handleCreateCategory} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="w-full sm:max-w-md">
              <label htmlFor="new-product-category" className="mb-1 block text-xs font-semibold">Category name *</label>
              <Input id="new-product-category" required maxLength={80} value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} placeholder="e.g. Brass nameplate" />
            </div>
            <Button type="submit">Save Category</Button>
            <Button type="button" variant="secondary" onClick={() => setShowCategoryForm(false)}>Cancel</Button>
          </form>
          <p className="mt-4 text-xs text-muted">Current categories: {categories.join(" · ")}</p>
        </section>
      )}

      {showForm && (
        <section ref={productFormRef} className="scroll-mt-24 rounded-xl border border-border bg-surface p-6">
          <h2 className="mb-4 font-serif text-xl font-bold">
            {editingId ? `Edit Product #${editingId}` : "Add Product"}
          </h2>
          {error && (
            <div className="mb-4 rounded-md border border-[#f0b8b3] bg-[#fbe8e6] px-4 py-2.5 text-sm text-danger">
              {error}
            </div>
          )}
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Product Name *</label>
                <Input required value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Product Type *</label>
                <Input required value={productType} onChange={(e) => setProductType(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Selling Price (INR) *</label>
                <Input type="number" min="0" required value={sellingPrice} onChange={(e) => setSellingPrice(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Discount % *</label>
                <Input type="number" min="0" max="100" step="0.5" required value={discountPercentage} onChange={(e) => setDiscountPercentage(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Category *</label>
                <select
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-md border border-border-strong bg-white px-3 py-2 text-sm"
                >
                  <option value="" disabled>Choose a category</option>
                  {categories.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Material</label>
                <Input value={material} onChange={(e) => setMaterial(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Size</label>
                <Input value={size} onChange={(e) => setSize(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Finish</label>
                <Input value={finish} onChange={(e) => setFinish(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as "draft" | "published" | "archived")}
                  className="w-full rounded-md border border-border-strong bg-white px-3 py-2 text-sm"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Description (optional)</label>
              <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Variants (comma-separated)</label>
                <Input value={variants} onChange={(e) => setVariants(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Customisation Options (comma-separated)</label>
                <Input value={customisationOptions} onChange={(e) => setCustomisationOptions(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">SEO Title</label>
                <Input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">SEO Description</label>
                <Input value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Product Photos *</label>
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setImageDropActive(true);
                }}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setImageDropActive(false);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  setImageDropActive(false);
                  void uploadProductImages(Array.from(event.dataTransfer.files));
                }}
                className={`mb-3 rounded-lg border border-dashed p-4 text-center transition-colors ${
                  imageDropActive ? "border-accent bg-ivory-deep" : "border-border-strong bg-ivory/50"
                }`}
              >
                <p className="text-sm font-semibold text-charcoal">Drop product photos here</p>
                <p className="mt-1 text-xs text-muted">JPG, PNG, WebP, or AVIF · up to 10 MB each</p>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  multiple
                  className="sr-only"
                  onChange={(event) => {
                    if (event.currentTarget.files) void uploadProductImages(Array.from(event.currentTarget.files));
                    event.currentTarget.value = "";
                  }}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="mt-3"
                  disabled={uploadingImages}
                  onClick={() => imageInputRef.current?.click()}
                >
                  {uploadingImages ? "Uploading photos…" : "Choose photos from device"}
                </Button>
              </div>
              <div className="space-y-2">
                {images.map((img, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <Input
                      type="url"
                      required
                      placeholder="https://example.com/photo.jpg"
                      value={img.url}
                      onChange={(e) =>
                        setImages((prev) => prev.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x)))
                      }
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={idx === 0}
                      onClick={() =>
                        setImages((prev) => {
                          const next = [...prev];
                          [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                          return next;
                        })
                      }
                    >
                      Up
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={idx === images.length - 1}
                      onClick={() =>
                        setImages((prev) => {
                          const next = [...prev];
                          [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                          return next;
                        })
                      }
                    >
                      Down
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="mt-2"
                onClick={() => setImages((prev) => [...prev, { url: "", altText: "" }])}
              >
                + Add Photo URL
              </Button>
            </div>
            <div className="flex gap-2.5">
              <Button type="submit" disabled={uploadingImages}>Save Product</Button>
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </form>
        </section>
      )}

      <section className="rounded-xl border border-border bg-surface p-6">
        <h2 className="mb-4 font-serif text-xl font-bold">Products</h2>
        {products.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border-strong p-10 text-center">
            <h3 className="mb-3 font-serif text-lg font-bold">
              No products yet. Add your first handcrafted nameplate.
            </h3>
            <Button onClick={openCreate}>+ Add Product</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => {
              const imgUrl = safeImageUrl(p.images[0]?.url);
              return (
                <article key={p.id} className="flex flex-col overflow-hidden rounded-xl border border-border bg-ivory">
                  {imgUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={imgUrl} alt={p.name} className="h-44 w-full object-cover" />
                  )}
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <div className="flex flex-wrap gap-1.5">
                      {p.name.startsWith("SAMPLE — ") && <Badge>sample</Badge>}
                      <Badge variant={p.status === "published" ? "published" : p.status === "archived" ? "archived" : "default"}>
                        {p.status}
                      </Badge>
                      <Badge>{p.productType}</Badge>
                    </div>
                    <h3 className="font-serif text-lg font-bold">{p.name}</h3>
                    <div className="text-sm font-semibold">
                      {formatINR(p.sellingPrice)} {p.discountPercentage > 0 ? `(${p.discountPercentage}% off)` : ""}
                    </div>
                    <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
                      <Button variant="secondary" size="sm" onClick={() => openEdit(p)}>Edit</Button>
                      {p.status !== "published" ? (
                        <Button variant="secondary" size="sm" onClick={() => runAction(p.id, "publish")}>Publish</Button>
                      ) : (
                        <Button variant="secondary" size="sm" onClick={() => runAction(p.id, "unpublish")}>Unpublish</Button>
                      )}
                      <Button variant="secondary" size="sm" onClick={() => runAction(p.id, "duplicate")}>Duplicate</Button>
                      {p.status !== "archived" && (
                        <Button variant="secondary" size="sm" onClick={() => runAction(p.id, "archive")}>Archive</Button>
                      )}
                      <Button variant="danger" size="sm" onClick={() => setConfirmDeleteId(p.id)}>Delete</Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-dashed border-border-strong bg-surface p-6 text-center text-sm text-muted">
          <strong className="mb-1 block text-charcoal">Orders</strong>
          {stats.orders === 0 ? "No orders have been received yet." : `${stats.orders} order(s).`}
        </div>
        <div className="rounded-xl border border-dashed border-border-strong bg-surface p-6 text-center text-sm text-muted">
          <strong className="mb-1 block text-charcoal">Reviews</strong>
          {stats.reviews === 0 ? "No customer reviews yet." : `${stats.reviews} review(s).`}
        </div>
        <div className="rounded-xl border border-dashed border-border-strong bg-surface p-6 text-center text-sm text-muted">
          <strong className="mb-1 block text-charcoal">Coupons</strong>
          {stats.coupons === 0 ? "No coupons created yet." : `${stats.coupons} coupon(s).`}
        </div>
      </section>

      {confirmDeleteId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div role="dialog" aria-modal="true" className="w-full max-w-md rounded-xl border border-border bg-surface p-6 shadow-lg">
            <h3 className="mb-2 font-serif text-lg font-bold">Confirm Product Deletion</h3>
            <p className="mb-5 text-sm text-muted">
              Are you sure you want to delete this product? Products linked to historical orders will be archived instead.
            </p>
            <div className="flex justify-end gap-2.5">
              <Button variant="secondary" onClick={() => setConfirmDeleteId(null)}>Cancel</Button>
              <Button variant="danger" onClick={confirmDelete}>Confirm</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
