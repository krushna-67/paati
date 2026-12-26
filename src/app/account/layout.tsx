import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LogoutButton } from "@/components/logout-button";

export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login?callbackUrl=/account");
  if (session.role !== "CUSTOMER") redirect(session.role === "ADMIN" || session.role === "SUPER_ADMIN" ? "/admin" : "/login");
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 md:grid-cols-[220px_1fr]">
      <aside className="space-y-2">
        <p className="mb-3 text-sm text-muted">Signed in as {session.email}</p>
        <Link href="/account" className="block rounded-md px-3 py-2 text-sm font-semibold hover:bg-ivory-deep">Account profile</Link>
        <Link href="/account/addresses" className="block rounded-md px-3 py-2 text-sm font-semibold hover:bg-ivory-deep">Delivery addresses</Link>
        <Link href="/account/orders" className="block rounded-md px-3 py-2 text-sm font-semibold hover:bg-ivory-deep">Order history</Link>
        <LogoutButton />
      </aside>
      <section className="min-w-0">{children}</section>
    </div>
  );
}
