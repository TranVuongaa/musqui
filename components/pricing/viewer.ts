import { readLifetimeMetadata } from "@/lib/clerk/lifetime";
import { auth } from "@clerk/nextjs/server";
import { unstable_rethrow } from "next/navigation";
import { entitlementsFrom, type Entitlements } from "@/lib/entitlements";

export type Viewer = {
  userId: string;
  /** The person's own plan (Free or Pro), whatever workspace is active. */
  personal: Entitlements;
  personalBillingPlan: "free" | "pro";
  /** The active team's plan (free team or Team), or null in Personal (plan 19). */
  team: (Entitlements & { isAdmin: boolean }) | null;
};

/**
 * Who is looking at a public page (pricing), and their plans, or null when signed out.
 *
 * Not an access check: `/pricing` is on the proxy's allow-list, so it uses `auth()`
 * instead of `requireUserId()`, which would send a signed-out visitor to sign-in.
 * A failed session read shows the signed-out view. Once signed in, a failed grant read
 * propagates so an existing lifetime member is never prompted to purchase by mistake.
 * `unstable_rethrow` lets Next's own signals (request-time APIs in a prerender) through.
 *
 * It reads the request, so callers render inside a Suspense boundary (Cache Components).
 */
export async function viewer(): Promise<Viewer | null> {
  let session;
  try {
    session = await auth();
  } catch (error) {
    unstable_rethrow(error);
    console.error("pricing: couldn't read the session; showing the signed-out view", error);
    return null;
  }
  const { userId, orgId, orgRole, has } = session;
  if (!userId) return null;
  // A failed grant read must surface, not show a misleading checkout for an existing grant.
  return {
    userId,
    personal: entitlementsFrom(has, "personal", await readLifetimeMetadata()),
    personalBillingPlan: entitlementsFrom(has, "personal").plan === "pro" ? "pro" : "free",
    team: orgId ? { ...entitlementsFrom(has, "team"), isAdmin: orgRole === "org:admin" } : null,
  };
}
