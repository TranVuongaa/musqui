/** Operator-only command. No HTTP endpoint exposes this capability. */
import "dotenv/config";
import { z } from "zod";
import { hasAdminLifetime } from "../lib/lifetime";
import { entitlementsFrom } from "../lib/entitlements";

const User = z.object({ id: z.string(), private_metadata: z.record(z.string(), z.unknown()) });

async function main() {
  const [action, userId, ...flags] = process.argv.slice(2);
  if (!['grant', 'revoke', 'status'].includes(action) || !/^user_[A-Za-z0-9]+$/.test(userId ?? '') || flags.some((flag) => flag !== '--admin')) {
    throw new Error('Usage: npm run admin:lifetime -- grant|revoke|status user_ID [--admin]');
  }
  const secret = process.env.CLERK_SECRET_KEY;
  if (!secret) throw new Error('CLERK_SECRET_KEY is required.');
  const scopes = (process.env.CLERK_BAPI_SCOPES ?? '').split(/[\s,]+/);
  if (action !== 'status' && !scopes.includes('users:write') && !flags.includes('--admin')) {
    throw new Error('Set CLERK_BAPI_SCOPES=users:write or explicitly use --admin for an authorized operator write.');
  }
  async function request(method: 'GET' | 'PATCH', body?: unknown) {
    const response = await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(userId)}${method === 'PATCH' ? '/metadata' : ''}`, {
      method,
      headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(8_000),
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) throw new Error(`Clerk ${method} failed (${response.status}). Inspect account state before retrying.`);
    const user = User.parse(await response.json());
    if (user.id !== userId) throw new Error('Clerk returned an unexpected account.');
    return user;
  }
  let user = await request('GET');
  const active = hasAdminLifetime(user.private_metadata);
  if (action === 'grant' && !active) {
    // Deep merge preserves unrelated metadata. null removes a previous revocation.
    await request('PATCH', { private_metadata: { musqui: { adminLifetime: { grantedAt: new Date().toISOString(), revokedAt: null } } } });
  } else if (action === 'revoke' && active) {
    await request('PATCH', { private_metadata: { musqui: { adminLifetime: { revokedAt: new Date().toISOString() } } } });
  }
  user = await request('GET');
  const granted = hasAdminLifetime(user.private_metadata);
  if ((action === 'grant' && !granted) || (action === 'revoke' && granted)) throw new Error('Grant read-back did not match the requested state.');
  const effective = granted ? entitlementsFrom(() => false, 'personal', user.private_metadata) : null;
  console.log(JSON.stringify({ active: granted, effectiveLifetimeEntitlements: effective, billing: 'Unchanged; ordinary billing applies when inactive.' }, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : 'Lifetime operation failed.');
  process.exitCode = 1;
});
