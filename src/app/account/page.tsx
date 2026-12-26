import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { AccountProfileForm } from "@/components/account-profile-form";

export const metadata: Metadata = { title: "My Account" };

export default async function AccountPage() {
  const session = await getSession();
  return (
    <div>
      <h1 className="mb-2 font-serif text-3xl font-bold">Your account</h1>
      <p className="mb-6 text-sm text-muted">Manage your profile and delivery details.</p>
      <AccountProfileForm />
      {session?.customerId === null && <p className="mt-4 text-xs text-muted">Your account is ready. Order history will appear here after orders are associated with your account.</p>}
    </div>
  );
}
