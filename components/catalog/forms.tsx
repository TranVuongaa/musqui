"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, buttonStyles } from "@/components/ui/button";
import { focusRing } from "@/components/ui/styles";
import { uploadPhoto } from "@/components/studio/upload-photo";
import { approveAction, connectAction, createCampaignAction, creatorAction, disconnectAction, generateCampaignAction, recoverAction, resolvePublicationAction, saveProductAction, saveRevisionAction } from "@/app/(app)/(catalog)/actions";

export const fieldClass = `w-full rounded-panel border border-line bg-cream px-4 py-2 text-body ${focusRing}`;
function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="flex min-w-0 flex-col gap-2 text-sm font-medium">{label}{children}</label>; }
function Notice({ text }: { text: string }) { return <p role="status" className="text-sm text-ink-muted">{text}</p>; }
function useTask() {
  const [message, setMessage] = useState(""); const [pending, start] = useTransition(); const router = useRouter();
  function run(work: () => Promise<{ error?: string } | void>) { start(async () => { setMessage(""); try { const result = await work(); if (result?.error) setMessage(result.error); else router.refresh(); } catch { setMessage("Request failed. Please try again."); } }); }
  return { message, pending, run, router };
}
export type ProductFormValue = { id: string; version: number; name: string; sku: string; description: string; price: string; currency: string; archived: boolean; publicId: string };
export function ProductForm({ product }: { product?: ProductFormValue }) {
  const task = useTask(); const [publicId, setPublicId] = useState(product?.publicId ?? ""); const [uploading, setUploading] = useState(false); const [uploadError, setUploadError] = useState("");
  return <form className="grid gap-4" onSubmit={e => { e.preventDefault(); const data = new FormData(e.currentTarget); task.run(async () => { const result = await saveProductAction({ id: product?.id, version: product?.version, name: data.get("name"), sku: data.get("sku"), description: data.get("description"), price: data.get("price"), currency: data.get("currency"), archived: data.get("archived") === "on", publicId }); if (result.id) task.router.push(`/products/${result.id}`); return result; }); }}>
    <div className="grid gap-4 md:grid-cols-2"><Field label="Product name"><input className={fieldClass} name="name" required maxLength={120} defaultValue={product?.name}/></Field><Field label="SKU"><input className={fieldClass} name="sku" required maxLength={64} defaultValue={product?.sku}/></Field><Field label="Price"><input className={fieldClass} name="price" required inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,2})?" defaultValue={product?.price}/></Field><Field label="Currency"><input className={fieldClass} name="currency" required maxLength={3} placeholder="VND, USD…" defaultValue={product?.currency}/></Field></div>
    <Field label="Description"><textarea className={fieldClass} name="description" rows={4} maxLength={2000} defaultValue={product?.description}/></Field>
    <Field label="Primary photo · JPG, PNG or WebP · up to 10 MB"><input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading || task.pending} onChange={async e => { const file = e.target.files?.[0]; if (!file) return; if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) { setUploadError("Choose a JPG, PNG or WebP up to 10 MB."); return; } setUploading(true); setUploadError(""); try { setPublicId(await uploadPhoto(file)); } catch { setUploadError("Upload failed. Please try again."); } finally { setUploading(false); } }}/></Field>
    <Notice text={uploadError || (uploading ? "Uploading photo…" : publicId.startsWith("sample/") ? "Demo placeholder · upload your own photo before saving." : publicId ? "Photo ready" : "Add your product photo to continue.")}/>
    <label className="flex gap-2"><input name="archived" type="checkbox" defaultChecked={product?.archived}/>Archived · keep history and stop new campaigns</label>
    <Button type="submit" variant="action" pending={task.pending} disabled={uploading || (!publicId || publicId.startsWith("sample/"))}>Save product</Button><Notice text={task.message}/>
  </form>;
}
export function CampaignForm({ productId, name }: { productId: string; name: string }) {
  const task = useTask(); const [key, setKey] = useState<string>();
  return <form className="grid gap-4" onSubmit={e => { e.preventDefault(); const title = new FormData(e.currentTarget).get("title"); const idempotencyKey = key ?? crypto.randomUUID(); setKey(idempotencyKey); task.run(async () => { const result = await createCampaignAction({ title, productId, idempotencyKey }); if (result.id) task.router.push(`/campaigns/${result.id}`); return result; }); }}><Field label="Campaign title"><input className={fieldClass} name="title" defaultValue={name} maxLength={120} required/></Field><Button type="submit" variant="action" pending={task.pending}>Create campaign</Button><Notice text={task.message}/></form>;
}
export function GenerateForm({ campaignId, maxVariations }: { campaignId: string; maxVariations: number }) {
  const task = useTask();
  return <form className="grid gap-4" onSubmit={e => { e.preventDefault(); const data = new FormData(e.currentTarget); task.run(async () => { const result = await generateCampaignAction({ campaignId, prompt: data.get("prompt"), variations: Number(data.get("variations")) }); if (result.chatId) task.router.push(`/c/${result.chatId}`); return result; }); }}><Field label="Describe the ad"><textarea className={fieldClass} name="prompt" maxLength={500} rows={4} required/></Field><Field label="Variations · one generation per image"><select name="variations" className={fieldClass}>{Array.from({ length: maxVariations }, (_, i) => <option key={i+1}>{i+1}</option>)}</select></Field><Button type="submit" variant="action" pending={task.pending} disabled={maxVariations === 0}>Generate campaign images</Button><Notice text={task.message}/></form>;
}
export type ConnectionView = { id: string; platform: "facebook" | "tiktok"; accountId: string; label: string; expiresAt: string };
export function RevisionForm({ campaignId, version, assets, connections }: { campaignId: string; version: number; assets: { id: string; label: string }[]; connections: ConnectionView[] }) {
  const task = useTask(); const [creator, setCreator] = useState<{ creator_nickname: string; privacy_level_options: string[]; comment_disabled: boolean }>(); const [tiktokId, setTikTokId] = useState(""); const [privacy, setPrivacy] = useState("");
  return <form className="grid gap-4" onSubmit={e => { e.preventDefault(); const data = new FormData(e.currentTarget); task.run(() => saveRevisionAction({ campaignId, version, assetId: data.get("assetId"), caption: data.get("caption"), format: data.get("format"), connectionIds: [...data.getAll("facebook"), ...(tiktokId ? [tiktokId] : [])], ...(tiktokId ? { tiktok: { privacy, disableComment: creator?.comment_disabled || data.get("disableComment") === "on", ownBrand: data.get("ownBrand") === "on", paidPartnership: data.get("paidPartnership") === "on" } } : {}) })); }}>
    <Field label="Image"><select name="assetId" className={fieldClass} required>{assets.map(a => <option key={a.id} value={a.id}>{a.label}</option>)}</select></Field><Field label="Format"><select name="format" className={fieldClass}><option>4:5</option><option>1:1</option></select></Field><Field label="Caption"><textarea className={fieldClass} name="caption" maxLength={2200} rows={4} required/></Field>
    <fieldset className="grid gap-2"><legend className="mb-2 font-display font-semibold">Facebook Pages</legend>{connections.filter(c => c.platform === "facebook").map(c => <label key={c.id} className="flex gap-2"><input name="facebook" value={c.id} type="checkbox"/>{c.label}</label>)}</fieldset>
    <Field label="TikTok account"><select className={fieldClass} value={tiktokId} onChange={e => { const id = e.target.value; setTikTokId(id); setCreator(undefined); setPrivacy(""); if (id) task.run(async () => { const result = await creatorAction(id); if (result.creator) setCreator(result.creator); return result; }); }}><option value="">Do not post to TikTok</option>{connections.filter(c => c.platform === "tiktok").map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select></Field>
    {creator && <fieldset className="grid gap-3"><legend className="font-display">Posting as {creator.creator_nickname}</legend><Field label="Who can see this post?"><select className={fieldClass} value={privacy} onChange={e => setPrivacy(e.target.value)} required><option value="">Choose privacy</option>{creator.privacy_level_options.map(v => <option key={v}>{v}</option>)}</select></Field><label><input name="disableComment" type="checkbox" disabled={creator.comment_disabled} defaultChecked={creator.comment_disabled}/> Disable comments</label><label><input name="ownBrand" type="checkbox"/> Promote my own business</label><label><input name="paidPartnership" type="checkbox"/> Paid partnership with another business</label><p className="text-sm text-ink-muted">This image will be labeled as AI-generated. No music is added.</p></fieldset>}
    <Button type="submit" variant="action" pending={task.pending} disabled={!assets.length || !connections.length || (!!tiktokId && (!creator || !privacy))}>Save revision for review</Button><Notice text={task.message}/><Link href="/profile/connections" className="underline">Manage social connections</Link>
  </form>;
}
export function ApproveForm({ revisionId, tiktok }: { revisionId: string; tiktok: { id: string; privacy: string; disableComment: boolean }[] }) {
  const task = useTask();
  const [ready, setReady] = useState(!tiktok.length);
  const [creatorMessage, setCreatorMessage] = useState(tiktok.length ? "Checking current TikTok account settings…" : "");
  const settings = JSON.stringify(tiktok);
  useEffect(() => {
    let cancelled = false;
    const targets: { id: string; privacy: string; disableComment: boolean }[] = JSON.parse(settings);
    if (!targets.length) return;
    Promise.all(targets.map(async target => {
      const result = await creatorAction(target.id);
      if (!result.creator || !result.creator.privacy_level_options.includes(target.privacy) || (result.creator.comment_disabled && !target.disableComment)) throw new Error("TikTok settings changed. Prepare a new revision with current settings.");
      return result.creator.creator_nickname;
    })).then(names => { if (!cancelled) { setReady(true); setCreatorMessage(`TikTok account confirmed · ${names.join(", ")}`); } }).catch(() => { if (!cancelled) { setReady(false); setCreatorMessage("TikTok settings could not be confirmed. Reconnect or prepare a new revision."); } });
    return () => { cancelled = true; };
  }, [settings]);
  return <form className="grid gap-3" onSubmit={e => { e.preventDefault(); const consent = new FormData(e.currentTarget).get("consent") === "on"; task.run(() => approveAction({ revisionId, consent })); }}><label className="flex items-start gap-2"><input type="checkbox" name="consent" required/>I approve this exact image, caption and destinations, and consent to upload and publish now.</label><p className="text-sm">For TikTok, by posting you agree to its <a className="underline" href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en" target="_blank" rel="noreferrer">Music Usage Confirmation</a> and <a className="underline" href="https://www.tiktok.com/legal/page/global/bc-policy/en" target="_blank" rel="noreferrer">Branded Content Policy</a>.</p><Notice text={creatorMessage}/><Button type="submit" variant="action" pending={task.pending} disabled={!ready}>Approve and publish</Button><Notice text={task.message}/></form>;
}
export function ConnectionButtons({ platform, configured, admin }: { platform: "facebook" | "tiktok"; configured: boolean; admin: boolean }) {
  const task = useTask(); return <div className="grid gap-2"><Button disabled={!configured || !admin} pending={task.pending} onClick={() => task.run(async () => { const result = await connectAction(platform); if (result.url) window.location.assign(result.url); return result; })}>Connect {platform === "facebook" ? "Facebook Pages" : "TikTok"}</Button><Notice text={task.message || (!configured ? "Provider setup is required before connecting." : !admin ? "Ask a workspace administrator to connect an account." : "Authorize the account you want to publish to.")}/></div>;
}
export function DisconnectButton({ id }: { id: string }) { const task = useTask(); return <div><Button pending={task.pending} onClick={() => task.run(() => disconnectAction(id))}>Disconnect</Button><Notice text={task.message}/></div>; }
export function RecoveryButton() { const task = useTask(); return <div><Button pending={task.pending} onClick={() => task.run(() => recoverAction())}>Check publication status</Button><Notice text={task.message}/></div>; }
export function PublicationPoll({ active }: { active: boolean }) { const router = useRouter(); useEffect(() => { if (!active) return; const timer = setInterval(() => router.refresh(), 10_000); return () => clearInterval(timer); }, [active, router]); return null; }
export function ResolveForm({ id }: { id: string }) { const task = useTask(); return <form className="grid gap-2" onSubmit={e => { e.preventDefault(); const data = new FormData(e.currentTarget); task.run(() => resolvePublicationAction({ id, published: data.get("outcome") === "published", postId: data.get("postId") || undefined, confirmed: data.get("confirmed") === "on" })); }}><Field label="Outcome checked on platform"><select name="outcome" className={fieldClass}><option value="published">Published</option><option value="failed">Not published</option></select></Field><Field label="Platform post ID if published"><input name="postId" className={fieldClass}/></Field><label><input type="checkbox" name="confirmed" required/> I checked this account and confirmed the outcome.</label><Button type="submit" pending={task.pending}>Record outcome</Button><Notice text={task.message}/></form>; }
export function StudioLink({ chatId }: { chatId: string }) { return <Link href={`/c/${chatId}`} className={buttonStyles("secondary")}>Open creative Studio</Link>; }
