import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { RevisionContent } from "@/lib/catalog/validation";
import { validMediaToken } from "./crypto";
/** Capability-scoped exception for platform media retrieval, approved in plan 20. */
export async function requirePublicationMedia(request: Request, params: Promise<{ publicationId: string }>) {
  const { publicationId } = await params;
  const url = new URL(request.url), expires = Number(url.searchParams.get("expires"));
  if (!z.uuid().safeParse(publicationId).success || !validMediaToken(publicationId, expires, url.searchParams.get("token") ?? "")) return null;
  const publication = await prisma.publication.findFirst({ where: { id: publicationId, mediaExpiresAt: new Date(expires), status: { in: ["submitting", "processing", "published", "unknown"] }, workspace: { deletedAt: null }, revision: { approvedAt: { not: null } } }, include: { revision: true } });
  return publication ? RevisionContent.parse(publication.revision.content) : null;
}
