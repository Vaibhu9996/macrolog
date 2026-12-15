// Look up a packaged food by barcode in Open Food Facts (free, open data).
// Proxied through our server so the browser only ever talks to our own origin (CSP stays 'self').
import { getSession, userKey } from '../lib/session.js';
import { db } from '../lib/db.js';
import { hit } from '../lib/ratelimit.js';
import { fail, logError } from '../lib/http.js';

const PER_MINUTE = parseInt(process.env.BARCODE_PER_MINUTE || '20', 10);
const PER_DAY = parseInt(process.env.BARCODE_PER_DAY || '200', 10);
const FIELDS = 'code,product_name,product_name_en,generic_name,brands,quantity,serving_size,serving_quantity,nutriments';
const UA = 'MacroLog/1.0 (https://macrolog-puce.vercel.app)';

const n = (v) => { const x = parseFloat(v); return Number.isFinite(x) && x >= 0 ? x : null; };
const r1 = (v) => Math.round(v * 10) / 10;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const session = getSession(req);
  if (!session) return fail(res, 401, 'unauthorized');
  if (req.method !== 'GET') return fail(res, 405, 'method_not_allowed');

  const code = String((req.query && req.query.code) || '').replace(/\D/g, '');
  if (code.length < 8 || code.length > 14) return fail(res, 400, 'bad_code', 'That barcode should be 8 to 14 digits.');

  const sql = await db().catch((e) => { logError('barcode/db', e); return null; });
  const uk = userKey(session);
  const minute = await hit(sql, uk, 'barcode_min', PER_MINUTE, 60);
  if (!minute.ok) return fail(res, 429, 'rate_limited', 'Too many scans in a row. Wait a minute and try again.');
  const day = await hit(sql, uk, 'barcode_day', PER_DAY, 86400);
  if (!day.ok) return fail(res, 429, 'daily_limit', 'You\'ve hit today\'s barcode limit. Add the food manually or try tomorrow.');

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${FIELDS}`, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: ctrl.signal,
    });
    if (r.status === 404) return res.status(200).json({ found: false, code });
    if (!r.ok) return fail(res, 502, 'upstream', 'The food database is unavailable right now. Add it manually or try again.');
    const data = await r.json();
    const p = data && data.status === 1 ? data.product : null;
    if (!p) return res.status(200).json({ found: false, code });

    const nm = p.nutriments || {};
    let kcal = n(nm['energy-kcal_100g']);
    if (kcal == null && n(nm.energy_100g) != null) kcal = n(nm.energy_100g) / 4.184; // kJ to kcal
    const protein = n(nm.proteins_100g), carbs = n(nm.carbohydrates_100g), fats = n(nm.fat_100g);
    const hasNutrition = kcal != null && (protein != null || carbs != null || fats != null);
    const name = String(p.product_name_en || p.product_name || p.generic_name || '').trim().slice(0, 60);
    const brand = String(p.brands || '').split(',')[0].trim().slice(0, 40);
    const serving = n(p.serving_quantity);

    res.status(200).json({
      found: true,
      complete: hasNutrition && !!name,
      code,
      product: {
        name: name || 'Packaged food',
        brand,
        quantity: String(p.quantity || '').slice(0, 30),
        servingLabel: String(p.serving_size || '').slice(0, 30),
        servingGrams: serving && serving > 0 && serving < 2000 ? r1(serving) : null,
        per100: hasNutrition ? {
          cal: Math.round(kcal), p: r1(protein || 0), c: r1(carbs || 0), f: r1(fats || 0), fib: r1(n(nm.fiber_100g) || 0),
        } : null,
      },
    });
  } catch (e) {
    logError('barcode', e);
    return fail(res, 502, 'upstream', 'The food database is unavailable right now. Add it manually or try again.');
  } finally {
    clearTimeout(timer);
  }
}
