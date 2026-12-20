import { z } from "zod";

/** Only server-supplied Clerk privateMetadata may be passed to this parser. */
const Metadata = z.object({
  musqui: z.object({
    adminLifetime: z.object({
      grantedAt: z.iso.datetime(),
      revokedAt: z.iso.datetime().nullish(),
    }).strict(),
  }),
});

export function hasAdminLifetime(privateMetadata: unknown): boolean {
  const parsed = Metadata.safeParse(privateMetadata);
  return parsed.success && !parsed.data.musqui.adminLifetime.revokedAt;
}
