import type { Metadata } from "next";
import { AccountAddresses } from "@/components/account-addresses";

export const metadata: Metadata = { title: "Delivery Addresses" };

export default function AccountAddressesPage() {
  return (
    <div>
      <h1 className="mb-2 font-serif text-3xl font-bold">Delivery addresses</h1>
      <p className="mb-6 text-sm text-muted">Save Indian delivery addresses for future orders.</p>
      <AccountAddresses />
    </div>
  );
}
