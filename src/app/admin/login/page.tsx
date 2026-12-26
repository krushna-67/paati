import type { Metadata } from "next";
import { BRAND_NAME } from "@/lib/config";
import { AdminLoginForm } from "@/components/admin-login-form";

export const metadata: Metadata = {
  title: "Admin Sign In"
};

export default function AdminLoginPage() {
  return (
    <div className="mx-auto max-w-md px-5 py-20">
      <div className="rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <div className="mb-6 text-center">
          <div className="text-4xl font-bold text-accent">{BRAND_NAME}</div>
          <h1 className="mt-2 font-serif text-xl font-bold">Admin Console Sign In</h1>
          <p className="mt-1 text-xs text-muted">
            Protected area. Sign in with your configured administrator account.
          </p>
        </div>
        <AdminLoginForm />
      </div>
    </div>
  );
}
