# Admin Lifetime

Admin Lifetime is an internal complimentary plan for a personal workspace. It provides unlimited monthly generations, four variations per request, HD downloads and full history. It has no expiry or checkout and is excluded from public pricing cards. It does not assign organization roles or change a team's quota.

## Grant storage and resolution

Clerk private metadata is the source of truth for this grant:

```json
{
  "musqui": {
    "adminLifetime": {
      "grantedAt": "2026-12-20T00:00:00.000Z"
    }
  }
}
```

A valid `revokedAt` timestamp disables the grant. Missing or invalid grants use normal Clerk Billing entitlements. Public and unsafe metadata never authorize lifetime access. The server reads private metadata once per React request, with an eight-second timeout. A failed read surfaces an error; it does not silently grant access or downgrade the user. No custom session claims are required. Changes take effect on the next server request; reload an already-open page to refresh its display.

The implementation follows [Clerk metadata access rules](https://clerk.com/docs/guides/users/extending) and the [deep-merge metadata endpoint](https://clerk.com/docs/reference/backend/user/update-user-metadata), checked on 2026-12-20 against the installed Clerk Next.js 7.10.10 SDK.

## Operator commands

Run with Node 24 in the configured environment. Use an explicit, verified Clerk user ID. The command reads `.env` and requires `CLERK_SECRET_KEY`. It preserves unrelated metadata and verifies state with a separate read after mutation. It never selects the newest user automatically.

```bash
npm run admin:lifetime -- status user_ID
npm run admin:lifetime -- grant user_ID --admin
npm run admin:lifetime -- revoke user_ID --admin
```

`--admin` explicitly authorizes the operator command when `CLERK_BAPI_SCOPES` is unset. Alternatively set `CLERK_BAPI_SCOPES=users:write` and omit the flag. This is a local command guard, not a Clerk permission scope or a substitute for protecting the secret key. No browser endpoint exposes these operations.

Granting an active grant or revoking an inactive grant performs no metadata write. After a timeout, inspect `status` before retrying. The operation can have reached Clerk even if its response was lost.

## Billing and usage

Lifetime access and the actual billed plan are separate. A grant does not purchase, cancel or refund a subscription. Existing Pro billing management remains accessible and account deletion continues to check the billed plan.

`null` represents an unlimited monthly limit. Usage still increments in the job transaction, duplicate presses charge once, and failures refund once. Revocation restores the ordinary limit without resetting usage. Finite plans retain their conditional quota update.

Cloudinary charges, provider quotas and technical limits still apply. Unlimited means no application monthly quota, not free external generation.

## Verification scope

See [plan 21](../prompts/21-admin-lifetime.md) for executed checks and remaining verification limitations. Database credit checks create and clean up isolated fixtures without calling image generation providers.
