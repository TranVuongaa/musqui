# MusQui project profile

Surveyed on 2026-12-18 (+07:00), starting at HEAD `04fcfd595cee11004af3f261f43300f1bcac2c5e`. At the start, `AGENTS.md` was modified, and `memory/` plus six directories under `.agents/skills/` were untracked (project-bootstrap, implement-feature, investigate-bug, review-change, memory-capture, memory-consolidate). The survey covered the root repository and excluded the separate `admuse/` checkout, as specified in `.gitignore`.

During the survey, HEAD advanced to `e526a34`, committing AGENTS.md, the skills and the memory templates above. Comparing the commits showed no changes to application code, configuration or tests.

## Scope and technology

| Area | Finding | Evidence |
|---|---|---|
| Product | Studio for generating ads from product photos, saving chats, editing and downloading images | README.md, app/(app)/(studio)/actions.ts, app/api/ |
| Frontend | TypeScript 5.9.3, Next.js 16.4.6 App Router, React 19.3.0, Tailwind CSS 4.3.3 through Turbopack | package.json, next.config.ts, npm ls --depth=0 |
| Services and data | Clerk Next.js 7.10.10, Cloudinary 2.11.0, Prisma 7.10.1 with PostgreSQL, Zod 4.6.7 | package.json, prisma/schema.prisma, lib/prisma.ts, npm ls --depth=0 |
| Runtime | Node 24.x, npm with package-lock.json v3. No npm version pin found | .nvmrc, package.json, package-lock.json |
| Configuration | Environment variable names are in .env.example. Prisma requires DATABASE_URL | prisma7.config.ts, lib/prisma.ts |

See [architecture](architecture.md) for data flows and [conventions](conventions.md) for applicable practices.

## Checks performed

The default shell used Node 26.8.1. The results below used Node 24.24.0 already available in the npm cache through a temporary PATH, with npm 11.19.0. Dependencies and Prisma Client were already present.

| Command | Result on the survey date |
|---|---|
| `npm ls --depth=0` | Succeeded and listed direct dependencies |
| `npm run lint` | ESLint exited 0 |
| `npm run typecheck` | tsc --noEmit exited 0 |
| `npm test` | 70/70 passed across 6 files using node --test with tsx, covering validation, ad-direction, labels, plans, entitlements and plan-dates |
| `npm run check:auth` | Passed for 10 server actions and 2 route handlers |
| `NEXT_TELEMETRY_DISABLED=1 npm run build` | Exited 1. Prebuild, compilation and TypeScript passed. Collecting page data for /profile failed because DATABASE_URL was missing at lib/prisma.ts:18 |

## Recorded but not executed

- Installation uses `npm install`, as documented in .gitignore and supported by the lockfile. `package.json` sets postinstall to `prisma generate`. Installation in a clean environment remains unverified.
- `npm run dev` and `npm run start` invoke Next.js according to package.json. Browser behavior and UI appearance were not tested.
- The npm scripts `check:db`, `check:credits`, `check:delete`, `check:uploads`, `check:billing`, `check:provider` and the probes were not run. Database, Clerk, Cloudinary and end-to-end behavior remain unverified. No command covering all integration checks was found.
- AGENTS.md lists `npx prisma migrate dev --name <name>` and `npx prisma migrate status`. prisma7.config.ts points to prisma/migrations and prisma/seed.ts. Git contains 3 migrations. Their status in a live database is unknown.
- No CI workflow or deployment script was found among the tracked files surveyed. Plan 19 mentions Vercel. The deployment target, deployment command and server-enforced checks remain unverified.
- AGENTS.md lists `npm run sweep` and `npm run audit:credits`. Both scripts are absent from package.json.
