// Shared database access. Vercel's Neon integration injects DATABASE_URL automatically.
import { neon } from '@neondatabase/serverless';

const CONN =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING;

let sqlClient = null;
let schemaReady = null;

/** Returns a ready-to-use SQL tag, or null when no database is configured. */
export async function db() {
  if (!CONN) return null;
  if (!sqlClient) sqlClient = neon(CONN);
  if (!schemaReady) {
    schemaReady = (async () => {
      await sqlClient`
        CREATE TABLE IF NOT EXISTS app_state (
          user_key   text        NOT NULL,
          k          text        NOT NULL,
          v          jsonb       NOT NULL,
          updated_at timestamptz NOT NULL DEFAULT now(),
          PRIMARY KEY (user_key, k)
        )`;
      await sqlClient`
        CREATE TABLE IF NOT EXISTS rate_limits (
          user_key     text        NOT NULL,
          bucket       text        NOT NULL,
          window_start timestamptz NOT NULL,
          hits         integer     NOT NULL DEFAULT 0,
          PRIMARY KEY (user_key, bucket, window_start)
        )`;
      // One row per signed-in person: filled on sign-in and refreshed as they use the app.
      await sqlClient`
        CREATE TABLE IF NOT EXISTS users (
          user_key   text        PRIMARY KEY,
          sub        text,
          email      text,
          name       text,
          picture    text,
          first_seen timestamptz NOT NULL DEFAULT now(),
          last_seen  timestamptz NOT NULL DEFAULT now(),
          last_login timestamptz,
          logins     integer     NOT NULL DEFAULT 0
        )`;
      // Daily counters per person: 'active' (opened the app that day), 'ai', 'photo', 'barcode'.
      await sqlClient`
        CREATE TABLE IF NOT EXISTS usage_daily (
          day      date    NOT NULL,
          user_key text    NOT NULL,
          kind     text    NOT NULL,
          n        integer NOT NULL DEFAULT 0,
          PRIMARY KEY (day, user_key, kind)
        )`;
    })().catch((e) => { schemaReady = null; throw e; });
  }
  await schemaReady;
  return sqlClient;
}
