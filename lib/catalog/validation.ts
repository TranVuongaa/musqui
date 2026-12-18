import { z } from "zod";

export const Photo = z.object({ publicId: z.string().min(1), cloudinaryAssetId: z.string().min(1), width: z.number().int().positive(), height: z.number().int().positive(), bytes: z.number().int().positive().max(10 * 1024 * 1024), format: z.enum(["jpg", "png", "webp"]) });
export const ProductInput = z.object({
  id: z.uuid().optional(), version: z.number().int().positive().optional(),
  name: z.string().trim().min(1).max(120), sku: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9._-]{0,63}$/),
  description: z.string().trim().max(2000), price: z.string().regex(/^\d{1,12}(\.\d{1,2})?$/),
  currency: z.string().trim().toUpperCase().refine((value) => Intl.supportedValuesOf("currency").includes(value), "Choose a valid currency"),
  archived: z.boolean(), publicId: z.string().min(1),
}).refine(v => !!v.id === !!v.version, "An update requires the product version");
export const CampaignInput = z.object({ productId: z.uuid(), title: z.string().trim().min(1).max(120), idempotencyKey: z.uuid() });
export const GenerateInput = z.object({ campaignId: z.uuid(), prompt: z.string().trim().min(1).max(500), variations: z.number().int().min(1).max(4) });
export const Platform = z.enum(["facebook", "tiktok"]);
export const TikTokSettings = z.object({
  privacy: z.enum(["PUBLIC_TO_EVERYONE", "MUTUAL_FOLLOW_FRIENDS", "FOLLOWER_OF_CREATOR", "SELF_ONLY"]),
  disableComment: z.boolean(), ownBrand: z.boolean(), paidPartnership: z.boolean(),
}).refine((v) => !v.paidPartnership || v.privacy !== "SELF_ONLY", "Paid partnership posts cannot be private");
export const Destination = z.object({ connectionId: z.uuid(), platform: Platform, accountId: z.string().min(1), label: z.string(), tiktok: TikTokSettings.optional() });
export const RevisionContent = z.object({ publicId: z.string().min(1), headline: z.string().nullable(), direction: z.string().nullable(), format: z.enum(["1:1", "4:5"]), caption: z.string().trim().min(1).max(2200), destinations: z.array(Destination).min(1).max(10) });
export const RevisionInput = z.object({ campaignId: z.uuid(), version: z.number().int().nonnegative(), assetId: z.uuid(), format: z.enum(["1:1", "4:5"]), caption: z.string().trim().min(1).max(2200), connectionIds: z.array(z.uuid()).min(1).max(10), tiktok: TikTokSettings.optional() }).refine(v => new Set(v.connectionIds).size === v.connectionIds.length, "Duplicate destinations");
export function assertAdmin(caller: { isAdmin: boolean }) { if (!caller.isAdmin) throw new Error("Only workspace administrators can approve or publish."); }
export function assertCurrentRevision(current: number, requested: number) { if (current !== requested) throw new Error("This campaign changed. Review its latest revision."); }
