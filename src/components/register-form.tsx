"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password })
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Unable to create your account.");
      router.replace("/account");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to create your account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <div role="alert" className="rounded-md border border-[#f0b8b3] bg-[#fbe8e6] px-4 py-2.5 text-sm text-danger">{error}</div>}
      <div>
        <label htmlFor="register-name" className="mb-1 block text-xs font-semibold">Full name</label>
        <Input id="register-name" autoComplete="name" minLength={2} maxLength={100} required value={name} onChange={(event) => setName(event.target.value)} />
      </div>
      <div>
        <label htmlFor="register-email" className="mb-1 block text-xs font-semibold">Email</label>
        <Input id="register-email" type="email" autoComplete="email" maxLength={160} required value={email} onChange={(event) => setEmail(event.target.value)} />
      </div>
      <div>
        <label htmlFor="register-password" className="mb-1 block text-xs font-semibold">Password</label>
        <Input id="register-password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} />
        <p className="mt-1 text-xs text-muted">Use at least 12 characters.</p>
      </div>
      <Button type="submit" disabled={loading} className="w-full">{loading ? "Creating account…" : "Create account"}</Button>
    </form>
  );
}
