import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/components/register-form";

export const metadata: Metadata = { title: "Create Account" };

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-md px-5 py-16">
      <div className="rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <h1 className="mb-2 text-center font-serif text-2xl font-bold">Create your account</h1>
        <p className="mb-6 text-center text-sm text-muted">Keep your addresses and order details together.</p>
        <RegisterForm />
        <p className="mt-5 text-center text-sm text-muted">Already registered? <Link href="/login" className="font-semibold text-accent hover:underline">Sign in</Link></p>
      </div>
    </div>
  );
}
