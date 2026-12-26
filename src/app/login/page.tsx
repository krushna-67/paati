import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { BRAND_NAME } from "@/lib/config";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Sign In" };

export default function LoginPage() {
  const googleEnabled = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
  return (
    <div className="mx-auto max-w-md px-5 py-16">
      <div className="rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <div className="mb-6 text-center">
          <div className="text-4xl font-bold text-accent">{BRAND_NAME}</div>
          <h1 className="mt-2 font-serif text-2xl font-bold">Welcome back</h1>
          <p className="mt-1 text-sm text-muted">Sign in to manage your पाटी account.</p>
        </div>
        <Suspense fallback={<p className="text-center text-sm text-muted">Loading sign in…</p>}>
          <LoginForm googleEnabled={googleEnabled} />
        </Suspense>
        <p className="mt-5 text-center text-sm text-muted">New to पाटी? <Link href="/register" className="font-semibold text-accent hover:underline">Create an account</Link></p>
      </div>
    </div>
  );
}
