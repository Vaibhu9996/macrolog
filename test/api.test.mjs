// Route tests with the real Anthropic SDK talking to a local fake API, and a stubbed Open Food Facts.
// Run: npm test   (needs `npm install` first; no network or keys used)
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

process.env.SESSION_SECRET = 'test-secret-'.padEnd(40, 'x');
process.env.ANTHROPIC_API_KEY = 'sk-test';
process.env.ANTHROPIC_BASE_URL = 'http://127.0.0.1:4791';
delete process.env.DATABASE_URL; delete process.env.POSTGRES_URL;
delete process.env.PARSE_MODEL; delete process.env.ANALYZE_MODEL;

// ---- fake Anthropic API: each test queues the responses it wants ----
const calls = []; let queue = [];
const server = http.createServer((req, res) => {
  let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => {
    calls.push({ url: req.url, headers: req.headers, body: JSON.parse(b) });
    const [status, body] = queue.shift() || [500, { type: 'error', error: { type: 'api_error', message: 'nothing queued' } }];
    res.writeHead(status, { 'content-type': 'application/json', 'request-id': 'req_test' });
    res.end(JSON.stringify(body));
  });
});
await new Promise((r) => server.listen(4791, '127.0.0.1', r));
test.after(() => server.close());

const message = (content, stop_reason = 'end_turn') => [200, {
  id: 'msg_test', type: 'message', role: 'assistant', model: 'claude-sonnet-5-5',
  stop_reason, stop_details: null, content, usage: { input_tokens: 1, output_tokens: 1 },
}];
const items = { items: [
  { name: 'Roti', qty: 2, unit: 'roti', calories: 220, protein: 7.2, carbs: 40, fats: 4.2, fiber: 5.6 },
  { name: 'Dal tadka', qty: 1, unit: 'katori', calories: 180, protein: 9, carbs: 22, fats: 6.5, fiber: 5.8 },
] };
const badRequest = [400, { type: 'error', error: { type: 'invalid_request_error', message: 'thinking.type: unsupported' } }];

const { sign } = await import('../lib/session.js');
const parse = (await import('../api/parse.js')).default;
const barcode = (await import('../api/barcode.js')).default;
const cookie = 'ml_session=' + sign({ sub: 'google:1', email: 't@example.com' });

async function call(handler, { method = 'POST', body, query, headers = {} } = {}) {
  const res = { statusCode: 200, headers: {}, body: null,
    setHeader(k, v) { this.headers[k] = v; }, status(c) { this.statusCode = c; return this; }, json(o) { this.body = o; return this; } };
  await handler({ method, body, query, headers: { cookie, host: 'macrolog.test', ...headers } }, res);
  return res;
}
const say = (text, extra) => call(parse, { body: { text }, ...extra });
test.beforeEach(() => { calls.length = 0; queue = []; });

test('parse: turns a Hinglish meal into items, skipping thinking blocks', async () => {
  queue.push(message([{ type: 'thinking', thinking: '', signature: 's' }, { type: 'text', text: JSON.stringify(items) }]));
  const r = await say('2 roti, 1 katori dal');
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.body.items.map((i) => [i.name, i.qty, i.unit, i.calories]), [['Roti', 2, 'roti', 220], ['Dal tadka', 1, 'katori', 180]]);
  const sent = calls[0];
  assert.equal(sent.body.model, 'claude-sonnet-5-5');
  assert.deepEqual(sent.body.thinking, { type: 'between_tools' });
  assert.equal(sent.body.output_config.format.type, 'json_schema');
  assert.match(sent.headers['anthropic-beta'], /server-side-fallback-2026-07-01/);
  assert.match(sent.body.messages[0].content, /<user_meal>2 roti, 1 katori dal<\/user_meal>/);
});

test('parse: retries with a plain request when the API rejects the request shape', async () => {
  queue.push(badRequest, message([{ type: 'text', text: 'Here you go:\n```json\n' + JSON.stringify(items) + '\n```' }]));
  const r = await say('2 roti, 1 katori dal');
  assert.equal(r.statusCode, 200);
  assert.equal(r.body.items.length, 2);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].body.thinking, undefined);
  assert.equal(calls[1].body.fallbacks, undefined);
  assert.equal(calls[1].body.output_config, undefined);
});

test('parse: a refusal gives a friendly 422', async () => {
  queue.push(message([], 'refusal'));
  const r = await say('poha');
  assert.equal(r.statusCode, 422); assert.equal(r.body.error, 'refused');
});

test('parse: no food found gives 422', async () => {
  queue.push(message([{ type: 'text', text: '{"items":[]}' }]));
  const r = await say('hello there');
  assert.equal(r.statusCode, 422); assert.equal(r.body.error, 'no_food');
});

test('parse: an API outage shows the status code', async () => {
  queue.push([529, { type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } }], [529, { type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } }]);
  const r = await say('2 idli');
  assert.equal(r.statusCode, 502); assert.match(r.body.message, /code 529/);
});

test('parse: unreadable model text gives 502 bad_response', async () => {
  queue.push(message([{ type: 'text', text: 'not json' }]));
  const r = await say('2 idli');
  assert.equal(r.statusCode, 502); assert.equal(r.body.error, 'bad_response');
});

test('parse: clamps silly numbers and strips markup from the text', async () => {
  queue.push(message([{ type: 'text', text: '{"items":[{"name":"Ladoo","qty":-3,"unit":"piece","calories":99999,"protein":"4","carbs":20,"fats":8,"fiber":1}]}' }]));
  const r = await say('3 <b>ladoo</b>');
  assert.equal(r.statusCode, 200);
  assert.deepEqual([r.body.items[0].qty, r.body.items[0].calories, r.body.items[0].protein], [1, 3000, 4]);
  assert.doesNotMatch(calls[0].body.messages[0].content, /<b>/);
});

test('parse: guards (sign-in, other sites, empty, too long)', async () => {
  assert.equal((await call(parse, { body: { text: 'roti' }, headers: { cookie: '' } })).statusCode, 401);
  assert.equal((await say('roti', { headers: { origin: 'https://evil.example' } })).statusCode, 403);
  assert.equal((await say('   ')).statusCode, 400);
  assert.equal((await say('roti '.repeat(80))).statusCode, 413);
  assert.equal(calls.length, 0);
});

// ---- barcode: stub fetch with real Open Food Facts response shapes ----
const realFetch = globalThis.fetch;
function stubOff(status, body) {
  const seen = [];
  globalThis.fetch = async (url, opts) => { seen.push({ url: String(url), opts }); return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }); };
  return seen;
}
test.afterEach(() => { globalThis.fetch = realFetch; });
const scan = (code) => call(barcode, { method: 'GET', query: { code } });

test('barcode: found product with full nutrition', async () => {
  const seen = stubOff(200, { code: '8901063010475', status: 1, status_verbose: 'product found', product: {
    product_name: 'Marie Gold', brands: 'Britannia,Britannia Industries', quantity: '250 g', serving_size: '3 biscuits (19 g)', serving_quantity: '19',
    nutriments: { 'energy-kcal_100g': 444, proteins_100g: 7.5, carbohydrates_100g: 75, fat_100g: 13, fiber_100g: 2.1 } } });
  const r = await scan('8901063010475');
  assert.equal(r.statusCode, 200);
  assert.equal(r.body.found, true); assert.equal(r.body.complete, true);
  assert.deepEqual(r.body.product.per100, { cal: 444, p: 7.5, c: 75, f: 13, fib: 2.1 });
  assert.equal(r.body.product.brand, 'Britannia'); assert.equal(r.body.product.servingGrams, 19);
  assert.match(seen[0].url, /world\.openfoodfacts\.org\/api\/v2\/product\/8901063010475\.json/);
  assert.match(seen[0].opts.headers['User-Agent'], /MacroLog/);
});

test('barcode: energy only in kJ is converted to kcal', async () => {
  stubOff(200, { status: 1, product: { product_name: 'Oats', nutriments: { energy_100g: 1561, proteins_100g: 13 } } });
  const r = await scan('8906010500290');
  assert.equal(r.body.product.per100.cal, 373);
});

test('barcode: product missing (404 or status 0) means not found', async () => {
  stubOff(404, { status: 0, status_verbose: 'product not found' });
  assert.deepEqual((await scan('12345678')).body, { found: false, code: '12345678' });
  stubOff(200, { status: 0, status_verbose: 'product not found' });
  assert.equal((await scan('12345678')).body.found, false);
});

test('barcode: product without nutrition is found but incomplete', async () => {
  stubOff(200, { status: 1, product: { product_name: 'Mystery snack', nutriments: {} } });
  const r = await scan('8900000000001');
  assert.equal(r.body.found, true); assert.equal(r.body.complete, false); assert.equal(r.body.product.per100, null);
});

test('barcode: bad codes and outages', async () => {
  assert.equal((await scan('12ab')).statusCode, 400);
  stubOff(503, {});
  assert.equal((await scan('8901063010475')).statusCode, 502);
});
