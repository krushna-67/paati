"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LoginForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const result = await response.json() as { error?: string; redirectTo?: string };
      if (!response.ok) throw new Error(result.error || "Unable to sign in.");
      const requested = searchParams.get("callbackUrl");
      const safeRequested = requested?.startsWith("/") && !requested.startsWith("//") ? requested : null;
      router.replace(safeRequested || result.redirectTo || "/account");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      {googleEnabled && (
        <button type="button" onClick={() => signIn("google", { callbackUrl: "/account" })} className="flex w-full justify-center rounded-md border border-border-strong bg-white px-4 py-2.5 text-sm font-semibold hover:bg-ivory">
          Continue with Google
        </button>
      )}
      <form onSubmit={submit} className="space-y-4">
        {error && <div role="alert" className="rounded-md border border-[#f0b8b3] bg-[#fbe8e6] px-4 py-2.5 text-sm text-danger">{error}</div>}
        <div>
          <label htmlFor="login-email" className="mb-1 block text-xs font-semibold">Email</label>
          <Input id="login-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        </div>
        <div>
          <label htmlFor="login-password" className="mb-1 block text-xs font-semibold">Password</label>
          <Input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
          <Link href="/forgot-password" className="mt-2 inline-block text-xs font-semibold text-accent hover:underline">Forgot password?</Link>
        </div>
        <Button type="submit" disabled={loading} className="w-full">{loading ? "Signing in…" : "Sign in"}</Button>
      </form>
    </div>
  );
}
