// Account data controls: download everything (GET) or permanently delete it (DELETE).
// Both are needed for the privacy policy, Google OAuth verification and app-store style data rights.
import { getSession, userKey, clearSessionCookie, baseUrl } from '../lib/session.js';
import { db } from '../lib/db.js';
import { readJson, fail, logError, sameOrigin } from '../lib/http.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const session = getSession(req);
  if (!session) return fail(res, 401, 'unauthorized');

  let sql;
  try { sql = await db(); } catch (e) { logError('account/db', e); return fail(res, 503, 'db_unavailable'); }
  if (!sql) return fail(res, 500, 'no_database');
  const USER = userKey(session);

  try {
    if (req.method === 'GET') {
      const rows = await sql`SELECT k, v, updated_at FROM app_state WHERE user_key = ${USER} ORDER BY k`;
      const data = {};
      for (const r of rows) data[r.k] = r.v;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="macrolog-export-${new Date().toISOString().slice(0, 10)}.json"`);
      return res.status(200).send(JSON.stringify({ exportedAt: new Date().toISOString(), account: { email: session.email, name: session.name }, data }, null, 2));
    }

    if (req.method === 'DELETE') {
      if (!sameOrigin(req)) return fail(res, 403, 'forbidden');
      const body = readJson(req);
      if (body.confirm !== 'DELETE') return fail(res, 400, 'confirm_required');
      await sql`DELETE FROM app_state WHERE user_key = ${USER}`;
      await sql`DELETE FROM rate_limits WHERE user_key = ${USER}`;
      await sql`DELETE FROM usage_daily WHERE user_key = ${USER}`;
      await sql`DELETE FROM users WHERE user_key = ${USER}`;
      res.setHeader('Set-Cookie', clearSessionCookie(baseUrl(req).startsWith('https')));
      return res.status(200).json({ ok: true });
    }

    return fail(res, 405, 'method_not_allowed');
  } catch (e) {
    logError('account', e);
    return fail(res, 500, 'server_error');
  }
}
