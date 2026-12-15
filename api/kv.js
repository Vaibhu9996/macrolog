// Per-user key/value storage for the app's data (days, targets, favourites, profile...).
import { getSession, userKey } from '../lib/session.js';
import { db } from '../lib/db.js';
import { hit } from '../lib/ratelimit.js';
import { readJson, fail, logError, sameOrigin } from '../lib/http.js';
import { touchUser, isOwner } from '../lib/track.js';

const KEY_RE = /^[a-z][a-z0-9_:.-]{0,63}$/i;
const MAX_VALUE_BYTES = 64 * 1024;   // one day's log is ~2-10 KB
const MAX_ENTRIES_PER_WRITE = 50;
const MAX_KEYS_PER_USER = 5000;      // ~13 years of daily logs
const WRITES_PER_MINUTE = 120;

// One-time: when the app owner first signs in with Google, carry over the data that was
// saved under the old single-user ('me') setup so nothing is lost.
async function migrateLegacyIfOwner(sql, session, USER) {
  const owner = (process.env.OWNER_EMAIL || '').trim().toLowerCase();
  if (!owner || (session.email || '').toLowerCase() !== owner) return false;
  const legacy = await sql`SELECT k, v FROM app_state WHERE user_key = 'me'`;
  if (!legacy.length) return false;
  for (const r of legacy) {
    await sql`
      INSERT INTO app_state (user_key, k, v)
      VALUES (${USER}, ${r.k}, ${JSON.stringify(r.v)}::jsonb)
      ON CONFLICT (user_key, k) DO NOTHING`;
  }
  return true;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const session = getSession(req);
  if (!session) return fail(res, 401, 'unauthorized');
  if (req.method !== 'GET' && !sameOrigin(req)) return fail(res, 403, 'forbidden');

  let sql;
  try { sql = await db(); } catch (e) { logError('kv/db', e); return fail(res, 503, 'db_unavailable', 'Your data could not be loaded. Try again shortly.'); }
  if (!sql) return fail(res, 500, 'no_database', 'The database is not set up yet.');

  const USER = userKey(session);
  const user = { email: session.email, name: session.name, picture: session.picture };
  if (isOwner(session)) user.isOwner = true; // shows the Stats link on Profile; /api/admin/stats checks again

  try {
    if (req.method === 'GET' || req.method === 'POST') await touchUser(sql, session, USER);

    if (req.method === 'GET') {
      let rows = await sql`SELECT k, v FROM app_state WHERE user_key = ${USER}`;
      if (rows.length === 0 && (await migrateLegacyIfOwner(sql, session, USER))) {
        rows = await sql`SELECT k, v FROM app_state WHERE user_key = ${USER}`;
      }
      const data = {};
      for (const row of rows) data[row.k] = row.v;
      return res.status(200).json({ data, user });
    }

    if (req.method === 'POST') {
      const body = readJson(req);
      const entries = body.entries && typeof body.entries === 'object' && !Array.isArray(body.entries)
        ? body.entries
        : (typeof body.key === 'string' ? { [body.key]: body.value } : null);
      if (!entries) return fail(res, 400, 'bad_request');
      const list = Object.entries(entries);
      if (!list.length || list.length > MAX_ENTRIES_PER_WRITE) return fail(res, 400, 'bad_request');
      for (const [k, v] of list) {
        if (!KEY_RE.test(k)) return fail(res, 400, 'bad_key');
        if (v === undefined) return fail(res, 400, 'bad_value');
        if (Buffer.byteLength(JSON.stringify(v)) > MAX_VALUE_BYTES) return fail(res, 413, 'too_large');
      }
      const rl = await hit(sql, USER, 'kv_write', WRITES_PER_MINUTE, 60);
      if (!rl.ok) return fail(res, 429, 'rate_limited', 'Saving too fast. Try again in a moment.');

      const [{ n }] = await sql`SELECT count(*)::int AS n FROM app_state WHERE user_key = ${USER}`;
      if (n + list.length > MAX_KEYS_PER_USER) {
        const existing = await sql`SELECT k FROM app_state WHERE user_key = ${USER} AND k = ANY(${list.map(([k]) => k)})`;
        if (n + list.length - existing.length > MAX_KEYS_PER_USER) return fail(res, 413, 'storage_full');
      }

      const keys = list.map(([k]) => k);
      const vals = list.map(([, v]) => JSON.stringify(v));
      await sql`
        INSERT INTO app_state (user_key, k, v)
        SELECT ${USER}, k, v::jsonb FROM unnest(${keys}::text[], ${vals}::text[]) AS t(k, v)
        ON CONFLICT (user_key, k)
        DO UPDATE SET v = EXCLUDED.v, updated_at = now()`;
      return res.status(200).json({ ok: true });
    }

    if (req.method === 'DELETE') {
      const body = readJson(req);
      const k = (req.query && req.query.key) || body.key;
      if (typeof k !== 'string' || !KEY_RE.test(k)) return fail(res, 400, 'bad_key');
      await sql`DELETE FROM app_state WHERE user_key = ${USER} AND k = ${k}`;
      return res.status(200).json({ ok: true });
    }

    return fail(res, 405, 'method_not_allowed');
  } catch (e) {
    logError('kv', e);
    return fail(res, 500, 'server_error', 'Something went wrong saving your data.');
  }
}
