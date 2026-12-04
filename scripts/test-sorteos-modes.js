// #264 SORTEOS en los TRES MODOS de plataforma (`PLATFORM_MODE`): corre el bloque REAL de server.js (entre '// ===== #271 SORTEOS' y
// '// ===== fin #271 SORTEOS =====') una vez por modo, con la plataforma simulada como responde cada cliente de verdad:
//   · girox   → stats de lo apostado + creditGift con rollover (como BUFFALOGIROX).
//   · mijoker → SIN stats (si el motor los pide, el test falla); creditGift = INCOME con libro mayor: `unknown_outcome`, `in_progress`,
//               "una reference = un monto" (`amount_mismatch`).
//   · manual  → SIN stats; creditGift = PlatformTask pendiente (índice único por reference; el agente la marca hecha o la rechaza).
// Cubre por modo: MOTOR (puntos y tickets: con lo apostado sólo en girox; en los otros dos SÓLO por cargas y sin inventar juego), TEXTOS
// (Bases / reglas / explicación dicen lo que cuenta de verdad; rollover sólo en girox; "lo carga un agente" sólo en manual) y PAGO
// (reference fija, pago en pasos acreditado → Transaction id fijo → pagado, doble click, y lo propio de cada modo).
const fs = require('fs'); const vm = require('vm'); const assert = require('assert');
const R = require('../src/services/sorteos');
const src = fs.readFileSync(require('path').join(__dirname, '..', 'server.js'), 'utf8');
const a = src.indexOf('// ===== #271 SORTEOS'); const b = src.indexOf('// ===== fin #271 SORTEOS =====');
if (a < 0 || b < 0) throw new Error('bloque no encontrado'); const block = src.slice(a, b);

// La plataforma simulada de cada modo (mismo contrato que giroxService / mijokerService / ganamosPlatformService).
function makePlatform(MODE, store) {
  const g = { PLATFORM_MODE: MODE, MANUAL_MODE: MODE === 'manual', calls: 0, next: [], lastOpts: null };
  g.getPlayersStatsBatch = async (names) => {
    store.statsCalls++;
    if (MODE !== 'girox') return { success: false, code: MODE === 'manual' ? 'manual_mode' : 'not_supported', error: 'sin stats' };
    return { success: true, players: Object.fromEntries(names.map((n) => [n, { wagered: n === 'lalodj' ? 1200000 : 50000, bonusGranted: n === 'lalodj' ? 50000 : 0 }])) };
  };
  g.creditGift = async (username, amount, opts) => {
    g.calls++; g.lastOpts = opts; const ref = opts.reference; const forced = g.next.shift();
    if (MODE === 'manual') { // PlatformTask: única por reference; nace pendiente (la generó el server)
      let t = store.tasks.find((x) => x.reference === ref); const dup = !!t;
      if (!t) { t = { _id: 'task-' + (store.tasks.length + 1), kind: 'gift', status: 'pending', source: 'server', reference: ref, username, amount, description: opts.description, flow: opts.flow || null, meta: opts.meta || {}, rolloverX: 0 }; store.tasks.push(t); }
      return { success: true, duplicate: dup, pending: t.status === 'pending', manual: true, taskId: t._id, data: { transfer_id: t._id }, creditedAs: 'bonus', via: 'manual', rolloverApplied: 0 };
    }
    if (MODE === 'mijoker') { // libro mayor PlatformOp: una reference = un monto; timeout sin historial = unknown_outcome
      const op = store.ops[ref];
      if (op && op.status === 'done') return { success: true, duplicate: true, creditedAs: 'deposit', via: 'mijoker', rolloverApplied: 0, data: { transfer_id: op.tx } };
      if (op && op.amount !== amount) return { success: false, code: 'amount_mismatch', retryable: false, error: 'otro monto' };
      if (forced === 'unknown') { store.ops[ref] = { status: 'unknown', amount, credited: true }; store.credits.push({ username, amount, ref, opts }); /* salió, pero nadie lo pudo confirmar */ return { success: false, code: 'unknown_outcome', retryable: false, error: 'La plataforma no confirmó la operación' }; }
      if (forced === 'in_progress') return { success: false, code: 'in_progress', retryable: true, error: 'en curso' };
      if (op && op.status === 'unknown' && !op.reconciled) return { success: false, code: 'unknown_outcome', retryable: false, error: 'sigue sin confirmar' };
      const was = op && op.credited; store.ops[ref] = { status: 'done', amount, tx: 'mj-' + ref.slice(-6) }; if (!was) store.credits.push({ username, amount, ref, opts });
      return { success: true, duplicate: !!was, creditedAs: 'deposit', via: 'mijoker', rolloverApplied: 0, data: { transfer_id: store.ops[ref].tx } };
    }
    if (forced === 'fail') return { success: false, error: 'timeout' };
    const dup = store.credits.some((c) => c.ref === ref); if (!dup) store.credits.push({ username, amount, ref, opts });
    return { success: true, duplicate: dup, rolloverApplied: opts.ignoreGlobalRollover ? (opts.rolloverX || 0) : 3, data: { transfer_id: 'tr-' + store.credits.length } };
  };
  if (MODE === 'manual') g.PlatformTask = { findOne: (f) => ({ select: () => ({ lean: async () => store.tasks.find((t) => t.reference === f.reference) || null }) }) };
  return g;
}

function make(MODE) {
  function q(data) { const o = { select: () => o, sort: () => o, limit: () => o, skip: () => o, lean: () => o, catch: () => o, then: (res, rej) => Promise.resolve().then(() => (typeof data === 'function' ? data() : data)).then(res, rej) }; return o; }
  const store = { tasks: [], ops: {}, statsCalls: 0, entries: [], scores: [], tickets: [], counters: {}, config: {}, pushes: [], notes: [], msgs: [], txs: [], credits: [], stories: [], batches: [], bank: [] };
  const flags = { sorteos: false, stories: false }; let cfgReadFails = false; let txFail = 0; const setTxFail = (n) => { txFail = n; };
  const users = [{ id: 'u1', username: 'lalodj', role: 'user', team: 'T1', phone: '', fcmToken: 't', fcmTokenContext: 'standalone', fcmTokens: [] }, { id: 'u2', username: 'juanperez22', role: 'user', phone: '+5491155551234', fcmToken: null, fcmTokens: [] }, { id: 'u3', username: 'nuevito', role: 'user', fcmTokens: [] }];
  const DEPS = [{ _id: 'u1', n: 4, total: 150000, first: new Date('2026-12-10T15:00:00Z'), username: 'lalodj' }, { _id: 'u2', n: 1, total: 20000, first: new Date('2026-12-12T15:00:00Z'), username: 'juanperez22' }];
  const DAYS = [{ _id: { u: 'u1', d: '2026-12-10' }, total: 50000 }, { _id: { u: 'u1', d: '2026-12-11' }, total: 50000 }, { _id: { u: 'u1', d: '2026-12-12' }, total: 50000 }, { _id: { u: 'u2', d: '2026-12-12' }, total: 20000 }];
  const Transaction = { aggregate: async (pipe) => JSON.stringify(pipe).includes('$dateToString') ? DAYS : DEPS,
    findOne: (f) => q(() => f.$or ? (store.txs.find((t) => f.$or.some((o) => (o.id && t.id === o.id) || (o['metadata.sorteoRef'] && t.metadata.sorteoRef === o['metadata.sorteoRef']))) || null) : f['metadata.sorteoRef'] ? (store.txs.find((t) => t.metadata.sorteoRef === f['metadata.sorteoRef']) || null) : (DEPS.some((d) => d._id === f.userId) ? { _id: 1 } : null)),
    create: async (d) => { if (txFail > 0) { txFail--; throw new Error('base caída'); } if (store.txs.some((t) => t.id === d.id)) throw Object.assign(new Error('E11000 id'), { code: 11000 }); store.txs.push(d); return d; }, distinct: async () => ['u1', 'u2', 'u3'] };
  const User = { findOne: (f) => q(() => users.find((u) => u.id === f.id) || null),
    find: (f) => q(() => users.filter((u) => (!f.id || !f.id.$in || f.id.$in.includes(u.id)) && (f.$or ? (u.isBlocked === true || (Array.isArray(u.fraudFlags) && u.fraudFlags.length > 0) || (u.role && u.role !== 'user')) : (u.role === 'user' && !u.isBlocked)))) };
  const cmp = (x, y) => (x instanceof Date || y instanceof Date ? new Date(x).getTime() - new Date(y).getTime() : (x < y ? -1 : x > y ? 1 : 0));
  const match = (s, f) => Object.keys(f).every((k) => { const v = f[k]; if (k === '$or') return v.some((o) => match(s, o)); if (v && typeof v === 'object' && !(v instanceof Date) && !(v instanceof RegExp)) { if ('$gt' in v && !(s[k] != null && cmp(s[k], v.$gt) > 0)) return false; if ('$gte' in v && !(s[k] != null && cmp(s[k], v.$gte) >= 0)) return false; if ('$lt' in v && !(s[k] != null && cmp(s[k], v.$lt) < 0)) return false; if ('$lte' in v && !(s[k] != null && cmp(s[k], v.$lte) <= 0)) return false; if ('$ne' in v && s[k] === v.$ne) return false; if ('$in' in v && !v.$in.includes(s[k])) return false; if ('$nin' in v && v.$nin.includes(s[k])) return false; return true; } if (v instanceof RegExp) return v.test(String(s[k] || '')); return s[k] === v; });
  const SorteoEntry = { find: (f) => q(() => store.entries.filter((e) => match(e, f))), countDocuments: async (f) => store.entries.filter((e) => match(e, f)).length, distinct: async (fld, f) => store.entries.filter((e) => match(e, f)).map((e) => e[fld]),
    findOneAndUpdate: (f, u) => q(() => { let e = store.entries.find((x) => x.userId === f.userId && x.key === f.key); if (!e) { e = Object.assign({}, f, u.$setOnInsert); store.entries.push(e); } Object.assign(e, u.$set); return e; }) };
  const SorteoScore = { find: (f) => q(() => store.scores.filter((s) => match(s, f)).sort((x, y) => y.points - x.points)), findOne: (f) => q(() => store.scores.find((s) => match(s, f)) || null), countDocuments: async (f) => store.scores.filter((s) => match(s, f)).length,
    updateMany: (f) => q(() => { for (const s of store.scores) if (match(s, f)) { s.joined = true; s.eligible = s.deposits >= 1; } return {}; }),
    aggregate: async (pipe) => { const m = pipe[0].$match; const rows = store.scores.filter((s) => match(s, m)); const g = {}; for (const s of rows) { const k = String(!!s.joined); g[k] = g[k] || { _id: !!s.joined, n: 0, days: 0, deps: 0, total: 0, weeks: 0, tickets: 0 }; const o = g[k]; o.n++; o.days += s.depositDays || 0; o.deps += s.deposits || 0; o.total += s.depositTotal || 0; o.weeks += s.activeWeeks || 0; o.tickets += s.tickets || 0; } return Object.values(g).map((o) => Object.assign(o, { days: o.days / o.n, deps: o.deps / o.n, total: o.total / o.n, weeks: o.weeks / o.n, tickets: o.tickets / o.n })); },
    bulkWrite: async (ops) => { for (const op of ops) { const u = op.updateOne; let s = store.scores.find((x) => match(x, u.filter)); if (!s) { s = Object.assign({}, u.filter); store.scores.push(s); } Object.assign(s, u.update.$set); } } };
  const SorteoTicket = { countDocuments: async (f) => store.tickets.filter((t) => match(t, f)).length, find: (f) => q(() => store.tickets.filter((t) => match(t, f)).sort((x, y) => x.n - y.n)), findOne: (f) => q(() => store.tickets.find((t) => match(t, f)) || null),
    insertMany: async (docs) => { for (const d of docs) { if (store.tickets.some((t) => t.key === d.key && t.periodKey === d.periodKey && (t.n === d.n || (t.userId === d.userId && t.seq === d.seq)))) throw Object.assign(new Error('E11000 dup ticket'), { code: 11000 }); store.tickets.push(Object.assign({}, d)); } },
    aggregate: async (pipe) => { const m = pipe[0].$match; const byUser = typeof pipe[1].$group._id === 'object'; const g = {}; for (const t of store.tickets.filter((t) => match(t, m))) { const k = byUser ? t.userId + '|' + t.reason : t.reason; g[k] = (g[k] || 0) + 1; } return Object.keys(g).map((k) => (byUser ? { _id: { u: k.split('|')[0], r: k.split('|')[1] }, n: g[k] } : { _id: k, n: g[k] })); } };
  const SorteoCounter = { findOneAndUpdate: (f, u) => q(() => { const k = f.key + ':' + f.periodKey; store.counters[k] = (store.counters[k] || 0) + u.$inc.next; return { key: f.key, periodKey: f.periodKey, next: store.counters[k] }; }) };
  const BankMovement = { distinct: async (fld, f) => [...new Set(store.bank.filter((m) => f.matchedUserId.$in.includes(m.matchedUserId)).map((m) => m.fromKey))],
    aggregate: async (pipe) => { const keys = pipe[0].$match.fromKey.$in; const g = {}; for (const m of store.bank) if (keys.includes(m.fromKey)) { g[m.fromKey] = g[m.fromKey] || new Set(); g[m.fromKey].add(m.matchedUserId); } return Object.keys(g).map((k) => ({ _id: k, users: [...g[k]] })); } };
  const girox = makePlatform(MODE, store);
  // Config: documentos { key → value } con updates por campo (`value.a.b`), condiciones ($exists / null / igualdad, también dentro de arrays) como Mongo.
  const vals = (o, path) => path.split('.').reduce((acc, p) => acc.flatMap((v) => (v == null ? [undefined] : Array.isArray(v) ? v.map((x) => (x == null ? undefined : x[p])) : [v[p]])), [o]);
  const setPath = (o, path, val) => { const ps = path.split('.'); let cur = o; for (let i = 0; i < ps.length - 1; i++) { if (cur[ps[i]] == null || typeof cur[ps[i]] !== 'object') cur[ps[i]] = {}; cur = cur[ps[i]]; } cur[ps[ps.length - 1]] = val; };
  const unsetPath = (o, path) => { const ps = path.split('.'); const last = ps.pop(); const p = ps.reduce((v, x) => (v == null ? undefined : v[x]), o); if (p) delete p[last]; };
  const condOk = (doc, filter) => Object.keys(filter).filter((k) => k !== 'key').every((k) => { const vs = vals({ value: doc }, k).filter((v) => v !== undefined); const c = filter[k]; if (c && typeof c === 'object' && '$exists' in c) return c.$exists ? vs.length > 0 : vs.length === 0; if (c && typeof c === 'object' && '$ne' in c) return c.$ne === null ? vs.length > 0 && vs.every((v) => v !== null) : !vs.includes(c.$ne); if (c === null) return vs.length === 0 || vs.every((v) => v === null); return vs.includes(c); });
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const Config = {
    set: async (k, v) => { store.config[k] = clone(v); },
    create: async (d) => { if (d.key in store.config) throw Object.assign(new Error('dup'), { code: 11000 }); store.config[d.key] = clone(d.value); return d; },
    findOne: (f) => q(() => { if (cfgReadFails) throw new Error('db caída'); return f.key in store.config ? { key: f.key, value: clone(store.config[f.key]) } : null; }),
    findOneAndUpdate: (f, u) => q(() => { if (!(f.key in store.config)) return null; const cur = store.config[f.key] || {}; const doneOk = (f.$or || []).some((o) => 'value.done' in o) && cur.done === true; if (!(cur.until == null || cur.until < Date.now() || doneOk)) return null; store.config[f.key] = clone(u.$set.value); return { key: f.key }; }),
    deleteOne: async (f) => { const d = store.config[f.key]; if (d && (!f['value.owner'] || d.owner === f['value.owner'])) delete store.config[f.key]; return {}; },
    updateOne: async (f, u) => { const doc = store.config[f.key]; if (!doc) return { matchedCount: 0 }; if (f['value.owner'] && doc.owner !== f['value.owner']) return { matchedCount: 0 }; for (const [k, v] of Object.entries(u.$set || {})) setPath(store.config, f.key + '.' + k.slice(6), v); return { matchedCount: 1 }; },
    collection: { updateOne: async (filter, update, opts) => {
      const exists = filter.key in store.config; const doc = store.config[filter.key];
      if (exists && !condOk(doc, filter)) { if (opts && opts.upsert) throw Object.assign(new Error('E11000'), { code: 11000 }); return { matchedCount: 0, upsertedCount: 0 }; }
      if (!exists && !(opts && opts.upsert)) return { matchedCount: 0, upsertedCount: 0 };
      if (!exists) store.config[filter.key] = update.$setOnInsert && update.$setOnInsert.value ? clone(update.$setOnInsert.value) : {};
      for (const [k, v] of Object.entries(update.$set || {})) if (k.startsWith('value.')) setPath(store.config[filter.key], k.slice(6), clone(v));
      for (const k of Object.keys(update.$unset || {})) if (k.startsWith('value.')) unsetPath(store.config[filter.key], k.slice(6));
      return { matchedCount: exists ? 1 : 0, upsertedCount: exists ? 0 : 1 };
    } } };
  const routes = {}; const reg = (m) => (p, ...h) => { routes[m + ' ' + p] = h.filter((x) => typeof x === 'function'); };
  const app = { get: reg('GET'), post: reg('POST'), put: reg('PUT') };
  const ctx = { require: (p) => { if (p.endsWith('SorteoEntry')) return SorteoEntry; if (p.endsWith('SorteoScore')) return SorteoScore; if (p.endsWith('SorteoTicket')) return SorteoTicket; if (p.endsWith('SorteoCounter')) return SorteoCounter; if (p.endsWith('SorteoImage')) return { findOne: () => q(null), create: async () => ({}), deleteOne: () => q(null) }; if (p.endsWith('/sorteos')) return R; return require(p); },
    app, authMiddleware: (req, res, next) => next(), adminMiddleware: (req, res, next) => next(), getConfig: async (k, d) => (k in store.config ? clone(store.config[k]) : d), Config,
    featureFlags: { isOn: async (n) => flags[n] === true },
    PLATFORM_NO_STATS: MODE !== 'girox', PLATFORM_NO_ROLLOVER: MODE !== 'girox', PLATFORM_MANUAL: MODE === 'manual', _platDesc: (d, l) => (MODE === 'girox' ? d : l),
    Message: { create: async (d) => { store.msgs.push({ to: (users.find((u) => u.id === d.receiverId) || {}).username, content: d.content, o: { metadata: d.metadata } }); return { id: 'm', timestamp: new Date() }; } },
    io: { to: () => ({ emit() {} }) }, notifyAdmins() {}, sendPushIfOffline: async (u, title, body, data) => { store.sysPushes = (store.sysPushes || []).concat([{ to: u.username, title, data }]); return { sent: 1 }; },
    renderSystemCommand: async (name, fb, vars) => String(fb).replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? String(vars[k]) : m)),
    _rolloverNoteText: (x) => (MODE === 'girox' && Number(x) > 0 ? '\n\n🎯 Este bono tiene ROLLOVER x' + x + '.' : ''),
    _giftMeta: (r) => (MODE === 'girox' && r && r.mergedOld ? { metadata: { creditedAs: 'bonus', mergedBonus: r.mergedOld } } : {}),
    Story: { exists: async () => false, create: async (d) => { store.stories.push(d); return d; } },
    BankMovement, BANK_IDENTITY_STATES: ['auto_charged'],
    getNotifCenterConfig: async () => ({ monthlyCap: 8 }),
    _createNotifBatchFromBody: async (body, by) => { store.batches.push({ body, by }); return { http: 200, body: { success: true, totals: { ok: body.usernames.length, app: 0, browser: 0, none: 0 } } }; },
    logger: { info() {}, warn(m) { store.warn = m; }, error(m) { store.err = m; } },
    Transaction, User, girox, uuidv4: () => 'id-' + Math.random().toString(16).slice(2), crypto: require('crypto'), setTimeout: () => 0, setInterval: () => 0, console, Date, Math, Object, Array, JSON, Number, String, Boolean, Promise, Map, Set, RegExp, BigInt, Error, Buffer, isNaN, parseInt, parseFloat, process: { env: MODE === 'mijoker' ? { BRAND_NAME: 'MIJOKER' } : {} },
    sendNotificationToUsernames: async (U, names, title, body, data) => { store.pushes.push({ names, title, body, data }); return { success: true, successCount: names.length }; }, _emitAdminOnlyChatNote: async (id, u, t) => { store.notes.push(t); } };
  vm.createContext(ctx); vm.runInContext(block, ctx);
  const call = async (key, req) => {
    const hs = routes[key]; if (!hs) throw new Error('ruta ' + key); let out = null, status = 200; const res = { json: (j) => { out = j; return res; }, status: (s) => { status = s; return res; }, set: () => res, setHeader() {}, end() {} };
    const rq = Object.assign({ params: {}, body: {}, query: {}, user: { userId: 'u1', username: 'lalodj', role: 'admin' } }, req || {});
    for (const h of hs) { let nxt = false; await h(rq, res, () => { nxt = true; }); if (!nxt) break; }
    return { status, out };
  };
  return { ctx, store, flags, users, call, girox, setTxFail };
}

async function run(MODE) {
  const { ctx, store, flags, users, call, girox, setTxFail } = make(MODE);
  const NW = MODE !== 'girox'; const tag = '[' + MODE + ']';
  const RealDate = Date; let fixed = new RealDate('2026-12-15T15:00:00Z'); // martes 12:00 ART, día del 1er quincenal del Gran Sorteo
  ctx.Date = class extends RealDate { constructor(...x) { super(...(x.length ? x : [fixed])); } static now() { return fixed.getTime(); } };
  const at = (iso) => { fixed = new RealDate(iso); };
  // --- interruptor APAGADO de fábrica: nada corre y nada paga, en cualquier modo
  let r = await call('GET /api/sorteos'); assert.ok(r.out.off === true && r.out.enabled === false, tag + ' GET off');
  r = await call('POST /api/admin/sorteos/:key/pay', { params: { key: 'gran' }, body: {} }); assert.ok(r.status === 404 && r.out.code === 'FEATURE_OFF', tag + ' pay off');
  assert.strictEqual((await ctx._sorteoTick()).off, true); assert.ok(!girox.calls && !store.statsCalls && !store.tickets.length);
  flags.sorteos = true;
  r = await call('GET /api/sorteos'); assert.ok(r.out.enabled === false && !r.out.off, tag + ' 2° interruptor apagado de fábrica');
  // --- config: el rollover de los premios sólo existe donde la plataforma lo tiene
  r = await call('PUT /api/admin/sorteos', { body: { config: { enabled: true, payout: { rolloverX: 3 } } } });
  assert.ok(r.out.success && r.out.config.payout.rolloverX === (NW ? 0 : 3), tag + ' rollover de premios: ' + r.out.config.payout.rolloverX);
  await ctx._sorteoKickWait();
  users[0].phone = '+54 9 11 5555-0000'; users[0].phoneVerified = true;
  // el Gran Sorteo nace en PRÓXIMAMENTE (sin inscripción ni tickets): se abre y recién ahí se anota (antes de la pasada que publica la huella del quincenal)
  r = await call('POST /api/sorteos/:key/join', { params: { key: 'gran' } }); assert.strictEqual(r.status, 400, tag + ' PRÓXIMAMENTE: sin inscripción');
  r = await call('PUT /api/admin/sorteos', { body: { config: { gran: { comingSoon: false } } } }); assert.ok(r.out.success && !r.out.config.gran.comingSoon);
  for (const key of ['mensual', 'gran']) { r = await call('POST /api/sorteos/:key/join', { params: { key } }); assert.ok(r.out.success, tag + ' join ' + key + ': ' + JSON.stringify(r.out)); }
  // --- MOTOR
  r = await call('POST /api/admin/sorteos/recalc'); assert.ok(r.out.success, JSON.stringify(r.out)); const diag = store.config.sorteodiag; assert.ok(diag && !diag.lastError, tag + ' tick: ' + JSON.stringify(diag));
  const sc = (u, k) => store.scores.find((s) => s.userId === u && s.key === k); const tks = (u, k) => store.tickets.filter((t) => t.userId === u && t.key === k);
  const lalo = sc('u1', 'mensual'), juan = sc('u2', 'mensual'), laloG = sc('u1', 'gran');
  if (NW) {
    assert.strictEqual(store.statsCalls, 0, tag + ' el motor NO le pide lo apostado a una plataforma que no lo informa');
    // lalodj: 3 días con carga (10, 11 y 12/12, misma semana) ⇒ 3×10 + 50 de la semana = 80 pts; juan: 1 día ⇒ 10 pts. Nada "de juego".
    assert.ok(lalo.points === 80 && lalo.basePts === 0 && lalo.dayPts === 30 && lalo.weekPts === 50 && lalo.wagered === 0 && lalo.wageredCounted === 0, tag + ' ' + JSON.stringify(lalo));
    assert.ok(juan.points === 10 && juan.basePts === 0 && juan.wagered === 0, tag + ' ' + JSON.stringify(juan));
    assert.ok(Object.keys(lalo.cum || {}).length === 0, tag + ' sin acumulados de apuesta guardados');
    // tickets: 1 por día con carga (3) · ninguno "de juego" · Gran Sorteo: + hito de la 1ª carga del período
    assert.ok(lalo.ticketsPlay === 0 && lalo.ticketsDays === 3 && lalo.tickets === 3 && tks('u1', 'mensual').length === 3 && !store.tickets.some((t) => t.reason === 'juego'), tag + ' tickets ' + JSON.stringify(lalo));
    assert.ok(laloG.ticketsPlay === 0 && laloG.ticketsDays === 3 && laloG.ticketsMilestones === 1 && tks('u1', 'gran').length === 4, tag + ' gran ' + JSON.stringify(laloG));
    assert.ok(tks('u2', 'mensual').length === 1);
  } else {
    assert.ok(store.statsCalls > 0 && lalo.basePts > 0 && lalo.wagered === 1200000 && lalo.ticketsPlay > 0 && store.tickets.some((t) => t.reason === 'juego'), tag + ' ' + JSON.stringify(lalo));
    assert.ok(lalo.points === lalo.basePts + 30 + 50, tag + ' puntos = juego + días + semana');
  }
  const before = store.tickets.length; await call('POST /api/admin/sorteos/recalc'); assert.strictEqual(store.tickets.length, before, tag + ' recalcular no duplica tickets');
  // --- TEXTOS: lo que ve el cliente y lo que manda Soporte dicen lo que cuenta de verdad en este modo
  r = await call('GET /api/sorteos'); const pub = r.out; const sm = pub.sorteos.find((s) => s.key === 'mensual'); const terms = sm.terms.map((t) => t.t + ': ' + t.d).join('\n');
  assert.ok(pub.env.noWager === NW && pub.env.manualPay === (MODE === 'manual') && pub.env.noRollover === NW && sm.rules.noWager === NW, tag + ' env');
  { const bad = terms.match(/undefined|NaN|BUFFALO|PICA ROJA|1girox/); assert.ok(!bad, tag + ' Bases limpias: ' + (bad && terms.slice(Math.max(0, bad.index - 80), bad.index + 40))); }
  if (NW) {
    assert.ok(!/apost|jug[aá]s|juego del día|rollover/i.test(terms + sm.rules.text.pts + sm.rules.text.tickets), tag + ' sin stats: ni "apostado" ni "rollover" en Bases y reglas:\n' + terms);
    assert.ok(/día con una carga/.test(sm.rules.text.pts) && /ticket por cada día con una carga/.test(sm.rules.text.tickets), tag + ' reglas por cargas');
    assert.ok(MODE === 'manual' ? /los carga un agente en tu usuario de GANAMOS/.test(terms) && !/se acreditan en tu saldo/.test(terms) : /se acreditan en tu saldo \(se pueden retirar\)/.test(terms) && !/agente/.test(terms), tag + ' cómo se cobra:\n' + terms);
    assert.ok(new RegExp(MODE === 'manual' ? 'GANAMOS puede anular' : 'MIJOKER puede anular').test(terms), tag + ' marca de la app en las Bases');
  } else {
    assert.ok(/apostados con plata real/.test(sm.rules.text.pts) && /ROLLOVER x3/.test(terms) && /Los bonos no suman/.test(terms), tag + ' con stats: lo de siempre');
  }
  r = await call('POST /api/admin/sorteos/explain', { body: { userId: 'u2' } }); assert.ok(r.out.success); const ex = store.msgs[store.msgs.length - 1];
  assert.ok(ex.o.metadata.action === 'sorteos' && !/\{\w+\}|undefined|NaN/.test(ex.content), tag + ' explicación');
  assert.ok(NW ? !/apost|bonos no suman|rollover/i.test(ex.content) : /apostados/.test(ex.content) && /Los bonos no suman/.test(ex.content), tag + ' explicación según el modo:\n' + ex.content);
  if (MODE === 'manual') assert.ok(/te lo carga un agente/.test(ex.content), tag + ' explicación: el EXTRA lo carga un agente');
  r = await call('GET /api/admin/sorteos'); assert.ok(r.out.env.noWager === NW && r.out.platformMode === MODE && r.out.canEdit === true, tag + ' panel: env');
  // --- QUINCENAL: huella sola (hoy) → semilla desde las 20 h y ≥12 h después
  const dk = 'gran:2026-12-01_2027-01-31:mid:2026-12-15'; assert.ok(store.config.sorteodraws[dk] && store.config.sorteodraws[dk].seedHash, tag + ' huella del quincenal');
  at('2026-12-16T03:30:00Z'); delete store.config.srtlock_tick; await call('POST /api/admin/sorteos/recalc');
  const mid = store.config.sorteodraws[dk]; assert.ok(mid.revealedAt && mid.winner && mid.winner.userId === 'u1' && mid.amount === 200000, tag + ' quincenal revelado: ' + JSON.stringify(mid.winner));
  const payReq = { params: { key: 'gran' }, body: { kind: 'mid', periodKey: '2026-12-01_2027-01-31', date: '2026-12-15', userId: 'u1' } };
  const ref = R.prizeRef('gran', '2026-12-01_2027-01-31', 'mid', '2026-12-15', 'u1'); assert.ok(/^vip-srt-gran-2026-12-01_2027-01-31-m2026-12-15-u1$/.test(ref));
  const acta = () => store.config.sorteodraws[dk]; const msgs0 = store.msgs.length;
  r = await call('POST /api/admin/sorteos/:key/pay', Object.assign({}, payReq, { user: { userId: 'd', username: 'dep', role: 'depositor' } })); assert.strictEqual(r.status, 403, tag + ' pagar: sólo admin general');
  // --- PAGO, lo propio de cada modo ANTES de acreditar
  if (MODE === 'mijoker') {
    store.ops[ref] = { status: 'failed', amount: 123 }; r = await call('POST /api/admin/sorteos/:key/pay', payReq); // una reference = un monto
    assert.ok(r.status === 409 && r.out.code === 'AMOUNT_MISMATCH' && !acta().paid && !acta().credited && !store.credits.length, tag + ' amount_mismatch ⇒ 409 sin acreditar: ' + JSON.stringify(r.out)); store.ops = {};
    girox.next.push('in_progress'); r = await call('POST /api/admin/sorteos/:key/pay', payReq); assert.ok(r.status === 409 && !acta().paid && !acta().credited, tag + ' in_progress ⇒ 409');
    girox.next.push('unknown'); const notes0 = store.notes.length; r = await call('POST /api/admin/sorteos/:key/pay', payReq);
    assert.ok(r.status === 409 && r.out.code === 'UNKNOWN_OUTCOME' && !/Reintentá: usa la MISMA/.test(r.out.error), tag + ' unknown_outcome ⇒ FRENA sin "reintentá": ' + JSON.stringify(r.out));
    assert.ok(!acta().paid && !acta().credited && acta().payErr.u1.unknown === true && !store.txs.length && store.msgs.length === msgs0, tag + ' sin confirmar: ni acreditado, ni pagado, ni Transaction, ni aviso al cliente');
    assert.ok(store.notes.length === notes0 + 1 && /SIN CONFIRMAR/.test(store.notes[store.notes.length - 1]), tag + ' nota de alerta al staff');
    const c0 = girox.calls; r = await call('POST /api/admin/sorteos/:key/pay', payReq); assert.ok(r.status === 409 && r.out.code === 'UNKNOWN_OUTCOME' && girox.calls === c0 + 1 && store.credits.length === 1, tag + ' sin conciliar sigue frenado (la plataforma no manda nada de nuevo)');
    store.ops[ref].reconciled = true; // el admin la concilió en "Operaciones plataforma": figura en el historial ⇒ hecha
  }
  if (MODE === 'girox') { girox.next.push('fail'); r = await call('POST /api/admin/sorteos/:key/pay', payReq); assert.ok(r.status === 502 && /MISMA referencia/.test(r.out.error) && !acta().paid && acta().payErr.u1, tag + ' falla común ⇒ 502 reintentá'); }
  // --- PAGO EN PASOS (los tres modos): acreditado → Transaction con id fijo → pagado. La Transaction falla una vez.
  setTxFail(1); const c1 = girox.calls; r = await call('POST /api/admin/sorteos/:key/pay', payReq);
  assert.ok(r.status === 502 && girox.calls === c1 + 1 && acta().credited && acta().credited.u1 && !acta().paid && !store.txs.length && store.msgs.length === msgs0, tag + ' Transaction caída ⇒ 502, "acreditado" anotado, sin "pagado" ni aviso: ' + JSON.stringify(r.out));
  const o = girox.lastOpts; assert.ok(o.reference === ref && o.ignoreGlobalRollover === true && o.flow === 'sorteo' && o.meta.sorteoDk === dk && o.meta.sorteoUserId === 'u1', tag + ' opts: ' + JSON.stringify(o));
  assert.ok(o.rolloverX === (NW ? 0 : 3) && (NW ? /^Premio del sorteo quincenal/.test(o.description) : /^REGALO — Premio del sorteo quincenal/.test(o.description)), tag + ' rollover y descripción por modo: ' + JSON.stringify(o));
  r = await call('POST /api/admin/sorteos/:key/pay', payReq);
  assert.ok(r.status === 200 && r.out.success && r.out.paid && r.out.paid.ref === ref && r.out.paid.amount === 200000 && girox.calls === c1 + 1, tag + ' reintento: marca pagado SIN volver a llamar a la plataforma: ' + JSON.stringify(r.out));
  assert.ok(store.txs.length === 1 && store.txs[0].id === 'srt-' + ref && store.txs[0].type === 'bonus' && store.txs[0].amount === 200000 && store.txs[0].metadata.source === 'sorteo_prize', tag + ' Transaction con id fijo');
  assert.ok(store.msgs.length === msgs0 + 1, tag + ' un solo aviso al cliente'); const m = store.msgs[store.msgs.length - 1].content;
  r = await call('POST /api/admin/sorteos/:key/pay', payReq); assert.ok(r.out.alreadyPaid === true && girox.calls === c1 + 1 && store.txs.length === 1 && store.msgs.length === msgs0 + 1, tag + ' doble click: ya pagado, nada se repite');
  // --- PAGO, lo propio de cada modo DESPUÉS
  if (MODE === 'girox') {
    assert.ok(store.credits.length === 1 && r.out.paid.rolloverApplied === 3 && !r.out.paid.manual && /Te acreditamos \$200\.000/.test(m) && /ROLLOVER x3/.test(m), tag + ' aviso con el rollover real: ' + m);
  }
  if (MODE === 'mijoker') {
    assert.ok(store.credits.length === 1 && store.credits[0].amount === 200000 && r.out.paid.rolloverApplied === 0 && !r.out.paid.manual, tag + ' UNA acreditación');
    assert.ok(/Te acreditamos \$200\.000/.test(m) && /Ya está en tu saldo/.test(m) && !/rollover|agente|\{/i.test(m), tag + ' aviso: ' + m);
    assert.ok(!store.txs[0].metadata.platformTaskStatus && !store.tasks.length);
  }
  if (MODE === 'manual') {
    assert.ok(store.tasks.length === 1 && !store.credits.length, tag + ' UNA tarea'); const t = store.tasks[0];
    assert.ok(t.kind === 'gift' && t.status === 'pending' && t.reference === ref && t.flow === 'sorteo' && t.amount === 200000 && /^Premio del sorteo quincenal/.test(t.description), tag + ' tarea: ' + JSON.stringify(t));
    assert.ok(r.out.paid.manual === true && r.out.paid.taskId === t._id && acta().credited.u1.pending === true, tag + ' "pagado" = tarea creada');
    assert.ok(store.txs[0].transactionId === t._id && store.txs[0].metadata.platformTaskStatus === 'pending' && store.txs[0].metadata.platformTaskId === t._id, tag + ' Transaction enlazada a la tarea (el listener la actualiza por transactionId)');
    assert.ok(/Ganaste \$200\.000/.test(m) && /un agente te lo carga en tu usuario de GANAMOS/.test(m) && !/acreditamos|Ya está en tu saldo|rollover|\{/i.test(m), tag + ' aviso honesto (todavía no está cargado): ' + m);
    // el agente la marca HECHA ⇒ queda en el acta (el panel lo muestra)
    t.status = 'done'; t.doneBy = 'agente1'; assert.strictEqual(await ctx._sorteoOnTaskSettled('done', t), true); assert.ok(acta().task.u1.status === 'done' && acta().task.u1.by === 'agente1', tag + ' acta: cargado por el agente');
    assert.strictEqual(await ctx._sorteoOnTaskSettled('done', { reference: 'vip-srt-x', meta: {} }), false, tag + ' tarea sin llave del acta: no toca nada');
    // marca perdida + tarea RECHAZADA por el agente ⇒ NO se marca pagado (la reference es única: se resuelve a mano)
    delete acta().paid; delete acta().credited; store.txs.length = 0; t.status = 'rejected'; t.note = 'no existe en GANAMOS';
    r = await call('POST /api/admin/sorteos/:key/pay', payReq); assert.ok(r.status === 409 && r.out.code === 'TASK_REJECTED' && !acta().paid && !store.txs.length && store.tasks.length === 1, tag + ' tarea rechazada ⇒ 409: ' + JSON.stringify(r.out));
  }
  flags.sorteos = false; r = await call('POST /api/admin/sorteos/:key/pay', payReq); assert.strictEqual(r.status, 404, tag + ' apagar de nuevo');
  console.log('✔ ' + MODE.padEnd(7) + ' · motor: ' + (NW ? 'puntos y tickets SÓLO por cargas (0 consultas de lo apostado)' : 'puntos y tickets con lo apostado') + ' · textos según el modo · pago: ' + (MODE === 'manual' ? 'tarea para el agente (1 tarea, acta hecho/rechazada)' : MODE === 'mijoker' ? 'INCOME con reference (unknown_outcome frena; 1 acreditación)' : 'bono con rollover propio (1 acreditación)') + ' · pasos + doble click');
}
(async () => { for (const mode of ['manual', 'mijoker', 'girox']) await run(mode); console.log('MODES OK'); })().catch((e) => { console.error('❌', e.stack || e.message); process.exit(1); });
