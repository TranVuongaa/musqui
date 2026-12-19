# Catalog database and seed handoff

Recorded at 2026-12-19T08:42:33+07:00 against base commit 8ad7710 and the current uncommitted continuation changes.

The user explicitly authorized creating the tables and adding sample data. All five existing migrations were applied with Prisma migrate deploy. Prisma generate succeeded and migrate status reports the schema is up to date.

Added prisma/seed-catalog.ts and npm run seed:catalog. It creates three clearly labeled demo products with VND prices and existing repository placeholder images, plus three draft campaigns. The seed is transactional and preserves existing products by workspace SKU. Running it twice created 3/3 rows and then 0/0 rows. Database counts confirmed 3 products, 3 campaigns, 0 generations and 0 publications in the demo workspace.

Clerk returned no accounts and SEED_USER_ID was absent. The selected owner was the isolated development identity user_catalog_demo. This is not a Clerk account and the rows will not automatically appear for a new signup. Seed a real user's personal workspace by explicitly setting SEED_USER_ID after registration. No customer identifiers or credentials are recorded here.

Demo photos are visibly labeled as placeholders. Their campaign snapshots cannot start generation. Users must upload a real photo and create a fresh campaign. The demo data does not consume generation credits or publish posts.

Lint, typecheck, 82 tests, build and git diff --check passed for these code changes. Live Cloudinary generation and social publishing remain unverified.

`npm run check:catalog` subsequently passed on the configured PostgreSQL database using temporary test workspaces that were removed afterward. It exercised ownership, SKU uniqueness, stale edits, campaign retries and charges, approval, publication retries, unknown outcomes and deletion guards. External posting responses were mocked.
