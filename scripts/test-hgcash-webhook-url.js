// #273 La dirección de aviso de un pago de hgcash es siempre https pública (o no va). Corre el servicio REAL con axios simulado.
// Uso: node scripts/test-hgcash-webhook-url.js
const Module = require('module'), path = require('path');
let posts = [], reply = null;
const orig = Module._load;
Module._load = function (n, ...r) { if (n === 'axios') return { post: async (u, b) => { posts.push({ ...b }); return reply(b); } }; if (/utils\/logger$/.test(n)) return { error() {}, warn() {}, info() {} }; return orig.call(this, n, ...r); };
const logs = []; console.error = console.warn = (m) => logs.push(m);
process.env.HGCASH_API_TOKEN = 'x';
const h = require(path.join(__dirname, '..', 'src/services/hgcashService.js'));
let ok = 0, fail = 0; const t = (n, c, x) => { if (c) { ok++; console.log('✓ ' + n); } else { fail++; console.log('✗ ' + n, x); } };
const err = (status, data) => { const e = new Error('e'); if (status) e.response = { status, data }; throw e; };
const good = () => ({ data: { id: 'hg1', status: 'PENDING' } });
const badHook = { error: 'Validation failed', details: [{ field: 'webhookUrl', message: 'webhookUrl must be a public https URL' }] };
const pay = async (webhookUrl, base, r) => { posts = []; reply = r || good; if (base == null) delete process.env.PUBLIC_BASE_URL; else process.env.PUBLIC_BASE_URL = base; return h.createCashOut({ accountId: 'a', amount: 100, toCBU: '0'.repeat(22), externalID: 'p1', webhookUrl }); };
(async () => {
  const W = '/api/hgcash/webhook';
  await pay('http://app.elasticbeanstalk.com' + W, 'https://mi-app.com/'); t('el caso real: pedido por http ⇒ va la https de PUBLIC_BASE_URL', posts[0].webhookUrl === 'https://mi-app.com' + W, posts);
  await pay('http://x.com' + W, 'http://mi-app.com'); t('PUBLIC_BASE_URL con http ⇒ https', posts[0].webhookUrl === 'https://mi-app.com' + W, posts);
  await pay('https://panel.com' + W, null); t('sin PUBLIC_BASE_URL ⇒ la del pedido si es https', posts[0].webhookUrl === 'https://panel.com' + W, posts);
  for (const u of ['http://panel.com' + W, 'https://10.0.0.5' + W, 'https://localhost' + W, 'https://panel.com:8080' + W, 'cualquiera', undefined]) { const r = await pay(u, null); t(`dirección inválida (${u}) ⇒ paga sin webhookUrl`, r.ok && !('webhookUrl' in posts[0]), posts); }
  let r = await pay('', 'https://mi-app.com', (b) => (b.webhookUrl ? err(400, badHook) : good())); t('hgcash igual la rechaza ⇒ un solo reintento sin ella, mismo externalID', r.ok && posts.length === 2 && posts[1].externalID === 'p1' && !posts[1].webhookUrl && posts[1].amount === 100, posts);
  r = await pay('', 'https://mi-app.com', () => err(400, badHook)); t('si vuelve a fallar no insiste', !r.ok && posts.length === 2 && r.httpStatus === 400, posts);
  for (const [n, s, d] of [['400 por otro campo', 400, { details: [{ field: 'toCBU' }] }], ['400 por webhook Y otro campo', 400, { details: [{ field: 'webhookUrl' }, { field: 'amount' }] }], ['400 sin detalle', 400, { error: 'x' }], ['500', 500, badHook], ['409', 409, badHook], ['sin respuesta', 0]]) { r = await pay('', 'https://mi-app.com', () => err(s, d)); t(`${n} ⇒ NO se reenvía`, !r.ok && posts.length === 1, posts); }
  logs.length = 0; await pay('', 'https://mi-app.com', () => err(400, { error: 'CBU 0000055860000000000406 inválido' })); t('el rechazo queda en los registros, sin el CBU entero', logs.length === 1 && /…0406/.test(logs[0]) && !/0000055860/.test(logs[0]), logs);
  console.log(`${ok} OK · ${fail} fallas`); process.exit(fail ? 1 : 0);
})();
