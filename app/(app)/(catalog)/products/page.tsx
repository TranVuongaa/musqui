import Link from "next/link";
import Image from "next/image";
import { requireWorkspace } from "@/lib/auth";
import { listProducts } from "@/lib/data/catalog";
import { Photo } from "@/lib/catalog/validation";
import { toProductPhoto } from "@/lib/data/images";
import { ProductForm } from "@/components/catalog/forms";
import { Panel } from "@/components/ui/panel";
export default async function ProductsPage() {
  const { workspaceId } = await requireWorkspace();
  const products = await listProducts(workspaceId);
  return <><h1 className="font-display text-h1 font-bold">Products</h1><p className="text-ink-muted">Keep your product details ready. Turn any active product into a campaign.</p><Panel title="Your catalog"><div className="grid gap-4 md:grid-cols-2">{products.map(p => { const photo = toProductPhoto(Photo.parse(p.photo)); return <Link key={p.id} href={`/products/${p.id}`} className="flex min-w-0 gap-4 rounded-panel border border-line p-4 hover:bg-mint-soft">{photo && <Image src={photo.url} alt={p.name} width={80} height={80} unoptimized className="size-20 shrink-0 rounded-panel object-cover"/>}<div className="min-w-0"><h2 className="break-words font-display text-lead font-semibold">{p.name}</h2><p className="break-words text-sm">{p.sku}</p><p>{p.currency} {p.price.toFixed(2)}</p><p className="text-sm text-ink-muted">{p.archived ? "Archived" : "Active"}</p></div></Link>; })}</div>{!products.length && <p>No products yet. Add your first product below.</p>}{products.length === 100 && <p className="mt-4 text-sm">Showing the 100 most recently updated products.</p>}</Panel><Panel title="Add product"><ProductForm/></Panel></>;
}
