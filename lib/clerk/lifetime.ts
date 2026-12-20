import "server-only";
import { cache } from "react";
import { currentUser } from "@clerk/nextjs/server";
import { withTimeout } from "@/lib/timeout";

/** Request-local only: revocation is visible on the next request, without refreshing claims.
 * Failures propagate to the existing error boundaries; never silently fall back to Free.
 */
export const readLifetimeMetadata = cache(async (): Promise<unknown> => {
  const user = await withTimeout(currentUser(), 8_000, "Clerk lifetime grant");
  if (!user) throw new Error("Sign in again to load your plan.");
  return user.privateMetadata;
});
