// Owner-only numbers for /stats: sign-ups, active users, AI and barcode usage, foods logged.
// Anyone who isn't the signed-in owner (OWNER_EMAIL) gets a plain 404, so the route reveals nothing.
import { getSession } from '../../lib/session.js';
import { db } from '../../lib/db.js';
import { fail, logError } from '../../lib/http.js';
import { isOwner, istDay } from '../../lib/track.js';

const DAYS = 30;       // length of the daily charts
const MAX_USERS = 2000; // rows in the user list

const shift = (day, n) => { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const asDay = (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10));
const int = (v) => Number(v) || 0;

// Foods logged per person per day, read straight from the saved day logs ("day:YYYY-MM-DD" keys).
// Each meal (breakfast, lunch, ...) is an array of items, so the count is the sum of the array lengths.
const DAY_ITEMS = (sql) => sql`
  SELECT a.user_key, substring(a.k from 5) AS d,
         (SELECT coalesce(sum(jsonb_array_length(e.value)), 0)
            FROM jsonb_each(CASE WHEN jsonb_typeof(a.v) = 'object' THEN a.v ELSE '{}'::jsonb END) e
           WHERE jsonb_typeof(e.value) = 'array')::int AS items
    FROM app_state a
   WHERE a.user_key LIKE 'g:%' AND a.k ~ '^day:[0-9]{4}-[0-9]{2}-[0-9]{2}$'`;

/** People who used the app before tracking existed: create their row from their saved data. */
export async function backfillUsers(sql) {
  await sql`
    INSERT INTO users (user_key, sub, first_seen, last_seen)
    SELECT user_key, substring(user_key from 3), min(updated_at), max(updated_at)
      FROM app_state WHERE user_key LIKE 'g:%' GROUP BY user_key
    ON CONFLICT (user_key) DO UPDATE SET
      first_seen = LEAST(users.first_seen, EXCLUDED.first_seen),
      last_seen  = GREATEST(users.last_seen, EXCLUDED.last_seen)
    WHERE EXCLUDED.first_seen < users.first_seen OR EXCLUDED.last_seen > users.last_seen`;
}

/** Build the whole stats payload. `today` is an India date (YYYY-MM-DD). */
export async function buildStats(sql, today = istDay()) {
  await backfillUsers(sql);
  const start = shift(today, -(DAYS - 1));
  const d7 = shift(today, -6);


  const [users, signups, active, windows, usage, usageTotals, foods, foodTotals] = await Promise.all([
    sql`
      WITH di AS (${DAY_ITEMS(sql)}),
      per_user AS (
        SELECT user_key, sum(items)::int AS foods, count(*) FILTER (WHERE items > 0)::int AS days_logged
          FROM di GROUP BY user_key
      ),
      ai AS (
        SELECT user_key,
               sum(n) FILTER (WHERE kind = 'ai')::int AS ai,
               sum(n) FILTER (WHERE kind = 'photo')::int AS photo,
               sum(n) FILTER (WHERE kind = 'barcode')::int AS barcode
          FROM usage_daily WHERE day >= ${start}::date GROUP BY user_key
      )
      SELECT u.user_key, u.email, u.name, u.first_seen, u.last_seen, u.logins,
             coalesce(p.foods, 0) AS foods, coalesce(p.days_logged, 0) AS days_logged,
             coalesce(a.ai, 0) AS ai30, coalesce(a.photo, 0) AS photo30, coalesce(a.barcode, 0) AS barcode30
        FROM users u
        LEFT JOIN per_user p USING (user_key)
        LEFT JOIN ai a USING (user_key)
       ORDER BY u.first_seen DESC
       LIMIT ${MAX_USERS}`,
    sql`
      SELECT (first_seen AT TIME ZONE 'Asia/Kolkata')::date AS d, count(*)::int AS n
        FROM users WHERE (first_seen AT TIME ZONE 'Asia/Kolkata')::date >= ${start}::date
       GROUP BY 1`,
    // Active = opened the app that day (tracked from now on) OR has food logged for that date (works for the past too).
    sql`
      WITH di AS (${DAY_ITEMS(sql)}),
      act AS (
        SELECT day AS d, user_key FROM usage_daily WHERE kind = 'active' AND day >= ${start}::date
        UNION
        SELECT d::date, user_key FROM di WHERE items > 0 AND d >= ${start}
      )
      SELECT d, count(DISTINCT user_key)::int AS n FROM act WHERE d <= ${today}::date GROUP BY d`,
    sql`
      WITH di AS (${DAY_ITEMS(sql)}),
      act AS (
        SELECT day AS d, user_key FROM usage_daily WHERE kind = 'active' AND day >= ${start}::date
        UNION
        SELECT d::date, user_key FROM di WHERE items > 0 AND d >= ${start}
      )
      SELECT count(DISTINCT user_key) FILTER (WHERE d = ${today}::date)::int AS dau,
             count(DISTINCT user_key) FILTER (WHERE d >= ${d7}::date AND d <= ${today}::date)::int AS wau,
             count(DISTINCT user_key) FILTER (WHERE d <= ${today}::date)::int AS mau
        FROM act`,
    sql`
      SELECT day AS d, kind, sum(n)::int AS n FROM usage_daily
       WHERE kind <> 'active' AND day >= ${start}::date GROUP BY 1, 2`,
    sql`
      SELECT kind, sum(n)::int AS n, min(day) AS since FROM usage_daily GROUP BY kind`,
    sql`
      WITH di AS (${DAY_ITEMS(sql)})
      SELECT d, sum(items)::int AS n FROM di WHERE d >= ${start} AND d <= ${today} GROUP BY d`,
    sql`
      WITH di AS (${DAY_ITEMS(sql)})
      SELECT coalesce(sum(items), 0)::int AS n FROM di`,
  ]);

  // Daily series with every day present (zeros where nothing happened).
  const days = Array.from({ length: DAYS }, (_, i) => shift(start, i));
  const series = (rows, pick = (r) => int(r.n)) => {
    const m = new Map(rows.map((r) => [asDay(r.d), pick(r)]));
    return days.map((d) => m.get(d) || 0);
  };
  const usageBy = (kind) => series(usage.filter((r) => r.kind === kind));
  const ai = usageBy('ai'), photo = usageBy('photo'), barcode = usageBy('barcode');
  const typed = ai.map((n, i) => Math.max(0, n - photo[i]));
  const sum = (a, from = 0) => a.slice(from).reduce((x, y) => x + y, 0);
  const total = (kind) => int((usageTotals.find((r) => r.kind === kind) || {}).n);
  const sinceRow = usageTotals.reduce((min, r) => (!min || asDay(r.since) < min ? asDay(r.since) : min), null);

  const signupSeries = series(signups);
  const w = windows[0] || {};
  return {
    generatedAt: new Date().toISOString(),
    today,
    trackingSince: sinceRow,
    totals: {
      users: users.length,
      newToday: signupSeries[DAYS - 1],
      new7: sum(signupSeries, DAYS - 7),
      new30: sum(signupSeries),
      dau: int(w.dau), wau: int(w.wau), mau: int(w.mau),
      foodsLogged: int((foodTotals[0] || {}).n),
      withoutEmail: users.filter((u) => !u.email).length,
    },
    usage: {
      aiToday: ai[DAYS - 1], ai7: sum(ai, DAYS - 7), ai30: sum(ai), aiAll: total('ai'),
      photo30: sum(photo), typed30: sum(typed), barcode30: sum(barcode), barcodeAll: total('barcode'),
    },
    daily: {
      days,
      signups: signupSeries,
      active: series(active),
      photo, typed, barcode,
      foods: series(foods),
    },
    users: users.map((u) => ({
      email: u.email || '', name: u.name || '',
      joined: u.first_seen, lastActive: u.last_seen, logins: int(u.logins),
      foods: int(u.foods), daysLogged: int(u.days_logged),
      ai30: int(u.ai30), photo30: int(u.photo30), barcode30: int(u.barcode30),
    })),
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  const session = getSession(req);
  if (!session) return fail(res, 401, 'unauthorized');
  if (!isOwner(session)) return fail(res, 404, 'not_found');
  if (req.method !== 'GET') return fail(res, 405, 'method_not_allowed');

  let sql;
  try { sql = await db(); } catch (e) { logError('stats/db', e); return fail(res, 503, 'db_unavailable', 'The database could not be reached. Try again shortly.'); }
  if (!sql) return fail(res, 500, 'no_database', 'The database is not set up yet.');

  try {
    return res.status(200).json(await buildStats(sql));
  } catch (e) {
    logError('stats', e);
    return fail(res, 500, 'server_error', 'Could not load the stats. Try again.');
  }
}
