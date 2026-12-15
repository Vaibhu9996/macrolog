// Public, non-secret settings the frontend needs. Ad IDs are not secrets: they appear in every page that shows ads.
const CLIENT_RE = /^ca-pub-\d{10,20}$/;
const SLOT_RE = /^\d{6,12}$/;

export default function handler(req, res) {
  const client = String(process.env.ADSENSE_CLIENT || '').trim();
  const slot = String(process.env.ADSENSE_SLOT || '').trim();
  const ok = CLIENT_RE.test(client) && SLOT_RE.test(slot);
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.status(200).json({ adsenseClient: ok ? client : '', adsenseSlot: ok ? slot : '' });
}
