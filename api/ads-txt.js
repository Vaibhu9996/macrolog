// Serves /ads.txt (see vercel.json) from the ADSENSE_CLIENT environment variable,
// so the publisher ID lives in one place.
export default function handler(req, res) {
  const client = String(process.env.ADSENSE_CLIENT || '').trim();
  const m = /^ca-pub-(\d{10,20})$/.exec(client);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  if (!m) { res.status(200).send('# Set ADSENSE_CLIENT in Vercel to publish this file.\n'); return; }
  // f08c47fec0942fa0 is Google's published certification authority ID for ads.txt.
  res.status(200).send(`google.com, pub-${m[1]}, DIRECT, f08c47fec0942fa0\n`);
}
