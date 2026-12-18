import Image from "next/image";
import { notFound } from "next/navigation";
import { requireWorkspace } from "@/lib/auth";
import { findProduct } from "@/lib/data/catalog";
import { Photo } from "@/lib/catalog/validation";
import { toProductPhoto } from "@/lib/data/images";
import { CampaignForm, ProductForm } from "@/components/catalog/forms";
import { Panel } from "@/components/ui/panel";
export default async function ProductPage({ params }: { params: Promise<{ productId: string }> }) {
  const { workspaceId } = await requireWorkspace();
  const product = await findProduct(workspaceId, (await params).productId);
  if (!product) notFound();
  const stored = Photo.parse(product.photo), image = toProductPhoto(stored);
  return <><h1 className="break-words font-display text-h1 font-bold">{product.name}</h1><div className="grid gap-6 md:grid-cols-2"><Panel title="Product details">{image && <Image src={image.url} alt={product.name} width={400} height={400} unoptimized className="mb-4 aspect-square w-full rounded-panel object-contain"/>}<ProductForm product={{ id: product.id, version: product.version, name: product.name, sku: product.sku, description: product.description, price: product.price.toString(), currency: product.currency, archived: product.archived, publicId: stored.publicId }}/></Panel><Panel title="Create campaign">{product.archived ? <p>Activate this product to create a new campaign.</p> : <CampaignForm productId={product.id} name={product.name}/>}</Panel></div></>;
}
