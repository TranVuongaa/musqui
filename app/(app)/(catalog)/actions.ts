"use server";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getEntitlements, requireWorkspace } from "@/lib/auth";
import { CampaignInput, GenerateInput, Photo, ProductInput, RevisionInput, Platform, assertAdmin } from "@/lib/catalog/validation";
import { createCampaign, findCampaign, saveProduct, TX, lockWorkspace } from "@/lib/data/catalog";
import { approveRevision, beginConnection, connectionToken, disconnect, saveRevision } from "@/lib/data/social";
import { confirmUpload } from "@/lib/cloudinary/uploads";
import { copyCampaignPhoto } from "@/lib/cloudinary/campaign-photo";
import { createChatWithPhoto } from "@/lib/data/chats";
import { runJobs } from "@/lib/jobs/run";
import { dispatchWorkspace } from "@/lib/social/dispatch";
import { creatorInfo } from "@/lib/social/providers";
import { prisma } from "@/lib/prisma";

export async function saveProductAction(raw: unknown) {
  const caller = await requireWorkspace();
  const parsed = ProductInput.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check product fields." };
  const photo = await confirmUpload(caller.workspaceId, parsed.data.publicId);
  if (!photo.ok) return { error: "Upload a valid product photo first." };
  try {
    const id = await saveProduct(caller, parsed.data, Photo.parse(photo.photo));
    revalidatePath("/products"); return { id };
  } catch { return { error: "Could not save. Check that the SKU is unique, or reload if this product changed." }; }
}
export async function createCampaignAction(raw: unknown) {
  const caller = await requireWorkspace();
  const parsed = CampaignInput.safeParse(raw);
  if (!parsed.success) return { error: "Check the campaign title and product." };
  try { const id = await createCampaign(caller, parsed.data); revalidatePath("/campaigns"); return { id }; }
  catch { return { error: "Could not create this campaign. Check that the product is active." }; }
}
export async function generateCampaignAction(raw: unknown) {
  const caller = await requireWorkspace();
  const parsed = GenerateInput.safeParse(raw);
  if (!parsed.success) return { error: "Use a brief up to 500 characters and 1–4 variations." };
  const entitlements = await getEntitlements();
  if (parsed.data.variations > entitlements.maxVariations) return { error: "Your plan does not allow this many variations." };
  const campaign = await findCampaign(caller.workspaceId, parsed.data.campaignId);
  if (!campaign) return { error: "Campaign not found." };
  if (campaign.chatId) return { chatId: campaign.chatId };
  try {
    await prisma.$transaction(async tx => {
      await lockWorkspace(tx, caller);
      await tx.campaign.updateMany({ where: { id: campaign.id, workspaceId: caller.workspaceId }, data: { copyingUntil: new Date(Date.now() + 5 * 60_000) } });
    }, TX);
    const snapshot = z.object({ photo: Photo }).parse(campaign.snapshot);
    if (snapshot.photo.publicId.startsWith("sample/")) return { error: "This demo uses a placeholder photo. Upload your own photo on the product, then create a new campaign." };
    const photo = await copyCampaignPhoto(caller.workspaceId, campaign.copyId, snapshot.photo);
    const result = await createChatWithPhoto(caller, { photo, campaignId: campaign.id, prompt: parsed.data.prompt, variations: parsed.data.variations, limit: entitlements.generationsPerMonth, idempotencyKey: `campaign:${campaign.id}` });
    if (!result.ok) return { error: result.reason === "over_limit" ? "Monthly generation limit reached." : "Unable to start generation." };
    await prisma.campaign.updateMany({ where: { id: campaign.id, workspaceId: caller.workspaceId }, data: { copyingUntil: null } });
    after(() => runJobs(caller.workspaceId, result.jobIds)); revalidatePath("/campaigns"); return { chatId: result.chatId };
  } catch { return { error: "Generation could not start. Try again to recover this campaign." }; }
}
export async function saveRevisionAction(raw: unknown) {
  const caller = await requireWorkspace();
  const parsed = RevisionInput.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check revision fields." };
  try { await saveRevision(caller, parsed.data); revalidatePath(`/campaigns/${parsed.data.campaignId}`); return { ok: true }; }
  catch { return { error: "Could not save. Reload the campaign and check that the image and connected accounts are available." }; }
}
export async function approveAction(raw: unknown) {
  const caller = await requireWorkspace();
  const parsed = z.object({ revisionId: z.uuid(), consent: z.literal(true) }).safeParse(raw);
  if (!parsed.success) return { error: "Confirm the exact content and destinations before publishing." };
  try { await approveRevision(caller, parsed.data.revisionId); after(() => dispatchWorkspace(caller.workspaceId)); revalidatePath("/campaigns"); return { ok: true }; }
  catch { return { error: "Approval failed. Check your administrator role, current revision, account connection and platform settings." }; }
}
export async function connectAction(raw: unknown) {
  const caller = await requireWorkspace();
  const platform = Platform.safeParse(raw);
  if (!platform.success) return { error: "Unsupported platform." };
  try { return { url: await beginConnection(caller, platform.data) }; } catch { return { error: "Connection requires an administrator and configured provider credentials." }; }
}
export async function disconnectAction(raw: unknown) {
  const caller = await requireWorkspace();
  const id = z.uuid().safeParse(raw);
  if (!id.success) return { error: "Account not found." };
  try { await disconnect(caller, id.data); revalidatePath("/profile/connections"); return { ok: true }; }
  catch { return { error: "Only administrators may disconnect. Resolve pending or unknown posts first." }; }
}
export async function creatorAction(raw: unknown) {
  const caller = await requireWorkspace();
  const id = z.uuid().safeParse(raw);
  if (!id.success) return { error: "Account not found." };
  try { const { token, connection } = await connectionToken(caller.workspaceId, id.data); if (connection.platform !== "tiktok") return { error: "Choose a TikTok account." }; return { creator: await creatorInfo(token) }; }
  catch { return { error: "Could not load TikTok settings. Reconnect the account." }; }
}
export async function recoverAction() {
  const caller = await requireWorkspace();
  if (!caller.isAdmin) return { error: "Administrator access required." };
  after(() => dispatchWorkspace(caller.workspaceId)); revalidatePath("/campaigns"); return { ok: true };
}
export async function resolvePublicationAction(raw: unknown) {
  const caller = await requireWorkspace();
  const input = z.object({ id: z.uuid(), published: z.boolean(), postId: z.string().regex(/^[A-Za-z0-9_-]{1,200}$/).optional(), confirmed: z.literal(true) }).safeParse(raw);
  if (!input.success) return { error: "Confirm the outcome on the platform first." };
  try {
    assertAdmin(caller);
    if (input.data.published && !input.data.postId) return { error: "Enter the platform post ID." };
    await prisma.$transaction(async tx => {
      await lockWorkspace(tx, caller);
      await tx.publication.updateMany({ where: { id: input.data.id, workspaceId: caller.workspaceId, status: "unknown" }, data: { status: input.data.published ? "published" : "failed", postId: input.data.postId ?? null, error: `Outcome confirmed by ${caller.userId}` } });
    }, TX);
    revalidatePath("/campaigns"); return { ok: true };
  } catch { return { error: "Could not resolve this publication." }; }
}
