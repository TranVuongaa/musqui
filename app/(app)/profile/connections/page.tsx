import { Suspense } from "react";
import { requireWorkspace } from "@/lib/auth";
import { connections } from "@/lib/data/social";
import { socialConfig } from "@/lib/social/config";
import { ConnectionButtons, DisconnectButton } from "@/components/catalog/forms";
import { Panel } from "@/components/ui/panel";
async function Content({ searchParams }: { searchParams: Promise<{ connection?: string }> }) {
  const caller = await requireWorkspace();
  const accounts = await connections(caller.workspaceId), query = await searchParams;
  return <><h1 className="font-display text-h1 font-bold">Social connections</h1>{query.connection && <p role="status">{query.connection === "connected" ? "Account connected." : "Connection failed or expired. Please start again."}</p>}<Panel title="Connect a destination"><div className="grid gap-6 md:grid-cols-2">{(["facebook", "tiktok"] as const).map(platform => <ConnectionButtons key={platform} platform={platform} configured={!!socialConfig(platform)} admin={caller.isAdmin}/>)}</div><p className="mt-4 text-sm text-ink-muted">TikTok requires a verified media domain and app approval for public posting. Connecting an account does not publish anything. Disconnecting TikTok revokes this app’s access. Disconnecting a Facebook Page removes it from this workspace; you can also remove the app in Facebook settings.</p></Panel><Panel title="Connected accounts">{!accounts.length && <p>No social accounts connected.</p>}<div className="grid gap-4">{accounts.map(c => <div key={c.id} className="flex flex-wrap items-center justify-between gap-4 rounded-panel border border-line p-4"><div><h2 className="font-display font-semibold">{c.label}</h2><p>{c.platform} · {c.accountId}</p><p className="text-sm">Reconnect by {c.expiresAt.toISOString()}</p></div>{caller.isAdmin && <DisconnectButton id={c.id}/>}</div>)}</div></Panel></>;
}
export default function ConnectionsPage(props: { searchParams: Promise<{ connection?: string }> }) { return <Suspense fallback={<p>Loading connections…</p>}><Content {...props}/></Suspense>; }
