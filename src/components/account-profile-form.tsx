"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Profile { name: string; email: string; phone: string }

export function AccountProfileForm() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/account/profile", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load profile.");
        const data = await response.json() as { profile: Profile };
        setProfile(data.profile);
      })
      .catch((error: unknown) => setMessage(error instanceof Error ? error.message : "Unable to load profile."))
      .finally(() => setLoading(false));
  }, []);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!profile) return;
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile)
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Unable to save profile.");
      setMessage("Your profile has been saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save profile.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-sm text-muted">Loading profile…</p>;
  if (!profile) return <p role="alert" className="text-sm text-danger">{message || "Unable to load profile."}</p>;
  return (
    <form onSubmit={save} className="max-w-xl space-y-4 rounded-xl border border-border bg-surface p-6">
      {message && <p role="status" className="text-sm text-muted">{message}</p>}
      <div>
        <label htmlFor="account-name" className="mb-1 block text-xs font-semibold">Full name</label>
        <Input id="account-name" required minLength={2} maxLength={100} value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} />
      </div>
      <div>
        <label htmlFor="account-email" className="mb-1 block text-xs font-semibold">Email</label>
        <Input id="account-email" type="email" value={profile.email} readOnly aria-readonly="true" />
        <p className="mt-1 text-xs text-muted">Contact support if you need to change your sign-in email.</p>
      </div>
      <div>
        <label htmlFor="account-phone" className="mb-1 block text-xs font-semibold">Indian mobile number</label>
        <Input id="account-phone" type="tel" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} placeholder="+91 98765 43210" />
      </div>
      <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save profile"}</Button>
    </form>
  );
}
