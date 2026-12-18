import { z } from "zod";
import { requiredConfig, type Platform } from "./config";
import { api, creatorInfo } from "./providers";
export const Tokens = z.object({ accessToken: z.string().min(1), refreshToken: z.string().optional() });
export function authorizationUrl(platform: Platform, state: string) {
  const c = requiredConfig(platform);
  const url = new URL(platform === "facebook" ? `https://www.facebook.com/${c.version}/dialog/oauth` : "https://www.tiktok.com/v2/auth/authorize/");
  const params = platform === "facebook" ? { client_id: c.appId, scope: "pages_show_list,pages_read_engagement,pages_manage_posts" } : { client_key: c.appId, scope: "user.info.basic,video.publish" };
  for (const [key, value] of Object.entries({ ...params, redirect_uri: c.redirectUri, response_type: "code", state })) url.searchParams.set(key, value);
  return url.toString();
}
export async function exchangeCode(platform: Platform, code: string) {
  const c = requiredConfig(platform);
  if (platform === "tiktok") {
    const token = z.object({ access_token: z.string(), refresh_token: z.string(), expires_in: z.number().positive(), open_id: z.string(), scope: z.string() }).parse(await api("https://open.tiktokapis.com/v2/oauth/token/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_key: c.appId, client_secret: c.secret, code, grant_type: "authorization_code", redirect_uri: c.redirectUri }) }));
    if (!token.scope.split(",").includes("video.publish")) throw new Error("Publishing permission was not granted.");
    const creator = await creatorInfo(token.access_token);
    return [{ accountId: token.open_id, label: creator.creator_nickname, token: { accessToken: token.access_token, refreshToken: token.refresh_token }, expiresAt: new Date(Date.now() + token.expires_in * 1000) }];
  }
  const tokenUrl = new URL(`https://graph.facebook.com/${c.version}/oauth/access_token`);
  for (const [key, value] of Object.entries({ client_id: c.appId, client_secret: c.secret, redirect_uri: c.redirectUri, code })) tokenUrl.searchParams.set(key, value);
  const token = z.object({ access_token: z.string(), expires_in: z.number().positive() }).parse(await api(tokenUrl.toString()));
  const pageSchema = z.object({ id: z.string(), name: z.string(), access_token: z.string(), tasks: z.array(z.string()) });
  const pages: z.infer<typeof pageSchema>[] = [];
  let after: string | undefined;
  for (let i = 0; i < 20; i++) {
    const url = new URL(`https://graph.facebook.com/${c.version}/me/accounts`);
    url.searchParams.set("fields", "id,name,access_token,tasks"); url.searchParams.set("limit", "100");
    if (after) url.searchParams.set("after", after);
    const result = z.object({ data: z.array(pageSchema), paging: z.object({ next: z.string().optional(), cursors: z.object({ after: z.string().optional() }).optional() }).optional() }).parse(await api(url.toString(), { headers: { Authorization: `Bearer ${token.access_token}` } }));
    pages.push(...result.data);
    if (!result.paging?.next) break;
    after = result.paging.cursors?.after;
    if (!after || i === 19) throw new Error("Too many Pages. Narrow the Pages granted to this app.");
  }
  return pages.filter(p => p.tasks.includes("CREATE_CONTENT") || p.tasks.includes("MANAGE")).map(p => ({ accountId: p.id, label: p.name, token: { accessToken: p.access_token }, expiresAt: new Date(Date.now() + token.expires_in * 1000) }));
}
