// Small helpers shared by the API routes.

/** Parse a JSON body whether Vercel already parsed it or not. */
export function readJson(req) {
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  return body && typeof body === 'object' ? body : {};
}

/** Send a JSON error with a friendly message. Never include internal error details. */
export function fail(res, status, error, message) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(message ? { error, message } : { error });
}

/** Log the real error server-side (visible in Vercel logs), return nothing to the client. */
export function logError(where, e) {
  console.error(`[${where}]`, (e && e.stack) || e);
}

/** Reject cross-site state-changing requests. Same-origin fetches send a matching Origin header. */
export function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // same-origin navigations and some browsers omit Origin on same-site requests
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  try { return new URL(origin).host === host; } catch { return false; }
}
