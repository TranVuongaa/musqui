import { randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import type { Caller } from "./types";
import { TX, lockWorkspace } from "./catalog";
import { assertAdmin, assertCurrentRevision, RevisionInput, RevisionContent } from "@/lib/catalog/validation";
import { decrypt, encrypt, stateHash } from "@/lib/social/crypto";
import { Tokens, exchangeCode, authorizationUrl } from "@/lib/social/oauth";
import { creatorInfo, revokeTikTok } from "@/lib/social/providers";
import { requiredConfig, type Platform } from "@/lib/social/config";

export async function connections(workspaceId: string) {
  return prisma.socialConnection.findMany({ where: { workspaceId, disconnectedAt: null }, select: { id: true, platform: true, accountId: true, label: true, expiresAt: true } });
}
export async function connectionToken(workspaceId: string, id: string) {
  const connection = await prisma.socialConnection.findFirst({ where: { id, workspaceId, disconnectedAt: null } });
  if (!connection || connection.expiresAt.getTime() <= Date.now()) throw new Error("Reconnect this social account before publishing.");
  return { connection, token: Tokens.parse(JSON.parse(decrypt(connection.encryptedToken, `${workspaceId}:${id}`))).accessToken };
}
export async function beginConnection(caller: Caller & { isAdmin: boolean }, platform: Platform) {
  assertAdmin(caller); requiredConfig(platform);
  const state = randomBytes(32).toString("hex");
  await prisma.$transaction(async tx => {
    await lockWorkspace(tx, caller);
    await tx.socialOAuthState.deleteMany({ where: { workspaceId: caller.workspaceId, userId: caller.userId, expiresAt: { lt: new Date() } } });
    await tx.socialOAuthState.create({ data: { hash: stateHash(state), workspaceId: caller.workspaceId, userId: caller.userId, platform, expiresAt: new Date(Date.now() + 10 * 60_000) } });
  }, TX);
  return authorizationUrl(platform, state);
}
export async function finishConnection(caller: Caller & { isAdmin: boolean }, platform: Platform, state: string, code: string) {
  assertAdmin(caller);
  const removed = await prisma.socialOAuthState.deleteMany({ where: { hash: stateHash(state), workspaceId: caller.workspaceId, userId: caller.userId, platform, expiresAt: { gt: new Date() } } });
  if (!removed.count) throw new Error("Connection request expired. Start again.");
  const accounts = await exchangeCode(platform, code);
  if (!accounts.length) throw new Error("No accounts with publishing permission were found.");
  await prisma.$transaction(async tx => {
    await lockWorkspace(tx, caller);
    for (const account of accounts) {
      const old = await tx.socialConnection.findUnique({ where: { workspaceId_platform_accountId: { workspaceId: caller.workspaceId, platform, accountId: account.accountId } } });
      if (old?.disconnectedAt && old.encryptedToken) throw new Error("Disconnect is still finishing. Try again.");
      const id = old?.id ?? randomUUID();
      const data = { label: account.label, encryptedToken: encrypt(JSON.stringify(account.token), `${caller.workspaceId}:${id}`), expiresAt: account.expiresAt, disconnectedAt: null };
      await tx.socialConnection.upsert({ where: { id }, create: { id, workspaceId: caller.workspaceId, platform, accountId: account.accountId, ...data }, update: data });
    }
  }, TX);
}
export async function disconnect(caller: Caller & { isAdmin: boolean }, id: string) {
  assertAdmin(caller);
  const connection = await prisma.$transaction(async tx => {
    await lockWorkspace(tx, caller);
    const active = await tx.publication.count({ where: { workspaceId: caller.workspaceId, connectionId: id, status: { in: ["submitting", "processing", "unknown"] } } });
    if (active) throw new Error("Resolve in-flight posts before disconnecting this account.");
    await tx.publication.updateMany({ where: { workspaceId: caller.workspaceId, connectionId: id, status: "queued" }, data: { status: "failed", error: "Account disconnected before publication." } });
    const existing = await tx.socialConnection.findFirst({ where: { id, workspaceId: caller.workspaceId } });
    await tx.socialConnection.updateMany({ where: { id, workspaceId: caller.workspaceId }, data: { disconnectedAt: new Date() } });
    return existing;
  }, TX);
  if (!connection?.encryptedToken) return;
  try {
    if (connection.platform === "tiktok") {
      const token = Tokens.parse(JSON.parse(decrypt(connection.encryptedToken, `${caller.workspaceId}:${id}`)));
      await revokeTikTok(token.accessToken);
    }
    await prisma.socialConnection.updateMany({ where: { id, workspaceId: caller.workspaceId, encryptedToken: connection.encryptedToken }, data: { encryptedToken: "" } });
  } catch {
    await prisma.socialConnection.updateMany({ where: { id, workspaceId: caller.workspaceId, encryptedToken: connection.encryptedToken }, data: { disconnectedAt: null } });
    throw new Error("Could not revoke access. Try disconnecting again.");
  }
}
export async function saveRevision(caller: Caller, input: z.infer<typeof RevisionInput>) {
  return prisma.$transaction(async tx => {
    await lockWorkspace(tx, caller);
    const campaign = await tx.campaign.findFirst({ where: { id: input.campaignId, workspaceId: caller.workspaceId } });
    if (!campaign?.chatId) throw new Error("Generate campaign images first.");
    assertCurrentRevision(campaign.version, input.version);
    const asset = await tx.asset.findFirst({ where: { id: input.assetId, chatId: campaign.chatId, workspaceId: caller.workspaceId, kind: "result", generation: { status: "succeeded", messageId: { not: null } } }, include: { generation: true } });
    if (!asset) throw new Error("Choose a completed image from this campaign.");
    const targets = await tx.socialConnection.findMany({ where: { workspaceId: caller.workspaceId, id: { in: input.connectionIds }, disconnectedAt: null, expiresAt: { gt: new Date() } } });
    if (targets.length !== input.connectionIds.length) throw new Error("Reconnect the selected accounts.");
    const content = RevisionContent.parse({ publicId: asset.publicId, headline: asset.headline, direction: asset.generation?.direction ?? null, caption: input.caption, format: input.format, destinations: targets.map(c => ({ connectionId: c.id, accountId: c.accountId, platform: c.platform, label: c.label, ...(c.platform === "tiktok" ? { tiktok: input.tiktok } : {}) })) });
    if (targets.some(c => c.platform === "tiktok") && !input.tiktok) throw new Error("Select TikTok privacy settings.");
    // An already approved revision remains immutable. Cancel only posts not yet sent.
    await tx.publication.updateMany({ where: { workspaceId: caller.workspaceId, revision: { campaignId: campaign.id }, status: "queued" }, data: { status: "failed", error: "Superseded before publication." } });
    await tx.campaign.update({ where: { id: campaign.id, workspaceId: caller.workspaceId }, data: { version: { increment: 1 } } });
    return tx.campaignRevision.create({ data: { userId: caller.userId, workspaceId: caller.workspaceId, campaignId: campaign.id, chatId: campaign.chatId, assetId: asset.id, version: campaign.version + 1, content } });
  }, TX);
}
export async function approveRevision(caller: Caller & { isAdmin: boolean }, revisionId: string) {
  assertAdmin(caller);
  const revision = await prisma.campaignRevision.findFirst({ where: { id: revisionId, workspaceId: caller.workspaceId } });
  if (!revision) throw new Error("Revision not found.");
  const content = RevisionContent.parse(revision.content);
  // Provider reads happen before the approval transaction. Never upload during review.
  for (const destination of content.destinations) {
    requiredConfig(destination.platform);
    const { token } = await connectionToken(caller.workspaceId, destination.connectionId);
    if (destination.platform === "tiktok") {
      const creator = await creatorInfo(token);
      if (!destination.tiktok || !creator.privacy_level_options.includes(destination.tiktok.privacy) || (creator.comment_disabled && !destination.tiktok.disableComment)) throw new Error("TikTok settings changed. Refresh creator details and save a new revision.");
    }
  }
  return prisma.$transaction(async tx => {
    await lockWorkspace(tx, caller);
    const current = await tx.campaignRevision.findFirst({ where: { id: revisionId, workspaceId: caller.workspaceId }, include: { campaign: true } });
    if (!current) throw new Error("Revision not found.");
    assertCurrentRevision(current.campaign.version, current.version);
    for (const destination of content.destinations) {
      if (!await tx.socialConnection.findFirst({ where: { id: destination.connectionId, workspaceId: caller.workspaceId, accountId: destination.accountId, disconnectedAt: null, expiresAt: { gt: new Date() } } })) throw new Error("Account changed. Review again.");
    }
    if (!current.approvedAt) {
      await tx.campaignRevision.update({ where: { id: revisionId, workspaceId: caller.workspaceId }, data: { approvedAt: new Date(), approvedBy: caller.userId } });
      await tx.publication.createMany({ data: content.destinations.map(d => ({ workspaceId: caller.workspaceId, revisionId, connectionId: d.connectionId, mediaExpiresAt: new Date(Date.now() + 24 * 60 * 60_000) })), skipDuplicates: true });
    }
    return revisionId;
  }, TX);
}
