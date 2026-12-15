// Tests for sign-up tracking and the owner-only stats page.
// The database tests run the real SQL against a local Postgres when PG_TEST_URL is set
// (for example PG_TEST_URL=postgres://postgres@localhost:5432/postgres) and the `pg` package is installed;
// otherwise they are skipped. The Neon driver is used as in production, with its HTTP calls answered locally.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.SESSION_SECRET = 'test-secret-test-secret-test-secret';
process.env.OWNER_EMAIL = 'Owner@Example.com';
process.env.DATABASE_URL = 'postgresql://user:pass@db.local/neondb';

const { sign } = await import('../lib/session.js');
const { isOwner, istDay } = await import('../lib/track.js');

function mockRes() {
  const res = { statusCode: 200, headers: {}, body: undefined };
  res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (b) => { res.body = b; return res; };
  res.send = (b) => { res.body = b; return res; };
  res.end = (b) => { res.body = b; return res; };
  return res;
}
const reqAs = (who, extra = {}) => ({
  method: 'GET',
  headers: { host: 'macrolog.test', ...(who ? { cookie: 'ml_session=' + sign(who) } : {}) },
  query: {},
  ...extra,
});
const OWNER = { sub: '111', email: 'owner@example.com', name: 'Owner' };
const ASHA = { sub: '222', email: 'asha@example.com', name: 'Asha' };
const RAVI = { sub: '333', email: 'ravi@example.com', name: 'Ravi' };

test('isOwner matches OWNER_EMAIL case-insensitively and nothing else', () => {
  assert.equal(isOwner({ email: 'owner@example.com' }), true);
  assert.equal(isOwner({ email: ' OWNER@EXAMPLE.COM ' }), true);
  assert.equal(isOwner({ email: 'asha@example.com' }), false);
  assert.equal(isOwner({}), false);
  assert.equal(isOwner(null), false);
  const saved = process.env.OWNER_EMAIL;
  process.env.OWNER_EMAIL = '';
  assert.equal(isOwner({ email: '' }), false, 'no owner configured means nobody is the owner');
  process.env.OWNER_EMAIL = saved;
});

test('istDay uses India time', () => {
  assert.equal(istDay(Date.parse('2026-12-15T18:29:00Z')), '2026-12-15');
  assert.equal(istDay(Date.parse('2026-12-15T18:31:00Z')), '2026-12-16');
});

test('stats API: signed-out gets 401, other users get 404', async () => {
  const { default: stats } = await import('../api/admin/stats.js');
  let res = mockRes();
  await stats(reqAs(null), res);
  assert.equal(res.statusCode, 401);
  res = mockRes();
  await stats(reqAs(ASHA), res);
  assert.equal(res.statusCode, 404);
  assert.deepEqual(res.body, { error: 'not_found' });
});

// ── database tests ──────────────────────────────────────────────────────────
let pool = null;
try {
  if (process.env.PG_TEST_URL) {
    const pg = (await import('pg')).default;
    pool = new pg.Pool({ connectionString: process.env.PG_TEST_URL, max: 4 });
  }
} catch { pool = null; }
const dbTest = (name, fn) => test(name, { skip: pool ? false : 'set PG_TEST_URL and install pg to run' }, fn);

before(async () => {
  if (!pool) return;
  // Answer the Neon driver's HTTP queries from the local Postgres, with raw text values as Neon sends them.
  const { neonConfig } = await import('@neondatabase/serverless');
  neonConfig.fetchFunction = async (_url, init) => {
    const body = JSON.parse(init.body);
    try {
      const r = await pool.query({ text: body.query, values: body.params, rowMode: 'array', types: { getTypeParser: () => (v) => v } });
      const out = { command: r.command, rowCount: r.rowCount, fields: r.fields.map((f) => ({ name: f.name, dataTypeID: f.dataTypeID })), rows: r.rows };
      return new Response(JSON.stringify(out), { status: 200, headers: { 'content-type': 'application/json' } });
    } catch (e) {
      return new Response(JSON.stringify({ message: e.message, code: e.code }), { status: 400 });
    }
  };
  await pool.query('DROP TABLE IF EXISTS app_state, rate_limits, users, usage_daily');
});
after(async () => { if (pool) await pool.end(); });

dbTest('sign-ups, activity and usage are recorded and add up on the stats page', async () => {
  const { db } = await import('../lib/db.js');
  const { recordLogin, touchUser, countUsage } = await import('../lib/track.js');
  const { hit } = await import('../lib/ratelimit.js');
  const { default: kv } = await import('../api/kv.js');
  const { default: stats, buildStats } = await import('../api/admin/stats.js');
  const sql = await db();
  const today = istDay();

  // A person who used the app before tracking existed: data only, no users row.
  await pool.query(`INSERT INTO app_state (user_key, k, v, updated_at) VALUES
    ('g:333', 'day:2026-11-01', '{"breakfast":[{"n":1},{"n":2}],"lunch":[],"snacks":[],"dinner":[{"n":3}]}', '2026-11-01T08:00:00Z'),
    ('g:333', 'targets', '{"calories":1800}', '2026-10-20T08:00:00Z'),
    ('me', 'day:2026-01-01', '{"lunch":[{"n":1}]}', '2026-01-01T00:00:00Z')`);

  // Asha signs up through Google, opens the app and logs food today.
  await recordLogin(sql, ASHA, 'g:222');
  await recordLogin(sql, ASHA, 'g:222');
  let res = mockRes();
  await kv(reqAs(ASHA, { method: 'POST', body: { key: 'day:' + today, value: { breakfast: [{ n: 1 }, { n: 2 }], lunch: [], snacks: [], dinner: [] } } }), res);
  assert.equal(res.statusCode, 200);
  res = mockRes();
  await kv(reqAs(ASHA), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.user.isOwner, undefined, 'a normal user is not flagged as owner');

  // Asha uses the AI twice (one photo, one typed meal) and scans a barcode; one more AI call is over the limit.
  assert.equal((await hit(sql, 'g:222', 'analyze_day', 2, 86400)).ok, true);
  await countUsage(sql, 'g:222', 'photo');
  assert.equal((await hit(sql, 'g:222', 'analyze_day', 2, 86400)).ok, true);
  assert.equal((await hit(sql, 'g:222', 'analyze_day', 2, 86400)).ok, false);
  assert.equal((await hit(sql, 'g:222', 'barcode_day', 50, 86400)).ok, true);
  assert.equal((await hit(sql, 'g:222', 'kv_write', 120, 60)).ok, true);

  // Ravi had an old session (from before tracking): his email arrives the next time he opens the app.
  let s = await buildStats(sql, today);
  let ravi = s.users.find((u) => u.foods === 3);
  assert.ok(ravi, 'old user backfilled from saved data');
  assert.equal(ravi.email, '');
  assert.equal(new Date(ravi.joined).toISOString(), '2026-10-20T08:00:00.000Z', 'joined = earliest saved data');
  assert.equal(s.totals.withoutEmail, 1);
  await touchUser(sql, RAVI, 'g:333');
  s = await buildStats(sql, today);
  ravi = s.users.find((u) => u.email === 'ravi@example.com');
  assert.ok(ravi);
  assert.equal(new Date(ravi.joined).toISOString(), '2026-10-20T08:00:00.000Z', 'joined date is kept');
  assert.equal(s.totals.withoutEmail, 0);

  const asha = s.users.find((u) => u.email === 'asha@example.com');
  assert.equal(asha.name, 'Asha');
  assert.equal(asha.logins, 2);
  assert.equal(asha.foods, 2);
  assert.equal(asha.ai30, 2);
  assert.equal(asha.photo30, 1);
  assert.equal(asha.barcode30, 1);

  assert.equal(s.totals.users, 2, 'legacy "me" data is not a user');
  assert.equal(s.totals.newToday, 1);
  assert.equal(s.totals.dau, 2, 'Asha and Ravi both opened the app today');
  assert.equal(s.totals.foodsLogged, 5);
  assert.equal(s.usage.aiToday, 2);
  assert.equal(s.usage.photo30, 1);
  assert.equal(s.usage.typed30, 1);
  assert.equal(s.usage.barcode30, 1);
  assert.equal(s.daily.days.length, 30);
  assert.equal(s.daily.days.at(-1), today);
  assert.equal(s.daily.signups.at(-1), 1);
  assert.equal(s.daily.foods.at(-1), 2);
  assert.equal(s.trackingSince, today);

  // Only the owner gets the page; the owner's kv load carries the flag that shows the Profile link.
  res = mockRes();
  await stats(reqAs(OWNER), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.totals.users, 2);
  res = mockRes();
  await kv(reqAs(OWNER), res);
  assert.equal(res.body.user.isOwner, true);
  res = mockRes();
  await stats(reqAs(OWNER, { method: 'POST' }), res);
  assert.equal(res.statusCode, 405);
});

dbTest('deleting an account removes the person from the stats', async () => {
  const { db } = await import('../lib/db.js');
  const { default: account } = await import('../api/account.js');
  const { buildStats } = await import('../api/admin/stats.js');
  const sql = await db();
  const res = mockRes();
  await account(reqAs(ASHA, { method: 'DELETE', body: { confirm: 'DELETE' } }), res);
  assert.equal(res.statusCode, 200);
  const s = await buildStats(sql);
  assert.equal(s.users.some((u) => u.email === 'asha@example.com'), false);
  const left = await pool.query("SELECT count(*)::int AS n FROM usage_daily WHERE user_key = 'g:222'");
  assert.equal(left.rows[0].n, 0);
});
