// #272 (réplica del #251 de AUTOREEMBOLSOSjygactivo) Registro compartido entre apps. Corre el código REAL de server.js (el bloque, hgcashAutoCarga y
// la ruta de carga manual) y el servicio REAL, con DOS apps simuladas sobre una misma base común de mentira. Sin red ni base.
// Uso: node scripts/test-shared-ledger.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const srv = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
let ok = 0, fail = 0;
const t = (n, c, extra) => { if (c) { ok++; console.log('✓ ' + n); } else { fail++; console.log('✗ ' + n + (extra !== undefined ? ' → ' + JSON.stringify(extra) : '')); } };
const cut = (a, b, inc) => { const i = srv.indexOf(a), j = srv.indexOf(b, i); if (i < 0 || j < 0) throw new Error('no encontré ' + a); return srv.slice(i, j) + (inc ? b : ''); };
const fnSrc = (head) => cut(head, '\n}\n', true);

// ── mini Mongo ──
const V = (x) => (x instanceof Date ? x.getTime() : x);
const get = (d, k) => k.split('.').reduce((o, p) => (o == null ? undefined : o[p]), d);
const hit = (d, q) => Object.keys(q || {}).every((k) => {
  if (k === '$or') return q.$or.some((s) => hit(d, s));
  const c = q[k], v = get(d, k);
  if (c === null) return v == null;
  if (c instanceof RegExp) return typeof v === 'string' && c.test(v);
  if (typeof c !== 'object' || c instanceof Date) return V(v) === V(c);
  return Object.keys(c).every((o) => { const x = c[o];
    if (o === '$in') return x.some((y) => (y === null ? v == null : V(y) === V(v)) || (Array.isArray(v) && v.includes(y)));
    if (o === '$nin') return !x.some((y) => (y === null ? v == null : V(y) === V(v)));
    if (o === '$ne') return x === null ? v != null : V(v) !== V(x);
    if (o === '$exists') return (v !== undefined) === x;
    if (v == null) return false;
    if (o === '$gte') return V(v) >= V(x); if (o === '$gt') return V(v) > V(x); if (o === '$lte') return V(v) <= V(x); if (o === '$lt') return V(v) < V(x);
    throw new Error('operador ' + o); });
});
const setp = (d, k, v) => { const p = k.split('.'); let o = d; while (p.length > 1) { const a = p.shift(); o = o[a] = o[a] || {}; } o[p[0]] = v; };
const apply = (d, u, ins) => { for (const k in (u.$set || {})) setp(d, k, u.$set[k]); for (const k in (u.$unset || {})) delete d[k]; for (const k in (u.$inc || {})) d[k] = (d[k] || 0) + u.$inc[k]; if (ins) for (const k in (u.$setOnInsert || {})) setp(d, k, u.$setOnInsert[k]); };
const dupErr = () => Object.assign(new Error('E11000'), { code: 11000 });
const cursor = (get0) => { const s = { sort(o) { s.o = o; return s; }, limit(n) { s.n = n; return s; }, select() { return s; }, lean() { return s; }, toArray: () => Promise.resolve(s.run()),
  run() { let r = get0(); if (Array.isArray(r)) { if (s.o) { const [k, dir] = Object.entries(s.o)[0]; r = r.slice().sort((a, b) => dir * ((V(a[k]) || 0) - (V(b[k]) || 0))); } if (s.n) r = r.slice(0, s.n); return r.map((x) => ({ ...x })); } return r ? { ...r } : null; },
  then(a, b) { return Promise.resolve().then(() => s.run()).then(a, b); } }; return s; };
function coll(uniq, rows) {
  rows = rows || [];
  const upd = (q, u, o) => { const d = rows.find((r) => hit(r, q)); if (d) { apply(d, u); return { d, modifiedCount: 1, matchedCount: 1 }; }
    if (o && o.upsert) { if (q[uniq] != null && rows.some((r) => r[uniq] === q[uniq])) throw dupErr(); const n = {}; for (const k in q) if (typeof q[k] !== 'object') n[k] = q[k]; apply(n, u, true); rows.push(n); return { d: n, modifiedCount: 0, matchedCount: 0 }; } return { d: null, modifiedCount: 0, matchedCount: 0 }; };
  const c = { rows, find: (q) => cursor(() => rows.filter((r) => hit(r, q))), findOne: (q) => cursor(() => rows.find((r) => hit(r, q)) || null),
    insertOne: async (d) => { if (uniq && d[uniq] != null && rows.some((r) => r[uniq] === d[uniq])) throw dupErr(); rows.push({ ...d }); return {}; }, create: async (d) => { await c.insertOne(d); return d; },
    updateOne: async (q, u, o) => upd(q, u, o), findOneAndUpdate: (q, u, o) => { const b = rows.find((r) => hit(r, q)), prev = b && { ...b }; const r = upd(q, u, o); const out = o && o.new === false ? prev : (r.d && { ...r.d }); const p = Promise.resolve(out || null); p.lean = () => p; return p; },
    deleteOne: async (q) => { const i = rows.findIndex((r) => hit(r, q)); if (i >= 0) rows.splice(i, 1); return { deletedCount: i >= 0 ? 1 : 0 }; },
    deleteMany: async (q) => { let n = 0; for (let i = rows.length - 1; i >= 0; i--) if (hit(rows[i], q)) { rows.splice(i, 1); n++; } return { deletedCount: n }; },
    countDocuments: async (q) => rows.filter((r) => hit(r, q)).length, bulkWrite: async (ops) => { for (const o of ops) upd(o.updateOne.filter, o.updateOne.update, { upsert: o.updateOne.upsert }); }, createIndex: async () => {} };
  return c;
}
let shared, sharedDown = false;
const freshShared = () => { const cs = {}; shared = { cs, collection: (n) => { if (sharedDown) throw new Error('mongodb+srv://u:CLAVE@x/y caída'); return cs[n] || (cs[n] = coll('_id')); } }; };

// ── una app: server.js de verdad con todo lo demás de mentira ──
const CODE = [
  fnSrc('function _digits(s) {').split('\n')[0], fnSrc('function _normName(s) {'), fnSrc('function _nameMatch(a, b) {'), cut('const BANK_IDENTITY_MIN_NAME', '\n', true), cut('const BANK_IDENTITY_STATES', '\n', true),
  cut('const BANK_AGENT_CLAIMABLE_STATES', 'function _bankFromKey('), fnSrc('function _bankFromKey(fromName) {'), fnSrc('function _bankIdentityOr(mov) {'), fnSrc('async function _bankReleaseClaim('),
  cut('// ===== #251 REGISTRO COMPARTIDO =====', '// ===== fin #251'), cut('const HGCASH_MAX_CHARGE_ATTEMPTS', '\n', true), fnSrc('async function hgcashHandleChargeFailure('),
  fnSrc('async function hgcashAutoCarga({'), fnSrc('async function _hgManualCandidate('), fnSrc('async function hgcashConsumeOnManualDeposit('),
].join('\n');
const ASG = cut("app.post('/api/admin/bank/movements/:movementId/assign'", "\n});\n", true);
const DEP = cut("app.post('/api/admin/deposit'", "\n});\n", true);
const A = '20301112223', mk = (id, o) => Object.assign({ movementId: id, provider: 'hgcash', direction: 'Inbound', matchStatus: 'pending', status: 'done', amount: 5000, fromName: 'JUAN PEREZ', fromKey: 'JUAN PEREZ', coelsaCode: 'XJ8G7V957G41YMXDNEMPYR', createdAt: new Date(Date.now() - 2 * 60000) }, o);
function mkApp(name, over) {
  delete require.cache[require.resolve('../src/services/sharedLedger')];
  const ledger = require('../src/services/sharedLedger'); ledger._reset(async () => { if (sharedDown) throw new Error('mongodb+srv://u:CLAVE@x/y caída'); return shared; });
  const W = { name, cfg: {}, flags: { sharedLedger: true }, notes: [], paid: [], tg: [], routes: {}, ledger, hg: { enabled: true, mode: 'auto', ownCbus: [] }, plat: async () => ({ success: true, data: {} }),
    mov: coll('movementId'), comp: coll('id'), tx: coll('id'), charge: coll('chargeKey'), task: coll('reference'), user: coll('id', [{ id: 'u1', username: 'juan1', role: 'user', isActive: true }, { id: 'u2', username: 'otro2', role: 'user', isActive: true }]) };
  Object.assign(W, over);
  const stub = () => { const f = function () { return Promise.resolve(null); }; return f; };
  const env = { process: { env: { BANK_SHARED_APP: name } }, PLATFORM_MANUAL: false, PLATFORM_FEATURES: {}, BANK_TRAY_OPEN_STATES: ['pending', 'no_match', 'needs_review', 'error', 'claiming', 'shadow_matched'],
    Config: { find: (q) => { W.cfgReads = (W.cfgReads || 0) + 1; return { select() { return this; }, lean: async () => { if (W.cfgDown) throw new Error('base'); return [{ key: 'features', value: W.flags }].concat(W.cfg.sharedLedger ? [{ key: 'sharedledger', value: W.cfg.sharedLedger }] : []).filter((d) => q.key.$in.includes(d.key)); } }; } }, console: { log() {}, error() {}, warn() {} }, Date, Math, Number, String, Object, Array, Set, Map, Promise, JSON, Error, isNaN, parseInt, parseFloat, RegExp, undefined,
    sharedLedger: ledger, BankMovement: W.mov, Comprobante: W.comp, Transaction: W.tx, HgcashCharge: W.charge, User: W.user, Command: coll('name'), Message: coll('id'),
    featureFlags: { KEY: 'features', isOn: async (k) => !!W.flags[k], isOnFresh: async (k) => !!W.flags[k] }, getConfig: async (k, d) => (k in W.cfg ? W.cfg[k] : d), onFeaturesChanged: (f) => { W.onFlags = f; }, setConfig: async (k, v) => { W.cfg[k] = v; return true; },
    _emitAdminOnlyChatNote: async (id, u, c) => { W.notes.push(c); }, logger: { info() {}, warn(m) { W.warn = (W.warn || []).concat(m); }, error() {} }, telegramAlert: { isEnabled: () => true, esc: (x) => x, send: async (m) => { W.tg.push(m); } },
    _projectLabel: () => 'proyecto', _amountsEqual: (a, b) => Math.abs(Number(a) - Number(b)) < 0.01, _emitHgcashUpdate() {}, _bankLabel: () => 'hgcash',
    getHgcashConfig: async () => W.hg, getFinproConfig: async () => ({ enabled: false }), _pendingBonusFor: async () => ({ total: 0, parts: [] }), _bankCfgForMovement: async () => W.hg, _statusAccredited: (s) => s === 'done', _hgMovementAutoOff: () => W.autoOff || null,
    _comprobanteMatchesMovement: (c, m) => c.amount === m.amount && env._nameMatch0(c.originHolder, m.fromName), _nameMatch0: (a, b) => String(a || '').toUpperCase() === String(b || '').toUpperCase(),
    girox: { PlatformTask: W.task, errToString: (e) => String(e), getUserBalanceWithRetry: async () => ({ success: false }), depositToUser: async (u, am, desc, ref) => { W.calls = (W.calls || []).concat(ref); const r = await W.plat(u, am); if (r && r.success) W.paid.push([u, am]); return r; } },
    uuidv4: () => 'tx' + Math.random(), setInterval() {}, setTimeout: () => ({ unref() {} }), io: { to: () => ({ emit() {} }) }, connectedUsers: new Map(), metaCapi: { track: async () => {}, valueCategory: () => null }, resolveSysContent: () => null,
    getBankShown: async () => 'manual',
    adminMiddleware: 0, authMiddleware: 0, depositorMiddleware: 0, outboundWebhook: { notify() {} }, fbAdsWebhook: { notify() {} }, _bankCanAssign: () => true, _findHolderConflict: async () => null,
    _dniCbuLearnFromMovement: async () => { W.learned = true; },
    app: { get: (p, ...h) => { W.routes['GET ' + p] = h[h.length - 1]; }, post: (p, ...h) => { W.routes['POST ' + p] = h[h.length - 1]; } } };
  const scope = new Proxy(env, { has: (o, k) => k !== 'arguments' && typeof k === 'string', get: (o, k) => (k === Symbol.unscopables ? undefined : (k in o ? o[k] : (o[k] = stub()))) });
  W.F = new Function('S', 'with (S) { ' + CODE + '\n' + DEP + '\n' + ASG + '\nreturn { _sharedClaim, _sharedSyncTick, _sharedReceiptCheck, _sharedNotSent, _sharedNameHash, _sharedPeople, _hgManualCandidate, _sharedRenewed, hgcashAutoCarga }; }')(scope); W.env = env;
  W.call = async (route, body, role, params) => { const out = { code: 200 }; const res = { headersSent: false, status(c) { out.code = c; return res; }, json(j) { out.j = j; res.headersSent = true; return res; } }; await W.routes[route]({ body: body || {}, query: {}, params: params || {}, user: { role: role || 'admin', username: 'cajero', userId: 'a' } }, res); return out; };
  W.load = (m, comp) => { if (!W.mov.rows.some((x) => x.movementId === m.movementId)) W.mov.rows.push({ ...m }); return W.F.hgcashAutoCarga({ movement: m, comprobante: comp || null, mode: 'auto', assign: comp ? null : { user: W.user.rows[0], agent: 'cajero' } }); };
  W.m = (id) => W.mov.rows.find((x) => x.movementId === id);
  return W;
}
const pair = (mode) => { sharedDown = false; freshShared(); const a = mkApp('a.com'), b = mkApp('b.com'); if (mode) { a.cfg.sharedLedger = { mode }; b.cfg.sharedLedger = { mode }; } return [a, b]; };
const tick = () => new Promise((r) => setTimeout(r, 15));

(async () => {
  process.env.BANK_SHARED_URI = 'mongodb+srv://u:CLAVE@x/y';
  let a, b, r;
  // ── servicio ──
  [a, b] = pair('block'); const L = a.ledger;
  t('claves: COELSA normalizado + id del aviso', JSON.stringify(L.transferKeys(mk('m1', { coelsaCode: ' xj8g7v957g41ymxdnempyr ' }))) === '["c:XJ8G7V957G41YMXDNEMPYR","m:hgcash:m1"]');
  t('un "COELSA" numérico o corto no sirve de clave', L.normCoelsa('123456789012345678901234') === null && L.normCoelsa('ABC123') === null);
  r = await Promise.all(Array.from({ length: 20 }, (_, i) => (i % 2 ? a : b).ledger.claim(i % 2 ? 'a.com' : 'b.com', ['c:K'], {})));
  t('20 reclamos a la vez ⇒ una sola app', r.filter((x) => x.ok).length === 10 && r.filter((x) => x.taken).length === 10 && new Set(r.map((x, i) => (x.ok ? i % 2 : null)).filter((x) => x !== null)).size === 1);
  await L.claim('a.com', ['c:Z'], {}); r = await b.ledger.claim('b.com', ['m:nuevo', 'c:Z'], {});
  t('si una clave es de otra app no queda ninguna tomada', r.taken && r.taken.app === 'a.com' && !shared.cs.transfers.rows.some((x) => x._id === 'm:nuevo'));
  await L.markCharged('a.com', ['c:Z'], {}); await L.release('a.com', ['c:Z'], 'x'); r = await L.forceRelease('c:Z');
  t('lo cargado no se suelta nunca', r.released === 0 && shared.cs.transfers.rows.some((x) => x._id === 'c:Z' && x.state === 'charged'));

  // ── carga automática en dos apps ──
  const comp = { id: 'c1', userId: 'u1', amount: 5000, originHolder: 'Juan Perez', isComprobante: true, createdAt: new Date(), bankMatchStatus: 'none' };
  [a, b] = pair('block'); a.comp.rows.push({ ...comp }); b.comp.rows.push({ ...comp });
  let rs = await Promise.all([a.load(mk('m1'), comp), b.load(mk('m1'), comp)]);
  t('FRENAR: la misma transferencia en dos apps a la vez ⇒ se paga UNA', a.paid.length + b.paid.length === 1, [a.paid, b.paid, rs]);
  [a, b] = pair('block'); await a.load(mk('m1'), null); await a.F._sharedSyncTick(); r = await b.load(mk('otro-id'), null);
  t('FRENAR: mismo COELSA con otro id ⇒ tampoco', r.reason === 'shared_taken' && b.paid.length === 0 && b.m('otro-id').matchStatus === 'duplicate' && b.m('otro-id').sharedTakenBy === 'a.com');
  t('FRENAR: deja nota con la app y el usuario, y suelta su candado local', /YA SE CARGÓ.*a\.com \(@juan1\)/.test(b.notes.join()) && b.charge.rows.length === 0);
  [a, b] = pair(); await a.load(mk('m1'), null); await a.F._sharedSyncTick(); r = await b.load(mk('m1'), null);
  t('MODO AVISO (de fábrica): carga igual y avisa', r.ok && b.paid.length === 1 && /MODO AVISO/.test(b.notes.join()));
  await b.F._sharedSyncTick(); await b.F._sharedSyncTick();
  t('…y la carga doble se alerta UNA vez (chat + Telegram)', b.notes.filter((n) => /POSIBLE CARGA DOBLE/.test(n)).length === 1 && b.tg.length === 1 && b.m('m1').sharedSync === 'conflict');
  [a, b] = pair(); a.flags.sharedLedger = false; await a.load(mk('m1'), null); await a.F._sharedSyncTick();
  t('apagado: no toca la base común', a.paid.length === 1 && !shared.cs.transfers);

  // ── sin base común ──
  [a] = pair('block'); sharedDown = true; a.comp.rows.push({ ...comp }); r = await a.load(mk('m1'), comp);
  t('FRENAR + base caída: la automática va a revisión', r.reason === 'shared_unavailable' && a.paid.length === 0 && a.m('m1').matchStatus === 'needs_review');
  r = await a.F.hgcashAutoCarga({ movement: a.m('m1'), comprobante: null, mode: 'auto', assign: { user: a.user.rows[0], agent: 'x', force: true } });
  t('…y una persona la puede forzar, con nota', r.ok && a.paid.length === 1 && /SIN poder consultar/.test(a.notes.join()));
  t('la dirección de la base (con la clave) nunca sale en un log', !/CLAVE/.test(JSON.stringify(a.warn) + JSON.stringify(a.ledger.status())), a.warn);
  [a] = pair(); sharedDown = true; r = await a.load(mk('m1'), null); t('MODO AVISO + base caída: carga normal', r.ok);

  // ── resultado de la plataforma: qué suelta y qué deja tomada ──
  const after = async (plat) => { [a, b] = pair('block'); a.plat = plat; await a.load(mk('m1'), null); await tick(); const x = await b.load(mk('m1'), null); return x.ok ? 'suelta' : (x.reason === 'shared_taken' && b.m('m1').matchStatus === 'needs_review' ? 'tomada' : JSON.stringify(x)); };
  const CASES = [
    ['rechazo 422 de la plataforma', { httpStatus: 422, code: 'invalid' }, 'suelta'], ['403', { httpStatus: 403 }, 'suelta'], ['jugador inexistente (404)', { httpStatus: 404, code: 'player_not_found' }, 'suelta'],
    ['monto inválido', { code: 'invalid_amount' }, 'suelta'], ['plataforma sin configurar', { code: 'not_configured', httpStatus: null }, 'suelta'], ['mijoker: no se pudo anotar la operación', { code: 'op_write_failed' }, 'suelta'],
    ['timeout', { code: 'ECONNABORTED', httpStatus: null }, 'tomada'], ['error 502', { code: 'http_502', httpStatus: 502 }, 'tomada'], ['429 (puede venir después de un intento sin respuesta)', { httpStatus: 429 }, 'tomada'],
    ['cola local llena (ídem)', { code: 'rate_limited_local', httpStatus: null }, 'tomada'], ['mijoker sin confirmar', { code: 'unknown_outcome', httpStatus: 504 }, 'tomada'], ['mijoker en curso', { code: 'in_progress' }, 'tomada'],
    ['GANAMOS manual: falló al escribir la tarea', { code: 'task_write_failed' }, 'tomada'], ['error sin código', {}, 'tomada'],
  ];
  for (const [n, o, esp] of CASES) t(`${n} ⇒ ${esp}`, (r = await after(async () => Object.assign({ success: false, error: 'no' }, o))) === esp, r);
  t('excepción después de llamar a la plataforma ⇒ tomada', (r = await after(async () => { throw new Error('corte'); })) === 'tomada', r);
  t('…y acá se reintenta como siempre (candado local suelto, vuelve a pendiente, misma reference)', a.charge.rows.length === 0 && a.m('m1').matchStatus === 'pending' && a.m('m1').chargeAttempts === 1);
  a.plat = async () => ({ success: true, data: {} }); r = await a.load(a.m('m1'), null); t('…el reintento vuelve a conseguir su propio reclamo y carga con la MISMA reference', r.ok && a.paid.length === 1 && a.calls.length === 2 && a.calls[0] === a.calls[1], a.calls);
  [a, b] = pair('block'); a.env._pendingBonusFor = async () => ({ total: 10, parts: [] }); a.env.getGiroxBonusMultiplier = async () => { throw new Error('base'); }; await a.load(mk('m1'), null); await tick(); r = await b.load(mk('m1'), null);
  t('falla ANTES de llamar a la plataforma ⇒ no queda nada tomado', r.ok && !a.calls && a.m('m1').matchStatus === 'pending', r);
  [a, b] = pair('block'); a.plat = async () => ({ success: false, httpStatus: null, code: 'ETIMEDOUT' }); await a.load(mk('m1'), null); a.plat = async () => ({ success: false, httpStatus: 422 }); await a.load(a.m('m1'), null); await tick(); r = await b.load(mk('m1'), null);
  t('dudosa y después un rechazo limpio ⇒ sigue tomada (la primera pudo entrar)', r.reason === 'shared_taken');
  shared.cs.transfers.rows.forEach((x) => { x.at = new Date(Date.now() - 3600000); }); t('…y el admin general la puede soltar', (r = await b.call('POST /api/admin/shared-ledger/release', { movementId: 'm1' })).j.released === 2 && b.m('m1').chargeError === null, r);
  r = await b.call('POST /api/admin/shared-ledger/release', { movementId: 'm1' }, 'depositor'); t('un cajero no puede soltar', r.code === 403);
// GANAMOS manual: la automática deja una TAREA. Plataforma simulada como ganamosPlatformService (una tarea por reference).
  const manual = (x) => { x.env.PLATFORM_MANUAL = true; x.env.girox.depositToUser = async (u, am, d, ref, o) => { const done = !!(o && o.agentExecuted), p = x.task.rows.find((y) => y.reference === ref); if (!p) x.task.rows.push({ reference: ref, status: done ? 'done' : 'pending' }); x.paid.push([u, am]); return { success: true, duplicate: !!p, pending: (p ? p.status : done ? 'done' : 'pending') === 'pending', taskId: 'T', data: { transfer_id: 'T' } }; }; return x; };
  const old = (ms) => shared.cs.transfers.rows.forEach((x) => { x.at = new Date(Date.now() - ms); }), states = () => shared.cs.transfers.rows.map((x) => x.app + ':' + x.state).join();
  [a, b] = pair('block'); manual(a); await a.load(mk('m1'), null); await a.F._sharedSyncTick();
  t('#272b GANAMOS: tarea PENDIENTE ⇒ sigue tomada, no "cargada"', states() === 'a.com:claimed,a.com:claimed' && a.m('m1').sharedSync === 'task', states());
  r = await b.load(mk('m1'), null); t('#272b …la otra app no la carga y queda abierta allá', r.reason === 'shared_taken' && b.m('m1').matchStatus === 'needs_review');
  old(3600000); a.F._sharedRenewed.clear(); await a.F._sharedSyncTick(); r = await b.call('POST /api/admin/shared-ledger/release', { movementId: 'm1' }); t('#272b …se renueva sola: no se puede soltar mientras la tarea espera', r.j.released === 0 && r.j.free === false, r);
  a.task.rows[0].status = 'done'; a.m('m1').chargedAt = new Date(Date.now() - 5 * 86400000); await a.F._sharedSyncTick();
  t('#272b tarea HECHA (también pasados 3 días) ⇒ cargada', states() === 'a.com:charged,a.com:charged' && a.m('m1').sharedSync === 'ok' && !!shared.cs.people, a.m('m1'));
  [a, b] = pair('block'); manual(a); await a.load(mk('m1'), null); await a.F._sharedSyncTick(); a.task.rows[0].status = 'rejected'; await a.F._sharedSyncTick(); await a.F._sharedSyncTick();
  t('#272b tarea RECHAZADA ⇒ no se marca cargada ni se suelta sola; un solo aviso', states() === 'a.com:claimed,a.com:claimed' && a.m('m1').sharedSync === 'rejected' && a.notes.filter((n) => /se RECHAZÓ/.test(n)).length === 1, [states(), a.notes]);
  await b.load(mk('m1'), null); old(3600000); await a.F._sharedSyncTick(); r = await b.call('POST /api/admin/shared-ledger/release', { movementId: 'm1' }); const rr = await b.load(b.m('m1'), null);
  t('#272b …una persona la suelta a los 30 min y la otra app la carga', r.j.released === 2 && r.j.free === true && rr.ok && b.paid.length === 1, [r, rr]);
  [a, b] = pair(); manual(a); await b.load(mk('m1'), null); await b.F._sharedSyncTick(); sharedDown = true; await a.load(mk('m1'), null); sharedDown = false; a.ledger._reset(async () => shared); await a.F._sharedSyncTick(); a.F._sharedRenewed.clear(); await a.F._sharedSyncTick();
  t('#272b tarea creada con la base caída y la otra app ya la cargó ⇒ avisa UNA vez, antes de hacerla', a.notes.filter((n) => /TAREA PENDIENTE. NO la cargues/.test(n)).length === 1 && a.tg.length === 1 && a.m('m1').sharedTakenBy === 'b.com', a.notes);
  a.task.rows[0].status = 'done'; await a.F._sharedSyncTick(); t('#272b …y si igual la hicieron, alerta de carga doble', a.m('m1').sharedSync === 'conflict' && a.tg.length === 2);
  [a] = pair('block'); manual(a); a.mov.rows.push(mk('m1', { matchStatus: 'auto_charged', chargeError: 'ACREDITADA (tarea registrada)' })); a.task.rows.push({ reference: 'vip-hg-XJ8G7V957G41YMXDNEMPYR', status: 'pending' }); await a.F._sharedSyncTick(); t('#272b sin chargeSource (falló el registro local) también mira la tarea', states() === 'a.com:claimed,a.com:claimed');
  [a] = pair('block'); manual(a); a.task.find = () => { throw new Error('base'); }; a.mov.rows.push(mk('m1', { matchStatus: 'auto_charged', chargeSource: 'auto', chargedAt: new Date() })); await a.F._sharedSyncTick(); t('#272b si no se puede leer la tarea no se da por cargada', a.m('m1').sharedSync === undefined);
  // la carga A MANO del agente registra algo ya hecho: nunca se frena
  for (const el of [true, false]) { [a, b] = pair('block'); manual(a); await b.load(mk('m1'), null); await b.F._sharedSyncTick(); a.mov.rows.push(mk('m1', { matchedUserId: 'u1' })); r = await a.call('POST /api/admin/deposit', Object.assign({ userId: 'u1', amount: 5000 }, el ? { movementId: 'm1' } : {})); await tick(); await a.F._sharedSyncTick();
    t(`#272b GANAMOS a mano (${el ? 'elegida' : 'sin elegir'}) sobre una ya cargada en otra app ⇒ se registra, avisa y alerta la doble`, r.code === 200 && a.paid.length === 1 && a.m('m1').matchStatus === 'manual_charged' && a.m('m1').sharedSync === 'conflict' && /Se registró igual/.test(a.notes.join()) && !/NO se cargó acá/.test(a.notes.join()) && a.tg.length === 1, [r, a.notes]); }
  [a, b] = pair('block'); manual(a); await b.load(mk('m1'), null); await b.F._sharedSyncTick(); a.mov.rows.push(mk('m1')); await a.F._sharedSyncTick(); const cerrada = a.m('m1').matchStatus; r = await a.call('POST /api/admin/deposit', { userId: 'u1', amount: 5000, movementId: 'm1' });
  t('#272b …también si el registro ya la había cerrado con el modal abierto', cerrada === 'duplicate' && r.code === 200 && a.m('m1').matchStatus === 'manual_charged', r);
  [a, b] = pair('block'); manual(a); await b.load(mk('m1'), null); await b.F._sharedSyncTick(); a.comp.rows.push({ ...comp, coelsaCode: 'XJ8G7V957G41YMXDNEMPYR' }); r = await a.call('POST /api/admin/deposit', { userId: 'u1', amount: 5000 }); await tick();
  t('#272b …y sin transferencia, por el comprobante', r.code === 200 && a.paid.length === 1 && /Esta carga se registró igual/.test(a.notes.join()) && a.tg.length === 1, [r, a.notes]);
  [a, b] = pair('block'); manual(a); await b.load(mk('m1'), null); await b.F._sharedSyncTick(); r = await a.load(mk('m1'), null); t('#272b la automática y la asignada SÍ se frenan en GANAMOS manual', r.reason === 'shared_taken' && a.paid.length === 0);

  // ── apagado / base propia caída ──
  [a] = pair(); a.flags.sharedLedger = false; a.cfg.sharedLedger = { mode: 'block' }; a.mov.rows.push(mk('m1')); let cands = 0; const f0 = a.mov.find; a.mov.find = (q) => { cands++; return f0(q); };
  await a.call('POST /api/admin/deposit', { userId: 'u1', amount: 5000, movementId: 'm1' }); await a.F._sharedReceiptCheck({ imageHash: 'h', userId: 'u1' }); await a.F._sharedSyncTick();
  t('apagado: ni la carga manual ni el comprobante ni el ciclo tocan la base común (ni buscan candidatas)', a.paid.length === 1 && cands === 0 && Object.keys(shared.cs).length === 0);
  r = await a.call('GET /api/admin/shared-ledger'); t('apagado: la tarjeta no existe (404)', r.code === 404);
  [a, b] = pair('block'); await a.load(mk('m1'), null); await a.F._sharedSyncTick(); await b.F._sharedSyncTick(); b.cfgDown = true; r = await b.load(mk('m1'), null); t('si falla la lectura de la llave / el modo vale el último conocido: sigue frenando', r.reason === 'shared_taken');

  // ── sincronización ──
  [a, b] = pair('block'); await a.load(mk('m1'), null); await a.F._sharedSyncTick();
  b.mov.rows.push(mk('m1'), mk('m7', { coelsaCode: 'AAAAAAAAAAAAAAAAAAAAA7', matchStatus: 'shadow_matched' }), mk('m9', { coelsaCode: 'AAAAAAAAAAAAAAAAAAAAA9', matchStatus: 'pending', chargeAttempts: 1, chargeError: 'La plataforma está demorada' }));
  await a.ledger.markCharged('a.com', ['m:hgcash:m7'], {}); await a.ledger.markCharged('a.com', ['m:hgcash:m9'], {}); await b.F._sharedSyncTick();
  t('lo pendiente que ya cargó otra app sale de la bandeja', b.m('m1').matchStatus === 'duplicate' && /ya cargada en a\.com/.test(b.m('m1').chargeError));
  t('…también lo que quedó en modo sombra', b.m('m7').matchStatus === 'duplicate' && b.m('m7').sharedTakenBy === 'a.com');
  t('una con un intento propio (pudo entrar) NO se cierra sola', b.m('m9').matchStatus === 'pending' && b.m('m9').sharedTakenBy === 'a.com');
  [a] = pair(); a.mov.rows.push(mk('m1', { matchStatus: 'auto_charged', chargeError: 'ACREDITADA, pero falló el registro local' })); await a.F._sharedSyncTick();
  t('acreditada sin chargedAt (falló el registro local) ⇒ igual queda anotada', a.m('m1').sharedSync === 'ok' && shared.cs.transfers.rows.length === 2);
  t('la base común no guarda nombres en claro', !/JUAN PEREZ/i.test(JSON.stringify(shared.cs.transfers.rows.concat(shared.cs.people.rows))));
  t('historial leído; al volver a prender la llave se relee', a.cfg.sharedledgerpeople.done === true && (await a.onFlags({ changed: ['sharedLedger'], after: { sharedLedger: true } }), !a.cfg.sharedledgerpeople.done));
  [a, b] = pair(); await a.F._sharedReceiptCheck({ imageHash: 'h1', userId: 'u1', username: 'juan1' }); await b.F._sharedReceiptCheck({ imageHash: 'h1', userId: 'u2', username: 'otro2' });
  t('el mismo comprobante en otra app ⇒ aviso', /MISMO comprobante.*a\.com/.test(b.notes.join()));

  // ── asignación desde la bandeja (ruta real) ──
  const ASIG = (x, body) => x.call('POST /api/admin/bank/movements/:movementId/assign', Object.assign({ userId: 'u1' }, body), 'admin', { movementId: 'm1' });
  [a, b] = pair('block'); await a.load(mk('m1'), null); await a.F._sharedSyncTick(); b.mov.rows.push(mk('m1', { matchStatus: 'shadow_matched', matchedComprobanteId: 'c1' })); r = await ASIG(b, { force: true });
  t('asignar una que ya cargó otra app ⇒ 409, no se puede forzar, conserva el comprobante', r.code === 409 && r.j.canForce === false && b.paid.length === 0 && b.m('m1').matchStatus === 'duplicate' && b.m('m1').matchedComprobanteId === 'c1', r);
  [a] = pair('block'); sharedDown = true; a.mov.rows.push(mk('m1')); r = await ASIG(a, {}); t('asignar con la base común caída ⇒ 409 y se puede forzar', r.code === 409 && r.j.canForce === true && a.paid.length === 0);
  r = await ASIG(a, { force: true }); t('…forzada ⇒ carga una vez, con nota', r.code === 200 && a.paid.length === 1 && /SIN poder consultar/.test(a.notes.join()));

  // ── carga manual ──
  const D = 'POST /api/admin/deposit', COE = 'XJ8G7V957G41YMXDNEMPYR';
  [a, b] = pair('block'); await a.load(mk('m1'), null); await a.F._sharedSyncTick(); b.comp.rows.push({ ...comp, coelsaCode: COE });
  r = await b.call(D, { userId: 'u1', amount: 5000 }); t('manual sin transferencia: el COELSA del comprobante ya está en otra app ⇒ 409, se puede forzar', r.code === 409 && r.j.code === 'SHARED_TAKEN' && r.j.canForce === true && b.paid.length === 0, r);
  r = await b.call(D, { userId: 'u1', amount: 5000, sharedForce: true }); t('…forzada ⇒ carga', b.paid.length === 1, r);
  b.paid.length = 0; b.mov.rows.push(mk('m1')); r = await b.call(D, { userId: 'u1', amount: 5000, movementId: 'm1', sharedForce: true });
  t('manual eligiendo la transferencia que ya cargó otra app ⇒ nunca, ni forzando', r.code === 409 && r.j.canForce === false && b.paid.length === 0 && b.m('m1').matchStatus === 'duplicate' && b.m('m1').sharedTakenBy === 'a.com', r);
  r = await b.call(D, { userId: 'u1', amount: 5000, movementId: 'm1' }); t('…y si insiste, el mensaje nombra a la otra app', r.code === 409 && /a\.com/.test(r.j.error), r);
  // sin elegir, con una transferencia que la carga consumiría
  const taken = async () => { [a, b] = pair('block'); await a.ledger.claim('a.com', ['c:' + COE, 'm:hgcash:m1'], { username: 'juan1' }); b.mov.rows.push(mk('m1', { matchedUserId: 'u1', matchedUsername: 'juan1', matchStatus: 'needs_review' })); };
  await taken(); r = await b.call(D, { userId: 'u1', amount: 5000 }); t('manual sin elegir: la que iba a consumir la tiene tomada otra app ⇒ 409 y sigue en la bandeja', r.code === 409 && r.j.canForce === true && b.paid.length === 0 && b.m('m1').matchStatus === 'needs_review' && /^tomada \(sin terminar\)/.test(b.m('m1').chargeError), r);
  r = await b.call(D, { userId: 'u1', amount: 5000, sharedForce: true }); await tick(); t('…forzada ⇒ carga y NO consume esa transferencia', b.paid.length === 1 && b.m('m1').matchStatus === 'needs_review', b.m('m1'));
  t('…y el reclamo de la otra app sigue puesto', shared.cs.transfers.rows.every((x) => x.app === 'a.com'));
  await taken(); b.mov.rows.push(mk('m2', { matchedUserId: 'u1', coelsaCode: 'BBBBBBBBBBBBBBBBBBBBB2', createdAt: new Date(Date.now() - 9 * 60000) })); b.mov.rows.sort((x, y) => y.createdAt - x.createdAt);
  await b.call(D, { userId: 'u1', amount: 5000, sharedForce: true }); await tick(); t('…forzada con otra transferencia propia igual ⇒ consume la otra', b.m('m2').matchStatus === 'manual_charged' && b.m('m1').matchStatus === 'needs_review');
  [a, b] = pair('block'); a.mov.rows.push(mk('m1', { matchedUserId: 'u1' })); r = await a.call(D, { userId: 'u1', amount: 5000 }); await tick(); t('manual sin elegir, libre ⇒ la reclama antes de cargar y la consume', a.paid.length === 1 && a.m('m1').matchStatus === 'manual_charged' && shared.cs.transfers.rows.length === 2, r);
  r = await b.load(mk('m1'), null); t('…y la otra app no la carga', r.reason === 'shared_taken' && b.paid.length === 0);
  [a] = pair(); a.flags.sharedLedger = false; a.mov.rows.push(mk('m1', { matchedUserId: 'u1' })); await a.call(D, { userId: 'u1', amount: 5000 }); await tick(); t('apagado: la carga manual consume la transferencia como siempre', a.paid.length === 1 && a.m('m1').matchStatus === 'manual_charged' && !shared.cs.transfers);
  for (const k of [true, false]) { [a] = pair('block'); sharedDown = true; a.mov.rows.push(mk('m1', { matchedUserId: 'u1' })); r = await a.call(D, Object.assign({ userId: 'u1', amount: 5000 }, k ? { movementId: 'm1' } : {})); await tick(); t(`manual con la base caída (${k ? 'elegida' : 'sin elegir'}) ⇒ carga con advertencia`, a.paid.length === 1 && a.m('m1').matchStatus === 'manual_charged' && /SIN poder consultar/.test(a.notes.join()), r); }
  for (const [o, n] of [[{ httpStatus: 422 }, 0], [{ code: 'ECONNABORTED', httpStatus: null }, 2]]) { [a] = pair('block'); a.plat = async () => Object.assign({ success: false, error: 'no' }, o); a.mov.rows.push(mk('m1')); r = await a.call(D, { userId: 'u1', amount: 5000, movementId: 'm1' }); await tick(); t(`manual ${n ? 'dudosa ⇒ queda tomada' : 'rechazada ⇒ se suelta'}; la transferencia vuelve a la bandeja como siempre`, r.code === 400 && shared.cs.transfers.rows.length === n && a.m('m1').matchStatus === 'pending', shared.cs.transfers.rows); }
  [a] = pair('block'); a.plat = async () => { throw new Error('corte'); }; a.mov.rows.push(mk('m1')); r = await a.call(D, { userId: 'u1', amount: 5000, movementId: 'm1' }); await tick(); t('manual con excepción al cargar ⇒ queda tomada', r.code === 500 && shared.cs.transfers.rows.length === 2);
  [a, b] = pair(); await a.load(mk('m1'), null); b.mov.rows.push(mk('m1')); r = await b.call(D, { userId: 'u1', amount: 5000, movementId: 'm1' }); t('manual en modo aviso ⇒ carga y avisa', r.code === 200 && b.paid.length === 1 && /MODO AVISO/.test(b.notes.join()), r);
  [a, b] = pair(); a.comp.rows.push({ ...comp }); await a.call(D, { userId: 'u1', amount: 5000 }); await tick(); await b.load(mk('m1'), null); await tick(); t('carga a mano sin transferencia ⇒ la otra app avisa al cargar la transferencia', /carga A MANO sin transferencia/.test(b.notes.join()), b.notes);

  // ── #272b (auditoría de las réplicas) ──
  const two = (o1, o2) => [mk('m1', { matchedUserId: 'u1', coelsaCode: 'A'.repeat(20) + '1', createdAt: new Date(), ...o1 }), mk('m2', { matchedUserId: 'u1', coelsaCode: 'A'.repeat(20) + '2', createdAt: new Date(Date.now() - 60000), ...o2 })];
  const appsOf = (n) => shared.cs.transfers.rows.filter((x) => x.app === n).length;
  [a, b] = pair('block'); await a.ledger.claim('a.com', a.ledger.transferKeys(two()[0]), {}); b.mov.rows.push(...two()); await b.call(D, { userId: 'u1', amount: 5000, sharedForce: true }); await tick();
  t('#272b C1 forzada con otra igual LIBRE ⇒ reclama y usa la segunda', b.paid.length === 1 && b.m('m1').matchStatus === 'pending' && b.m('m2').matchStatus === 'manual_charged' && appsOf('b.com') === 2, b.mov.rows);
  [a, b] = pair('block'); for (const m of two()) await a.ledger.markCharged('a.com', a.ledger.transferKeys(m), {}); b.mov.rows.push(...two()); await b.call(D, { userId: 'u1', amount: 5000, sharedForce: true }); await tick();
  t('#272b C1 forzada con las DOS en otra app ⇒ no consume ninguna, nota de las dos', b.paid.length === 1 && ['m1', 'm2'].every((x) => b.m(x).matchStatus === 'duplicate') && b.notes.filter((n) => /YA SE CARGÓ/.test(n)).length === 2, b.mov.rows);
  [a, b] = pair('block'); a.comp.rows.push({ ...comp, coelsaCode: COE }); await a.call(D, { userId: 'u1', amount: 5000 }); await tick(); r = await b.load(mk('m1'), null);
  t('#272b C2 a mano ANTES del aviso del banco ⇒ la otra app ya no la carga', a.paid.length === 1 && b.paid.length === 0 && r.reason === 'shared_taken', r);
  [a, b] = pair(); await b.ledger.markCharged('b.com', ['c:' + COE], {}); a.comp.rows.push({ ...comp, coelsaCode: COE }); await a.call(D, { userId: 'u1', amount: 5000 }); await tick(); t('#272b C2 …si ya era de otra app, alerta de carga doble', a.tg.length === 1 && /POSIBLE CARGA DOBLE/.test(a.notes.join()), a.notes);
  for (const [n, rows, f] of [['forzada ("es otra")', [{}], true], ['dos comprobantes iguales', [{}, { id: 'c2', coelsaCode: 'B' + COE.slice(1) }], false], ['comprobante sin monto leído', [{ amount: null }], false]]) { [a] = pair('block'); rows.forEach((x) => a.comp.rows.push({ ...comp, coelsaCode: COE, ...x })); await a.call(D, { userId: 'u1', amount: 5000, sharedForce: f }); await tick(); t(`#272b C2 ${n} ⇒ no adivina`, a.paid.length === 1 && !((shared.cs.transfers || {}).rows || []).length); }
  const sh = (o) => mk('m1', { matchedUserId: 'u1', matchStatus: 'shadow_matched', createdAt: new Date(), ...o });
  [a, b] = pair('block'); a.mov.rows.push(sh()); await a.call(D, { userId: 'u1', amount: 5000 }); await tick(); r = await b.load(mk('m1'), null); t('#272b C3 banco en sombra ⇒ la carga a mano la reclama y la consume', a.m('m1').matchStatus === 'manual_charged' && r.reason === 'shared_taken', a.mov.rows);
  [a] = pair('block'); a.mov.rows.push(sh({ createdAt: new Date(Date.now() - 25 * 3600000) })); await a.call(D, { userId: 'u1', amount: 5000 }); await tick(); t('#272b C3 …de más de 24 h, no', a.m('m1').matchStatus === 'shadow_matched');
  [a] = pair('block'); a.flags.sharedLedger = false; a.mov.rows.push(sh()); await a.call(D, { userId: 'u1', amount: 5000 }); await tick(); t('#272b C3 …con el registro apagado, como siempre (no la toca)', a.paid.length === 1 && a.m('m1').matchStatus === 'shadow_matched');
  [a] = pair('block'); for (let z = 0; z < 250; z++) a.mov.rows.push(mk('v' + z, { coelsaCode: null, matchStatus: 'auto_charged', createdAt: new Date(Date.now() - 7200000), chargedAt: new Date(Date.now() - 7200000) })); a.mov.rows.push(mk('nueva', { coelsaCode: null, matchStatus: 'auto_charged', chargedAt: new Date() })); await a.F._sharedSyncTick(); t('#272b C4 con atraso se anota primero lo más nuevo', a.m('nueva').sharedSync === 'ok' && a.mov.rows.filter((x) => x.sharedSync === 'ok').length === 200);
  for (const thr of [false, true]) { // la automática de la misma app la toma mientras la carga a mano espera a la plataforma (o falla antes de llamarla)
    [a] = pair('block'); a.mov.rows.push(mk('m1', { matchedUserId: 'u1' })); const auto = () => Object.assign(a.m('m1'), { matchStatus: 'claiming' });
    if (thr) { a.env._emitAdminOnlyChatNote = async () => {}; const c0 = a.ledger.claim; a.env.sharedLedger = Object.assign({}, a.ledger, { claim: async (...x) => { const z = await c0(...x); auto(); return z; } }); Object.defineProperty(a.env, 'girox', { get() { throw new Error('antes'); } }); } else a.plat = async () => { auto(); return { success: false, error: 'no', httpStatus: 422 }; };
    r = await a.call(D, { userId: 'u1', amount: 5000 }); await tick(); t(`#272b C5 ${thr ? 'catch' : 'rechazo'}: no suelta el reclamo que ahora usa la automática`, shared.cs.transfers.rows.length === 2 && a.m('m1').matchStatus === 'claiming', [r, a.m('m1')]); }
  [a] = pair('block'); a.mov.rows.push(mk('m1', { matchedUserId: 'u1' })); a.plat = async () => { Object.assign(a.m('m1'), { chargeAttempts: 1 }); return { success: false, error: 'no', httpStatus: 422 }; }; await a.call(D, { userId: 'u1', amount: 5000 }); await tick(); t('#272b C5 …ni si la automática ya lo intentó y volvió a pendiente', shared.cs.transfers.rows.length === 2);
  [a] = pair('block'); a.mov.rows.push(mk('m1', { matchedUserId: 'u1', matchStatus: 'needs_review' })); a.plat = async () => ({ success: false, error: 'no', httpStatus: 422 }); await a.call(D, { userId: 'u1', amount: 5000 }); await tick(); t('#272b C5 sin nadie en el medio se suelta y la transferencia queda como estaba', shared.cs.transfers.rows.length === 0 && a.m('m1').matchStatus === 'needs_review' && !a.m('m1').chargeError, a.m('m1'));
  for (const o of [{ chargeAttempts: 1 }, { chargeError: 'SIN CONFIRMAR: verificar en la plataforma' }]) { [a, b] = pair('block'); await a.load(mk('m1'), null); await a.F._sharedSyncTick(); b.mov.rows.push(mk('m1', { matchedUserId: 'u1', ...o })); await b.F._sharedSyncTick(); const abierta = b.m('m1').matchStatus;
    r = await b.call(D, { userId: 'u1', amount: 5000, sharedForce: true }); await tick(); t(`#272b C6 duda propia (${Object.keys(o)[0]}): el ciclo no la cierra; al forzar se cierra conservando la duda`, abierta === 'pending' && r.code === 200 && b.m('m1').matchStatus === 'duplicate' && /^ya cargada en .*SIN CONFIRMAR/.test(b.m('m1').chargeError) && /POSIBLE CARGA DOBLE.*acá hubo un intento/.test(b.notes.join()), [r, b.m('m1')]); }
  [a, b] = pair('block'); await a.load(mk('m1'), null); await a.F._sharedSyncTick(); r = await b.load(mk('m1', { chargeAttempts: 2 }), null); t('#272b C6 la asignada / automática tampoco la cierra sin dejar la nota', r.reason === 'shared_taken' && /SIN CONFIRMAR/.test(b.m('m1').chargeError) && /acá hubo un intento/.test(b.notes.join()));
  for (const el of [true, false]) { [a, b] = pair('block'); sharedDown = true; a.plat = async () => ({ success: false, error: 'demora', httpStatus: null }); a.mov.rows.push(mk('m1', { matchedUserId: 'u1' })); await a.call(D, Object.assign({ userId: 'u1', amount: 5000 }, el ? { movementId: 'm1' } : {})); await tick(); const txt = a.m('m1').chargeError, st = a.m('m1').matchStatus;
    sharedDown = false; a.ledger._reset(async () => shared); await b.load(mk('m1'), null); await b.F._sharedSyncTick(); await a.F._sharedSyncTick(); t(`#272b C7 a mano dudosa con la base caída (${el ? 'elegida' : 'sin elegir'}) ⇒ "SIN CONFIRMAR" y el ciclo lo respeta`, /^SIN CONFIRMAR/.test(txt) && st === 'pending' && a.m('m1').matchStatus === 'pending' && a.m('m1').sharedTakenBy === 'b.com', a.m('m1')); }
  [a] = pair('block'); a.flags.sharedLedger = false; a.plat = async () => ({ success: false, error: 'demora', httpStatus: null }); a.mov.rows.push(mk('m1')); await a.call(D, { userId: 'u1', amount: 5000, movementId: 'm1' }); t('#272b C7 …con el registro apagado no se anota nada', a.m('m1').matchStatus === 'pending' && !a.m('m1').chargeError);
  await taken(); await b.call(D, { userId: 'u1', amount: 5000 }); shared.cs.transfers.rows.length = 0; await b.call(D, { userId: 'u1', amount: 5000 }); await tick(); t('#272b C8 una carga a mano correcta limpia "tomada (sin terminar)…"', b.m('m1').matchStatus === 'manual_charged' && b.m('m1').chargeError === null, b.m('m1'));
  await taken(); await b.call(D, { userId: 'u1', amount: 5000 }); shared.cs.transfers.rows.length = 0; r = await b.call('POST /api/admin/shared-ledger/release', { movementId: 'm1' }); t('#272b C8 Soltar cuando ya no la tiene nadie ⇒ limpia el cartel y lo dice', r.j.released === 0 && r.j.free === true && b.m('m1').chargeError === null, r);
  await taken(); await b.call(D, { userId: 'u1', amount: 5000 }); r = await b.call('POST /api/admin/shared-ledger/release', { movementId: 'm1' }); t('#272b C8 …tomada hace poco ⇒ no se suelta y el cartel queda', r.j.released === 0 && r.j.free === false && /^tomada/.test(b.m('m1').chargeError), r);

  // ── #272c (segunda auditoría) ──
  [a, b] = pair('block'); manual(a); await b.load(mk('m1'), null); await b.F._sharedSyncTick(); a.mov.rows.push(mk('m1')); await a.F._sharedSyncTick(); const okDep = a.env.girox.depositToUser;
  for (const f of [async () => ({ success: false, error: 'base', code: 'task_write_failed' }), async () => { throw new Error('corte'); }]) { a.env.girox.depositToUser = f; await a.call(D, { userId: 'u1', amount: 5000, movementId: 'm1' }); await tick(); t('#272c registrar una ya cerrada y falla la base ⇒ conserva "ya cargada en…" y la duda, una vez', a.m('m1').matchStatus === 'duplicate' && /^ya cargada en b\.com/.test(a.m('m1').chargeError) && a.m('m1').chargeError.split('SIN CONFIRMAR').length === 2, a.m('m1')); }
  a.env.girox.depositToUser = okDep; r = await a.call(D, { userId: 'u1', amount: 5000, movementId: 'm1' }); t('#272c …y el reintento funciona', r.code === 200 && a.m('m1').matchStatus === 'manual_charged' && a.m('m1').chargeError === null, r);
  for (const [n, pre] of [['de antes de prender la función', async () => {}], ['que tiene otra app', async () => { await b.ledger.claim('b.com', ['c:' + COE], {}); }], ['con sharedTakenBy', async () => { a.m('m1').sharedTakenBy = 'b.com'; await a.ledger.claim('a.com', ['c:' + COE], {}); }]]) { [a, b] = pair('block'); manual(a); a.mov.rows.push(mk('m1', { matchStatus: 'auto_charged', chargeSource: 'auto', matchedUserId: 'u1', chargedAt: new Date() })); a.task.rows.push({ reference: 'vip-hg-' + COE, status: 'rejected' }); await pre(); await a.F._sharedSyncTick(); t(`#272c tarea rechazada ${n} ⇒ sin aviso de "sigue tomada"`, a.m('m1').sharedSync === 'rejected' && !/RECHAZÓ/.test(a.notes.join()), a.notes); }
  [a, b] = pair('block'); await b.ledger.markCharged('b.com', ['c:' + COE], { username: 'x' }); a.mov.rows.push(mk('m1', { matchedUserId: 'u1', matchStatus: 'needs_review', chargeError: 'tomada (sin terminar) en b.com (@x) · SIN CONFIRMAR: verificar en la plataforma' }), mk('m2', { coelsaCode: null, matchedUserId: 'u1', chargeAttempts: 1, chargeError: 'demora' })); await b.ledger.markCharged('b.com', ['m:hgcash:m2'], {}); await a.F._sharedSyncTick(); await a.F._sharedSyncTick();
  t('#272c el ciclo avisa UNA vez cada duda propia que cargó otra app, no la cierra y actualiza "tomada…"', a.notes.filter((n) => /acá hubo un intento/.test(n)).length === 2 && a.m('m1').matchStatus === 'needs_review' && /^ya cargada en b\.com.*SIN CONFIRMAR/.test(a.m('m1').chargeError) && a.m('m2').matchStatus === 'pending' && a.m('m2').chargeError === 'demora', [a.notes, a.mov.rows]);
  [a, b] = pair('block'); await a.ledger.claim('a.com', ['c:' + COE], {}); await b.ledger.markCharged('b.com', ['c:' + COE], {}); a.mov.rows.push(mk('m1', { matchedUserId: 'u1' })); await a.F._sharedSyncTick(); t('#272c …también si la otra app pisó nuestro reclamo', a.m('m1').matchStatus === 'pending' && a.notes.filter((n) => /acá hubo un intento/.test(n)).length === 1, a.notes);
  [a] = pair('block'); a.comp.rows.push({ ...comp, coelsaCode: COE }, { ...comp, id: 'c2', coelsaCode: COE }); await a.call(D, { userId: 'u1', amount: 5000 }); await tick(); t('#272c el MISMO comprobante dos veces cuenta como uno y se anota', a.paid.length === 1 && shared.cs.transfers.rows.length === 1 && shared.cs.transfers.rows[0].state === 'charged');
  [a] = pair('block'); a.mov.rows.push(mk('m1', { matchedUserId: 'u1' })); await a.ledger.claim('a.com', a.ledger.transferKeys(mk('m1')), {}); old(3600000); r = await a.call('POST /api/admin/shared-ledger/release', { movementId: 'm1' }); t('#272c "Soltar" no borra un reclamo de esta misma app', r.j.released === 0 && shared.cs.transfers.rows.length === 2, r);

  // ── panel ──
  [a] = pair(); r = await a.call('GET /api/admin/shared-ledger'); t('tarjeta: estado sin la dirección de la base', r.code === 200 && r.j.app === 'a.com' && r.j.connected && !/CLAVE|mongodb/.test(JSON.stringify(r.j)), r);
  t('configurar: solo admin general', (await a.call('GET /api/admin/shared-ledger', {}, 'depositor')).code === 403 && (await a.call('POST /api/admin/shared-ledger', { mode: 'block' }, 'comunidad')).code === 403 && (await a.call('POST /api/admin/shared-ledger/remove-app', { app: 'x' }, 'withdrawer')).code === 403);
  t('pasar a frenar', (await a.call('POST /api/admin/shared-ledger', { mode: 'block' })).code === 200 && a.cfg.sharedLedger.mode === 'block');
  a.ledger._reset(async () => { throw new Error('mongodb+srv://u:CLAVE@x/y caída'); }); r = await a.call('POST /api/admin/shared-ledger', { mode: 'block' }); t('sin conexión no deja pasar a frenar, y el error no muestra la dirección', r.code === 400 && !/CLAVE/.test(r.j.error), r);

  // ── compatibilidad con las otras apps: mismas claves y mismo hash del titular que el ORIGEN (valores dados por su código, 18dc8af) ──
  const MV = { provider: 'finpro', movementId: 'fp:NOTIF-123', coelsaCode: ' xj8g7v957g41ymxdnempyr ', fromName: ' Pérez,  José  Ñandú ', fromCBU: '0000003100012345678901', fromCUIT: '20-30111222-3' };
  r = [a.ledger.transferKeys(MV), a.F._sharedPeople(MV), a.F._sharedNameHash('Ana Li')]; t('claves, nombre, CBU y CUIT dan lo mismo que en el origen', JSON.stringify(r) === JSON.stringify([["c:XJ8G7V957G41YMXDNEMPYR","m:finpro:fp:NOTIF-123"],["8e99f6e80eddf9d1039ef6b92ac46ade56a7b783f5f2428719475c47b8d74dae","9fd66ab97a51196fca2cc948f35e3345c393a9f627185c5db97106259ce88a8b","ab4f5ef89e11d880c26fbd597267d0ca0b81cf6e0a99256a9d110dd56e1d0ee0"],null]), r);
  const OR = path.join(root, '..', 'AUTOREEMBOLSOSjygactivo'); // si el repo de origen está al lado, se compara contra su código de hoy
  if (fs.existsSync(path.join(OR, 'src/services/sharedLedger.js'))) {
    const os = fs.readFileSync(path.join(OR, 'server.js'), 'utf8'), of = (h) => { const i = os.indexOf(h); if (i < 0) throw new Error('origen: ' + h); return os.slice(i, os.indexOf('\n}\n', i) + 3); }, ol = (h) => { const i = os.indexOf(h); return os.slice(i, os.indexOf('\n', i) + 1); };
    const X = new Function('sharedLedger', [ol('const BANK_IDENTITY_MIN_NAME'), ol('function _digits('), of('function _normName('), of('function _bankFromKey('), ol('function _sharedNameHash('), of('function _sharedPeople(')].join('\n') + '\nreturn { _sharedNameHash, _sharedPeople };')(require(path.join(OR, 'src/services/sharedLedger')));
    const N = ['JUAN PEREZ', 'Juan  Pérez', 'ÑANDÚ, María-José', 'Ana Li', 'O´HIGGINS BERNARDO', '  ', null, 'Müller S.A.', '12345678'];
    t('origen en vivo: hash del titular igual en todos los nombres', N.every((n) => X._sharedNameHash(n) === a.F._sharedNameHash(n)) && JSON.stringify(X._sharedPeople(MV)) === JSON.stringify(a.F._sharedPeople(MV)));
    t('origen en vivo: el servicio es el mismo archivo', fs.readFileSync(path.join(OR, 'src/services/sharedLedger.js')).equals(fs.readFileSync(path.join(root, 'src/services/sharedLedger.js'))));
    const ids = (x) => (x.match(/movementId: (String\(p\.id\)|'fp:' \+ key)/g) || []).join() + (x.match(/const key = n\.id \?[^\n]*/g) || []).join();
    t('origen en vivo: el id de cada aviso (hgcash y Finpro) se arma igual', ids(os) === ids(srv) && /String\(p\.id\)/.test(ids(srv)) && /'coelsa:' \+ coelsa/.test(ids(srv)));
    t('origen en vivo: la huella de la imagen del comprobante se calcula igual', ["imageHash = crypto.createHash('sha256').update(m[1]).digest('hex')"].every((x) => srv.includes(x) && os.includes(x)));
  }

  // ── código ──
  const rd = (p) => fs.readFileSync(path.join(root, p), 'utf8'), ff = rd('src/services/featureFlags.js'), adm = rd('public/adminprivado2026/admin.js'), html = rd('public/adminprivado2026/index.html');
  t('llave apagada de fábrica y en 🏛️ Bancos, no en COMANDOS', /sharedLedger: false/.test(ff) && /BANK_KEYS = Object\.freeze\(\['dniCbu', 'sharedLedger'\]\)/.test(ff) && html.lastIndexOf('id="banksConfigSection"', html.indexOf('id="sharedLedgerForm"')) > html.lastIndexOf('id="commandsSection"', html.indexOf('id="sharedLedgerForm"')));
  t('panel: tarjeta, Soltar, Sacar y confirmación al depositar', ['async function loadSharedLedger', 'async function sharedRelease', 'async function sharedRemoveApp', "data.code === 'SHARED_TAKEN' && data.canForce", 'sharedForce: sharedForce === true', "onclick=\"sharedRelease("].every((x) => adm.includes(x)) && ['sharedLedgerHeader', 'sharedLedgerMode', 'sharedLedgerState', 'sharedLedgerEvents', 'sharedLedgerSaveBtn'].every((x) => html.includes('id="' + x + '"')));
  t('#272b C8 el botón de forzar dice el motivo', /j\.reason === 'shared_unavailable' \? '⚠️ Cargar igual \(ya verifiqué/.test(adm) && /j\.free \? \(j\.released/.test(adm));
  t('toda llamada a depositToUser que acredita una transferencia del banco tiene el reclamo pegado antes (2 caminos)', (srv.match(/_sh(Dep)? = await _sharedClaim\(/g) || []).length === 2 && (srv.match(/_(plat)?[sS]ent = true;\n    const result = await girox\.depositToUser\(/g) || []).length === 2);
  t('#252 / #253 no vinieron con la réplica', !/knownSender|auto_known|_knownTick|noReceipt|manualChargeAt/.test(srv));
  { // 👥 lista de quiénes repiten comprobante (solo lectura)
    const [x, y] = pair('block'), hoy = (u, i, c) => ({ imageHash: i, userId: u, username: u, amount: c }), rep = async (z) => { const q = await z.call('GET /api/admin/shared-ledger/repeats'); return q.j || q.body || q.json; };
    let l = await rep(x); t('lista de repetidos: vacía si no hay', l && l.total === 0, l);
    await x.F._sharedReceiptCheck(hoy('ana', 'r1', 1000)); await x.F._sharedReceiptCheck(hoy('leo', 'r3', 50)); await y.F._sharedReceiptCheck(hoy('anab', 'r1', 1000)); await x.F._sharedReceiptCheck(hoy('ana', 'r2', 500)); await y.F._sharedReceiptCheck(hoy('anab', 'r2', 500)); await y.F._sharedReceiptCheck(hoy('otro', 'r9', 9));
    await new Promise((r) => setTimeout(r, 20)); l = await rep(y); const g = l.people[0];
    t('lista de repetidos: una persona, 2 cuentas, 2 veces, $1.500; quien no repitió no aparece', l.total === 1 && g.accounts.length === 2 && g.times === 2 && g.amount === 1500 && g.cases.every((c) => c.first.username === 'ana' && c.then.username === 'anab'), l);
    const [m, n] = pair('block'), cz8 = 'JMQKYZ9QGRLPG61VNV50P3', cc = (u) => ({ ...hoy(u, 'q' + u, 1000), coelsaCode: cz8, coelsaId: cz8 }), w20 = () => new Promise((r) => setTimeout(r, 20));
    await m.ledger.receipt('c.com', ['c:' + cz8], { username: 'ana' }); await Promise.all([m.F._sharedReceiptCheck(cc('anam')), m.F._sharedReceiptCheck(cc('anam'))]); await n.F._sharedReceiptCheck(cc('anan')); await w20(); l = await rep(m);
    t('lista de repetidos: el mismo comprobante en 3 apps y leído dos veces cuenta UNO, $1.000, 2 casos', l.total === 1 && l.people[0].accounts.length === 3 && l.people[0].times === 1 && l.people[0].amount === 1000 && l.people[0].cases.length === 2 && l.people[0].cases.every((c) => c.sent), l);
    for (const [via, total] of [['manual', 1], ['devolución', 0]]) { const [k, q] = pair('block'); await k.ledger.markCharged('a.com', ['c:' + cz8], { username: 'ana', via }); await q.F._sharedReceiptCheck(cc('otro')); await w20(); l = await rep(q);
      t(`lista de repetidos: allá solo está la transferencia (${via}) ⇒ ${total ? 'no dice que lo mandaron dos veces' : 'no aparece'}`, l.total === total && (!total || l.people[0].cases[0].sent === false), l); }
    x.flags ? (x.flags.sharedLedger = false) : (x.cfg.features.sharedLedger = false); t('lista de repetidos: apagado ⇒ 404', (await x.call('GET /api/admin/shared-ledger/repeats')).code === 404);
  }
  for (const [st, re] of [['charged', /YA SE CARGÓ en a\.com \(@ana\)/], ['claimed', /está tomada \(sin terminar\) en a\.com/]]) { // el comprobante llegó a la otra app ANTES de prender el registro: allá no quedó anotado, la transferencia sí
    const [x, y] = pair('block'), cz9 = 'D4RO172VPXOW8MKD2KJ3QE'; if (st === 'charged') await x.ledger.markCharged('a.com', ['c:' + cz9], { username: 'ana' }); else await x.ledger.claim('a.com', ['c:' + cz9], { username: 'ana' });
    await y.F._sharedReceiptCheck({ imageHash: 'zz', coelsaCode: cz9, userId: 'u2', username: 'otro2', amount: 7700 }); t(`comprobante de una transferencia que otra app tiene (${st}) ⇒ avisa al llegar`, y.notes.filter((n) => re.test(n)).length === 1 && y.notes.length === 1, y.notes); }
  console.log(`\n${fail ? '❌' : '✅'} registro compartido: ${ok} OK, ${fail} con error`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
