# 21 · Admin Lifetime plan

Status: done

## Request

The user requests a lifetime plan for the administrator account, replacing the earlier proposals for an account allowlist or a new application role.

## Goal

An account explicitly granted Admin Lifetime receives ongoing personal access without a monthly generation quota. The plan appears in Profile and the usage display. Operators can grant or revoke it without changing application code or adding account identifiers to environment variables.

## Context

The existing app uses Clerk for identity and recurring subscriptions, lib/plans.ts for plan definitions and lib/entitlements.ts for effective feature access. Personal workspace owners already have workspace administration privileges. Clerk organization roles independently control team administration.

The current [Clerk Billing overview](https://clerk.com/docs/guides/billing/overview), consulted on 2026-12-20, describes recurring subscriptions. This proposal uses a manually granted complimentary lifetime entitlement stored in Clerk metadata. It does not claim to create a native lifetime subscription or a one-time checkout in Clerk Billing.

## Decisions proposed for approval

- Add the internal plan key admin_lifetime, displayed as Admin Lifetime. It is hidden from public Pricing and has no checkout, renewal date or recurring charge.
- Include unlimited monthly generations, up to four variations per request, HD downloads and full history. These are proposed defaults for this plan.
- Store its grant in server-managed Clerk privateMetadata under a namespaced application field, with grantedAt and optional revokedAt. Active grants have no expiry. Missing, invalid or revoked grants receive normal billing entitlements.
- Use private metadata because only the server needs the grant. Public metadata is readable by the browser and writable by the server. Unsafe metadata is browser-writable and must never authorize this plan. See [Clerk metadata](https://clerk.com/docs/guides/users/extending).
- Apply the plan to the grantee's personal workspace. An active team continues to use its existing organization plan. The lifetime plan does not grant cross-workspace access or change organization roles.
- Give the currently intended account the grant after verifying its identity at execution time. Do not automatically choose the newest account if multiple accounts exist.
- Keep actual recurring subscriptions separate. A grant does not create, cancel or refund a subscription. Account deletion must still check any real paid subscription.

## Design

The principle is separation of access entitlements from billing lifecycle. The trade-off is a server-side Clerk read to obtain the current grant, instead of an account allowlist or an additional database source of truth.

Define the plan and features in lib/plans.ts. Add a Zod-validated grant reader under lib/clerk/, using the existing bounded timeout and request-local caching pattern. Read metadata on the server so no custom session claim configuration is required. Read failure must not grant lifetime access and should surface a retryable error rather than silently downgrade an administrator's allowance.

Resolve effective personal entitlements centrally. Keep the underlying Clerk billing state available for billing controls and account deletion. Explicitly distinguish the effective plan from the billed plan where needed.

Represent the monthly limit as null for unlimited access. Update generation inputs, charge() and usage displays accordingly. Unlimited charging still increments usage in the same transaction as job creation, preserving idempotency and refunds, but omits the finite quota predicate. Finite plans retain their conditional update.

Provide a server-side operator command to grant or revoke Admin Lifetime for an explicitly supplied Clerk user ID. Preserve unrelated metadata and read back the resulting grant. Do not add a browser endpoint that lets users grant themselves access.

No schema migration, dependency or payment-provider service is proposed. Approval accepts the narrowly scoped exception to AGENTS.md's rule that Clerk Billing alone determines plan access. Clerk still stores the grant, and paid subscription ownership remains unchanged.

## UI

Profile and usage displays show Admin Lifetime and Unlimited. Do not invent a renewal date or show a purchase action for this internal plan. Keep ordinary Free, Pro and Team Pricing unchanged. Existing paid subscribers must still have access to their real billing management controls.

## Steps

- [x] Approve this plan and its proposed features and personal-workspace scope.
- [x] Implement the grant model, server reader and central entitlement resolution.
- [x] Update nullable quota handling, usage labels and billing/profile distinctions.
- [x] Implement an operator grant/revoke command and apply the grant to the intended account.
- [x] Verify ordinary plans, active grants, revocation, invalid metadata, provider failures, team isolation, duplicate requests and refunds.
- [x] Run lint, typecheck, unit tests, check:auth and build. Check the selected account's effective entitlements without starting a real AI job.

## Acceptance criteria

- An active Admin Lifetime grant enables the documented features indefinitely until explicitly revoked.
- No account identifiers are embedded in application code or an allowlist.
- Revoked or absent grants cannot provide unlimited access.
- Clients cannot create or edit the grant.
- Team roles, ownership checks and ordinary plan limits remain unchanged.
- Usage counters, idempotency and refunds continue to work with unlimited allowance.
- Actual paid subscriptions remain visible and are considered before account deletion.

## Cost and limits

This task requires zero real AI generations and zero subscription purchases. Unlimited refers to the application's monthly generation quota. Cloudinary usage charges, provider quotas, timeouts and technical storage limits still apply.

## Result

Implemented after explicit approval on 2026-12-20. The existing sole Clerk account was verified, granted Admin Lifetime and read back successfully using the operator command. No account identifier is recorded here. Effective access is unlimited monthly generations, four variations, HD and full history. No roles, actual billing subscriptions, database schemas or dependencies were changed.

### Files changed

- `lib/plans.ts`, `lib/entitlements.ts`, `lib/lifetime.ts`, `lib/clerk/lifetime.ts` and `lib/auth.ts`: internal plan, validated server-only grant read, effective access and separate billed-plan resolution.
- `lib/data/usage.ts`, `types.ts`, `chats.ts`, `edits.ts`, `rounds.ts` and `renditions.ts`: nullable monthly quota passed through every generation path; accounting remains transactional.
- `components/studio/new-chat.tsx`, `chat-studio.tsx`, `cost-line.tsx` and `usage-pill.tsx`: unlimited affordability and usage labels.
- `components/profile/plan-panel.tsx`, `usage-panel.tsx`, `components/pricing/viewer.ts`, `plan-action.tsx` and `app/(app)/profile/actions.ts`: effective plan display, no lifetime checkout/reset date, retained billed subscription controls and deletion guard.
- `scripts/admin-lifetime.ts`, `package.json`, `.env.example` and `docs/admin-lifetime.md`: operator grant/revoke/status command and operational documentation.
- `lib/entitlements.test.mjs`, `lib/plans.test.mjs` and `scripts/check-credits.ts`: grant validation, team isolation, billing separation, provider failure and unlimited database accounting checks.
- This plan replaces the earlier allowlist proposal; `prompts/README.md` links the approved implementation.

### Verification

- Node 24.24.0; installed dependencies checked with `npm ls --depth=0`.
- `npm run lint`: passed.
- `npm run typecheck`: passed.
- `npm test`: 88/88 passed.
- `npm run check:auth`: passed for 20 server actions and 4 route handlers.
- `NEXT_TELEMETRY_DISABLED=1 npm run build`: passed.
- Operator grant/read-back: active lifetime entitlement confirmed with expected features. No paid subscription was changed.
- `npm run check:credits`: lifetime, finite-limit, race, refund and round checks passed. The full run then failed with query read timeouts in the existing round-size/retry cases and fixture cleanup. A temporary copy of the same script, restricted to `roundSizes`, `retries`, `teamPool`, `freeTeam` and `teamAndPersonalApart`, ran with `npx tsx scripts/.check-credits-retry.ts` and passed every remaining case (exit 0); the copy was removed. All cases have passed across these runs, but the original full run was not clean. Two leaked original-run test workspaces/users were cleaned separately using their prefix and creation-time interval.
- Component previews at 1440 px and 390 px: inspected screenshots, no horizontal overflow. Removed the empty action area for lifetime accounts. Artifacts are in `/tmp/musqui-ui-21/`.
- `git diff --check`: passed.

### Limitations

The screenshots use real components with synthetic usage and stubbed server reads, outside the authenticated app shell, with fallback fonts. Full signed-in browser end-to-end behavior, a live paid subscriber with a lifetime grant, live grant revocation, and paid image-provider generation were not exercised. Revocation and billing separation were checked in unit tests; finite-quota restoration was checked against the database. Zero real AI generations or Cloudinary credits were spent.

## What we learned

Separating effective access from billed subscriptions prevents a complimentary grant from hiding billing management or bypassing the existing paid-account deletion restriction. Unlimited access must remove only the quota predicate: keeping the transaction, idempotency key and refund path preserves usage accounting.

The approved narrow exception to AGENTS.md is that Clerk private metadata may grant complimentary personal access in addition to Clerk Billing. Proposed lasting note, not applied to AGENTS.md: "Admin Lifetime is a manually granted personal entitlement in Clerk private metadata; billed subscriptions remain separate, and unlimited usage still participates in the transactional ledger."
