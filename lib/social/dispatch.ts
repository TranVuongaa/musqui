import { prisma } from "@/lib/prisma";
import { TX } from "@/lib/data/catalog";
import { connectionToken } from "@/lib/data/social";
import { RevisionContent } from "@/lib/catalog/validation";
import { mediaToken } from "./crypto";
import { requiredConfig } from "./config";
import { checkTikTok, ProviderRejected, publish } from "./providers";

/** Can run after approval or from the recovery CLI. Never resubmit an uncertain request. */
export async function dispatchWorkspace(workspaceId: string) {
  await prisma.publication.updateMany({ where: { workspaceId, status: "submitting", leaseUntil: { lt: new Date() } }, data: { status: "unknown", error: "The request may have reached the platform. Check the account before resolving." } });
  const jobs = await prisma.publication.findMany({ where: { workspaceId, status: { in: ["queued", "processing"] } }, orderBy: { updatedAt: "asc" }, take: 20 });
  for (const job of jobs) {
    if (job.status === "processing") {
      try {
        const { token, connection } = await connectionToken(workspaceId, job.connectionId);
        if (connection.platform !== "tiktok" || !job.submissionId) {
          await prisma.publication.updateMany({ where: { id: job.id, workspaceId, status: "processing" }, data: { status: "unknown", error: "Submission details are missing. Check the platform before resolving." } });
          continue;
        }
        const result = await checkTikTok(token, job.submissionId);
        await prisma.publication.updateMany({ where: { id: job.id, workspaceId, status: "processing" }, data: { ...result, error: result.status === "failed" ? "TikTok reported a failed post. Review before creating a new revision." : null } });
      } catch {
        // Keep the known submission recoverable, but rotate it behind other jobs.
        await prisma.publication.updateMany({ where: { id: job.id, workspaceId, status: "processing" }, data: { error: "Status unavailable. Check the connection and try again.", updatedAt: new Date() } });
      }
      continue;
    }
    const claimed = await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "Workspace" WHERE id = ${workspaceId} FOR UPDATE`;
      if (!await tx.workspace.findFirst({ where: { id: workspaceId, deletedAt: null } })) return null;
      const found = await tx.publication.findFirst({ where: { id: job.id, workspaceId, status: "queued" }, include: { revision: { include: { campaign: true } }, connection: true } });
      if (!found) return null;
      if (!found.revision.approvedAt || found.revision.version !== found.revision.campaign.version || found.connection.disconnectedAt || found.connection.expiresAt <= new Date() || found.mediaExpiresAt <= new Date()) {
        await tx.publication.update({ where: { id: job.id, workspaceId }, data: { status: "failed", error: "Approval, account or media expired. Review again." } }); return null;
      }
      const changed = await tx.publication.updateMany({ where: { id: job.id, workspaceId, status: "queued" }, data: { status: "submitting", leaseUntil: new Date(Date.now() + 60_000) } });
      return changed.count ? found : null;
    }, TX);
    if (!claimed) continue;
    let sent = false;
    try {
      const content = RevisionContent.parse(claimed.revision.content);
      const destination = content.destinations.find(d => d.connectionId === claimed.connectionId);
      if (!destination) throw new Error("Destination missing.");
      const { token } = await connectionToken(workspaceId, job.connectionId);
      const config = requiredConfig(destination.platform);
      const expires = claimed.mediaExpiresAt.getTime();
      const url = `${config.origin}/api/publications/${job.id}/media?expires=${expires}&token=${mediaToken(job.id, expires)}`;
      sent = true;
      const result = await publish(destination.platform, token, destination, content, url);
      await prisma.publication.updateMany({ where: { id: job.id, workspaceId, status: { in: ["submitting", "unknown"] } }, data: { ...result, error: null, leaseUntil: null } });
    } catch (error) {
      const failed = !sent || error instanceof ProviderRejected;
      await prisma.publication.updateMany({ where: { id: job.id, workspaceId, status: "submitting" }, data: { status: failed ? "failed" : "unknown", error: failed ? "Publication failed. Check configuration and permissions before preparing a new revision." : "Outcome unknown. Check the platform before resolving this publication.", leaseUntil: null } });
    }
  }
}
