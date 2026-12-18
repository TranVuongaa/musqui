import { z } from "zod";
import { requiredConfig, type Platform } from "./config";
import { RevisionContent, type Destination } from "@/lib/catalog/validation";

/** Only explicit API rejections are safe failures. Network/parse errors may follow acceptance. */
export class ProviderRejected extends Error { constructor() { super("Platform refused the request. Check permissions and reconnect if needed."); } }
export async function api(url: string, init: RequestInit = {}) {
  const response = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(15_000), redirect: "error" });
  const value: unknown = await response.json();
  if (response.status >= 400 && response.status < 500) throw new ProviderRejected();
  if (!response.ok) throw new Error("Platform request outcome is unknown.");
  return value;
}
export async function tiktok(path: string, token: string, body: unknown = {}) {
  const value = z.object({ data: z.unknown(), error: z.object({ code: z.string() }) }).parse(await api(`https://open.tiktokapis.com/v2/${path}/`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(body) }));
  if (value.error.code !== "ok") throw new ProviderRejected();
  return value.data;
}
export const Creator = z.object({ creator_username: z.string(), creator_nickname: z.string(), privacy_level_options: z.array(z.string()), comment_disabled: z.boolean() });
export async function creatorInfo(token: string) { return Creator.parse(await tiktok("post/publish/creator_info/query", token)); }
export function photoBody(content: z.infer<typeof RevisionContent>, destination: z.infer<typeof Destination>, mediaUrl: string) {
  if (!destination.tiktok) throw new Error("Review TikTok settings first.");
  return { media_type: "PHOTO", post_mode: "DIRECT_POST", is_aigc: true, post_info: { description: content.caption, privacy_level: destination.tiktok.privacy, disable_comment: destination.tiktok.disableComment, auto_add_music: false, brand_content_toggle: destination.tiktok.paidPartnership, brand_organic_toggle: destination.tiktok.ownBrand }, source_info: { source: "PULL_FROM_URL", photo_images: [mediaUrl], photo_cover_index: 0 } };
}
export async function publish(platform: Platform, token: string, destination: z.infer<typeof Destination>, content: z.infer<typeof RevisionContent>, mediaUrl: string) {
  if (platform === "tiktok") {
    const data = z.object({ publish_id: z.string().min(1) }).parse(await tiktok("post/publish/content/init", token, photoBody(content, destination, mediaUrl)));
    return { status: "processing" as const, submissionId: data.publish_id };
  }
  const { version } = requiredConfig("facebook");
  const data = z.object({ id: z.string(), post_id: z.string().min(1) }).parse(await api(`https://graph.facebook.com/${version}/${encodeURIComponent(destination.accountId)}/photos`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ url: mediaUrl, caption: content.caption, published: true }) }));
  return { status: "published" as const, submissionId: data.id, postId: data.post_id };
}
export async function checkTikTok(token: string, submissionId: string) {
  const result = z.object({ status: z.enum(["PROCESSING_UPLOAD", "PROCESSING_DOWNLOAD", "SEND_TO_USER_INBOX", "PUBLISH_COMPLETE", "FAILED"]), publicaly_available_post_id: z.array(z.union([z.string(), z.number()])).optional() }).parse(await tiktok("post/publish/status/fetch", token, { publish_id: submissionId }));
  return { status: result.status === "PUBLISH_COMPLETE" ? "published" as const : result.status === "FAILED" ? "failed" as const : "processing" as const, postId: result.publicaly_available_post_id?.[0]?.toString() };
}


export async function revokeTikTok(token: string) {
  const config = requiredConfig("tiktok");
  const response = await fetch("https://open.tiktokapis.com/v2/oauth/revoke/", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_key: config.appId, client_secret: config.secret, token }),
    signal: AbortSignal.timeout(15_000), redirect: "error",
  });
  if (!response.ok) throw new ProviderRejected();
  const text = await response.text();
  if (text && Object.keys(z.record(z.string(), z.unknown()).parse(JSON.parse(text))).length) throw new ProviderRejected();
}
