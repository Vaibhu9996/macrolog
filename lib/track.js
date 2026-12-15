// Sign-up and usage tracking for the owner's stats page (/stats).
// Every function here is best-effort: a tracking failure must never break sign-in, saving or scans.

/** Calendar day in India (the app's main audience), as YYYY-MM-DD. Days on the stats page use this. */
export function istDay(ms = Date.now()) {
  return new Date(ms + 330 * 60 * 1000).toISOString().slice(0, 10);
}

/** True only for the signed-in app owner (OWNER_EMAIL, case-insensitive). */
export function isOwner(session) {
  const owner = String(process.env.OWNER_EMAIL || '').trim().toLowerCase();
  const email = String((session && session.email) || '').trim().toLowerCase();
  return !!owner && !!email && email === owner;
}

/** Called after a successful Google sign-in: create or update the person's row and count the login. */
export async function recordLogin(sql, session, userKey) {
  if (!sql) return;
  try {
    await sql`
      WITH up AS (
        INSERT INTO users (user_key, sub, email, name, picture, last_login, logins)
        VALUES (${userKey}, ${session.sub}, ${session.email || null}, ${session.name || null}, ${session.picture || null}, now(), 1)
        ON CONFLICT (user_key) DO UPDATE SET
          sub = EXCLUDED.sub, email = EXCLUDED.email, name = EXCLUDED.name, picture = EXCLUDED.picture,
          last_login = now(), last_seen = now(), logins = users.logins + 1
        RETURNING 1
      )
      INSERT INTO usage_daily (day, user_key, kind, n) VALUES (${istDay()}, ${userKey}, 'active', 1)
      ON CONFLICT (day, user_key, kind) DO NOTHING`;
  } catch (e) {
    console.error('[track/login]', e);
  }
}

/**
 * Called whenever a signed-in person loads or saves data. Keeps name/email current (people who signed in
 * before tracking existed get their email here) and marks them active today. The users row is only
 * rewritten when something changed or 5 minutes have passed, so frequent saves stay cheap.
 */
export async function touchUser(sql, session, userKey) {
  if (!sql) return;
  try {
    await sql`
      WITH up AS (
        INSERT INTO users (user_key, sub, email, name, picture)
        VALUES (${userKey}, ${session.sub}, ${session.email || null}, ${session.name || null}, ${session.picture || null})
        ON CONFLICT (user_key) DO UPDATE SET
          sub = EXCLUDED.sub, email = EXCLUDED.email, name = EXCLUDED.name, picture = EXCLUDED.picture, last_seen = now()
        WHERE users.last_seen < now() - interval '5 minutes'
           OR users.email IS DISTINCT FROM EXCLUDED.email
           OR users.name IS DISTINCT FROM EXCLUDED.name
        RETURNING 1
      )
      INSERT INTO usage_daily (day, user_key, kind, n) VALUES (${istDay()}, ${userKey}, 'active', 1)
      ON CONFLICT (day, user_key, kind) DO NOTHING`;
  } catch (e) {
    console.error('[track/touch]', e);
  }
}

/** Add one to today's counter of `kind` for this person (e.g. 'ai', 'photo', 'barcode'). */
export async function countUsage(sql, userKey, kind, n = 1) {
  if (!sql) return;
  try {
    await sql`
      INSERT INTO usage_daily (day, user_key, kind, n) VALUES (${istDay()}, ${userKey}, ${kind}, ${n})
      ON CONFLICT (day, user_key, kind) DO UPDATE SET n = usage_daily.n + EXCLUDED.n`;
  } catch (e) {
    console.error('[track/usage]', e);
  }
}
