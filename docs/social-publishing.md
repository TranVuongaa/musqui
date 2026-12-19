# Social publishing setup

Plan 20 prepares products, campaigns, review and organic publishing. Live provider behavior still needs verification with configured accounts. Existing Studio remains available.

## Configuration

Use the names in `.env.example`. Keep values in the ignored `.env` file.

| Variable | Purpose |
|---|---|
| APP_ORIGIN | Public HTTPS origin with no path, used for callbacks and approved media |
| SOCIAL_TOKEN_KEY | Stable 32-byte key encoded as 64 hexadecimal characters for server-side credential encryption and media capabilities |
| FACEBOOK_APP_ID / FACEBOOK_APP_SECRET | Credentials for the Meta app |
| FACEBOOK_GRAPH_VERSION | Explicit Graph API version supported by the app |
| TIKTOK_CLIENT_KEY / TIKTOK_CLIENT_SECRET | Credentials for the TikTok app |

Keep the existing Clerk, PostgreSQL and Cloudinary settings. Back up the encryption key securely. Replacing it invalidates stored connection credentials and outstanding media links.

Register these exact redirect paths under APP_ORIGIN.

- `/api/social/facebook/callback`
- `/api/social/tiktok/callback`

Facebook uses Page access tokens obtained through Login and requests pages_show_list, pages_read_engagement and pages_manage_posts. TikTok requests user.info.basic and video.publish. Confirm app permissions and platform review requirements before enabling real accounts. TikTok requires a verified media domain and an audit for public Direct Post.

Official references are [Facebook photo posts](https://developers.facebook.com/documentation/pages-api/posts), [TikTok photo publishing](https://developers.tiktok.com/docs/en/content-posting-api-reference-photo-post) and [TikTok setup](https://developers.tiktok.com/docs/en/content-posting-api-get-started).

## Database preparation

The additive migrations are `20261218100000_product_catalog_campaigns` and `20261218110000_catalog_authors`. The latter records revision authors and adds author foreign keys. Both should be applied together before running the new application against an approved database. Existing applied migrations were not changed.

Run `npx prisma migrate status` to inspect the selected target. Apply pending migrations only after confirming the target and obtaining authorization for that database. Run `npx prisma generate` after schema changes.

For integration checks, set CATALOG_TEST_DATABASE_URL to a dedicated migrated test database and run `npm run check:catalog`. This script creates and removes its own test workspaces. It does not make real AI generations or social posts. Its Facebook HTTP response is a test fixture. Do not point it at production.

## User workflow

1. Open `/products`, upload a photo and save product details. Prices use an explicit currency and two decimal places. The initial listing shows up to 100 records.
2. Open a product and create a campaign. Campaigns capture a snapshot of the product. Generate images and refine them in Studio.
3. An administrator connects accounts at `/profile/connections`. Reconnect before the displayed expiry. Automatic token refresh is not implemented.
4. A member selects an image, crop, caption and destinations and saves a revision. The initial social workflow supports 1:1 and 4:5 images. Studio retains its existing formats.
5. An administrator reviews the frozen revision, selects the explicit consent checkbox and approves publication. TikTok privacy and commercial disclosure choices must be reviewed. The app labels generated TikTok content as AI-generated.
6. Review each destination separately. If only one destination failed, create a new revision selecting only that destination to avoid intentionally posting again to successful destinations.

## Recovery and deletion

`npm run recover:publications` submits queued approved posts and checks existing TikTok submissions. It can send real posts, so run it only for authorized queued work. Deployments need a recurring trigger for this command. No scheduler has been deployed by this task. The review page also offers a status check.

A lost response after submission produces an unknown outcome. The app does not resubmit it automatically. An administrator must inspect the platform, then record whether the post exists and its ID. Known TikTok submissions are polled. Read failures remain recoverable and rotate behind other work.

Deleting a personal account is blocked while publication or campaign-copy work is active. Product images and campaign copies are under the existing workspace upload prefix. Archiving products retains campaign history. Old replaced uploads remain until workspace cleanup. Disconnecting TikTok revokes app access. Disconnecting a Facebook Page removes its local credentials, while removal of the app authorization itself is available in Facebook settings.

Approved media uses a narrowly scoped public route with an expiring publication capability. It exposes only the approved rendition, not a list of workspace assets. Its exact route is explicitly handled in proxy.ts and the auth checker. Provider fetching of these URLs must be tested on the deployed, verified domain.

## Verification limits

Local tests and build do not prove OAuth permissions, public post delivery or platform approval. The component preview screenshots at 1440 px and 390 px used synthetic data and stubbed actions outside the application. They verify layout without proving authenticated navigation. Live Cloudinary generation, account connection and posting require separate authorized checks.

## Demo catalog

Run `SEED_USER_ID=<Clerk user ID> npm run seed:catalog` to add three clearly labeled demo products and three draft campaigns to that user's personal workspace. The examples use VND and the repository's existing placeholder photos. No Generation, UsageMonth or Publication rows are created. Repeating the command preserves existing products and inserts nothing for an existing demo SKU.

Replace the product photo with a real upload, then create a new campaign to test generation. Existing demo campaigns retain their placeholder snapshot and cannot generate images. A run with `SEED_USER_ID=user_catalog_demo` creates an isolated demo workspace for database inspection when no Clerk account exists. Those rows do not automatically appear for a newly registered user. Run the seed with that user's real ID after registration.
