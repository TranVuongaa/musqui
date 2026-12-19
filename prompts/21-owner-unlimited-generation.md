# 21 · Owner account with unlimited personal generation

Status: review

## Request

The user has registered an account and requests administrator access with unlimited image generation.

## Goal

The selected owner account can generate without a monthly application quota in its personal workspace. The UI identifies the allowance as unlimited. The existing generation ledger, idempotency and failure refunds remain intact.

## Context

Exactly one Clerk account was found on 2026-12-19. Its identifier is deliberately not recorded in project documentation. requireWorkspace already grants personal workspace owners administrator privileges. Organization privileges remain governed by Clerk organization roles. Existing allowances come from lib/auth.ts, lib/entitlements.ts, lib/data/usage.ts and the plan catalog.

## Decisions proposed for approval

- Configure the selected account through a server-only ADMIN_USER_IDS allowlist in the ignored environment file. Document the variable name in .env.example.
- Apply unlimited generation only to the allowlisted account's personal workspace. Do not grant organization administration, access to other users' data or unlimited shared usage to teams.
- Represent an unlimited monthly allowance explicitly as null. Do not use an arbitrary large number or a non-serializable Infinity value.
- Keep the current per-request variation cap and non-generation feature entitlements. Unlimited means no monthly application generation quota. Cloudinary charges and provider rate limits still apply.
- Preserve the actual Clerk Billing plan. The allowance is a server-controlled owner exception and does not create or cancel a paid subscription.

## Design

The principle is least privilege with an explicit allowance. The trade-off is that operators must maintain the allowlist in server configuration, while account billing and team roles remain separate sources of truth.

Add a pure owner-allowance helper and a server call in the personal entitlement path. Update the generation limit types, charge function and remaining-count displays to handle null. For unlimited allowance, charge still increments usage in the job transaction but omits the monthly quota predicate. Every job retains its cost and refund behavior. Finite limits retain the existing conditional increment.

No schema migration or new dependency is required. No Clerk metadata or organization membership writes are proposed. A browser request cannot provide or change this allowance.

## Steps

- [ ] Approve the owner exception and its personal-workspace scope.
- [ ] Implement the allowance helper, server configuration, nullable limit and UI labels.
- [ ] Set the single identified account in the ignored environment file without exposing its identifier in committed files.
- [ ] Test allowlisted personal access, unknown users, team isolation, finite limits, unlimited charging, repeated requests and refunds.
- [ ] Run lint, typecheck, unit tests, auth checks and build. Verify the selected account's effective entitlements server-side without creating real images.

## Acceptance criteria

- The selected personal account receives a null monthly allowance and remains an administrator of its own workspace.
- Ordinary accounts retain their current plans and limits.
- Organization roles and shared plan limits remain unchanged.
- Usage counters continue to track jobs and refunds, including when the monthly allowance is unlimited.
- The UI says Unlimited instead of showing a fabricated numeric balance.

## Cost and authorization

No paid generation, subscription mutation or social post is needed for verification. The user requested the account privilege change. AGENTS.md requires approval of a plan before implementing a larger code change, so this document makes the necessary supporting changes reviewable.

## Result

Pending approval. The account was identified read-only. Its configuration and generation allowance have not yet been changed.
