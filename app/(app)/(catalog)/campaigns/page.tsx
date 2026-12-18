import Link from "next/link";
import { requireWorkspace } from "@/lib/auth";
import { listCampaigns } from "@/lib/data/catalog";
import { Panel } from "@/components/ui/panel";
export default async function CampaignsPage() {
  const { workspaceId } = await requireWorkspace();
  const campaigns = await listCampaigns(workspaceId);
  return <><h1 className="font-display text-h1 font-bold">Campaigns</h1><p className="text-ink-muted">Create, review and publish product stories.</p><Panel title="Your campaigns"><div className="grid gap-3">{campaigns.map(c => <Link key={c.id} href={`/campaigns/${c.id}`} className="flex flex-wrap justify-between gap-2 rounded-panel border border-line p-4 hover:bg-mint-soft"><span className="break-words font-display font-semibold">{c.title}</span><span className="text-sm">{!c.chatId ? "Ready for creative brief" : c.version ? `Revision ${c.version}` : "Choose an image for review"}</span></Link>)}</div>{!campaigns.length && <p>No campaigns yet. <Link className="underline" href="/products">Choose a product to begin.</Link></p>}{campaigns.length === 100 && <p>Showing the 100 newest campaigns.</p>}</Panel></>;
}
