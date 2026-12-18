import { Suspense } from "react";
import Link from "next/link";
import { SiteHeader } from "../_components/site-header";
import { requireWorkspace } from "@/lib/auth";
async function Content({ children }: { children: React.ReactNode }) {
  await requireWorkspace();
  return <div className="mx-auto flex w-full max-w-360 flex-1 flex-col gap-6 p-4 md:p-6"><SiteHeader accountMenu="always"/><nav aria-label="Catalog" className="flex flex-wrap gap-4 text-sm"><Link href="/products" className="underline">Products</Link><Link href="/campaigns" className="underline">Campaigns</Link><Link href="/profile/connections" className="underline">Social connections</Link></nav>{children}</div>;
}
export default function CatalogLayout({ children }: { children: React.ReactNode }) { return <Suspense fallback={<p className="p-6">Loading workspace…</p>}><Content>{children}</Content></Suspense>; }
