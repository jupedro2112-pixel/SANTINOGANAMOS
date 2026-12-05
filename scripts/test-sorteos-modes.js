// #264 / #264b SORTEOS en los TRES MODOS de plataforma (`PLATFORM_MODE`): corre el bloque REAL de server.js (entre '// ===== #271 SORTEOS'
// y '// ===== fin #271 SORTEOS =====') una vez por modo. La PLATAFORMA de los modos propios de este repo es la de verdad:
//   · manual  → `ganamosPlatformService` REAL sobre un PlatformTask en memoria (como test-ganamos-adapter.js) + el LISTENER de tareas REAL
//               de server.js (el `if (PLATFORM_MANUAL) { … girox.setTaskListener(…) }`).
//   · mijoker → `mijokerService` REAL sobre un PlatformOp en memoria y una Operator API falsa (como test-mijoker-adapter.js) + el listener
//               REAL del libro mayor (`girox.setOpListener`).
//   · girox   → plataforma simulada con stats y rollover (como BUFFALOGIROX; su cliente real lo cubre test-sorteos-server.js con mocks).
// Cubre por modo: MOTOR (puntos y tickets; sin stats SÓLO por cargas y, #264b, sólo las de `dayDepositMin` o más cuentan para hitos /
// SORTEO EXTRA / elegibilidad), RANKING (#264b: "tu puesto", vecinos y `rankTop` con el MISMO orden y sus desempates), `depositsNeedBank`,
// TEXTOS y PAGO (reference fija, pasos, doble click; manual: task_write_failed, excepción del adaptador, rechazo, REABRIR; mijoker:
// amount_mismatch, in_progress, unknown_outcome sin nota duplicada y la re-conciliación contra el historial).
const fs = require('fs'); const vm = require('vm'); const assert = require('assert'); const path = require('path'); const Module = require('module');
const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
const a = src.indexOf('// ===== #271 SORTEOS'); const b = src.indexOf('// ===== fin #271 SORTEOS =====');
if (a < 0 || b < 0) throw new Error('bloque no encontrado'); const block = src.slice(a, b);
// Los dos listeners REALES de server.js (están fuera del bloque de sorteos): se corren en el mismo contexto que el bloque.
const sliceIf = (head, inner) => { const i = src.indexOf(head); if (i < 0) throw new Error('no encontré: ' + head); const j = src.indexOf('\n}\n', src.indexOf(inner, i)); if (j < 0) throw new Error('sin cierre: ' + head); return src.slice(i, j + 3); };
const TASK_LISTENER_SRC = sliceIf('if (PLATFORM_MANUAL) {\n  girox.setUserIdResolver(', 'girox.setTaskListener(');
const OP_LISTENER_SRC = sliceIf("if (typeof girox.setOpListener === 'function') {", 'girox.setOpListener(');

// ---------- modelos en memoria de los adaptadores ----------
const TASKS = []; const OPS = []; let seq = 0; const fail = { taskCreate: 0 };
const cl = (d) => (d ? JSON.parse(JSON.stringify(d), (k, v) => (typeof v === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v) ? new Date(v) : v)) : null);
const setDot = (o, k, v) => { const ps = k.split('.'); let c = o; for (let i = 0; i < ps.length - 1; i++) { if (c[ps[i]] == null || typeof c[ps[i]] !== 'object') c[ps[i]] = {}; c = c[ps[i]]; } c[ps[ps.length - 1]] = v; };
const mm = (doc, q) => Object.entries(q || {}).every(([k, v]) => { const dv = doc[k]; if (v && typeof v === 'object' && !(v instanceof Date)) { if ('$in' in v) return v.$in.includes(dv); if ('$ne' in v) return dv !== v.$ne; if ('$gte' in v) return dv != null && new Date(dv).getTime() >= new Date(v.$gte).getTime(); } return dv === v; });
const chain = (get) => { const c = { select: () => c, sort: () => c, limit: () => c, lean: async () => get(), then: (res, rej) => Promise.resolve().then(get).then(res, rej), catch: (f) => Promise.resolve().then(get).catch(f) }; return c; };
const fakeModel = (store, prefix) => ({
  async create(doc) {
    if (prefix === 'task' && fail.taskCreate > 0) { fail.taskCreate--; throw new Error('base caída al crear la tarea'); }
    if (store.some((t) => t.reference === doc.reference)) { const e = new Error('E11000 dup'); e.code = 11000; throw e; }
    const t = Object.assign({ _id: prefix + (++seq), createdAt: new Date(), updatedAt: new Date() }, doc); store.push(t); return Object.assign({}, t, { toObject: () => cl(t) });
  },
  findOne: (q) => chain(() => cl(store.find((t) => mm(t, q)))), findById: (id) => chain(() => cl(store.find((t) => t._id === id))),
  find: (q) => chain(() => store.filter((t) => mm(t, q)).map(cl)),
  findOneAndUpdate: (q, u) => chain(() => { const t = store.find((x) => mm(x, q)); if (t) { for (const [k, v] of Object.entries(u.$set || {})) setDot(t, k, v); for (const [k, n] of Object.entries(u.$inc || {})) t[k] = (t[k] || 0) + n; t.updatedAt = new Date(); } return cl(t); }),
  async updateOne(q, u) { const t = store.find((x) => mm(x, q)); if (t) for (const [k, v] of Object.entries(u.$set || {})) setDot(t, k, v); return { modifiedCount: t ? 1 : 0 }; },
  async countDocuments(q) { return store.filter((t) => mm(t, q)).length; }
});
const FakeTask = fakeModel(TASKS, 'task'); const FakeOp = fakeModel(OPS, 'op');
// ---------- Operator API falsa de mijoker (lo mínimo: usuario, transferencia, historial) ----------
const api = { users: new Map(), history: [], calls: [], seq: 100, failNext: null, historyDown: false };
const apiUser = (name) => { const k = String(name).toLowerCase(); if (!api.users.has(k)) api.users.set(k, { id: ++api.seq, username: String(name), status: 'ACTIVE', balance: 0, createdAt: new Date().toISOString() }); return api.users.get(k); };
const apiItem = (u, operation, amount) => { const before = u.balance; u.balance = Math.round((before + (operation === 'INCOME' ? amount : -amount)) * 100) / 100; const it = { transactionId: 'tx' + (++api.seq), operation, amount: String(amount), balanceBefore: String(before), balanceAfter: String(u.balance), createdAt: new Date().toISOString(), fromUsername: 'agente', fromUserRole: 'AGENT', toUsername: u.username, toUserRole: 'PLAYER', userFromId: 1, userToId: u.id, subprovider: null }; api.history.push(it); return it; };
const httpErr = (status, message) => { const e = new Error('HTTP ' + status); e.response = { status, data: { message }, headers: {} }; return e; };
const timeoutErr = () => { const e = new Error('timeout of 20000ms exceeded'); e.code = 'ECONNABORTED'; return e; };
async function fakeAxios(cfg) {
  const url = cfg.url.replace('https://api.test/api/operator/v1', ''); const m = String(cfg.method).toLowerCase(); api.calls.push(m + ' ' + url);
  if (m === 'get' && url === '/users') { const u = apiUser(cfg.params.username); return { status: 200, data: { id: u.id, username: u.username, status: u.status, email: null, createdAt: u.createdAt } }; }
  if (m === 'get' && url === '/users/balance') { const u = apiUser(cfg.params.username); return { status: 200, data: { balance: String(u.balance), currency: 'ARS' } }; }
  if (m === 'post' && url === '/account-transfers') {
    const bd = cfg.data; const u = apiUser(bd.targetUserName); const f = api.failNext; api.failNext = null;
    if (f && f.kind === '400') throw httpErr(400, 'Invalid input');
    if (f && f.kind === 'timeout') { if (f.apply) apiItem(u, bd.operation, bd.amount); throw timeoutErr(); }
    const it = apiItem(u, bd.operation, bd.amount); return { status: 200, data: { newBalance: it.balanceAfter } };
  }
  const h = url.match(/^\/users\/(\d+)\/balance-history$/);
  if (m === 'get' && h) {
    if (api.historyDown) throw timeoutErr();
    const id = Number(h[1]); const pr = cfg.params; const from = new Date(pr.dateFrom).getTime(), to = new Date(pr.dateTo).getTime();
    let items = api.history.filter((it) => it.userToId === id && new Date(it.createdAt).getTime() >= from && new Date(it.createdAt).getTime() <= to);
    if (pr.operations) items = items.filter((it) => it.operation === pr.operations);
    return { status: 200, data: { items: items.slice().reverse().slice(pr.offset, pr.offset + pr.limit) } };
  }
  throw httpErr(404, 'no route ' + m + ' ' + url);
}
const origLoad = Module._load;
const stubs = { axios: fakeAxios, uuid: { v4: () => 'uuid-' + (++seq) }, mongoose: { Schema: class { constructor() {} index() {} static get Types() { return { Mixed: {} }; } }, models: {}, model: () => FakeTask } };
Module._load = function (request, parent, isMain) {
  if (stubs[request]) return stubs[request];
  if (request.endsWith('utils/logger')) return { info() {}, warn() {}, error() {} };
  if (request.endsWith('/models/PlatformTask')) return FakeTask;
  if (request.endsWith('/models/PlatformOp')) return FakeOp;
  return origLoad.call(this, request, parent, isMain);
};
process.env.MIJOKER_API_URL = 'https://api.test/'; process.env.MIJOKER_API_TOKEN = 'tok'; process.env.MIJOKER_AGENT_NAME = 'agente'; process.env.MIJOKER_IN_FLIGHT_MS = '60000';
const realErr = console.error; console.warn = () => {}; console.error = () => {}; // los adaptadores reales loguean sus fallas (acá son a propósito)
const R = require('../src/services/sorteos');
const manualSvc = require('../src/services/ganamosPlatformService');
const mijokerSvc = require('../src/services/mijokerService');
const incomes = () => api.history.filter((it) => it.operation === 'INCOME');
const transfers = () => api.calls.filter((c) => c.startsWith('post /account-transfers')).length;

// La plataforma de cada modo. manual / mijoker: el servicio REAL (envuelto sólo para contar llamadas y poder tirar una excepción).
function makePlatform(MODE, store) {
  if (MODE !== 'girox') {
    const real = MODE === 'manual' ? manualSvc : mijokerSvc;
    const g = Object.assign({}, real, { PLATFORM_MODE: MODE, calls: 0, lastOpts: null, throwNext: false });
    g.creditGift = async (username, amount, opts) => { g.calls++; g.lastOpts = opts; if (g.throwNext) { g.throwNext = false; throw new Error('el adaptador explotó'); } return real.creditGift(username, amount, opts); };
    g.getPlayersStatsBatch = async (...x) => { store.statsCalls++; return real.getPlayersStatsBatch(...x); };
    return g;
  }
  const g = { PLATFORM_MODE: MODE, MANUAL_MODE: false, calls: 0, next: [], lastOpts: null };
  g.getPlayersStatsBatch = async (names) => { store.statsCalls++; return { success: true, players: Object.fromEntries(names.map((n) => [n, { wagered: n === 'lalodj' ? 1200000 : 50000, bonusGranted: n === 'lalodj' ? 50000 : 0 }])) }; };
  g.creditGift = async (username, amount, opts) => {
    g.calls++; g.lastOpts = opts; const ref = opts.reference; const forced = g.next.shift();
    if (forced === 'fail') return { success: false, error: 'timeout' };
    const dup = store.credits.some((c) => c.ref === ref); if (!dup) store.credits.push({ username, amount, ref, opts });
    return { success: true, duplicate: dup, rolloverApplied: opts.ignoreGlobalRollover ? (opts.rolloverX || 0) : 3, data: { transfer_id: 'tr-' + store.credits.length } };
  };
  return g;
}

function make(MODE) {
  function q(data) { const o = { select: () => o, sort: () => o, limit: () => o, skip: () => o, lean: () => o, catch: () => o, then: (res, rej) => Promise.resolve().then(() => (typeof data === 'function' ? data() : data)).then(res, rej) }; return o; }
  TASKS.length = 0; OPS.length = 0; api.users.clear(); api.history.length = 0; api.calls.length = 0; api.failNext = null; api.historyDown = false; fail.taskCreate = 0;
  const store = { tasks: TASKS, ops: OPS, deps: [], sysMsgs: [], statsCalls: 0, entries: [], scores: [], tickets: [], counters: {}, config: {}, pushes: [], notes: [], msgs: [], txs: [], credits: [], stories: [], batches: [], bank: [] };
  const flags = { sorteos: false, stories: false }; let cfgReadFails = false; let txFail = 0; const setTxFail = (n) => { txFail = n; };
  const users = [{ id: 'u1', username: 'lalodj', role: 'user', team: 'T1', phone: '', fcmToken: 't', fcmTokenContext: 'standalone', fcmTokens: [] }, { id: 'u2', username: 'juanperez22', role: 'user', phone: '+5491155551234', fcmToken: null, fcmTokens: [] }, { id: 'u3', username: 'nuevito', role: 'user', fcmTokens: [] }];
  // Cargas REALES en memoria (Transaction type deposit): el motor las agrupa de verdad ($match + $group), no con respuestas enlatadas.
  const dep = (userId, username, amount, iso, extra) => { store.deps.push(Object.assign({ type: 'deposit', status: 'completed', userId, username, amount, timestamp: new Date(iso), description: 'Carga', metadata: {} }, extra || {})); };
  dep('u1', 'lalodj', 50000, '2026-12-10T15:00:00Z'); dep('u1', 'lalodj', 50000, '2026-12-11T15:00:00Z'); dep('u1', 'lalodj', 25000, '2026-12-12T15:00:00Z'); dep('u1', 'lalodj', 25000, '2026-12-12T18:00:00Z');
  dep('u2', 'juanperez22', 20000, '2026-12-12T15:00:00Z');
  const Transaction = {
    aggregate: async (pipe) => { const rows = store.deps.filter((t) => match(t, pipe[0].$match)); const byDay = typeof pipe[1].$group._id === 'object'; const g = new Map();
      for (const t of rows) { const day = new Date(t.timestamp.getTime() - 3 * 3600000).toISOString().slice(0, 10); const k = byDay ? t.userId + '|' + day : t.userId;
        if (!g.has(k)) g.set(k, byDay ? { _id: { u: t.userId, d: day }, total: 0 } : { _id: t.userId, n: 0, total: 0, first: t.timestamp, username: t.username });
        const o = g.get(k); o.total += t.amount; if (!byDay) { o.n++; if (t.timestamp < o.first) o.first = t.timestamp; } }
      return [...g.values()]; },
    findOne: (f) => q(() => f.$or ? (store.txs.find((t) => f.$or.some((o) => (o.id && t.id === o.id) || (o['metadata.sorteoRef'] && t.metadata.sorteoRef === o['metadata.sorteoRef']))) || null) : f['metadata.sorteoRef'] ? (store.txs.find((t) => t.metadata.sorteoRef === f['metadata.sorteoRef']) || null) : (store.deps.some((t) => match(t, f)) ? { _id: 1 } : null)),
    updateOne: async (f, u) => { const t = store.txs.find((x) => ((f.id && x.id === f.id) || (f.transactionId && x.transactionId === f.transactionId)) && match(x, f)); if (t) for (const [k, v] of Object.entries(u.$set || {})) setDot(t, k, v); return { matchedCount: t ? 1 : 0 }; },
    create: async (d) => { if (txFail > 0) { txFail--; throw new Error('base caída'); } if (store.txs.some((t) => t.id === d.id)) throw Object.assign(new Error('E11000 id'), { code: 11000 }); store.txs.push(d); return d; }, distinct: async (fld, f) => [...new Set(store.deps.filter((t) => match(t, f)).map((t) => t[fld]))] };
  const User = { findOne: (f) => q(() => users.find((u) => u.id === f.id) || null),
    find: (f) => q(() => users.filter((u) => (!f.id || !f.id.$in || f.id.$in.includes(u.id)) && (f.$or ? (u.isBlocked === true || (Array.isArray(u.fraudFlags) && u.fraudFlags.length > 0) || (u.role && u.role !== 'user')) : (u.role === 'user' && !u.isBlocked)))) };
  const cmp = (x, y) => (x instanceof Date || y instanceof Date ? new Date(x).getTime() - new Date(y).getTime() : (x < y ? -1 : x > y ? 1 : 0));
  // Filtro tipo Mongo: rutas con puntos, $or, comparaciones (fechas incluidas), $in/$nin/$ne (un campo ausente vale null), $not con regex.
  const getv = (o, k) => { const x = k.split('.').reduce((acc, p2) => (acc == null ? undefined : acc[p2]), o); return x === undefined ? null : x; };
  const match = (s, f) => Object.keys(f).every((k) => { const v = f[k]; if (k === '$or') return v.some((o) => match(s, o)); const sv = getv(s, k); if (v && typeof v === 'object' && !(v instanceof Date) && !(v instanceof RegExp)) { if ('$gt' in v && !(sv != null && cmp(sv, v.$gt) > 0)) return false; if ('$gte' in v && !(sv != null && cmp(sv, v.$gte) >= 0)) return false; if ('$lt' in v && !(sv != null && cmp(sv, v.$lt) < 0)) return false; if ('$lte' in v && !(sv != null && cmp(sv, v.$lte) <= 0)) return false; if ('$ne' in v && sv === v.$ne) return false; if ('$in' in v && !v.$in.includes(sv)) return false; if ('$nin' in v && v.$nin.includes(sv)) return false; if ('$not' in v && v.$not.test(String(sv || ''))) return false; return true; } if (v instanceof RegExp) return v.test(String(sv || '')); if (v instanceof Date) return sv != null && cmp(sv, v) === 0; return sv === v; });
  // find() con el .sort() / .skip() / .limit() que pide el server (el orden del ranking se prueba de verdad)
  const sorted = (get) => { let spec = null, sk = 0, lim = Infinity; const run = () => { let rows = get().slice(); if (spec) rows.sort((x, y) => { for (const [fld, dir] of Object.entries(spec)) { const c = cmp(getv(x, fld), getv(y, fld)); if (c) return c * dir; } return 0; }); return rows.slice(sk, sk + lim); };
    const o = { select: () => o, lean: () => o, sort: (sp) => { spec = sp; return o; }, skip: (n) => { sk = n; return o; }, limit: (n) => { lim = n; return o; }, then: (res, rej) => Promise.resolve().then(run).then(res, rej), catch: (fn) => Promise.resolve().then(run).catch(fn) }; return o; };
  const SorteoEntry = { find: (f) => q(() => store.entries.filter((e) => match(e, f))), countDocuments: async (f) => store.entries.filter((e) => match(e, f)).length, distinct: async (fld, f) => store.entries.filter((e) => match(e, f)).map((e) => e[fld]),
    findOneAndUpdate: (f, u) => q(() => { let e = store.entries.find((x) => x.userId === f.userId && x.key === f.key); if (!e) { e = Object.assign({}, f, u.$setOnInsert); store.entries.push(e); } Object.assign(e, u.$set); return e; }) };
  const SorteoScore = { find: (f) => sorted(() => store.scores.filter((s) => match(s, f))), findOne: (f) => q(() => store.scores.find((s) => match(s, f)) || null), countDocuments: async (f) => store.scores.filter((s) => match(s, f)).length,
    updateMany: (f, u) => q(() => { for (const s of store.scores) if (match(s, f)) { if (Array.isArray(u)) { s.joined = true; s.eligible = s.deposits >= 1; } else Object.assign(s, u.$set); } return {}; }),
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
    findUserByUsernameCI: async (n) => users.find((u) => u.username.toLowerCase() === String(n).toLowerCase()) || null, _taskKindLabel: (k) => (k === 'gift' ? 'Regalo' : k), _taskFlowLabel: (f) => f || '',
    _sendSystemMessageToUser: async (id, username, text) => { store.sysMsgs.push({ id, username, text }); }, DailyRouletteSpin: { updateOne: () => Promise.resolve({}) }, _wrfOnTaskSettled: async () => null, _signupTaskSettled: async () => {},
    sendNotificationToUsernames: async (U, names, title, body, data) => { store.pushes.push({ names, title, body, data }); return { success: true, successCount: names.length }; }, _emitAdminOnlyChatNote: async (id, u, t) => { store.notes.push(t); } };
  // #264g: sin API los sorteos no se pueden prender. Para seguir ejercitando el código de los modos sin stats, acá se suelta ese candado
  // (y se comprueba aparte que el candado real existe en server.js).
  const LOCK = 'const SORTEOS_NO_API_LOCK = PLATFORM_NO_STATS;';
  if (block.split(LOCK).length !== 2 || !/async function _sorteosOn\(\) \{ if \(SORTEOS_NO_API_LOCK\) return false;/.test(block)) throw new Error('#264g: falta el candado de Sorteos sin API');
  vm.createContext(ctx); vm.runInContext(block.replace(LOCK, 'const SORTEOS_NO_API_LOCK = false;'), ctx);
  if (MODE === 'manual') vm.runInContext(TASK_LISTENER_SRC, ctx); // el listener REAL de tareas (server.js)
  if (MODE === 'mijoker') vm.runInContext(OP_LISTENER_SRC, ctx);  // el listener REAL del libro mayor (server.js)
  const call = async (key, req) => {
    const hs = routes[key]; if (!hs) throw new Error('ruta ' + key); let out = null, status = 200; const res = { json: (j) => { out = j; return res; }, status: (s) => { status = s; return res; }, set: () => res, setHeader() {}, end() {} };
    const rq = Object.assign({ params: {}, body: {}, query: {}, user: { userId: 'u1', username: 'lalodj', role: 'admin' } }, req || {});
    for (const h of hs) { let nxt = false; await h(rq, res, () => { nxt = true; }); if (!nxt) break; }
    return { status, out };
  };
  return { ctx, store, flags, users, call, girox, setTxFail, dep };
}

async function run(MODE) {
  const { ctx, store, flags, users, call, girox, setTxFail, dep } = make(MODE);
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
    assert.ok(/Empate en puntos: Gana quien más cargó en total en el período \(en cargas que cuentan\); si sigue igual, quien hizo antes su primera carga que cuenta/.test(terms) && sm.rules.tie === R.tieText({ noWager: true }), tag + ' #264b: el desempate que se aplica de verdad');
    assert.ok(sm.rules.dayDepositMin === 10000 && /una carga de \$10\.000 o más/.test(sm.rules.text.pts) && /sólo cuentan las cargas de \$10\.000 o más/.test(sm.rules.text.pts) && /cargas reales de \$10\.000 o más/.test(terms), tag + ' #264b: mínimo de fábrica $10.000 sin stats, dicho en reglas y Bases:\n' + terms);
  } else {
    assert.ok(/apostados con plata real/.test(sm.rules.text.pts) && /ROLLOVER x3/.test(terms) && /Los bonos no suman/.test(terms), tag + ' con stats: lo de siempre');
    assert.ok(sm.rules.dayDepositMin === 2000 && /Gana quien apostó más con plata real/.test(terms) && !/o más en el período/.test(terms), tag + ' girox igual que BUFFALOGIROX (mínimo $2.000, desempate por lo apostado)');
  }
  r = await call('POST /api/admin/sorteos/explain', { body: { userId: 'u2' } }); assert.ok(r.out.success); const ex = store.msgs[store.msgs.length - 1];
  assert.ok(ex.o.metadata.action === 'sorteos' && !/\{\w+\}|undefined|NaN/.test(ex.content), tag + ' explicación');
  assert.ok(NW ? !/apost|bonos no suman|rollover/i.test(ex.content) && /Si hay empate en puntos, queda arriba quien más cargó/.test(ex.content) : /apostados/.test(ex.content) && /Los bonos no suman/.test(ex.content) && !/queda arriba quien más cargó/.test(ex.content), tag + ' explicación según el modo:\n' + ex.content);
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
  const nNotes = (re) => store.notes.filter((t) => re.test(t)).length;
  if (MODE === 'mijoker') { // mijokerService REAL contra la API falsa
    api.failNext = { kind: '400' }; const first = await mijokerSvc.creditGift('lalodj', 123, { reference: ref, flow: 'sorteo' }); assert.ok(!first.success && OPS.length === 1 && OPS[0].status === 'failed', tag + ' un intento viejo por otro monto quedó fallido: ' + JSON.stringify(first));
    r = await call('POST /api/admin/sorteos/:key/pay', payReq); // una reference = un monto
    assert.ok(r.status === 409 && r.out.code === 'AMOUNT_MISMATCH' && !/Reintentá: usa la MISMA/.test(r.out.error) && acta().payErr.u1.code === 'AMOUNT_MISMATCH' && !acta().paid && !acta().credited && !incomes().length, tag + ' amount_mismatch ⇒ 409 sin acreditar: ' + JSON.stringify(r.out)); OPS.length = 0;
    OPS.push({ _id: 'op-vuelo', reference: ref, kind: 'gift', operation: 'INCOME', username: 'lalodj', usernameLower: 'lalodj', amount: 200000, status: 'pending', attempts: 1, startedAt: new Date(), createdAt: new Date() }); // otra instancia la está mandando
    r = await call('POST /api/admin/sorteos/:key/pay', payReq); assert.ok(r.status === 409 && !r.out.code && !acta().paid && !acta().credited && transfers() === 1, tag + ' in_progress ⇒ 409 sin mandar nada: ' + JSON.stringify(r.out)); OPS.length = 0;
    // timeout CON acreditación y el historial caído ⇒ nadie sabe si salió
    api.failNext = { kind: 'timeout', apply: true }; api.historyDown = true; r = await call('POST /api/admin/sorteos/:key/pay', payReq);
    assert.ok(r.status === 409 && r.out.code === 'UNKNOWN_OUTCOME' && !/Reintentá: usa la MISMA/.test(r.out.error), tag + ' unknown_outcome ⇒ FRENA sin "reintentá": ' + JSON.stringify(r.out));
    assert.ok(!acta().paid && !acta().credited && acta().payErr.u1.unknown === true && acta().payErr.u1.code === 'UNKNOWN_OUTCOME' && !store.txs.length && store.msgs.length === msgs0 && OPS[0].status === 'unknown' && incomes().length === 1, tag + ' sin confirmar: ni acreditado, ni pagado, ni Transaction, ni aviso al cliente');
    assert.ok(nNotes(/SIN CONFIRMAR/) === 1 && /OPERACIÓN SIN CONFIRMAR EN LA PLATAFORMA/.test(store.notes[store.notes.length - 1]), tag + ' #264b: UNA sola nota al staff (la del listener real del libro mayor): ' + JSON.stringify(store.notes));
    const c0 = girox.calls, t0 = transfers(); r = await call('POST /api/admin/sorteos/:key/pay', payReq);
    assert.ok(r.status === 409 && r.out.code === 'UNKNOWN_OUTCOME' && girox.calls === c0 + 1 && transfers() === t0 && incomes().length === 1 && nNotes(/SIN CONFIRMAR/) === 1, tag + ' historial todavía caído: sigue frenado, no manda nada de nuevo y no repite la nota');
    api.historyDown = false; // vuelve el historial: el próximo intento CONCILIA (figura ⇒ hecha) sin mandar otra transferencia
  }
  if (MODE === 'manual') { // ganamosPlatformService REAL
    fail.taskCreate = 1; r = await call('POST /api/admin/sorteos/:key/pay', payReq);
    assert.ok(r.status === 502 && /MISMA referencia/.test(r.out.error) && /No se pudo registrar la operación/.test(acta().payErr.u1.error) && !TASKS.length && !acta().paid && !acta().credited && !store.txs.length && store.msgs.length === msgs0, tag + ' task_write_failed ⇒ 502 reintentá, sin tarea ni marcas: ' + JSON.stringify(r.out));
    girox.throwNext = true; r = await call('POST /api/admin/sorteos/:key/pay', payReq);
    assert.ok(r.status === 502 && /el adaptador explotó/.test(acta().payErr.u1.error) && !TASKS.length && !acta().paid && !acta().credited && !store.txs.length, tag + ' excepción del adaptador ⇒ 502 (nunca un 500 mudo): ' + JSON.stringify(r.out));
  }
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
    r = await call('POST /api/admin/sorteos/:key/pay-reopen', payReq); assert.strictEqual(r.status, 400, tag + ' reabrir tarea: sólo existe en manual');
  }
  if (MODE === 'mijoker') {
    assert.ok(incomes().length === 1 && Number(incomes()[0].amount) === 200000 && transfers() === 2 && OPS.length === 1 && OPS[0].status === 'done' && OPS[0].reconciled === true, tag + ' UNA acreditación en la plataforma (la del timeout), conciliada contra el historial: ' + JSON.stringify(OPS[0]));
    assert.ok(r.out.paid.reconciled === true && r.out.paid.ambiguous === false && acta().credited.u1.reconciled === true && r.out.paid.rolloverApplied === 0 && !r.out.paid.manual, tag + ' #264b: `paid` dice que salió de la conciliación: ' + JSON.stringify(r.out.paid));
    assert.ok(nNotes(/OPERACIÓN CONCILIADA/) === 1 && nNotes(/SIN CONFIRMAR/) === 1, tag + ' nota de conciliada (listener real), sin repetir la otra');
    assert.ok(/Te acreditamos \$200\.000/.test(m) && /Ya está en tu saldo/.test(m) && !/rollover|agente|GANAMOS|\{/i.test(m), tag + ' aviso: ' + m);
    assert.ok(!store.txs[0].metadata.platformTaskStatus && !TASKS.length);
    r = await call('POST /api/admin/sorteos/:key/pay-reopen', payReq); assert.strictEqual(r.status, 400, tag + ' reabrir tarea: sólo existe en manual');
    // #264c (B-1): "Resuelto a mano" también cierra el callejón de amount_mismatch; nunca un premio ya acreditado ni uno sin respuesta clara
    { const mdone = (note) => call('POST /api/admin/sorteos/:key/pay-manual-done', Object.assign({}, payReq, { body: Object.assign({}, payReq.body, { note }) }));
      r = await mdone('pagado a mano por caja'); assert.ok(r.status === 409 && r.out.code === 'ALREADY_CREDITED' && !acta().paid.u1.manualResolved, tag + ' #264c: ya acreditado no se cierra a mano: ' + JSON.stringify(r.out));
      const snap = JSON.stringify(acta()); const txKeep = store.txs.splice(0); const nInc = incomes().length, nCalls = api.calls.length, nOps = OPS.length;
      acta().paid = undefined; acta().credited = undefined; acta().payErr = { u1: { code: 'UNKNOWN_OUTCOME', unknown: true, error: 'x' } };
      r = await mdone('pagado a mano por caja'); assert.ok(r.status === 409 && r.out.code === 'UNKNOWN_OUTCOME' && !acta().paid, tag + ' #264c: sin respuesta clara primero se verifica: ' + JSON.stringify(r.out));
      acta().payErr = { u1: { code: 'AMOUNT_MISMATCH', error: 'x' } }; r = await mdone('pagado a mano por caja el 16/12');
      assert.ok(r.status === 200 && acta().paid.u1.manualResolved === true && !(acta().payErr && acta().payErr.u1) && store.txs.length === 1 && store.txs[0].status === 'cancelled' && store.txs[0].metadata.manualResolved === true, tag + ' #264c: amount_mismatch cerrado a mano: ' + JSON.stringify([r.out, store.txs[0]]));
      const gc = girox.calls; r = await call('POST /api/admin/sorteos/:key/pay', payReq); assert.ok(r.status === 409 && r.out.code === 'MANUAL_RESOLVED' && girox.calls === gc, tag + ' #264c: cerrado a mano ⇒ pagar se niega sin llamar a la plataforma');
      assert.ok(incomes().length === nInc && api.calls.length === nCalls && OPS.length === nOps, tag + ' #264c: cerrar a mano no llama a la plataforma ni crea operaciones');
      store.config.sorteodraws[dk] = JSON.parse(snap); store.txs.length = 0; store.txs.push(...txKeep); }
  }
  if (MODE === 'manual') {
    const reopen = (rq) => call('POST /api/admin/sorteos/:key/pay-reopen', rq || payReq); const tx = () => store.txs[0]; const t = TASKS[0];
    assert.ok(TASKS.length === 1 && t.kind === 'gift' && t.status === 'pending' && t.source === 'server' && t.reference === ref && t.flow === 'sorteo' && t.amount === 200000 && t.userId === 'u1' && /^Premio del sorteo quincenal/.test(t.description), tag + ' UNA tarea real: ' + JSON.stringify(t));
    assert.ok(r.out.paid.manual === true && r.out.paid.taskId === t._id && acta().credited.u1.pending === true, tag + ' "pagado" = tarea creada');
    assert.ok(tx().transactionId === t._id && tx().status === 'completed' && tx().metadata.platformTaskStatus === 'pending' && tx().metadata.platformTaskId === t._id, tag + ' Transaction enlazada a la tarea');
    assert.ok(/Ganaste \$200\.000/.test(m) && /un agente te lo carga en tu usuario y te avisamos/.test(m) && !/acreditamos|Ya está en tu saldo|rollover|\{/i.test(m), tag + ' aviso honesto (todavía no está cargado), sin marca fija: ' + m);
    assert.ok(nNotes(/PENDIENTE EN GANAMOS — Regalo de \$200\.000/) === 1, tag + ' listener real: UNA nota "pendiente" al agente: ' + JSON.stringify(store.notes));
    r = await call('GET /api/admin/sorteos'); assert.ok(!r.out.sorteos.gran.midDraws[0].draw.task, tag + ' panel: tarea pendiente (sin marca)');
    // el agente la RECHAZA (ruta real: settleTask → listener real → acta + Transaction)
    let st = await manualSvc.settleTask(t._id, { status: 'rejected', by: 'agente1', note: 'no existe en GANAMOS' }); assert.ok(st.success);
    assert.ok(acta().task.u1.status === 'rejected' && acta().task.u1.by === 'agente1' && tx().status === 'cancelled' && tx().metadata.platformTaskStatus === 'rejected' && tx().metadata.platformTaskBy === 'agente1', tag + ' #264b rechazada: acta marcada y la Transaction deja de contar como bono entregado: ' + JSON.stringify(tx()));
    assert.ok(store.sysMsgs.length === 0, tag + ' rechazada: al cliente no se le dice "ya te cargamos"');
    // el listener no pudo escribir el acta ⇒ el panel igual muestra el estado REAL (lo lee por la reference) y lo deja escrito
    delete acta().task; r = await call('GET /api/admin/sorteos'); const shown = r.out.sorteos.gran.midDraws[0].draw.task;
    assert.ok(shown && shown.u1.status === 'rejected' && shown.u1.late === true && shown.u1.note === 'no existe en GANAMOS', tag + ' #264b panel: estado de la tarea por reference: ' + JSON.stringify(shown)); assert.ok(acta().task && acta().task.u1.status === 'rejected' && tx().status === 'cancelled', tag + ' …y queda escrito en el acta ANTES de responder (#264c: se espera)');
    // #264c (B-3): la Transaction nace con el estado de la tarea de HOY (rechazada ⇒ cancelled), no siempre `completed`
    { const keep = store.txs.splice(0); const made = await ctx._sorteoPrizeTx({ user: { id: 'u1', username: 'lalodj' }, amount: 200000, label: 'x', ref, key: 'gran', periodKey: '2026-12-01_2027-01-31', kind: 'mid', date: '2026-12-15', credit: {}, txId: t._id, admin: { userId: 'a', username: 'lalodj' } });
      assert.ok(made && store.txs.length === 1 && store.txs[0].status === 'cancelled' && store.txs[0].metadata.platformTaskStatus === 'rejected', tag + ' #264c B-3: Transaction creada con la tarea rechazada ⇒ cancelled: ' + JSON.stringify(store.txs[0])); store.txs.length = 0; store.txs.push(...keep); }
    // se perdió la marca `paid` (queda `credited`): pagar NO marca pagado con la tarea rechazada
    const paidSaved = acta().paid; delete acta().paid; r = await call('POST /api/admin/sorteos/:key/pay', payReq);
    assert.ok(r.status === 409 && r.out.code === 'TASK_REJECTED' && /Reabrir tarea/.test(r.out.error) && acta().payErr.u1.code === 'TASK_REJECTED' && !acta().paid && TASKS.length === 1 && store.txs.length === 1, tag + ' #264b rama "ya acreditado": tarea rechazada ⇒ 409, no se marca: ' + JSON.stringify(r.out));
    delete acta().credited; r = await call('POST /api/admin/sorteos/:key/pay', payReq); assert.ok(r.status === 409 && r.out.code === 'TASK_REJECTED' && !acta().paid && TASKS.length === 1, tag + ' sin ninguna marca: la tarea rechazada tampoco se marca');
    // REABRIR (#264b): la MISMA tarea vuelve a pendiente; nunca otra tarea ni otra Transaction
    r = await reopen(Object.assign({}, payReq, { user: { userId: 'd', username: 'dep', role: 'depositor' } })); assert.strictEqual(r.status, 403, tag + ' reabrir: sólo admin general');
    // #264c (B-2): cuenta bloqueada ⇒ no se reabre; y al reabrir la tarea lleva el usuario de HOY
    { const u = users.find((x) => x.id === 'u1'); u.isBlocked = true; r = await reopen(); assert.ok(r.status === 400 && /bloqueada/.test(r.out.error) && t.status === 'rejected' && tx().status === 'cancelled', tag + ' #264c B-2: bloqueado no se reabre: ' + JSON.stringify(r.out)); u.isBlocked = false; u.username = 'lalodj_nuevo'; }
    assert.strictEqual(t.username, 'lalodj', tag + ' la tarea nació con el usuario viejo');
    const msgsB = store.msgs.length; r = await reopen(); users.find((x) => x.id === 'u1').username = 'lalodj';
    assert.ok(t.username === 'lalodj_nuevo' && t.userId === 'u1' && r.out.taskStatus === 'pending', tag + ' #264c B-2: reabierta con el usuario de HOY: ' + t.username);
    assert.ok(r.status === 200 && r.out.reopened === true && r.out.needsPay === true && r.out.taskId === t._id && TASKS.length === 1 && t.status === 'pending' && t.doneBy === null && t.meta.reopenedBy === 'lalodj' && t.meta.rejectedNote === 'no existe en GANAMOS' && t.meta.rejectedBy === 'agente1' && t.meta.sorteoDk === dk, tag + ' reabierta: misma tarea, pendiente, con el rastro: ' + JSON.stringify(t));
    assert.ok(store.txs.length === 1 && tx().status === 'completed' && tx().metadata.platformTaskStatus === 'pending' && !(acta().task && acta().task.u1) && !(acta().payErr && acta().payErr.u1) && store.msgs.length === msgsB, tag + ' reabierta: UNA Transaction (vuelve a pendiente), acta limpia, sin avisarle de nuevo al cliente');
    assert.ok(nNotes(/PENDIENTE EN GANAMOS — Regalo de \$200\.000/) === 2, tag + ' reabierta: vuelve a la bandeja con su nota al agente');
    r = await reopen(); assert.ok(r.status === 200 && r.out.alreadyOpen === true && r.out.reopened === false && TASKS.length === 1 && nNotes(/PENDIENTE EN GANAMOS/) === 2, tag + ' doble click en reabrir: no hace nada de nuevo');
    r = await call('POST /api/admin/sorteos/:key/pay', payReq); assert.ok(r.status === 200 && r.out.paid.manual === true && r.out.paid.taskId === t._id && TASKS.length === 1 && store.txs.length === 1, tag + ' con la marca perdida: reabrir + mandar de nuevo ⇒ marcado sobre la MISMA tarea: ' + JSON.stringify(r.out));
    const mdone = (body, user) => call('POST /api/admin/sorteos/:key/pay-manual-done', Object.assign({}, payReq, { body: Object.assign({}, payReq.body, body || {}) }, user ? { user } : {}));
    r = await mdone({ note: 'ya se lo cargué a mano' }); assert.ok(r.status === 409 && r.out.code === 'TASK_PENDING' && !acta().paid.u1.manualResolved, tag + ' #264c B-1: con la tarea PENDIENTE no se cierra a mano: ' + JSON.stringify(r.out));
    // la rechaza otra vez; dos "reabrir" a la vez (dos pestañas / dos instancias) ⇒ una sola la reabre
    st = await manualSvc.settleTask(t._id, { status: 'rejected', by: 'agente2', note: 'otra vez' }); assert.ok(st.success && acta().task.u1.status === 'rejected' && tx().status === 'cancelled');
    // #264c (B-3): entre el "reabrir" y la escritura del acta, un agente rápido la rechaza OTRA vez ⇒ queda lo que la tarea ES (rechazada), no "pendiente"
    { const snap = JSON.stringify([t, acta(), tx()]); const orig = ctx.girox.reopenTask;
      ctx.girox.reopenTask = async (...a) => { const o = await orig(...a); await manualSvc.settleTask(t._id, { status: 'rejected', by: 'agente3', note: 'ya se lo cargué a mano ayer' }); return o; };
      acta().payErr = { u1: { code: 'TASK_REJECTED', error: 'x' } }; r = await reopen(); ctx.girox.reopenTask = orig;
      assert.ok(r.status === 200 && r.out.taskStatus === 'rejected' && t.status === 'rejected' && acta().task.u1.status === 'rejected' && acta().task.u1.by === 'agente3' && tx().status === 'cancelled' && tx().metadata.platformTaskStatus === 'rejected' && tx().metadata.platformTaskBy === 'agente3' && acta().payErr.u1, tag + ' #264c B-3: carrera reabrir/rechazar ⇒ acta y Transaction dicen RECHAZADA: ' + JSON.stringify([r.out, acta().task, tx().status]));
      // un aviso viejo del listener ("done") que llega tarde no pisa el estado real
      await ctx._sorteoOnTaskSettled('done', { _id: t._id, reference: ref, doneBy: 'viejo', meta: t.meta }); assert.ok(acta().task.u1.status === 'rejected' && tx().status === 'cancelled', tag + ' #264c B-3: aviso tardío no pisa');
      // --- #264c (B-1) RESUELTO A MANO: el agente la rechazó porque ya lo había cargado por fuera
      const nT = TASKS.length, nC = api.calls.length, nS = store.sysMsgs.length, calls0 = ctx.girox.calls;
      r = await mdone({ note: 'se lo cargó agente3 a mano el 16/12' }, { userId: 'd', username: 'dep', role: 'depositor' }); assert.strictEqual(r.status, 403, tag + ' resuelto a mano: sólo admin general');
      r = await mdone({ note: ' ' }); assert.ok(r.status === 400 && /nota/.test(r.out.error), tag + ' resuelto a mano: nota obligatoria');
      r = await mdone({ note: 'x', userId: 'u2' }); assert.strictEqual(r.status, 400, tag + ' resuelto a mano: nota corta / no ganador');
      r = await mdone({ note: 'se lo cargó agente3 a mano el 16/12' });
      assert.ok(r.status === 200 && r.out.success && acta().paid.u1.manualResolved === true && acta().paid.u1.by === 'lalodj' && acta().paid.u1.note === 'se lo cargó agente3 a mano el 16/12' && acta().paid.u1.taskStatus === 'rejected' && acta().paid.u1.taskBy === 'agente3' && !(acta().payErr && acta().payErr.u1), tag + ' #264c B-1: cerrado en el acta: ' + JSON.stringify([r.out, acta().paid]));
      assert.ok(TASKS.length === nT && t.status === 'rejected' && t.doneBy === 'agente3' && ctx.girox.calls === calls0 && api.calls.length === nC && store.sysMsgs.length === nS && store.txs.length === 1, tag + ' #264c B-1: ni tarea nueva, ni acreditación, ni aviso al cliente; la rechazada queda rechazada');
      assert.ok(tx().status === 'cancelled' && tx().metadata.manualResolved === true && tx().metadata.manualBy === 'lalodj' && tx().metadata.manualNote === 'se lo cargó agente3 a mano el 16/12', tag + ' #264c B-1: Transaction en estado final verdadero: ' + JSON.stringify(tx()));
      assert.ok(nNotes(/RESUELTO A MANO/) === 1, tag + ' nota interna en el chat');
      r = await reopen(); assert.ok(r.status === 409 && r.out.code === 'MANUAL_RESOLVED' && t.status === 'rejected', tag + ' #264c B-1: después NO se reabre: ' + JSON.stringify(r.out));
      r = await call('POST /api/admin/sorteos/:key/pay', payReq); assert.ok(r.status === 409 && r.out.code === 'MANUAL_RESOLVED' && TASKS.length === nT && ctx.girox.calls === calls0, tag + ' #264c B-1: después NO se paga: ' + JSON.stringify(r.out));
      r = await mdone({ note: 'otra nota distinta' }); assert.ok(r.status === 200 && r.out.alreadyDone === true && acta().paid.u1.note === 'se lo cargó agente3 a mano el 16/12', tag + ' repetirlo no cambia nada');
      await ctx._sorteoPrizeTxState(ref); assert.ok(tx().status === 'cancelled' && tx().metadata.manualResolved === true, tag + ' una sincronización posterior no toca la Transaction cerrada');
      r = await call('GET /api/admin/sorteos'); assert.ok(r.out.sorteos.gran.midDraws[0].draw.paid.u1.manualResolved === true, tag + ' el panel lo ve cerrado');
      // sin Transaction previa (marca perdida): se crea ya cerrada
      { const back = JSON.parse(snap); acta().paid = undefined; store.txs.length = 0; r = await mdone({ note: 'pagado por caja el 17/12' });
        assert.ok(r.status === 200 && store.txs.length === 1 && tx().id === 'srt-' + ref && tx().status === 'cancelled' && tx().metadata.manualResolved === true && tx().type === 'bonus' && TASKS.length === nT, tag + ' #264c B-1: sin Transaction ⇒ se crea cerrada: ' + JSON.stringify(tx()));
        // vuelta atrás a la foto (rechazada por agente2, con `paid`) para seguir el recorrido de siempre
        for (const k of Object.keys(t)) if (!(k in back[0])) t[k] = undefined; Object.assign(t, back[0]); t.doneAt = back[0].doneAt ? new RealDate(back[0].doneAt) : null; store.config.sorteodraws[dk] = back[1]; store.txs.length = 0; store.txs.push(back[2]); } }
    const both = await Promise.all([reopen(), reopen()]); assert.ok(both.filter((x) => x.status === 200 && x.out.reopened).length === 1 && both.every((x) => x.status === 200 || x.status === 409) && TASKS.length === 1 && t.status === 'pending' && store.txs.length === 1, tag + ' dos reabrir a la vez: una sola: ' + JSON.stringify(both.map((x) => [x.status, x.out.reopened, x.out.alreadyOpen])));
    const direct = await Promise.all([manualSvc.reopenTask(ref, { by: 'a' }), manualSvc.reopenTask(ref, { by: 'b' })]); assert.ok(direct.every((x) => x.success && x.alreadyOpen), tag + ' reopenTask sobre una pendiente: alreadyOpen');
    assert.ok(acta().paid.u1.taskId === t._id && !(acta().task && acta().task.u1), tag + ' con `paid` presente reabrir no lo toca');
    // ahora el agente la CARGA: acta hecha, Transaction completa y el aviso de siempre al cliente
    st = await manualSvc.settleTask(t._id, { status: 'done', by: 'agente1', note: '' });
    assert.ok(st.success && acta().task.u1.status === 'done' && acta().task.u1.by === 'agente1' && tx().status === 'completed' && tx().metadata.platformTaskStatus === 'done', tag + ' hecha: acta y Transaction');
    assert.ok(store.sysMsgs.length === 1 && store.sysMsgs[0].id === 'u1' && /Ya te cargamos \$200\.000/.test(store.sysMsgs[0].text), tag + ' hecha: el cliente recibe "ya te cargamos" UNA vez: ' + JSON.stringify(store.sysMsgs));
    r = await reopen(); assert.ok(r.status === 409 && r.out.code === 'ALREADY_DONE' && t.status === 'done' && TASKS.length === 1, tag + ' una tarea HECHA no se reabre');
    r = await reopen(Object.assign({}, payReq, { body: Object.assign({}, payReq.body, { userId: 'u2' }) })); assert.strictEqual(r.status, 400, tag + ' reabrir: sólo del ganador');
    assert.strictEqual(await ctx._sorteoOnTaskSettled('done', { reference: 'vip-srt-x', meta: {} }), false, tag + ' tarea sin llave del acta: no toca nada');
    assert.ok(paidSaved && TASKS.length === 1 && store.txs.length === 1, tag + ' de punta a punta: UNA tarea y UNA Transaction');
  }
  // --- #264b RANKING: "tu puesto", los vecinos y lo congelado usan el MISMO orden, con sus desempates. Más clientes en el mensual:
  //   t3 $30.000 · t2 y t1 $20.000 (t2 cargó antes) · t5a y t5b idénticos · 20 de relleno de $15.000 · t4 doce cargas de $1.000 en un día.
  const add = (id, username) => { users.push({ id, username, role: 'user', fcmTokens: [] }); store.entries.push({ id: 'e-' + id, userId: id, username, key: 'mensual', joinedAt: new RealDate('2026-12-02T12:00:00Z') }); };
  add('t1', 'tomasuno'); dep('t1', 'tomasuno', 20000, '2026-12-14T10:00:00Z'); add('t2', 'tomasdos'); dep('t2', 'tomasdos', 20000, '2026-12-14T09:00:00Z');
  add('t3', 'tomastres'); dep('t3', 'tomastres', 30000, '2026-12-14T20:00:00Z', { metadata: { movementId: 'mv-t3' } });
  add('t5a', 'gemeloa'); dep('t5a', 'gemeloa', 20000, '2026-12-14T12:00:00Z'); add('t5b', 'gemelob'); dep('t5b', 'gemelob', 20000, '2026-12-14T12:00:00Z');
  add('t4', 'hormiga'); for (let i = 0; i < 12; i++) dep('t4', 'hormiga', 1000, '2026-12-13T1' + (i % 10) + ':0' + (i % 6) + ':00Z');
  // #264c (M-2): dos cargas de $5.000 por día, tres días (suman $10.000 por día, pero ninguna llega al mínimo)
  add('t6', 'mitades'); for (const day of ['12', '13', '14']) { dep('t6', 'mitades', 5000, '2026-12-' + day + 'T14:00:00Z'); dep('t6', 'mitades', 5000, '2026-12-' + day + 'T16:00:00Z'); }
  for (let i = 1; i <= 20; i++) { const id = 'f' + String(i).padStart(2, '0'); add(id, 'relleno' + id); dep(id, 'relleno' + id, 15000, '2026-12-14T13:' + String(i).padStart(2, '0') + ':00Z'); }
  for (const d0 of store.deps) if (d0.userId === 'u1') d0.metadata = { movementId: 'mv-' + d0.timestamp.getTime() }; // las de lalodj vienen del banco (para depositsNeedBank, más abajo)
  delete store.config.srtlock_tick; r = await call('POST /api/admin/sorteos/recalc'); assert.ok(r.out.success); assert.ok(!store.config.sorteodiag.lastError, tag + ' tick con más clientes: ' + JSON.stringify(store.config.sorteodiag));
  vm.runInContext('_sorteoPubCache.clear()', ctx);
  const rows = store.scores.filter((x) => x.key === 'mensual' && x.periodKey === '2026-12' && x.points > 0);
  // orden esperado, escrito ACÁ a mano (independiente de sorteosRules.rankOrder)
  const second = NW ? 'depositTotal' : 'wagered'; const ms = (x) => new RealDate(x).getTime();
  const expected = rows.slice().sort((x, y) => (y.points - x.points) || (y[second] - x[second]) || (ms(x.firstDepositAt) - ms(y.firstDepositAt)) || (x.userId < y.userId ? -1 : 1)).map((x) => x.userId);
  const NP = NW ? 27 : 29; assert.strictEqual(expected.length, NP, tag + ' ' + NP + ' con puntos (sin stats: ni el de las cargas de $1.000 ni el de las dos de $5.000 por día)'); assert.deepStrictEqual(rows.slice().sort(R.rankCmp(R.rankOrder({ noWager: NW }))).map((x) => x.userId), expected, tag + ' rankCmp = el orden esperado');
  if (NW) assert.deepStrictEqual(expected.slice(0, 7), ['u1', 't3', 'u2', 't2', 't1', 't5a', 't5b'], tag + ' sin stats: puntos ↓ · total cargado ↓ · primera carga ↑ · userId ↑: ' + expected.join(','));
  if (NW) assert.ok(!expected.includes('t4') && !expected.includes('t6'), tag + ' #264c M-2: las cargas menores al mínimo no dan puesto');
  const pubOf = async (id) => { const o = await call('GET /api/sorteos', { user: { userId: id, username: (users.find((u) => u.id === id) || {}).username, role: 'user' } }); return o.out.sorteos.find((x) => x.key === 'mensual'); };
  const seen = new Set();
  for (const id of expected) { const mine = await pubOf(id); assert.strictEqual(mine.me.rank, expected.indexOf(id) + 1, tag + ' #264b "tu puesto" de ' + id + ' (con empates): ' + mine.me.rank + ' ≠ ' + (expected.indexOf(id) + 1)); seen.add(mine.me.rank); }
  assert.strictEqual(seen.size, NP, tag + ' ' + NP + ' puestos DISTINTOS (antes, con empate, todos veían el mismo)');
  { const one = await pubOf(expected[0]); assert.deepStrictEqual(one.top.map((x) => x.rank), Array.from({ length: 20 }, (_, i) => i + 1)); assert.ok(one.top[0].me && one.near.length === 0, tag + ' el top 20 sale en el mismo orden'); }
  { const who = expected[22]; const mine = await pubOf(who); // puesto 23: fuera del top 20 ⇒ vecinos reales (2 arriba y 2 abajo)
    assert.deepStrictEqual(mine.near.map((x) => x.rank), [21, 22, 23, 24, 25], tag + ' vecinos: puestos ' + JSON.stringify(mine.near.map((x) => x.rank))); assert.ok(mine.near[2].me && mine.near.filter((x) => x.me).length === 1, tag + ' yo en el medio de mis vecinos');
    const nm = (id) => (users.find((u) => u.id === id) || {}).username; assert.deepStrictEqual(mine.near.map((x) => (x.me ? x.name : null)), [null, null, nm(who), null, null]);
    assert.ok(mine.near.every((x, i) => x.me || x.name === R.mask(nm(expected[20 + i]))), tag + ' los vecinos son los de esos puestos'); }
  { const fourth = await pubOf(expected[3]); const pts3 = rows.find((x) => x.userId === expected[2]).points, pts4 = rows.find((x) => x.userId === expected[3]).points;
    if (pts3 === pts4) assert.ok(fourth.me.rank === 4 && fourth.me.gapTo3 === 0 && fourth.me.tieTo3 === true, tag + ' 4° empatado en puntos con el 3°: la app lo sabe (tieTo3)'); }
  const frozen = await ctx._sorteoRankTop('mensual', '2026-12', new RealDate('2026-12-31T00:00:00Z')); assert.deepStrictEqual(Array.from(frozen, (x) => x.userId), expected.filter((id) => store.entries.some((e) => e.key === 'mensual' && e.userId === id)).slice(0, 5), tag + ' #264b lo que se congela (rankTop) = mismo orden: ' + JSON.stringify(frozen.map((x) => x.userId)));
  // --- #264b cargas que cuentan
  const t4 = sc('t4', 'mensual');
  if (NW) {
    // #264c (M-2): UNA regla. Ni puntos, ni tickets, ni total, ni elegible, ni "tenés una carga": para el sorteo esas cargas no existen.
    for (const id of ['t4', 't6']) { const x = sc(id, 'mensual'); assert.ok(!x || (x.points === 0 && x.deposits === 0 && x.depositTotal === 0 && x.depositDays === 0 && x.tickets === 0 && x.eligible === false), tag + ' #264c M-2: ' + id + ' sin nada: ' + JSON.stringify(x)); assert.strictEqual(tks(id, 'mensual').length, 0, tag + ' #264c M-2: ' + id + ' sin tickets');
      const mine = await pubOf(id); assert.ok(mine.me.checks.deposit === false && !mine.me.rank && !(mine.me.points > 0), tag + ' #264c M-2: ' + id + ' en la app: sin carga que cuente, sin puesto: ' + JSON.stringify(mine.me)); }
    { const mine = await pubOf('t6'); const all = mine.terms.map((x) => x.d).join(' ') + mine.rules.text.pts + mine.rules.text.tickets; assert.ok(/sólo cuentan las cargas de \$10\.000 o más \(las más chicas no suman, tampoco juntando varias\)/.test(all) && /al menos una carga real de \$10\.000 o más/.test(all), tag + ' #264c M-2: los textos dicen la misma regla'); }
    { users.push({ id: 't7', username: 'sinanotar', role: 'user', fcmTokens: [] }); dep('t7', 'sinanotar', 5000, '2026-12-14T14:00:00Z'); dep('t7', 'sinanotar', 5000, '2026-12-14T16:00:00Z');
      const j = await call('POST /api/sorteos/:key/join', { params: { key: 'mensual' }, body: {}, user: { userId: 't7', username: 'sinanotar', role: 'user' } }); assert.ok(j.status === 400 && /carga de \$10\.000 o más/.test(JSON.stringify(j.out)), tag + ' #264c M-2: anotarse pide una carga del mínimo o más: ' + JSON.stringify(j.out)); }
    assert.ok(sc('t1', 'mensual').deposits === 1 && sc('t1', 'mensual').eligible === true && sc('u1', 'mensual').deposits === 4, tag + ' las cargas desde el mínimo cuentan');
    assert.strictEqual(store.scores.filter((x) => x.key === 'mensual' && ctx._sorteoExtraFilter(Object.assign({ key: 'mensual' }, { extra: { minDeposits: 10 } }), '2026-12') && x.deposits >= 10).length, 0, tag + ' nadie llega al SORTEO EXTRA con cargas mínimas');
    // depositsNeedBank: sólo cuentan las cargas vinculadas a un movimiento del banco
    r = await call('PUT /api/admin/sorteos', { body: { config: { depositsNeedBank: true } }, user: { userId: 'd', username: 'dep', role: 'depositor' } }); assert.strictEqual(r.status, 403, tag + ' depositsNeedBank: sólo admin general');
    r = await call('PUT /api/admin/sorteos', { body: { config: { depositsNeedBank: true } } }); assert.ok(r.out.success && r.out.config.depositsNeedBank === true);
    delete store.config.srtlock_tick; await call('POST /api/admin/sorteos/recalc'); vm.runInContext('_sorteoPubCache.clear()', ctx);
    const withPts = store.scores.filter((x) => x.key === 'mensual' && x.periodKey === '2026-12' && x.points > 0).map((x) => x.userId).sort();
    assert.deepStrictEqual(withPts, ['t3', 'u1'], tag + ' depositsNeedBank: sólo puntúan los que cargaron por el banco: ' + withPts); assert.ok(sc('t1', 'mensual').points === 0 && sc('t1', 'mensual').eligible === false && sc('t1', 'mensual').deposits === 0, tag + ' …y el resto queda en 0, no con el puntaje viejo');
    const two = await pubOf('t3'); assert.ok(two.me.rank === 2 && two.rules.needBank === true && /transferencia verificada por el banco/.test(two.rules.text.pts) && /Sólo cuentan las cargas por transferencia verificada por el banco/.test(two.terms.map((x) => x.d).join(' ')), tag + ' depositsNeedBank: puesto y textos');
    r = await call('GET /api/sorteos', { user: { userId: 't1', username: 'tomasuno', role: 'user' } }); assert.strictEqual(r.out.sorteos[0].me.checks.deposit, false, tag + ' depositsNeedBank: sin carga por el banco no cumple "al menos una carga"');
  } else {
    assert.ok(t4.deposits === 12 && t4.ticketsMilestones > 0 && sc('u1', 'mensual').deposits === 4 && sc('t6', 'mensual').deposits === 6 && sc('t6', 'mensual').depositDays === 3 && sc('t6', 'mensual').eligible === true, tag + ' girox como BUFFALOGIROX: cuentan todas las cargas: ' + JSON.stringify(t4));
  }
  flags.sorteos = false; r = await call('POST /api/admin/sorteos/:key/pay', payReq); assert.strictEqual(r.status, 404, tag + ' apagar de nuevo');
  console.log('✔ ' + MODE.padEnd(7) + ' · motor: ' + (NW ? 'puntos y tickets SÓLO por cargas (0 consultas de lo apostado)' : 'puntos y tickets con lo apostado') + ' · textos según el modo · pago: ' + (MODE === 'manual' ? 'adaptador + listener REALES: tarea para el agente, rechazo, REABRIR (1 tarea, 1 Transaction)' : MODE === 'mijoker' ? 'mijokerService REAL: amount_mismatch / in_progress / unknown_outcome frenan, conciliación (1 acreditación)' : 'bono con rollover propio (1 acreditación)') + ' · ranking con empates' + (NW ? ' · UNA regla: sólo las cargas del mínimo o más · depositsNeedBank' : '') + (MODE === 'manual' ? ' · resuelto a mano · reabrir con usuario de hoy y sin pisar estados' : '') + ' · pasos + doble click');
}
(async () => { for (const mode of ['manual', 'mijoker', 'girox']) await run(mode); console.log('MODES OK'); })().catch((e) => { realErr('❌', e.stack || e.message); process.exit(1); });
