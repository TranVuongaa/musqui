# 20 · Product catalog, campaigns and approved social publishing

Status: approved

## Request

English translation of the request, following the user's Markdown language preference. Extend MusQui from an ad image studio into product management. Select a product, create a campaign, generate images with the existing AI workflow, obtain user approval and publish to social platforms. Prepare the implementation before environment credentials are supplied.

## Goal

A workspace manages products and starts campaigns from a product. Members prepare images and captions. A workspace administrator reviews the exact content and destinations and explicitly approves publication to Facebook Pages and TikTok. Personal workspace owners perform both roles.

## Out of scope

Inventory counts, stock movements, variants, warehouses, paid advertising, budgets, audience targeting, scheduling, video generation, Instagram, analytics and additional platforms are excluded from this increment. No new external queue service or dependency is proposed. Existing Studio remains available.

## Decisions

Confirmed by the user on 2026-12-18.

- Catalog fields include name, SKU, price, description, photo and sales status.
- Initial destinations are Facebook Pages and TikTok organic posts.
- Members prepare content. Administrators approve and publish.
- Credentials will be supplied later. Markdown documents use English.

Proposed defaults for approval with this plan.

- Products, campaigns and connections belong to the active workspace, matching existing code and plan 19. A product has one primary photo initially, an explicit currency, a nonnegative decimal price, a workspace-unique normalized SKU and active or archived status.
- A campaign starts from one product and owns one Studio chat. A product can have multiple campaigns. Product data is captured as a campaign snapshot so later catalog edits do not rewrite existing campaigns.
- Approval applies to an immutable revision containing the selected image, crop, headline, caption, target accounts and platform-specific settings. Any content or destination change requires a new revision and approval.
- Catalog and campaign creation consume no AI credits. Image generation uses existing entitlements and credit transactions. Captions are manually editable in this increment.
- No stock photos are required. Empty states show no invented products or media. UI reuses the existing token system.

## Context

Read AGENTS.md, memory/index.md, memory/project.md, memory/architecture.md, package.json, prisma/schema.prisma, lib/data/chats.ts, lib/data/types.ts, app/(app)/(studio)/actions.ts, app/(app)/_components/site-header.tsx and components/ui/app-header.tsx. Applied the implement-feature skill.

The current Asset requires a chatId and globally unique publicId and cloudinaryAssetId. Reusing one upload in multiple new chats would violate those unique constraints. This plan proposes campaign-specific Cloudinary copies, preserving the current Asset responsibility at the cost of additional storage and a network step. A shared-media schema would reduce copies but require a broader rewrite of existing image ownership and deletion logic.

Current instructions exclude campaigns and social publishing from v1. This user request explicitly proposes expanding that scope. Approval of this plan also approves the new screens and additive schema design below. No existing ownership or credit guarantees are relaxed.

Official platform references consulted on 2026-12-18.

- [TikTok Direct Post setup](https://developers.tiktok.com/docs/en/content-posting-api-get-started)
- [TikTok sharing guidelines](https://developers.tiktok.com/docs/en/content-sharing-guidelines)
- [TikTok photo publishing](https://developers.tiktok.com/docs/en/content-posting-api-reference-photo-post)
- [TikTok media transfer](https://developers.tiktok.com/docs/en/content-posting-api-media-transfer-guide)
- [Facebook Page feed](https://developers.facebook.com/docs/graph-api/reference/page/feed/)

TikTok photo posting needs accessible media on a verified domain or URL prefix, explicit consent and the required creator settings. Public Direct Post requires platform audit. A generic internal approval does not replace the platform-specific consent screen. Exact Facebook photo endpoints, supported API version, permissions, OAuth lifecycle and TikTok settings must be verified against official documentation during connector implementation. Platform approval is outside this repository's control.

## Design

### Principle and trade-off

Separate product data, creative work and publication. Store approved content and durable publication records before external calls. This adds tables and reconciliation logic but preserves what was approved and makes partial failures visible.

### Data

Proposed additive migration name is product_catalog_campaigns. Prepare migration SQL for review without applying it to an unknown database.

- Product stores workspaceId, creator userId, normalized SKU, name, description, decimal price, currency, status, Cloudinary photo identifiers and metadata, timestamps and revision number. Unique workspaceId plus SKU. Validate length, currency and price at boundaries and enforce nonnegative price in SQL.
- Campaign stores workspaceId, productId, creator userId, title, product snapshot, nullable unique chatId and timestamps. Product and chat references must enforce same-workspace ownership through composite keys.
- CampaignRevision stores campaignId, workspaceId, revision number, selected Asset and immutable presentation metadata, caption, destination snapshots and platform settings. An approval records revision, actor and time. Selected assets must belong to the campaign's chat. Enforce the relationship in both transaction validation and database constraints where expressible.
- SocialConnection stores workspaceId, platform, external account ID, display label, encrypted credentials, expiry and disconnected state. OAuth state is short-lived, single-use and bound to the initiating user and workspace. Tokens are server-only and excluded from logs and client responses.
- Publication stores workspaceId, revisionId, connectionId, a unique logical destination key, status, lease metadata, external submission/post ID, sanitized failure details and timestamps. Enforce one publication per approved revision and destination. Distinguish queued, submitting, processing, published, failed and unknown outcomes.
- Integrate all new references with account/workspace deletion. Archiving a product preserves campaign history. Disconnecting an account prevents pending publication. Deletion must retain enough state to reconcile in-flight external requests before local credentials or media are removed.

### Flow

1. The server authenticates the caller and obtains workspaceId from Clerk. [Network call] Confirm a catalog photo through the existing Cloudinary ownership checks. [Transaction] Save the product.
2. A member selects Create campaign. [Transaction] Save an idempotent campaign draft with the product snapshot and a stable copy operation identifier. [Network call] Copy the confirmed photo to a deterministic campaign-owned Cloudinary ID. On uncertain completion, look up the copy before retrying. [Transaction] Attach the copied photo, chat and charged generation jobs together using the existing generation service. Concurrent clicks must resolve to the same campaign and jobs.
3. Reuse Studio generation, polling, edits, credits and refunds. Product updates do not mutate existing campaign snapshots.
4. A member selects a successful ad and prepares captions and destinations. [Transaction] Save a revision ready for review.
5. An administrator reviews the exact media, caption, destinations and platform settings. TikTok creator information and allowed settings are loaded before consent. [Transaction] Revalidate role, workspace, revision and connections, then record approval and publication rows. Approval and queue insertion are atomic.
6. A database-backed dispatcher claims rows using compare-and-set. [Network call] Send only the approved revision with bounded timeouts. [Transaction] Save submission IDs and subsequent status. A recover command resumes queued work and checks known submissions after crashes. An initial after() invocation is a fast path, not the only recovery path. Configure an external scheduler only in a later authorized deployment step.
7. Report per-destination outcomes. One platform failure does not repost a successful destination. An uncertain submission is reconciled through a provider identifier when available. If its outcome cannot be established, show an unknown state for manual resolution instead of automatically issuing another post.

### Media and credentials

Prepare explicit configuration validation and .env.example entries for app origin, token encryption key, provider app credentials and chosen API version. Missing configuration disables connection and publishing with actionable text. It must never report simulated success.

Publishing media must freeze the approved pixels, including mutable headline and crop settings. Prepare a dedicated delivery path with an expiring, unguessable publication token, scoped to the approved media. It serves only the approved rendition from Cloudinary. Verify that the deployed domain and delivery behavior satisfy TikTok requirements before enabling that connector. Do not make the workspace's original assets publicly browsable.

### Invariants and failures

Ownership remains scoped to workspace as implemented by plan 19. New entry points authenticate, validate and check ownership. OAuth callbacks need a documented session check and single-use state verification. Network calls occur outside transactions. Existing Generation status and refund rules remain intact. Publication records have their own state machine because social posting differs from image generation.

Stale approval attempts fail on revision mismatch. Token revocation and permission failures request reconnection. Errors never include tokens. Retry only operations whose repeat is safe. A server crash after an external acceptance can leave an unknown outcome. Do not promise exactly-once delivery across external APIs.

### UI

Add Products, product detail/edit, Campaigns, campaign review and social connections under the existing authenticated layout. Proposed routes are /products, /products/[productId], /campaigns, /campaigns/[campaignId] and /profile/connections. Keep creative editing inside the current Studio chat with a link back to the campaign.

Use cream backgrounds, ink text, mint emphasis, yellow primary actions, Chakra Petch, Inter and existing component tokens. No new tokens are proposed initially. Desktop catalog uses a compact list with photo, name, SKU, price and status. Mobile uses stacked cards and full-width forms. Campaign review places the image above captions and destinations on narrow screens. Every data page needs loading, empty and error states. No attached visual design is available, so verify consistency with the existing design system at 1440 px and 390 px.

## Cost

Product and campaign metadata operations cost zero AI generations. Generate and Edit retain existing costs and limits. Campaign photo copies and approved-media delivery may consume Cloudinary storage or bandwidth. This preparation task authorizes zero real generations and zero real social posts. A later live verification budget requires approval.

## Steps

- [x] 1. Approve this plan and schema scope. Inspect applicable nested instructions and current package versions. Load relevant Prisma, Clerk and Cloudinary skills and verify the APIs used before implementing them.
- [ ] 2. Implement catalog validation, workspace-scoped data access, additive schema and migration SQL, and catalog UI. Check SKU uniqueness, invalid prices, archive behavior and cross-workspace access.
- [ ] 3. Implement campaign creation and photo reuse through deterministic copies. Extract shared generation orchestration where needed. Check retry and concurrent submission behavior without changing existing Studio behavior.
- [ ] 4. Implement immutable revisions, administrator approval and publication state transitions. Check stale approvals, member rejection, duplicate approval and destination changes.
- [ ] 5. Implement connection configuration, OAuth, credential storage and platform adapters with explicit disabled states while credentials are missing. Verify protocol behavior using test fixtures for external HTTP responses. Fixtures must never act as a production image provider or report a real publication.
- [ ] 6. Implement dispatcher recovery, reconciliation, media delivery and deletion integration. Exercise crash boundaries and partial platform success.
- [ ] 7. Run available local checks and inspect UI at both widths. Record blocked database and platform checks until environment setup is supplied.
- [ ] 8. After credentials and platform approvals exist, apply migrations only to an authorized target, verify real connections and request a bounded live publishing test. Update result and remaining limitations.

## Files

Create catalog and campaign routes/components, lib/data/products.ts, lib/data/campaigns.ts, campaign validation and state tests, lib/social/ adapters and dispatcher, OAuth routes, approved-media delivery route, recovery script and migration directory. Exact connector filenames follow the verified protocols.

Change prisma/schema.prisma, shared Studio orchestration as needed, navigation, account deletion handling, package.json test/check scripts and .env.example. Update docs/data-model.md after schema approval. Do not overwrite the current memory survey changes.

## Acceptance criteria

- WHEN a user saves a valid product THE APP SHALL persist it only in the active workspace and reject duplicate SKUs within that workspace.
- WHEN a member creates a campaign THE APP SHALL capture product data and reuse the existing generation limits and refund logic.
- WHEN another workspace requests a product, campaign or publication THE APP SHALL behave as if it does not exist.
- WHEN a member attempts approval THE APP SHALL refuse it. Personal owners and team administrators may approve.
- WHEN content changes after review THE APP SHALL require a new approval before publication.
- WHEN an administrator approves a valid revision THE APP SHALL queue each selected destination once and send the approved content only.
- WHEN one destination succeeds and another fails THE APP SHALL show both outcomes without republishing the successful destination.
- WHEN provider configuration is missing THE APP SHALL explain setup requirements and never claim connection or publication success.
- WHEN a submission outcome is unknown THE APP SHALL reconcile when possible and otherwise require review before another submission.

## Verification

Run npm run lint, npm run typecheck, npm test, npm run check:auth and npm run build on Node 24. Add meaningful regression tests for authorization, revision approval and publication transitions. Use a configured development database for uniqueness, same-workspace constraints, concurrent approvals and transactional queue insertion. A schema migration status check requires an authorized database and credentials.

Inspect catalog and campaign screens at 1440 px and 390 px, including empty, loading, validation and provider-disabled states. Exercise generation regression checks with a separately approved real budget. Verify OAuth, platform permissions, public media delivery, TikTok audit status and actual posts only after environment setup and explicit live-test authorization.

The bootstrap baseline was 70 passing tests and a build blocked by missing DATABASE_URL. On 2026-12-19, the current environment passes 82 tests, lint, typecheck, check:auth and build. After the user explicitly authorized table creation on 2026-12-19, all five migrations were applied and Prisma reports the database schema is up to date.

## Risks and open questions

The repository has no verified always-on dispatcher or scheduler. Deployment must provide a recovery trigger before claiming unattended reliability. TikTok audit eligibility and Facebook app permissions must be confirmed for the intended product. Adding .env alone cannot supply platform approval or a verified media domain. The proposed photo-copy approach needs deletion and abandoned-copy cleanup checks. Exact connector configuration names and API versions remain implementation research items.

## Result

Implementation is present in commit 8ad7710, which was already HEAD when work resumed on 2026-12-19. Follow-up changes improve recovery fairness and add operational documentation. The user approved the plan before implementation.

Implemented product creation/editing/archiving, campaign snapshots and Studio integration, immutable revisions, administrator approval, provider OAuth and adapters, encrypted connection credentials, expiring media delivery, publication recovery and deletion guards. Two additive migrations prepare the schema. No live generation or social publication was performed.

Current limitations are explicit. Provider tokens require reconnection at expiry, social revisions support 1:1 and 4:5, and catalog/campaign lists show at most 100 records. No automatic recovery scheduler is deployed. The isolated UI preview uses fallback fonts and stubbed actions, so it does not verify authenticated pages or exact deployed typography. It has no horizontal overflow at 1440 px and 390 px.

All migration SQL executes against embedded PostgreSQL. SQL checks reject duplicate workspace SKUs, negative prices and a campaign referencing another workspace's product. The embedded socket layer could not run the Prisma integration checks. After migration authorization, npm run check:catalog passed against the configured PostgreSQL database using temporary isolated test workspaces and mocked social HTTP responses, then cleaned up those test records. The checks cover ownership, unique SKU, stale edits, campaign retries, credits, approval, publication retries, unknown outcomes and deletion guards. The configured database now has all five migrations applied following explicit user authorization. A repeatable seed creates three demo products and three draft campaigns with placeholder photos and VND prices. Clerk had no accounts, so the seed used an isolated demo workspace. No generation or publication rows were created. This plan remains approved until critical live checks are complete.

Operational setup is documented in [social publishing setup](../docs/social-publishing.md).

## What we learned

Existing image generation can supply campaign creatives, but product media reuse and publication approval introduce distinct persistence needs. Durable publication records make failures observable, while uncertain external outcomes still require explicit reconciliation.
