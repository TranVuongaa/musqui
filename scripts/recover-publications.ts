import "dotenv/config";
import { prisma } from "../lib/prisma";
import { dispatchWorkspace } from "../lib/social/dispatch";
async function main() {
try {
  const jobs = await prisma.publication.findMany({ where: { status: { in: ["queued", "submitting", "processing"] }, workspace: { deletedAt: null } }, select: { workspaceId: true }, distinct: ["workspaceId"] });
  for (const job of jobs) await dispatchWorkspace(job.workspaceId);
  console.log(`Checked publications in ${jobs.length} workspace(s).`);
} finally { await prisma.$disconnect(); }

}
main().catch(() => { console.error("Publication recovery failed. Check the database and configuration."); process.exitCode = 1; });
