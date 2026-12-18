import { z } from "zod";
import { sdk, credentials } from "./client";
import { uploadFolder, confirmUpload, type ConfirmedPhoto } from "./uploads";
/** The fixed destination makes an interrupted copy safe to find or repeat. */
export async function copyCampaignPhoto(workspaceId: string, copyId: string, photo: ConfirmedPhoto): Promise<ConfirmedPhoto> {
  const publicId = `${uploadFolder(workspaceId)}/${z.uuid().parse(copyId)}`;
  const existing = await confirmUpload(workspaceId, publicId);
  if (existing.ok) return existing.photo;
  if (existing.reason !== "not_found") throw new Error("Photo storage is unavailable. Try again.");
  const original = sdk().url(photo.publicId, { type: "authenticated", sign_url: true, secure: true });
  const { cloudName, apiKey, apiSecret } = credentials();
  const params = { public_id: publicId, type: "authenticated", overwrite: "false", timestamp: String(Math.floor(Date.now() / 1000)) };
  const body = new FormData();
  for (const [name, value] of Object.entries(params)) body.set(name, value);
  body.set("api_key", apiKey);
  body.set("signature", sdk().utils.api_sign_request(params, apiSecret));
  body.set("file", original);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: "POST", body, signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error("Photo copy failed. Try again to recover it.");
  const confirmed = await confirmUpload(workspaceId, publicId);
  if (!confirmed.ok) throw new Error("Photo copy is not ready. Try again.");
  return confirmed.photo;
}
