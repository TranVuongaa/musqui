import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireWorkspace, getEntitlements } from "@/lib/auth";
import { findCampaign } from "@/lib/data/catalog";
import { connections } from "@/lib/data/social";
import { RevisionContent } from "@/lib/catalog/validation";
import { publicationImageUrl } from "@/lib/data/images";
import { Panel } from "@/components/ui/panel";
import { ApproveForm, GenerateForm, PublicationPoll, RecoveryButton, ResolveForm, RevisionForm, StudioLink } from "@/components/catalog/forms";
export default async function CampaignPage({ params }: { params: Promise<{ campaignId: string }> }) {
  const caller = await requireWorkspace();
  const campaign = await findCampaign(caller.workspaceId, (await params).campaignId);
  if (!campaign) notFound();
  const [accounts, entitlements] = await Promise.all([connections(caller.workspaceId), getEntitlements()]);
  const snapshot = z.object({ name: z.string(), sku: z.string(), price: z.string(), currency: z.string(), photo: z.object({ publicId: z.string() }) }).parse(campaign.snapshot);
  const assets = campaign.chat?.assets ?? [];
  const active = campaign.revisions.some(r => r.publications.some(p => ["queued", "submitting", "processing"].includes(p.status)));
  return <><PublicationPoll active={active}/><h1 className="break-words font-display text-h1 font-bold">{campaign.title}</h1><p>{snapshot.name} · {snapshot.sku} · {snapshot.currency} {snapshot.price}</p><Link href={`/products/${campaign.productId}`} className="underline">View product</Link>
    {!campaign.chatId ? <Panel title="Creative brief">{snapshot.photo.publicId.startsWith("sample/") ? <p>This demo uses a placeholder photo. Upload a real photo on the product and create a new campaign to generate images.</p> : <GenerateForm campaignId={campaign.id} maxVariations={entitlements.maxVariations}/>}</Panel> : <><StudioLink chatId={campaign.chatId}/><Panel title="Campaign images"><div className="grid grid-cols-2 gap-4 md:grid-cols-4">{assets.map((a, i) => <figure key={a.id}><Image src={publicationImageUrl({ publicId: a.publicId, headline: a.headline, direction: a.generation?.direction ?? null, format: "4:5" })} alt={`Campaign image ${i+1}`} width={270} height={338} unoptimized className="w-full rounded-panel"/><figcaption>Image {i+1}</figcaption></figure>)}</div>{!assets.length && <p>No completed images yet. Open Studio to check generation status.</p>}</Panel><Panel title="Prepare a revision"><p className="mb-4 text-sm text-ink-muted">Saving a new revision cancels queued posts from older revisions. Posts already sent keep their original approved content.</p><RevisionForm campaignId={campaign.id} version={campaign.version} assets={assets.map((a, i) => ({ id: a.id, label: `Image ${i+1}` }))} connections={accounts.map(c => ({ ...c, expiresAt: c.expiresAt.toISOString() }))}/></Panel></>}
    {caller.isAdmin && <RecoveryButton/>}
    {campaign.revisions.map(revision => { const content = RevisionContent.parse(revision.content); return <Panel key={revision.id} title={`Revision ${revision.version}`}><div className="grid gap-6 md:grid-cols-2"><Image src={publicationImageUrl(content)} alt={`Approved content preview for revision ${revision.version}`} width={540} height={content.format === "1:1" ? 540 : 675} unoptimized className="w-full rounded-panel"/><div className="grid content-start gap-4"><p className="whitespace-pre-wrap break-words">{content.caption}</p><p>Format {content.format}</p><ul className="grid gap-2">{content.destinations.map(d => <li key={d.connectionId}>{d.platform} · {d.label} ({d.accountId}){d.tiktok && <p className="text-sm">Privacy {d.tiktok.privacy} · comments {d.tiktok.disableComment ? "off" : "on"} · own business {d.tiktok.ownBrand ? "yes" : "no"} · paid partnership {d.tiktok.paidPartnership ? "yes" : "no"} · AI-generated</p>}</li>)}</ul>{revision.approvedAt ? <p>Approved · {revision.approvedAt.toISOString()}</p> : revision.version !== campaign.version ? <p>Superseded by a newer revision.</p> : caller.isAdmin ? <ApproveForm revisionId={revision.id} tiktok={content.destinations.flatMap(d => d.tiktok ? [{ id: d.connectionId, privacy: d.tiktok.privacy, disableComment: d.tiktok.disableComment }] : [])}/> : <p>Waiting for a workspace administrator to approve.</p>}{revision.publications.map(p => <div key={p.id} className="grid gap-2 rounded-panel border border-line p-3"><p>{content.destinations.find(d => d.connectionId === p.connectionId)?.label} · {p.status}</p>{p.postId && <p className="break-all text-sm">Post ID {p.postId}</p>}{p.error && <p className="text-sm">{p.error}</p>}{p.status === "unknown" && caller.isAdmin && <ResolveForm id={p.id}/>}</div>)}</div></div></Panel>; })}
  </>;
}
