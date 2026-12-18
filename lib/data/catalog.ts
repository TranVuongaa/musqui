import { prisma } from "@/lib/prisma";
import { Prisma } from "@/lib/generated/prisma/client";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { ProductInput, CampaignInput, Photo } from "@/lib/catalog/validation";
import { ensureCaller } from "./workspaces";
import type { Caller } from "./types";

export const TX = { maxWait: 5_000, timeout: 10_000 };
/** Serializes workspace writes with deletion and publication claims. No network inside. */
export async function lockWorkspace(tx: Prisma.TransactionClient, caller: Caller) {
  if (!await ensureCaller(tx, caller)) throw new Error("This account is being deleted.");
  await tx.$queryRaw`SELECT id FROM "Workspace" WHERE id = ${caller.workspaceId} FOR UPDATE`;
  if (!await tx.workspace.findFirst({ where: { id: caller.workspaceId, deletedAt: null } })) throw new Error("This workspace is being deleted.");
}
export async function saveProduct(caller: Caller, input: z.infer<typeof ProductInput>, photo: z.infer<typeof Photo>) {
  const { id, version, publicId: _publicId, ...fields } = ProductInput.parse(input);
  void _publicId;
  return prisma.$transaction(async tx => {
    await lockWorkspace(tx, caller);
    if (id) {
      const changed = await tx.product.updateMany({ where: { id, workspaceId: caller.workspaceId, version }, data: { ...fields, photo, version: { increment: 1 } } });
      if (!changed.count) throw new Error("Product changed or was not found. Reload and try again.");
      return id;
    }
    return (await tx.product.create({ data: { ...fields, photo, userId: caller.userId, workspaceId: caller.workspaceId } })).id;
  }, TX);
}
export async function createCampaign(caller: Caller, input: z.infer<typeof CampaignInput>) {
  return prisma.$transaction(async tx => {
    await lockWorkspace(tx, caller);
    const old = await tx.campaign.findUnique({ where: { workspaceId_idempotencyKey: { workspaceId: caller.workspaceId, idempotencyKey: input.idempotencyKey } } });
    if (old) return old.id;
    const product = await tx.product.findFirst({ where: { id: input.productId, workspaceId: caller.workspaceId, archived: false } });
    if (!product) throw new Error("Active product not found.");
    const snapshot = { name: product.name, sku: product.sku, description: product.description, price: product.price.toString(), currency: product.currency, photo: Photo.parse(product.photo) };
    return (await tx.campaign.create({ data: { ...input, workspaceId: caller.workspaceId, userId: caller.userId, snapshot, copyId: randomUUID() } })).id;
  }, TX);
}
export async function listProducts(workspaceId: string) { return prisma.product.findMany({ where: { workspaceId }, orderBy: { updatedAt: "desc" }, take: 100 }); }
export async function findProduct(workspaceId: string, id: string) { return z.uuid().safeParse(id).success ? prisma.product.findFirst({ where: { id, workspaceId } }) : null; }
export async function listCampaigns(workspaceId: string) { return prisma.campaign.findMany({ where: { workspaceId }, orderBy: { createdAt: "desc" }, take: 100 }); }
export async function findCampaign(workspaceId: string, id: string) {
  return z.uuid().safeParse(id).success ? prisma.campaign.findFirst({ where: { id, workspaceId }, include: { revisions: { orderBy: { version: "desc" }, include: { publications: true } }, chat: { include: { assets: { where: { kind: "result", generation: { status: "succeeded", messageId: { not: null } } }, include: { generation: { select: { direction: true } } } } } } } }) : null;
}
