"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Address {
  id: number;
  label: "HOME" | "WORK" | "OTHER";
  recipientName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  landmark: string;
  city: string;
  state: string;
  postalCode: string;
  isDefault: boolean;
}

type AddressInput = Omit<Address, "id">;
const blank: AddressInput = { label: "HOME", recipientName: "", phone: "", addressLine1: "", addressLine2: "", landmark: "", city: "", state: "", postalCode: "", isDefault: false };

export function AccountAddresses() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [form, setForm] = useState<AddressInput>(blank);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function refresh() {
    const response = await fetch("/api/account/addresses", { cache: "no-store" });
    if (!response.ok) throw new Error("Unable to load addresses.");
    const data = await response.json() as { addresses: Address[] };
    setAddresses(data.addresses);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/account/addresses", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load addresses.");
        return await response.json() as { addresses: Address[] };
      })
      .then((data) => { if (active) setAddresses(data.addresses); })
      .catch((error: unknown) => { if (active) setMessage(error instanceof Error ? error.message : "Unable to load addresses."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function edit(address: Address) {
    setEditingId(address.id);
    setForm({
      label: address.label,
      recipientName: address.recipientName,
      phone: address.phone,
      addressLine1: address.addressLine1,
      addressLine2: address.addressLine2,
      landmark: address.landmark,
      city: address.city,
      state: address.state,
      postalCode: address.postalCode,
      isDefault: address.isDefault
    });
    setMessage("");
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(editingId ? `/api/account/addresses/${editingId}` : "/api/account/addresses", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Unable to save address.");
      setForm(blank);
      setEditingId(null);
      await refresh();
      setMessage("Address saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save address.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: number) {
    const response = await fetch(`/api/account/addresses/${id}`, { method: "DELETE" });
    if (!response.ok) {
      setMessage("Unable to remove address.");
      return;
    }
    await refresh();
  }

  const field = (key: keyof AddressInput, label: string, required = true) => (
    <div>
      <label htmlFor={`address-${key}`} className="mb-1 block text-xs font-semibold">{label}</label>
      <Input id={`address-${key}`} required={required} value={form[key] as string} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
    </div>
  );

  return (
    <div className="space-y-6">
      {loading ? <p className="text-sm text-muted">Loading addresses…</p> : addresses.length === 0 ? <p className="text-sm text-muted">No delivery addresses saved yet.</p> : (
        <div className="grid gap-3 sm:grid-cols-2">
          {addresses.map((address) => (
            <article key={address.id} className="rounded-xl border border-border bg-surface p-4">
              <div className="mb-2 flex justify-between gap-2"><strong>{address.label}{address.isDefault ? " · Default" : ""}</strong><span className="text-xs text-muted">{address.phone}</span></div>
              <p className="text-sm">{address.recipientName}<br />{address.addressLine1}{address.addressLine2 ? `, ${address.addressLine2}` : ""}{address.landmark ? `, ${address.landmark}` : ""}<br />{address.city}, {address.state} {address.postalCode}<br />India</p>
              <div className="mt-3 flex gap-2"><Button size="sm" variant="secondary" onClick={() => edit(address)}>Edit</Button><Button size="sm" variant="danger" onClick={() => remove(address.id)}>Remove</Button></div>
            </article>
          ))}
        </div>
      )}

      <form onSubmit={save} className="grid max-w-2xl gap-4 rounded-xl border border-border bg-surface p-5 sm:grid-cols-2">
        <h2 className="font-serif text-xl font-bold sm:col-span-2">{editingId ? "Edit address" : "Add delivery address"}</h2>
        <div>
          <label htmlFor="address-label" className="mb-1 block text-xs font-semibold">Address type</label>
          <select id="address-label" value={form.label} onChange={(event) => setForm({ ...form, label: event.target.value as AddressInput["label"] })} className="w-full rounded-md border border-border-strong bg-white px-3 py-2 text-sm"><option value="HOME">Home</option><option value="WORK">Work</option><option value="OTHER">Other</option></select>
        </div>
        {field("recipientName", "Recipient name")}
        {field("phone", "Indian mobile number")}
        {field("addressLine1", "House / building / street")}
        {field("addressLine2", "Area / locality", false)}
        {field("landmark", "Landmark (optional)", false)}
        {field("city", "City")}
        {field("state", "State")}
        {field("postalCode", "PIN code")}
        <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={form.isDefault} onChange={(event) => setForm({ ...form, isDefault: event.target.checked })} />Make this my default address</label>
        {message && <p role="status" className="text-sm text-muted sm:col-span-2">{message}</p>}
        <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Save changes" : "Save address"}</Button>{editingId && <Button type="button" variant="secondary" onClick={() => { setEditingId(null); setForm(blank); }}>Cancel</Button>}</div>
      </form>
    </div>
  );
}
