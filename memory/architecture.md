# MusQui architecture

Surveyed on 2026-12-18 (+07:00) at `04fcfd595cee11004af3f261f43300f1bcac2c5e`. See the [project profile](project.md) for Git state and verification limits. The flows below were traced through source code and have not been exercised end to end against live services.

## Entry points and access control

- Next.js App Router mounts `ClerkProvider` in `app/layout.tsx`. `proxy.ts` allows public access to `/sign-in`, `/sign-up`, `/pricing` and their subpaths. Profile pages live in `app/(app)/profile/`.
- `lib/auth.ts` uses `auth.protect()` in both `requireUserId()` and `requireWorkspace()`. The latter reads the active organization from the Clerk session and defaults to the personal ID. `lib/entitlements.ts` reads permissions scoped to a person or team. `lib/plans.ts` defines free, pro, free_team and team.
- Studio lives in `app/(app)/(studio)/`. `/` starts a new chat. `/c/[chatId]` calls `getChat(workspaceId, chatId)` in `lib/data/chats.ts`. A missing chat or a chat in another workspace leads to `notFound()`. This describes the code. Actual HTTP behavior has not been tested.

## Data and image generation lifecycle

`lib/prisma.ts` uses PrismaPg with PostgreSQL. `prisma/schema.prisma` generates the client into `lib/generated/prisma`. The migration at `prisma/migrations/20261203120000_teams/migration.sql` moves ownership to Workspace. User identifies the author on Chat, Message, Asset and Generation. UsageMonth is scoped by workspace and UTC month. Which databases have applied the migration is unknown.

1. `app/(app)/(studio)/actions.ts` signs upload parameters. `lib/cloudinary/uploads.ts` separates personal and team folders and confirms images. `lib/cloudinary/vision.ts` supplies product insight for prompt construction in `lib/actions/ad-direction.ts`.
2. When creating a chat, `lib/data/chats.ts` saves data and jobs in a transaction with `charge()` from `lib/data/usage.ts`. The condition `used <= limit - cost` enforces the allowance. Additional generation, editing and rendition flows live in `rounds.ts`, `edits.ts` and `renditions.ts` in the same directory.
3. After the transaction, the action calls `after()` to execute `lib/jobs/run.ts`. Generation stores job status. `lib/jobs/transitions.ts` scopes updates by workspace, ID and expected status. Jobs move from queued to running to succeeded. The fail function can move either queued or running jobs to failed and refund usage in the same transaction.
4. Two routes under `app/api/` read results through `/api/messages/[messageId]/ads` and redirect downloads through `/api/ads/[adId]/download`. Both obtain the workspace from the session. See `lib/data/downloads.ts` and `lib/cloudinary/urls.ts` to trace signed URLs.

## Discrepancies with AGENTS.md

- AGENTS.md excludes Teams from v1 and describes ownership by userId. Current code and [plan 19](../prompts/19-teams.md) include team workspaces. Reconcile these sources before changing authorization rules.
- AGENTS.md specifies auto/economy_fast and 90 seconds. `lib/cloudinary/generation.ts` sets `gpt-image-2.5-flare-edit`, `lib/jobs/run.ts` sets 150 seconds and `lib/actions/ad-direction.ts` uses creative-v3. These are outgoing request settings. The model actually served, costs and processing times remain unverified.
