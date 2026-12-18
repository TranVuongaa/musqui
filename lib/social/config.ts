import { z } from "zod";
export type Platform = "facebook" | "tiktok";
export function socialConfig(platform: Platform) {
  const origin = z.url().refine(v => new URL(v).protocol === "https:" && new URL(v).pathname === "/").safeParse(process.env.APP_ORIGIN);
  const key = process.env.SOCIAL_TOKEN_KEY;
  const appId = platform === "facebook" ? process.env.FACEBOOK_APP_ID : process.env.TIKTOK_CLIENT_KEY;
  const secret = platform === "facebook" ? process.env.FACEBOOK_APP_SECRET : process.env.TIKTOK_CLIENT_SECRET;
  const version = process.env.FACEBOOK_GRAPH_VERSION;
  if (!origin.success || !key || !/^[a-f0-9]{64}$/i.test(key) || !appId || !secret || (platform === "facebook" && !/^v\d+\.0$/.test(version ?? ""))) return null;
  return { origin: new URL(origin.data).origin, key, appId, secret, version: version ?? "", redirectUri: `${new URL(origin.data).origin}/api/social/${platform}/callback` };
}
export function requiredConfig(platform: Platform) {
  const config = socialConfig(platform);
  if (!config) throw new Error("Social publishing is not configured. See the setup guide.");
  return config;
}
