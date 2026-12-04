// #264 SORTEOS (réplica del #271…#271d de BUFFALOGIROX, que replica los de PICA ROJA — #915 → #981, #969, #1037, #1039, #1138-i): reglas
// PURAS (sin DB ni red) que comparten el motor, las rutas, el panel, las Bases y la explicación de Soporte. Arrancan APAGADOS: el
// interruptor maestro es `featureFlags.sorteos` (COMANDOS → 🧩 Funciones); `Config['sorteos'].enabled` es el de adentro de la sección.
//
// ESTA APP TIENE TRES MODOS DE PLATAFORMA (`PLATFORM_MODE`) y las reglas cambian con `env` (lo arma server.js con `envOf`):
//   · girox   → hay stats de lo apostado: puntos y tickets como en BUFFALOGIROX; premios en plata con rollover propio.
//   · manual  (GANAMOS, sin API) y mijoker (API sin stats) → `env.noWager`: NO existe el dato de lo apostado, así que los puntos y los
//     tickets salen SÓLO de lo que la app sabe (cargas: días con carga, semanas constantes, hitos). La parte "por lo apostado" queda en 0
//     y las Bases / la explicación dicen lo que de verdad cuenta. Sin rollover (`env.noRollover`).
//   · manual → `env.manualPay`: el premio en plata es una TAREA para el agente (lo carga a mano en la plataforma); los textos lo dicen.
//
// PUNTOS (ranking · 2° y 3° premio): [sólo con stats] 1 punto por cada $1.000 apostados con plata real (pts/ptsPer), contando como máximo
//   `dayCapArs` por día (los bonos no suman: parte proporcional a las cargas reales) + `dayDepositPts` por cada día con una carga desde
//   `dayDepositMin` + `weekPts` por cada semana (lun–dom) con `weekActiveDays` días con carga.
// TICKETS (premio mayor · rifa): [sólo con stats] 1 ticket por cada `tickets.per` puntos de juego del día (máx. `tickets.dayCap` por día)
//   + `tickets.activeDay` por cada día con carga + hitos iguales para todos (`milestones`). Números correlativos que emite el motor.
// SORTEO: semilla al azar cuya HUELLA (sha256) se publica junto con la lista CONGELADA de tickets que pueden ganar; al revelar,
//   ganador = lista[sha256(semilla|sorteo) mod cantidad]. SORTEO EXTRA: mezcla con sha256(semilla|sorteo|shuffle) (`extraShuffle`): un dominio
//   distinto de la huella, así nadie que sólo tenga la huella puede calcular los ganadores antes de revelar. Cualquiera puede repetir la cuenta.
// PREMIOS EN PLATA (SORTEO EXTRA y quincenales): se acreditan desde el panel con una reference FIJA por premio (`prizeRef`): reintentar
//   o tocar dos veces nunca paga dos veces (la plataforma / la bandeja de tareas responde duplicate). Los premios en especie se entregan a mano.
'use strict';

const crypto = require('crypto');
const DAY = 86400000;
// #271b (auditoría): tiempos del sorteo verificable, en UN lugar (los usan el motor, las rutas y las Bases).
const FREEZE_H = 6;       // la huella del 1° premio / SORTEO EXTRA se publica 6 h después del cierre (último día ya puntuado)
const REVEAL_H = 48;      // la semilla del 1° premio se revela 48 h después de la hora de publicación (`publishAt`)
const MIN_GAP_H = 12;     // entre publicar la huella y revelar la semilla tienen que pasar al menos 12 h (todos los sorteos)
const MID_REVEAL_HOUR = 20; // quincenales: huella al empezar el día, semilla desde las 20 h ART
const ART = '-03:00';

const NO_WAGER_DEPOSIT_MIN = 10000; // #264b: mínimo de fábrica de la carga que cuenta en los modos sin stats (manual / mijoker)
// #264b (M1/M2): ORDEN DEL RANKING, en UN solo lugar. Lo usan el `.sort()` de Mongo, el "tu puesto" (cuántos van antes) y los tests.
//   · con stats (girox): puntos ↓ · apostado ↓ · primera carga ↑ (como BUFFALOGIROX) · userId ↑ (sólo para que el orden sea total)
//   · sin stats (manual / mijoker): puntos ↓ · total cargado en el período ↓ · primera carga válida ↑ · userId ↑
function rankOrder(env) { const nw = !!(env && env.noWager); return [['points', -1], [nw ? 'depositTotal' : 'wagered', -1], ['firstDepositAt', 1], ['userId', 1]]; }
function rankSort(order) { const o = {}; for (const [f, dir] of order) o[f] = dir; return o; }
// #264c (B-6): un campo ausente vale null y ordena como en Mongo (null es lo más BAJO: primero en ascendente, último en descendente).
const _rankVal = (f, sc) => { const v = sc ? sc[f] : null; if (v === null || v === undefined || v === '') return null; if (f === 'firstDepositAt') { const d = new Date(v); return isNaN(d.getTime()) ? null : d; } if (f === 'userId') return String(v); const n = Number(v); return Number.isFinite(n) ? n : null; };
// Filtro de Mongo "va ANTES que `sc`" con ese orden (lexicográfico): puesto = cuántos lo cumplen + 1.
function rankBefore(order, sc) {
  const or = []; const eq = {};
  for (const [f, dir] of order) {
    const v = _rankVal(f, sc);
    if (dir < 0) or.push(Object.assign({}, eq, { [f]: v === null ? { $ne: null } : { $gt: v } })); // descendente: antes van los mayores (y, si yo no tengo el dato, todos los que sí)
    else if (v !== null) or.push(Object.assign({}, eq, { $or: [{ [f]: { $lt: v } }, { [f]: null }] })); // ascendente: antes van los menores y los que no tienen el dato
    eq[f] = v; // { campo: null } en Mongo = null o ausente
  }
  return { $or: or };
}
// El mismo orden como comparador de JS (tests y listas en memoria).
function rankCmp(order) { return (a, b) => { for (const [f, dir] of order) { const x = _rankVal(f, a), y = _rankVal(f, b); const xn = x instanceof Date ? x.getTime() : x, yn = y instanceof Date ? y.getTime() : y; if (xn === yn) continue; if (xn === null) return -dir; if (yn === null) return dir; return (xn < yn ? -1 : 1) * dir; } return 0; }; }
function tieText(env) { return env && env.noWager ? 'Gana quien más cargó en total en el período (en cargas que cuentan); si sigue igual, quien hizo antes su primera carga que cuenta.' : 'Gana quien apostó más con plata real; si sigue igual, quien hizo antes su primera carga del período.'; }
// #264: capacidades del modo de plataforma que cambian las reglas y los textos (ver el encabezado). Sin `env` = todo como en girox.
function envOf(e) {
  e = e && typeof e === 'object' ? e : {};
  return { noWager: !!e.noWager, noRollover: !!e.noRollover, manualPay: !!e.manualPay, brand: String(e.brand || '').trim().slice(0, 40) };
}

function defaults() {
  const base = {
    pts: 100, ptsPer: 100000,            // 1 punto cada $1.000 apostados con plata real
    dayCapArs: 300000,                   // por día cuentan hasta $300.000 apostados (300 puntos)
    dayDepositMin: 2000, dayDepositPts: 10, // +10 puntos por cada día con una carga desde $2.000
    weekActiveDays: 3, weekPts: 50,      // +50 puntos por cada semana (lun–dom) con 3 días con carga
    tickets: { per: 50, dayCap: 6, activeDay: 1 }, // 1 ticket cada 50 pts de juego del día (máx. 6/día) + 1 por día con carga
    publishHour: 12
  };
  return {
    enabled: false, // #271: con la función recién prendida los sorteos NO se ven en la app hasta que el admin general cargue premios/fechas y tilde "Sorteos visibles en la app"
    requirements: { app: true, notif: true, telegram: false, phone: true, deposit: true, week: true }, // #981: + celular · #1039: + cuenta con 7 días · #271: `telegram` = unirse a la COMUNIDAD del equipo (apagado de fábrica)
    payout: { rolloverX: 0 },            // #271d: rollover de los premios en plata (flujo propio "Premios de sorteos": el rollover GLOBAL NO lo pisa; 0 = retirable)
    nudge: { enabled: true },            // #271: aviso semanal (lunes) a quien carga y no se anotó al mensual
    mensual: Object.assign({}, base, {
      enabled: true, key: 'mensual', title: 'Sorteo mensual', emoji: '🏆', startMonth: '2026-11',
      milestones: { tenDeposits: 3 },     // 10 cargas en el mes = +3 tickets
      prizes: [
        { pos: 1, img: '📱', name: 'iPhone 18 Pro Max', value: '', mode: 'tickets' },
        { pos: 2, img: '🛍️', name: 'Orden de compra', value: '$1.000.000', mode: 'ranking' },
        { pos: 3, img: '🎰', name: '$500.000 para jugar', value: '', mode: 'ranking' }
      ],
      extra: { enabled: true, title: 'SORTEO EXTRA $1.000.000', per: 0, winners: 10, amount: 100000, minDeposits: 10, requireJoin: false },
      midDraws: { enabled: false, amount: 0, dates: [] }
    }),
    gran: Object.assign({}, base, {
      enabled: true, key: 'gran', title: 'Gran Sorteo', emoji: '🚗', start: '2026-12-01', end: '2027-01-31',
      comingSoon: true, // #1138-i (owner): el del auto queda PRÓXIMAMENTE (se ve, pero sin inscripción) hasta destildarlo en el panel
      missionWeekPct: 0, // #271: esta página no tiene misiones
      milestones: { firstDeposit: 1, fourWeeks: 5, tenDeposits: 5 }, // 1ª carga del período +1 · 4 semanas seguidas activas +5 · 10 cargas +5
      prizes: [
        { pos: 1, img: '🚗', name: 'Peugeot 208 0 km', value: 'Valorado en $30.000.000', mode: 'tickets' },
        { pos: 2, img: '🏝️', name: 'Viaje al Caribe para 2', value: 'Todo incluido · 5 días', mode: 'ranking' },
        { pos: 3, img: '💵', name: 'USD 2.000', value: 'En efectivo', mode: 'ranking' }
      ],
      extra: { enabled: true, title: 'SORTEO EXTRA $1.000.000', per: 0, winners: 10, amount: 100000, minDeposits: 10, requireJoin: false },
      midDraws: { enabled: true, amount: 200000, dates: ['2026-12-15', '2026-12-31', '2027-01-15'] } // sorteos quincenales entre los tickets emitidos hasta ese día
    })
  };
}

// Mezcla lo guardado con los defaults (campo a campo, sin perder claves nuevas del código).
// Hora de publicación del 1° premio (0–23; 0 es válido). #271c
function pubHour(s) { const h = Number(s && s.publishHour); return Number.isInteger(h) && h >= 0 && h <= 23 ? h : 12; }
function normalize(saved, env) {
  const d = defaults(); const s = saved && typeof saved === 'object' ? saved : {};
  const out = Object.assign({}, d, s);
  out.env = envOf(env); // #264: SIEMPRE el del proceso (nunca lo que haya quedado guardado)
  out.requirements = Object.assign({}, d.requirements, s.requirements || {});
  out.payout = Object.assign({}, d.payout, s.payout || {}); out.payout.rolloverX = out.env.noRollover ? 0 : Math.max(0, Math.min(50, Math.round(Number(out.payout.rolloverX) || 0))); // #264: sin rollover en manual / mijoker
  out.nudge = Object.assign({}, d.nudge, s.nudge || {}); out.nudge.enabled = out.nudge.enabled !== false;
  // #264b (M4): sólo cuentan las cargas vinculadas a un movimiento del banco (protege de cargas inventadas por un agente). Apagado de fábrica.
  out.depositsNeedBank = s.depositsNeedBank === true;
  for (const k of ['mensual', 'gran']) {
    out[k] = Object.assign({}, d[k], s[k] || {}); out[k].key = k; out[k].noWager = out.env.noWager; out[k].needBank = out.depositsNeedBank;
    // #264b (M2): sin stats TODO sale de las cargas ⇒ el mínimo de fábrica es más alto (NO_WAGER_DEPOSIT_MIN) para que una carga mínima
    // repetida no saque el máximo. Sólo el valor de fábrica: lo que el owner guardó en el panel se respeta. #264c (B-7): el PUT guarda la
    // config YA normalizada, así que una config guardada trae su `dayDepositMin` explícito y este default no la toca (la función nunca
    // se desplegó con el mínimo viejo; si hubiera una guardada con $2.000, se cambia desde el panel).
    if (out.env.noWager && !(s[k] && s[k].dayDepositMin != null)) out[k].dayDepositMin = NO_WAGER_DEPOSIT_MIN;
    if (!Array.isArray(out[k].prizes) || !out[k].prizes.length) out[k].prizes = d[k].prizes;
    out[k].prizes = [0, 1, 2].map((i) => Object.assign({}, d[k].prizes[i] || { pos: i + 1, img: '🎁', name: '', value: '' }, out[k].prizes[i] || {}, { pos: i + 1, mode: i === 0 ? 'tickets' : 'ranking' }));
    out[k].comingSoon = (s[k] && typeof s[k].comingSoon === 'boolean') ? s[k].comingSoon : !!d[k].comingSoon; // #1138-i
    out[k].extra = Object.assign({}, d[k].extra, (s[k] && s[k].extra) || {});
    out[k].tickets = Object.assign({}, d[k].tickets, (s[k] && s[k].tickets) || {});
    out[k].milestones = Object.assign({}, d[k].milestones, (s[k] && s[k].milestones) || {});
    out[k].midDraws = Object.assign({}, d[k].midDraws, (s[k] && s[k].midDraws) || {});
    if (!Array.isArray(out[k].midDraws.dates)) out[k].midDraws.dates = [];
    out[k].midDraws.dates = out[k].midDraws.dates.map((x) => String(x || '').slice(0, 10)).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)).sort();
    out[k].pts = Math.max(1, Number(out[k].pts) || d[k].pts); out[k].ptsPer = Math.max(1000, Number(out[k].ptsPer) || d[k].ptsPer);
    out[k].dayCapArs = Math.max(0, Number(out[k].dayCapArs) || 0); out[k].dayDepositMin = Math.max(0, Number(out[k].dayDepositMin) || 0);
    out[k].dayDepositPts = Math.max(0, Number(out[k].dayDepositPts) || 0); out[k].weekActiveDays = Math.max(1, Math.round(Number(out[k].weekActiveDays) || d[k].weekActiveDays));
    out[k].weekPts = Math.max(0, Number(out[k].weekPts) || 0); out[k].publishHour = pubHour(out[k]);
    out[k].tickets.per = Math.max(1, Number(out[k].tickets.per) || d[k].tickets.per); out[k].tickets.dayCap = Math.max(0, Number(out[k].tickets.dayCap) || 0); out[k].tickets.activeDay = Math.max(0, Number(out[k].tickets.activeDay) || 0);
    for (const m of Object.keys(out[k].milestones)) out[k].milestones[m] = Math.max(0, Math.round(Number(out[k].milestones[m]) || 0));
  }
  return out;
}

const artDay = (d) => new Date(new Date(d).getTime() - 3 * 3600000).toISOString().slice(0, 10);
const monthOf = (d) => artDay(d).slice(0, 7);
function monthStart(ym) { return new Date(ym + '-01T00:00:00' + ART); }
function monthEnd(ym) { const [y, m] = ym.split('-').map(Number); return new Date(new Date(Date.UTC(y, m, 1) + 3 * 3600000).getTime() - 1); }
function addMonths(ym, n) { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.toISOString().slice(0, 7); }

// Período vigente de un sorteo a la fecha `now`: { periodKey, start, end, publishAt, status: 'soon'|'live'|'closed' }
function periodOf(s, now) {
  now = now ? new Date(now) : new Date();
  if (s.key === 'mensual') {
    const startM = /^\d{4}-\d{2}$/.test(String(s.startMonth || '')) ? s.startMonth : monthOf(now);
    const cur = monthOf(now); const ym = cur < startM ? startM : cur;
    const start = monthStart(ym), end = monthEnd(ym);
    const publishAt = new Date(end.getTime() + 1 + pubHour(s) * 3600000);
    return { periodKey: ym, start, end, publishAt, revealAt: new Date(publishAt.getTime() + REVEAL_H * 3600000), status: now < start ? 'soon' : (now > end ? 'closed' : 'live'), prevKey: addMonths(ym, -1) };
  }
  const start = new Date(String(s.start || '2026-12-01') + 'T00:00:00' + ART);
  const end = new Date(new Date(String(s.end || '2027-01-31') + 'T00:00:00' + ART).getTime() + DAY - 1);
  const publishAt = new Date(end.getTime() + 1 + pubHour(s) * 3600000);
  return { periodKey: String(s.start) + '_' + String(s.end), start, end, publishAt, revealAt: new Date(publishAt.getTime() + REVEAL_H * 3600000), status: now < start ? 'soon' : (now > end ? 'closed' : 'live') };
}
// #271b: período de un mes dado del mensual (para el mes que acaba de cerrar) y el anterior al actual (null si es antes del inicio del programa).
function periodOfKey(s, ym, now) {
  now = now ? new Date(now) : new Date(); if (s.key !== 'mensual' || !/^\d{4}-\d{2}$/.test(String(ym))) return null;
  const start = monthStart(ym), end = monthEnd(ym); const publishAt = new Date(end.getTime() + 1 + pubHour(s) * 3600000);
  return { periodKey: ym, start, end, publishAt, revealAt: new Date(publishAt.getTime() + REVEAL_H * 3600000), status: now < start ? 'soon' : (now > end ? 'closed' : 'live'), prevKey: addMonths(ym, -1) };
}
function prevPeriod(s, now) {
  if (s.key !== 'mensual') return null; const cur = periodOf(s, now);
  const startM = /^\d{4}-\d{2}$/.test(String(s.startMonth || '')) ? s.startMonth : cur.periodKey;
  return cur.prevKey >= startM ? periodOfKey(s, cur.prevKey, now) : null;
}

// Nombre TAPADO para el ranking público: "juanperez22" → "ju•••••22". El propio jugador ve el suyo completo.
function mask(u) {
  u = String(u || ''); if (u.length <= 3) return (u[0] || '?') + '••';
  const n = Math.min(Math.max(u.length - 4, 2), 6);
  return u.slice(0, 2) + '•'.repeat(n) + u.slice(-2);
}

// Lunes (ART, 'YYYY-MM-DD') de la semana de un día 'YYYY-MM-DD'.
function weekOf(day) { const d = new Date(day + 'T12:00:00Z'); const dow = (d.getUTCDay() + 6) % 7; return new Date(d.getTime() - dow * DAY).toISOString().slice(0, 10); }

// Puntos y tickets de un jugador.
// x = { days: { 'YYYY-MM-DD': { wag, dep } }, depositTotal, bonusGranted, deposits, missionWeeks, weeksElapsed }
//   days.wag = apostado bruto de ESE día (lo arma el motor con la diferencia de los acumulados de la plataforma) · days.dep = cargado real ese día.
// #264: con `s.noWager` (manual / mijoker: la plataforma no informa lo apostado) `wag` se IGNORA aunque venga: nunca se inventa juego.
function computePoints(s, x) {
  const days = x.days || {}; const keys = Object.keys(days).sort();
  const dep = Math.max(0, Number(x.depositTotal) || 0), bon = Math.max(0, Number(x.bonusGranted) || 0);
  const realShare = dep + bon > 0 ? Math.min(1, dep / (dep + bon)) : 1;
  const cap = s.dayCapArs > 0 ? s.dayCapArs : Infinity; const tk = s.tickets || { per: 50, dayCap: 6, activeDay: 1 };
  let baseRaw = 0, wagered = 0, wageredCounted = 0, depositDays = 0, ticketsPlay = 0;
  const weekDays = {};
  for (const d of keys) {
    const w = s.noWager ? 0 : Math.max(0, Number(days[d].wag) || 0), dd = Math.max(0, Number(days[d].dep) || 0);
    wagered += w; const counted = Math.min(w, cap); wageredCounted += counted;
    const dayPts = counted * realShare / s.ptsPer * s.pts; baseRaw += dayPts;
    ticketsPlay += Math.min(Math.floor(dayPts / tk.per), tk.dayCap || 0);
    if (dd >= (s.dayDepositMin || 0) && dd > 0) { depositDays++; const wk = weekOf(d); weekDays[wk] = (weekDays[wk] || 0) + 1; }
  }
  const basePts = Math.floor(baseRaw);
  const dayPts = depositDays * (s.dayDepositPts || 0);
  const activeWeeks = Object.keys(weekDays).filter((wk) => weekDays[wk] >= (s.weekActiveDays || 1)).sort();
  const weekPts = activeWeeks.length * (s.weekPts || 0);
  // racha: máximo de semanas activas CONSECUTIVAS
  let streak = 0, best = 0, prev = null;
  for (const wk of activeWeeks) { streak = prev && (new Date(wk + 'T12:00:00Z') - new Date(prev + 'T12:00:00Z')) === 7 * DAY ? streak + 1 : 1; best = Math.max(best, streak); prev = wk; }
  let missionPts = 0;
  if (s.key === 'gran' && s.missionWeekPct > 0) { const weeks = Math.max(1, Number(x.weeksElapsed) || 1), mw = Math.min(weeks, Number(x.missionWeeks) || 0); missionPts = Math.round(basePts * (s.missionWeekPct / 100) * (mw / weeks)); }
  const points = basePts + dayPts + weekPts + missionPts;
  // tickets
  const ms = s.milestones || {}; const nDep = Math.max(0, Number(x.deposits) || 0); const got = {};
  if (ms.firstDeposit > 0 && nDep >= 1) got.firstDeposit = ms.firstDeposit;
  if (ms.tenDeposits > 0 && nDep >= 10) got.tenDeposits = ms.tenDeposits;
  if (ms.fourWeeks > 0 && best >= 4) got.fourWeeks = ms.fourWeeks;
  const ticketsDays = depositDays * (tk.activeDay || 0);
  const ticketsMilestones = Object.values(got).reduce((a, b) => a + b, 0);
  return { points, basePts, dayPts, weekPts, missionPts, realShare: Math.round(realShare * 1000) / 1000, wagered: Math.round(wagered), wageredCounted: Math.round(wageredCounted), depositDays, activeWeeks: activeWeeks.length, streakWeeks: best,
    tickets: { play: ticketsPlay, days: ticketsDays, milestones: ticketsMilestones, total: ticketsPlay + ticketsDays + ticketsMilestones, got } };
}

// ---- SORTEO por semilla (verificable)
function commitHash(seed) { return crypto.createHash('sha256').update(String(seed)).digest('hex'); }
function newSeed() { return crypto.randomBytes(16).toString('hex'); }
// Número ganador (1..total) para una semilla y un sorteo: 1 + (sha256(semilla|sorteo) mod total). `skip` = cuántos saltos ya se hicieron.
function drawNumber(seed, drawKey, total, skip) {
  total = Math.max(0, Math.floor(Number(total) || 0)); if (!total) return 0;
  const h = crypto.createHash('sha256').update(String(seed) + '|' + String(drawKey)).digest('hex');
  const n = Number(BigInt('0x' + h) % BigInt(total));
  return ((n + (Number(skip) || 0)) % total) + 1;
}
// #271b: ganador UNIFORME sobre la lista CONGELADA al publicar la huella (ordenada): posición = sha256(semilla|sorteo) mod cantidad.
function drawIndex(seed, drawKey, count) { const n = drawNumber(seed, drawKey, count, 0); return n ? n - 1 : -1; }
// #271c: SORTEO EXTRA — mezcla determinista (Fisher–Yates) de la lista congelada con sha256(semilla|sorteo|shuffle) encadenado. La huella
// publicada es sha256(semilla): otro dominio, así que con la huella sola no se pueden calcular los ganadores.
const EXTRA_METHOD = 'sha256-shuffle-v3: sha256(semilla|sorteo|shuffle), ids con sal';
function extraShuffle(list, seed, drawKey) {
  const arr = (list || []).slice(); let h = crypto.createHash('sha256').update(String(seed) + '|' + String(drawKey) + '|shuffle').digest();
  for (let i = arr.length - 1; i > 0; i--) { if (i % 8 === 7) h = crypto.createHash('sha256').update(h).digest(); const j = h.readUInt32BE((i % 8) * 4) % (i + 1); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}
// #271c/#271d: identificador público de un participante del SORTEO EXTRA (no expone el userId): la lista pública y su huella usan esto.
// Con SAL (`salt` = llave del sorteo + semilla): con la lista no se puede comprobar si un userId conocido está adentro (antes de revelar,
// la semilla es secreta) ni cruzar listas de distintos sorteos.
function idHash(userId, salt) { return crypto.createHash('sha256').update('srt|' + String(salt || '') + '|' + String(userId)).digest('hex').slice(0, 16); }
// #271d/#264: texto honesto de CÓMO llega un premio en plata. girox: el rollover real (`payout.rolloverX`, el global no lo pisa).
// mijoker: se acredita en el saldo (la plataforma no tiene rollover: ni se nombra). manual: lo carga un agente (no hay acreditación sola).
function prizeRolloverText(x, env) {
  const e = envOf(env);
  if (e.manualPay) return 'los carga un agente en tu usuario' + (e.brand ? ' de ' + e.brand : '') + ' y te avisamos por el chat de la app cuando ya están cargados';
  if (e.noRollover) return 'se acreditan en tu saldo (se pueden retirar)';
  const n = Math.max(0, Math.round(Number(x) || 0)); return n ? 'se acreditan como regalo con ROLLOVER x' + n + ' (para retirarlos hay que apostarlos ' + n + ' veces; las apuestas en deportes no suman)' : 'se acreditan en tu saldo sin rollover (se pueden retirar)';
}
// #264: cómo recibe el cliente un premio en plata, en corto (SORTEO EXTRA en las Bases y en la explicación de Soporte).
function prizeHowText(env) { const e = envOf(env); return e.manualPay ? 'El premio te lo carga un agente en tu usuario' + (e.brand ? ' de ' + e.brand : '') + '.' : 'El premio se acredita en tu saldo.'; }
function listHash(items) { return crypto.createHash('sha256').update((items || []).map(String).join(',')).digest('hex'); }
const _artHour = (now) => (new Date(now).getUTCHours() + 21) % 24;
// #271b: ¿se puede publicar la huella / revelar la semilla AHORA? Devuelve el motivo para no hacerlo (o null). Sin "adelantar".
function commitBlock(s, p, kind, date, now) {
  now = now ? new Date(now) : new Date();
  if (kind === 'mid') { const md = midDrawDates(s, p, now).find((x) => x.date === date); if (!md) return 'Esa fecha no es un sorteo quincenal de este período.'; if (md.status !== 'due') return 'El quincenal del ' + fmtD(date) + ' todavía no llegó.'; return null; }
  if (p.status !== 'closed') return 'El período ' + p.periodKey + ' todavía no cerró (cierra el ' + fmtDay(p.end) + ').';
  if (now.getTime() < p.end.getTime() + FREEZE_H * 3600000) return 'La huella se publica ' + FREEZE_H + ' h después del cierre (con el último día ya puntuado).';
  return null;
}
function revealBlock(d, p, kind, date, now) {
  now = now ? new Date(now) : new Date();
  if (!d || !d.seedHash) return 'Primero hay que publicar la huella.';
  if (d.revealedAt) return null;
  if (now.getTime() < new Date(d.committedAt).getTime() + MIN_GAP_H * 3600000) return 'La semilla se revela al menos ' + MIN_GAP_H + ' h después de publicar la huella.';
  if (kind === 'mid') { if (!(artDay(now) > date || _artHour(now) >= MID_REVEAL_HOUR)) return 'El quincenal se revela desde las ' + MID_REVEAL_HOUR + ' h de ese día.'; return null; }
  const ra = d.revealAt ? new Date(d.revealAt) : p.revealAt; // #271c: la hora queda fija en el acta al publicar la huella
  if (kind === 'main' && now < ra) return 'La semilla del 1° premio se revela desde el ' + fmtDay(ra) + ' (' + REVEAL_H + ' h después de la publicación).';
  return null;
}
// Fechas de los sorteos quincenales dentro del período, con su estado.
function midDrawDates(s, p, now) {
  const md = s.midDraws || {}; if (!md.enabled || !(md.amount > 0)) return [];
  const ps = artDay(p.start), pe = artDay(p.end); const today = artDay(now || new Date());
  return (md.dates || []).filter((d) => d >= ps && d <= pe).map((d) => ({ date: d, amount: md.amount, status: today < d ? 'soon' : 'due' }));
}

// Cuántos ganadores del premio extra hay para N clientes que cumplen.
function extraWinners(extra, n) { if (!extra || !extra.enabled) return 0; const per = Number(extra.per) || 0; const w = Number(extra.winners) || 0; if (per <= 0) return n > 0 ? w : 0; return Math.floor(n / per) * w; }
function extraWho(extra, span, s) { const min = s && s.noWager && s.dayDepositMin > 0 ? ' de ' + money(s.dayDepositMin) + ' o más' : ''; // #264b: sin stats, la carga cuenta desde el mínimo
  return 'todos los clientes con al menos ' + (Number(extra.minDeposits) || 1) + ' cargas reales' + min + ' ' + (span || 'en el mes') + (extra.requireJoin ? ', anotados en este sorteo' : ', estén o no anotados y sin importar el ranking'); }
const extraSpan = (key) => (key === 'gran' ? 'durante el sorteo' : 'en el mes');

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
function payWindow(end) { const x = new Date(new Date(end).getTime() + DAY - 3 * 3600000); const y = x.getUTCFullYear(), m = x.getUTCMonth(); return { mes: MESES[m], anio: y, texto: 'del 1 al 10 de ' + MESES[m] + ' de ' + y }; }
const fmtDay = (d) => { const x = new Date(new Date(d).getTime() - 3 * 3600000); return x.getUTCDate() + ' de ' + MESES[x.getUTCMonth()] + (x.getUTCFullYear() !== new Date().getUTCFullYear() ? ' de ' + x.getUTCFullYear() : ''); };
const money = (n) => '$' + Math.round(Number(n) || 0).toLocaleString('es-AR');
const fmtD = (ymd) => { const [y, m, d] = String(ymd).split('-').map(Number); return d + ' de ' + MESES[m - 1]; };

// Texto corto de la fórmula de puntos y tickets (lo comparten la app, el panel y la respuesta de Soporte).
function rulesText(s) {
  const perK = (s.pts / (s.ptsPer / 1000)); const tk = s.tickets || {};
  // #264c (M-2): sin stats UNA sola regla: sólo existen las cargas de `dayDepositMin` o más (para días, puntos, tickets, hitos, total y elegibilidad).
  const onlyMin = s.noWager && s.dayDepositMin > 0; const minTxt = onlyMin ? ' · sólo cuentan las cargas de ' + money(s.dayDepositMin) + ' o más (las más chicas no suman, tampoco juntando varias)' : '';
  const depPts = '+' + s.dayDepositPts + ' puntos por cada día con una carga ' + (onlyMin ? 'de ' + money(s.dayDepositMin) + ' o más' : 'desde ' + money(s.dayDepositMin)) + ' · +' + s.weekPts + ' puntos por cada semana con ' + s.weekActiveDays + ' días con carga' + minTxt;
  const ms = s.milestones || {}; const hitos = [ms.firstDeposit > 0 && '+' + ms.firstDeposit + ' por tu primera carga del período', ms.fourWeeks > 0 && '+' + ms.fourWeeks + ' por 4 semanas seguidas con actividad', ms.tenDeposits > 0 && '+' + ms.tenDeposits + ' por 10 cargas'].filter(Boolean);
  const hitosTxt = hitos.length ? ' · hitos iguales para todos: ' + hitos.join(', ') : '';
  // #264: sin stats de la plataforma (manual / mijoker) sólo cuentan las CARGAS: se dice eso, sin nombrar lo apostado.
  if (s.noWager) return { pts: depPts + (s.needBank ? ' · sólo cuentan las cargas por transferencia verificada por el banco' : ''), tickets: '+' + tk.activeDay + ' ticket por cada día con una carga ' + (onlyMin ? 'de ' + money(s.dayDepositMin) + ' o más' : 'desde ' + money(s.dayDepositMin)) + hitosTxt + minTxt };
  const pts = perK.toLocaleString('es-AR') + ' punto por cada $1.000 apostados con plata real (hasta ' + money(s.dayCapArs) + ' por día) · ' + depPts + (s.key === 'gran' && s.missionWeekPct ? ' · +' + s.missionWeekPct + '% por semanas con misiones' : '');
  const tickets = '1 ticket por cada ' + tk.per + ' puntos de juego del día (máximo ' + tk.dayCap + ' por día) · +' + tk.activeDay + ' ticket por cada día con carga' + hitosTxt;
  return { pts, tickets };
}

// BASES Y CONDICIONES (texto completo por sorteo, armado con los números de la config). Devuelve [{ t: título, d: detalle }].
function terms(cfg, which, now, brand) {
  const E = envOf(cfg.env); const NW = E.noWager; // #264: modo de plataforma (qué cuenta y cómo se cobra)
  const B = String(brand || E.brand || '').trim() || 'la sala'; // #271: marca del equipo del cliente (sin marca: "la sala")
  const r = cfg.requirements || {}; const m = cfg.mensual, g = cfg.gran;
  const s = which === 'gran' ? g : m; const p = periodOf(s, now); const pay = payWindow(p.end); const rt = rulesText(s);
  const reqs = [r.app && 'la app instalada', r.notif && 'las notificaciones activadas', r.telegram && 'estar unido a nuestra Comunidad (ahí anunciamos los ganadores)', r.phone && 'tu número de celular verificado en el Perfil', r.deposit && 'al menos una carga real'].filter(Boolean).join(', ');
  const pub = fmtDay(p.publishAt) + ' a las ' + pubHour(s) + ':00 h'; const rev = fmtDay(p.revealAt) + ' a las ' + pubHour(s) + ':00 h';
  const P = s.prizes || []; const p1 = P[0] || {}, p2 = P[1] || {}, p3 = P[2] || {};
  const nm = (x) => x.name + (x.value ? ' (' + x.value + ')' : '');
  const mids = midDrawDates(s, p, now);
  const out = [];
  out.push({ t: 'Cómo funciona, paso a paso', d: '1) Te anotás en esta pantalla (una sola vez). 2) ' + (NW ? 'Cargás como siempre: cada día con carga suma PUNTOS y te emite TICKETS numerados, que ves en la app (los hitos dan tickets extra).' : 'Cargás y jugás como siempre: cada apuesta con plata real suma PUNTOS y cada día con carga y cada ' + (s.tickets || {}).per + ' puntos de juego te emiten TICKETS numerados, que ves en la app.') + ' 3) El ' + fmtDay(p.end) + ' a las 23:59 h (hora argentina) cierra el período: se congelan el ranking y los tickets, y ' + FREEZE_H + ' h después se publica la HUELLA del sorteo. 4) El ' + rev + ' (' + REVEAL_H + ' h después del ' + pub + ') se revela la semilla y sale el ticket ganador del 1° premio; el 2° y el 3° son para los dos anotados con más puntos al cierre.' });
  out.push({ t: 'Fechas de este período', d: 'Del ' + fmtDay(p.start) + ' al ' + fmtDay(p.end) + ' (hora argentina). ' + (NW ? 'Las cargas de antes del inicio no suman.' : 'Lo jugado antes del inicio no suma.') + ' Ganadores publicados el ' + rev + '.' });
  out.push({ t: 'Puntos (ranking)', d: NW ? rt.pts + '. Cuentan sólo tus cargas reales (los bonos y regalos no son cargas). Cada día suma una sola vez, cargues una vez o varias: lo que vale es la constancia.' + (s.dayDepositMin > 0 ? ' Con cargas menores a ' + money(s.dayDepositMin) + ' no se suman puntos ni tickets y no se puede ganar.' : '') : rt.pts + '. Los bonos no suman: se toma la parte de lo apostado proporcional a tus cargas reales del período (ej.: cargaste $100.000 y recibiste $50.000 de bono ⇒ cuenta 2/3 de lo apostado). El techo diario hace que la constancia valga más que una sola noche fuerte.' });
  out.push({ t: 'Tickets (1° premio)', d: rt.tickets + '. Cada ticket es un número correlativo que emite el sistema cuando lo ganás y queda a tu nombre: lo ves en "Mis tickets". Los tickets no se gastan ni se pierden hasta el sorteo final del período.' });
  out.push({ t: 'Premios', d: '1° premio: ' + nm(p1) + ' → se SORTEA entre todos los tickets emitidos de los anotados (más tickets, más chances; todos tienen alguna). 2° premio: ' + nm(p2) + ' y 3° premio: ' + nm(p3) + ' → para los dos anotados con más PUNTOS al cierre (el ganador del 1° no ocupa un lugar del ranking: si es el primero en puntos, el 2° y 3° pasan al siguiente). Cada premio puede cobrarse en efectivo por el valor publicado.' });
  if (mids.length) out.push({ t: 'Sorteos quincenales', d: 'Además, el ' + mids.map((x) => fmtD(x.date)).join(', el ') + ' se sortea ' + money(mids[0].amount) + ' entre todos los tickets emitidos hasta ese día (los tickets siguen valiendo para el premio mayor). Mismo método: huella publicada al empezar ese día y semilla revelada desde las ' + MID_REVEAL_HOUR + ' h.' });
  if (s.extra && s.extra.enabled) { const e = s.extra; const cuantos = (Number(e.per) || 0) > 0 ? e.winners + ' premios de ' + money(e.amount) + ' por cada ' + e.per + ' clientes que cumplan' : e.winners + ' premios de ' + money(e.amount) + ' (' + money(e.amount * e.winners) + ' en total)';
    out.push({ t: e.title || 'SORTEO EXTRA', d: 'Es un EXTRA de ' + money(e.amount * e.winners) + ', aparte de los premios de este sorteo: ' + extraWho(e, extraSpan(which), s) + ' participan del sorteo AL AZAR de ' + cuantos + '. Cada cliente que cumple entra una sola vez. Al cierre se congela la lista y se publican su HUELLA y su cantidad; al menos ' + MIN_GAP_H + ' h después se revela la semilla y la lista se mezcla con sha256(semilla + "|" + sorteo + "|shuffle"): los primeros de la mezcla ganan. ' + prizeHowText(E) + '' }); }
  out.push({ t: 'Cómo se sortea (verificable)', d: 'Al publicar la HUELLA (sha256) de una semilla secreta se congela la lista de tickets que pueden ganar (los de clientes anotados antes del cierre, sin cuentas bloqueadas, duplicadas ni marcadas) y se publican su cantidad y su huella: eso nos compromete a esa semilla y a esa lista. El día del sorteo se revela la semilla y el ganador es el ticket en la posición sha256(semilla + "|" + sorteo) módulo cantidad de esa lista (ordenada por número): todos los tickets de la lista tienen la misma chance. Con la semilla, cualquiera puede repetir la cuenta.' });
  out.push({ t: 'Cómo y cuándo se cobra', d: 'Los premios se pagan ' + pay.texto + ' (dentro de los primeros 10 días del mes siguiente al cierre). Los premios en PLATA (quincenales y ' + ((s.extra && s.extra.title) || 'SORTEO EXTRA') + ') ' + prizeRolloverText((cfg.payout || {}).rolloverX, E) + '. Nuestro Soporte de entrega de premios te escribe por el chat de la app para coordinar. Para cobrar tenés que ser el titular de la cuenta, acreditarlo con tu DNI y tener el celular verificado.' });
  out.push({ t: 'Requisitos para anotarse', d: 'Tenés que tener ' + reqs + '. Te anotás una sola vez y quedás anotado para todo el sorteo. El ranking y los tickets se calculan para todos los clientes que cargaron ' + (NW ? '' : 'y jugaron ') + 'en el período (con el nombre tapado), pero los premios son sólo para los anotados.' });
  out.push({ t: 'Quiénes participan', d: 'Clientes registrados en la app con al menos una carga real' + (NW && s.dayDepositMin > 0 ? ' de ' + money(s.dayDepositMin) + ' o más' : '') + ' en el período.' + (NW && s.needBank ? ' Sólo cuentan las cargas por transferencia verificada por el banco.' : '') + ' Una persona = una cuenta; las cuentas duplicadas, con jugadas irregulares o marcadas por el radar de estafas quedan afuera.' });
  out.push({ t: 'Actualización y transparencia', d: 'El ranking y los tickets se actualizan cada hora con ' + (NW ? 'las cargas registradas' : 'lo apostado') + ' hasta ese momento. Cada jugador ve su puesto, sus puntos y sus números en todo momento; los demás aparecen con el nombre tapado. Al cierre se congela y se publica tal cual.' });
  out.push({ t: 'Empate en puntos', d: tieText(E) });
  out.push({ t: 'Reglas generales', d: 'Premios, extras y reglas de cada período se publican acá antes de que empiece; lo que vale es lo publicado para ese período. ' + B + ' puede anular la participación de cuentas con fraude, multicuentas o apuestas irregulares. Sólo mayores de 18 años. Jugá con responsabilidad.' });
  return out;
}

// #271: llave del registro de un sorteo en Config['sorteoDraws'] (por campo) y reference FIJA de un premio en plata.
// Un premio = (sorteo, período, tipo, fecha del quincenal, cliente): la misma llave siempre ⇒ la plataforma (o la bandeja de tareas del modo manual) nunca lo paga dos veces.
function drawKey(key, periodKey, kind, date) { return key + ':' + periodKey + ':' + (kind === 'mid' ? 'mid:' + date : 'main'); }
function extraKey(key, periodKey) { return key + ':' + periodKey; }
function prizeRef(key, periodKey, kind, date, userId) {
  const k = String(key).replace(/[^a-z0-9]/gi, ''), pk = String(periodKey).replace(/[^0-9A-Za-z_-]/g, '');
  const t = kind === 'mid' ? 'm' + String(date || '').replace(/[^0-9-]/g, '') : 'x';
  return 'vip-srt-' + k + '-' + pk + '-' + t + '-' + String(userId || '').replace(/[^0-9A-Za-z_-]/g, '');
}

// #271 (réplica #944): variables de la EXPLICACIÓN del sorteo que manda Soporte (`/sys_sorteo_explain`), armadas con la config vigente.
function explainVars(cfg, now) {
  now = now ? new Date(now) : new Date();
  const one = (s) => { const p = periodOf(s, now); const pr = (s.prizes || []).map((x) => x.pos + '° ' + x.name + (x.value ? ' (' + x.value + ')' : '')).join(' · ');
    if (s.comingSoon) return s.emoji + ' ' + String(s.title).toUpperCase() + ': PRÓXIMAMENTE (todavía sin inscripción). Premios: ' + pr + '.';
    const cuando = p.status === 'soon' ? 'Empieza el ' + fmtDay(p.start) : (p.status === 'live' ? 'En curso hasta el ' + fmtDay(p.end) : 'Cerrado');
    return s.emoji + ' ' + String(s.title).toUpperCase() + ': ' + cuando + '. El 1° premio se SORTEA entre los tickets de los anotados (más tickets, más chances; todos tienen alguna); el 2° y el 3° son para los dos anotados con más puntos. Premios: ' + pr + '.'; };
  const m = cfg.mensual, g = cfg.gran; const pm = periodOf(m, now); const req = cfg.requirements || {};
  const reqs = [req.app && 'app instalada', req.notif && 'notificaciones activadas', req.telegram && 'unido a nuestra Comunidad', req.phone && 'número de celular verificado en el Perfil', req.deposit && 'al menos una carga', req.week && 'cuenta con 7 días'].filter(Boolean).join(', ') || 'es gratis';
  const rt = rulesText(m);
  const extras = [m, g].filter((s) => s.enabled && s.extra && s.extra.enabled).map((s) => '🎁 ' + (s.extra.title || 'SORTEO EXTRA') + ' del ' + s.title + ': ' + s.extra.winners + ' premios de ' + money(s.extra.amount) + ' (' + money(s.extra.amount * s.extra.winners) + ') al azar entre ' + extraWho(s.extra, extraSpan(s.key), s) + '. Con semilla publicada. ' + prizeHowText(cfg.env));
  return { desempate: cfg.env && cfg.env.noWager ? ' Si hay empate en puntos, queda arriba quien más cargó en el período.' : '', bonos: cfg.env && cfg.env.noWager ? '' : ' Los bonos no suman.', puntos: rt.pts, tickets: rt.tickets, mensual: m.enabled ? one(m) : '', gran: g.enabled ? one(g) : '', pts: String(m.pts), ptsper: money(m.ptsPer), requisitos: reqs,
    pago: payWindow(pm.end).texto + ' (dentro de los primeros 10 días del mes siguiente al cierre)', extra: extras.length ? extras.join('\n\n') + '\n\n' : '' };
}

module.exports = { NO_WAGER_DEPOSIT_MIN, rankOrder, rankSort, rankBefore, rankCmp, tieText, envOf, prizeHowText, prizeRolloverText, EXTRA_METHOD, extraShuffle, idHash, pubHour, FREEZE_H, REVEAL_H, MIN_GAP_H, MID_REVEAL_HOUR, periodOfKey, prevPeriod, drawIndex, listHash, commitBlock, revealBlock, drawKey, extraKey, prizeRef, explainVars, defaults, normalize, periodOf, mask, weekOf, computePoints, commitHash, newSeed, drawNumber, midDrawDates, extraWinners, extraWho, extraSpan, rulesText, terms, payWindow, artDay, monthOf, fmtDay, money, DAY };
