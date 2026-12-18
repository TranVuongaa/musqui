import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
function key() {
  const value = process.env.SOCIAL_TOKEN_KEY ?? "";
  if (!/^[a-f0-9]{64}$/i.test(value)) throw new Error("Social token encryption is not configured.");
  return Buffer.from(value, "hex");
}
export function encrypt(value: string, context: string) {
  const iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(context));
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map(v => v.toString("base64url")).join(".");
}
export function decrypt(value: string, context: string) {
  const [iv, tag, data] = value.split(".").map(v => Buffer.from(v, "base64url"));
  const cipher = createDecipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(context)); cipher.setAuthTag(tag);
  return Buffer.concat([cipher.update(data), cipher.final()]).toString("utf8");
}
export const stateHash = (value: string) => createHash("sha256").update(value).digest("hex");
export function mediaToken(id: string, expires: number) { return createHmac("sha256", key()).update(`publication:${id}:${expires}`).digest("hex"); }
export function validMediaToken(id: string, expires: number, token: string, now = Date.now()) {
  if (!Number.isSafeInteger(expires) || expires <= now || !/^[a-f0-9]{64}$/.test(token)) return false;
  return timingSafeEqual(Buffer.from(token, "hex"), Buffer.from(mediaToken(id, expires), "hex"));
}
