// Fixed-window rate limiting stored in Postgres, so limits hold across serverless instances.
import { countUsage } from './track.js';

// Daily buckets that also feed the owner's stats page. Photo scans and typed meals share 'analyze_day',
// so 'ai' counts every AI estimate; analyze.js adds a separate 'photo' count to split the two.
const USAGE_KIND = { analyze_day: 'ai', barcode_day: 'barcode' };

/**
 * Count one hit for `bucket` and report whether the caller is still within `limit` per `windowSec`.
 * Fails open (allows) if the database is unavailable, so a DB hiccup never locks users out.
 */
export async function hit(sql, userKey, bucket, limit, windowSec) {
  if (!sql) return { ok: true, remaining: limit };
  const now = Date.now();
  const windowStart = new Date(Math.floor(now / (windowSec * 1000)) * windowSec * 1000);
  try {
    const rows = await sql`
      INSERT INTO rate_limits (user_key, bucket, window_start, hits)
      VALUES (${userKey}, ${bucket}, ${windowStart.toISOString()}, 1)
      ON CONFLICT (user_key, bucket, window_start)
      DO UPDATE SET hits = rate_limits.hits + 1
      RETURNING hits`;
    const hits = rows[0] ? rows[0].hits : 1;
    // Opportunistic cleanup of old windows (cheap, about 1 in 50 calls).
    if (Math.random() < 0.02) {
      await sql`DELETE FROM rate_limits WHERE window_start < now() - interval '2 days'`;
    }
    if (hits <= limit && USAGE_KIND[bucket]) await countUsage(sql, userKey, USAGE_KIND[bucket]);
    return { ok: hits <= limit, remaining: Math.max(0, limit - hits), retryAfter: Math.ceil((windowStart.getTime() + windowSec * 1000 - now) / 1000) };
  } catch (e) {
    console.error('[ratelimit]', e);
    return { ok: true, remaining: limit };
  }
}
