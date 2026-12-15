// Sign out. POST only, so another site can't sign people out with a link or image.
import { clearSessionCookie, baseUrl } from '../../lib/session.js';
import { sameOrigin } from '../../lib/http.js';

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ error: 'method_not_allowed' }); return; }
  if (!sameOrigin(req)) { res.status(403).json({ error: 'forbidden' }); return; }
  res.setHeader('Set-Cookie', clearSessionCookie(baseUrl(req).startsWith('https')));
  res.status(200).json({ ok: true });
}
