import { requireWorkspace } from "@/lib/auth";
import { finishConnection } from "@/lib/data/social";
import { Platform } from "@/lib/catalog/validation";
import { requiredConfig } from "@/lib/social/config";
import { z } from "zod";

export async function GET(request: Request, context: { params: Promise<{ platform: string }> }) {
  const caller = await requireWorkspace();
  const platform = Platform.safeParse((await context.params).platform);
  if (!platform.success || !caller.isAdmin) return new Response("Not found", { status: 404 });
  const query = z.object({ state: z.string().regex(/^[a-f0-9]{64}$/), code: z.string().min(1).max(4096) }).safeParse(Object.fromEntries(new URL(request.url).searchParams));
  let outcome = "failed";
  if (query.success) {
    try { await finishConnection(caller, platform.data, query.data.state, query.data.code); outcome = "connected"; } catch { /* Do not expose authorization codes or tokens. */ }
  }
  return Response.redirect(`${requiredConfig(platform.data).origin}/profile/connections?connection=${outcome}`, 303);
}
