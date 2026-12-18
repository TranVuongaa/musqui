# Project conventions

Surveyed on 2026-12-18 (+07:00) at `04fcfd595cee11004af3f261f43300f1bcac2c5e`. See the [project profile](project.md) for Git state and verification limits.

## Repository configuration

- **TypeScript** uses strict, noEmit, moduleResolution bundler and the root alias `@/*` in `tsconfig.json`.
- **Linting** uses Next Core Web Vitals and TypeScript rules in `eslint.config.mjs`. The lint script invokes ESLint in `package.json`.
- **Session checks** run through prebuild. `scripts/check-auth.mjs` accepts `await requireUserId()` or `await requireWorkspace()` at the start of server actions and route handlers. This static check does not prove data ownership or page and layout behavior. See [discrepancies with AGENTS.md](architecture.md#discrepancies-with-agentsmd).
- **Fast tests** use an explicit file list in `package.json`. When adding a test, check whether `npm test` includes it.

## Guidance from AGENTS.md and supporting code

- **UI** uses tokens in `app/globals.css`, shared components in `components/ui/`, and Chakra Petch and Inter in `app/layout.tsx`. When building from designs, compare screenshots at 1440 px and 390 px.
- **Data** uses Zod boundary validation, queries scoped by owner, and network calls outside transactions. See `lib/validation.ts`, `lib/data/chats.ts` and `app/(app)/(studio)/actions.ts`. The ownership scope differs between the instructions and current code.
- **Paid jobs** use idempotency keys, save jobs and charges in the same transaction, check expected status before transitions and refund on failure. See `lib/data/usage.ts`, `lib/jobs/transitions.ts` and `prisma/schema.prisma`. Database concurrency has not been tested during this survey.
- **Project changes** require lint, typecheck and build. Ask before adding dependencies or services, changing a schema that holds data, deleting data, resetting the database or deploying. These requirements come from AGENTS.md committed in e526a34. CI enforcement has not been verified.
