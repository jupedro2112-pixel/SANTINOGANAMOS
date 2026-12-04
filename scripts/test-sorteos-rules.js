// #981: reglas puras de los sorteos (puntos con techo diario, constancia, tickets, hitos, sorteo por semilla). node scripts/test-sorteos-rules.js
const R = require('../src/services/sorteos'); const assert = require('assert');
const cfg = R.normalize(null); const m = cfg.mensual, g = cfg.gran;
assert.strictEqual(cfg.requirements.phone, true); assert.strictEqual(m.prizes[0].mode, 'tickets'); assert.strictEqual(m.prizes[1].mode, 'ranking');
// constante: 30 días × $5.000 cargados y $20.000 apostados por día
const days = {}; for (let i = 1; i <= 30; i++) days['2026-11-' + String(i).padStart(2, '0')] = { wag: 20000, dep: 5000 };
const c = R.computePoints(m, { days, depositTotal: 150000, bonusGranted: 0, deposits: 30 });
assert.strictEqual(c.basePts, 600, '20 pts × 30 días'); assert.strictEqual(c.dayPts, 300); assert.ok(c.weekPts >= 200, 'semanas activas: ' + c.weekPts); assert.strictEqual(c.tickets.play, 0, '20 pts/día < 50 ⇒ sin tickets de juego');
assert.strictEqual(c.tickets.days, 30); assert.strictEqual(c.tickets.milestones, 3, '10 cargas ⇒ +3'); assert.strictEqual(c.tickets.total, 33);
// ballena: 1 noche de $3.000.000 apostados, 1 carga
const w = R.computePoints(m, { days: { '2026-11-10': { wag: 3000000, dep: 500000 } }, depositTotal: 500000, bonusGranted: 0, deposits: 1 });
assert.strictEqual(w.basePts, 300, 'techo diario $300.000'); assert.strictEqual(w.tickets.play, 6, 'máx 6 tickets/día'); assert.strictEqual(w.tickets.total, 7);
assert.ok(c.points > w.points, 'la constancia gana al pico: ' + c.points + ' vs ' + w.points);
// bonos no suman (realShare)
const b = R.computePoints(m, { days: { '2026-11-10': { wag: 100000, dep: 100000 } }, depositTotal: 100000, bonusGranted: 50000, deposits: 1 });
assert.strictEqual(b.realShare, 0.667); assert.strictEqual(b.basePts, 66);
// gran: hitos y racha de 4 semanas
const gd = {}; for (let i = 1; i <= 28; i++) gd['2026-12-' + String(i).padStart(2, '0')] = { wag: 60000, dep: i % 2 ? 10000 : 0 };
const gg = R.computePoints(g, { days: gd, depositTotal: 140000, bonusGranted: 0, deposits: 14, missionWeeks: 2, weeksElapsed: 4 });
assert.strictEqual(gg.streakWeeks, 4, 'racha: ' + JSON.stringify(gg)); assert.deepStrictEqual(gg.tickets.got, { firstDeposit: 1, tenDeposits: 5, fourWeeks: 5 }); assert.strictEqual(gg.tickets.play, 28, '60 pts/día ⇒ 1 ticket/día'); assert.strictEqual(gg.missionPts, 0, '#271: sin misiones en esta app');
// sorteo por semilla: determinista, en rango, salto al siguiente
const seed = R.newSeed(); assert.strictEqual(R.commitHash(seed).length, 64);
const n1 = R.drawNumber(seed, 'mensual:2026-11:main', 20000); assert.ok(n1 >= 1 && n1 <= 20000); assert.strictEqual(R.drawNumber(seed, 'mensual:2026-11:main', 20000), n1);
assert.strictEqual(R.drawNumber(seed, 'mensual:2026-11:main', 20000, 1), (n1 % 20000) + 1); assert.notStrictEqual(R.drawNumber(seed, 'otro', 20000), n1 === 1 ? 2 : 1, 'distinto sorteo');
assert.strictEqual(R.drawNumber(seed, 'x', 0), 0); assert.strictEqual(R.drawNumber('a', 'b', 1), 1);
// quincenales dentro del período
const p = R.periodOf(g, new Date('2026-12-20T15:00:00Z')); const mids = R.midDrawDates(g, p, new Date('2026-12-20T15:00:00Z'));
assert.strictEqual(mids.length, 3); assert.strictEqual(mids[0].status, 'due'); assert.strictEqual(mids[1].status, 'soon');
// bases
const t = R.terms(cfg, 'gran', new Date('2026-12-20T15:00:00Z')); const all = t.map((x) => x.t + ' ' + x.d).join('\n');
for (const s of ['Tickets (1° premio)', 'se SORTEA entre todos los tickets', 'Sorteos quincenales', 'sha256', 'celular verificado', 'misma chance', '48 h después', '$300.000 por día', '+5 por 4 semanas seguidas']) assert.ok(all.includes(s), 'bases: ' + s);
assert.ok(!/undefined|NaN/.test(all));
const rt = R.rulesText(m); assert.ok(rt.pts.includes('1 punto por cada $1.000') && rt.tickets.includes('+3 por 10 cargas'));
// #271: llaves, reference FIJA por premio (idempotencia del pago), bases sin la marca de otra app, explicación de Soporte
assert.strictEqual(R.drawKey('mensual', '2026-11', 'main'), 'mensual:2026-11:main'); assert.strictEqual(R.drawKey('gran', 'P', 'mid', '2026-12-15'), 'gran:P:mid:2026-12-15');
assert.strictEqual(R.extraKey('mensual', '2026-11'), 'mensual:2026-11');
const r1 = R.prizeRef('mensual', '2026-12', 'extra', null, 'u-1'); assert.strictEqual(r1, R.prizeRef('mensual', '2026-12', 'extra', null, 'u-1'), 'misma reference al reintentar');
assert.ok(/^vip-srt-/.test(r1)); assert.notStrictEqual(r1, R.prizeRef('mensual', '2026-12', 'extra', null, 'u-2')); assert.notStrictEqual(r1, R.prizeRef('mensual', '2027-01', 'extra', null, 'u-1'));
assert.notStrictEqual(R.prizeRef('gran', 'P', 'mid', '2026-12-15', 'u'), R.prizeRef('gran', 'P', 'mid', '2026-12-31', 'u'));
const tb = R.terms(cfg, 'mensual', new Date('2026-12-20T15:00:00Z'), 'MiSala').map((x) => x.t + ' ' + x.d).join('\n');
assert.ok(!/PICA|Telegram/i.test(tb), 'bases sin PICA ROJA ni Telegram'); assert.ok(!/undefined|NaN/.test(tb));
assert.strictEqual(R.normalize({ payout: { rolloverX: 999 } }).payout.rolloverX, 50); assert.strictEqual(R.normalize({}).payout.rolloverX, 0); assert.strictEqual(R.normalize({}).nudge.enabled, true);
assert.strictEqual(R.normalize({}).requirements.telegram, false, 'Comunidad apagada de fábrica');
const ev = R.explainVars(cfg, new Date('2026-12-20T15:00:00Z')); for (const k of ['puntos', 'tickets', 'mensual', 'gran', 'requisitos', 'pago', 'extra']) assert.ok(typeof ev[k] === 'string' && !/undefined|NaN/.test(ev[k]), 'explainVars.' + k);
// #271b: tiempos y reglas de publicar / revelar (sin adelantar), ganador uniforme sobre la lista, mes anterior del mensual
{ const mm = R.normalize({}).mensual; const now0 = new Date('2026-12-15T15:00:00Z'); const pc = R.periodOf(mm, now0);
  assert.ok(/no cerró/.test(R.commitBlock(mm, pc, 'main', null, now0)), 'en curso: no se publica');
  const pd = R.periodOfKey(mm, '2026-11', now0); assert.strictEqual(pd.status, 'closed'); assert.strictEqual(R.prevPeriod(mm, now0).periodKey, '2026-11');
  assert.strictEqual(R.prevPeriod(Object.assign({}, mm, { startMonth: '2026-12' }), now0), null, 'antes del inicio del programa no hay mes anterior');
  assert.ok(/6 h/.test(R.commitBlock(mm, pd, 'main', null, new Date(pd.end.getTime() + 3600000))), 'huella a +6 h');
  assert.strictEqual(R.commitBlock(mm, pd, 'main', null, new Date(pd.end.getTime() + 6 * 3600000 + 1000)), null);
  const d0 = { seedHash: 'x', committedAt: new Date(pd.end.getTime() + 6 * 3600000).toISOString() };
  assert.ok(/12 h/.test(R.revealBlock(d0, pd, 'main', null, new Date(pd.end.getTime() + 7 * 3600000))));
  assert.ok(/se revela desde/.test(R.revealBlock(d0, pd, 'main', null, new Date(pd.publishAt.getTime() + 47 * 3600000))));
  assert.strictEqual(R.revealBlock(d0, pd, 'main', null, new Date(pd.revealAt.getTime() + 1000)), null); assert.strictEqual(pd.revealAt - pd.publishAt, R.REVEAL_H * 3600000);
  assert.ok(R.revealBlock(null, pd, 'main', null, now0), 'sin huella no se revela');
  const g0 = R.normalize({}).gran; const pg = R.periodOf(g0, now0); const dm = { seedHash: 'x', committedAt: '2026-12-15T03:30:00Z' };
  assert.strictEqual(R.commitBlock(g0, pg, 'mid', '2026-12-31', now0).includes('no llegó'), true); assert.strictEqual(R.commitBlock(g0, pg, 'mid', '2026-12-15', now0), null);
  assert.ok(R.revealBlock(dm, pg, 'mid', '2026-12-15', new Date('2026-12-15T22:00:00Z')), '19 h: todavía no'); assert.strictEqual(R.revealBlock(dm, pg, 'mid', '2026-12-15', new Date('2026-12-15T23:30:00Z')), null);
  const cnt = [0, 0, 0, 0]; for (let i = 0; i < 4000; i++) cnt[R.drawIndex('s' + i, 'k', 4)]++; assert.ok(cnt.every((c) => c > 850 && c < 1150), 'uniforme: ' + cnt);
  assert.strictEqual(R.drawIndex('s', 'k', 0), -1); assert.strictEqual(R.listHash([1, 2]), R.listHash([1, 2])); assert.notStrictEqual(R.listHash([1, 2]), R.listHash([2, 1])); }
// #271c M1: la mezcla del SORTEO EXTRA NO se puede calcular con la huella pública (sha256(semilla)): usa otro dominio.
{ const crypto = require('crypto'); const L = Array.from({ length: 50 }, (_, i) => ['id' + i, 'user' + i]); let diff = 0;
  const v1 = (list, h0) => { const arr = list.slice(); let h = h0; for (let i = arr.length - 1; i > 0; i--) { if (i % 8 === 7) h = crypto.createHash('sha256').update(h).digest(); const j = h.readUInt32BE((i % 8) * 4) % (i + 1); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  for (let k = 0; k < 20; k++) { const seed = R.newSeed(); const pub = Buffer.from(R.commitHash(seed), 'hex'); const real = R.extraShuffle(L, seed, 'mensual:2026-12');
    assert.deepStrictEqual(real, R.extraShuffle(L, seed, 'mensual:2026-12'), 'determinista'); assert.strictEqual(real.length, 50);
    if (JSON.stringify(v1(L, pub).slice(0, 10)) !== JSON.stringify(real.slice(0, 10))) diff++; }
  assert.strictEqual(diff, 20, 'con la huella sola no salen los ganadores'); assert.notStrictEqual(R.idHash('u1'), R.idHash('u2')); assert.strictEqual(R.idHash('u1').length, 16);
  assert.strictEqual(R.normalize({ mensual: { publishHour: 0 } }).mensual.publishHour, 0); assert.strictEqual(R.normalize({ mensual: { publishHour: 24 } }).mensual.publishHour, 12);
  const pm = R.periodOfKey(R.normalize({ mensual: { publishHour: 0 } }).mensual, '2026-12'); assert.strictEqual(pm.publishAt.getTime() - pm.end.getTime(), 1, 'hora 0 = medianoche');
  const dFix = { seedHash: 'x', committedAt: '2027-01-01T00:00:00Z', revealAt: '2027-01-10T00:00:00Z' }; assert.ok(/se revela desde/.test(R.revealBlock(dFix, pm, 'main', null, new Date('2027-01-05T00:00:00Z'))), 'B6: manda la hora fija del acta'); }
// #271d: Bases honestas con el rollover de los premios en plata; idHash con sal
{ const t0 = R.terms(R.normalize({ payout: { rolloverX: 0 } }), 'mensual', new Date('2026-12-15T15:00:00Z'), 'X').map((x) => x.d).join(' ');
  const t3 = R.terms(R.normalize({ payout: { rolloverX: 3 } }), 'mensual', new Date('2026-12-15T15:00:00Z'), 'X').map((x) => x.d).join(' ');
  assert.ok(/sin rollover/.test(t0) && !/ROLLOVER x/.test(t0), 'sin rollover ⇒ lo dice'); assert.ok(/ROLLOVER x3/.test(t3), 'rollover x3 ⇒ lo dice');
  assert.notStrictEqual(R.idHash('u1', 'a'), R.idHash('u1', 'b')); assert.ok(/v3/.test(R.EXTRA_METHOD)); }
// #264: los TRES modos de plataforma. girox (sin env) = todo lo de arriba. manual / mijoker = `noWager`: la plataforma no informa lo
// apostado ⇒ puntos y tickets SÓLO por cargas, aunque alguien le pase un `wag` (nunca se inventa juego); sin rollover; textos honestos.
{ const ENVS = { girox: {}, mijoker: { noWager: true, noRollover: true, brand: 'MIJOKER' }, manual: { noWager: true, noRollover: true, manualPay: true, brand: 'GANAMOS' } };
  const days = { '2026-12-07': { wag: 900000, dep: 50000 }, '2026-12-08': { wag: 900000, dep: 50000 }, '2026-12-09': { wag: 0, dep: 50000 }, '2026-12-20': { wag: 500000, dep: 1000 } };
  const x = { days, depositTotal: 151000, bonusGranted: 0, deposits: 10 };
  for (const mode of Object.keys(ENVS)) {
    const cfg = R.normalize({ payout: { rolloverX: 5 } }, ENVS[mode]); const nw = mode !== 'girox'; const m = cfg.mensual, g = cfg.gran;
    assert.strictEqual(!!m.noWager, nw, mode + ': noWager'); assert.strictEqual(cfg.payout.rolloverX, nw ? 0 : 5, mode + ': rollover de premios');
    assert.strictEqual(R.normalize(Object.assign({}, cfg, { env: { noWager: !nw } }), ENVS[mode]).mensual.noWager, nw, mode + ': el env guardado no manda, manda el del proceso');
    const pm = R.computePoints(m, x), pg = R.computePoints(g, x);
    if (nw) {
      // 3 días con carga desde $2.000 (el 20/12 cargó $1.000: no cuenta) en la misma semana ⇒ 30 + 50; nada por lo "apostado"
      assert.ok(pm.points === 80 && pm.basePts === 0 && pm.wagered === 0 && pm.wageredCounted === 0 && pm.dayPts === 30 && pm.weekPts === 50, mode + ': ' + JSON.stringify(pm));
      assert.deepStrictEqual(pm.tickets, { play: 0, days: 3, milestones: 3, total: 6, got: { tenDeposits: 3 } }, mode + ': tickets mensual');
      assert.deepStrictEqual(pg.tickets, { play: 0, days: 3, milestones: 6, total: 9, got: { firstDeposit: 1, tenDeposits: 5 } }, mode + ': tickets gran');
      const rt = R.rulesText(m); assert.ok(!/apost|juego/i.test(rt.pts + rt.tickets) && /día con una carga/.test(rt.pts) && /ticket por cada día con una carga/.test(rt.tickets), mode + ': reglas ' + JSON.stringify(rt));
    } else {
      assert.ok(pm.basePts > 0 && pm.wagered === 2300000 && pm.tickets.play > 0 && pm.points === pm.basePts + 30 + 50, mode + ': ' + JSON.stringify(pm));
      assert.ok(/apostados con plata real/.test(R.rulesText(m).pts));
    }
    for (const which of ['mensual', 'gran']) {
      const t = R.terms(cfg, which, new Date('2026-12-15T15:00:00Z')).map((y) => y.t + ': ' + y.d).join('\n'); const ex = R.explainVars(cfg, new Date('2026-12-15T15:00:00Z')); const exAll = Object.values(ex).join(' ');
      assert.ok(!/undefined|NaN|BUFFALO|PICA ROJA|1girox/.test(t + exAll), mode + ' ' + which + ': textos limpios');
      if (nw) assert.ok(!/apost|rollover|y jugás|lo jugado|jugaron/i.test(t + exAll), mode + ' ' + which + ': sin stats no se nombra lo apostado ni el rollover\n' + t + '\n' + exAll);
      else assert.ok(/ROLLOVER x5/.test(t) && /apostados/.test(t) && ex.bonos === ' Los bonos no suman.', mode + ': girox como siempre');
      if (mode === 'manual') assert.ok(/los carga un agente en tu usuario de GANAMOS y te avisamos/.test(t) && /te lo carga un agente/.test(ex.extra) && !/se acredita/.test(t + ex.extra) && /GANAMOS puede anular/.test(t), 'manual: el premio lo carga un agente\n' + t);
      if (mode === 'mijoker') assert.ok(/se acreditan en tu saldo \(se pueden retirar\)/.test(t) && /El premio se acredita en tu saldo/.test(ex.extra) && !/agente/.test(t + ex.extra) && /MIJOKER puede anular/.test(t), 'mijoker: se acredita en el saldo\n' + t);
      if (nw) assert.strictEqual(ex.bonos, '');
    }
  }
  // la reference del premio no depende del modo (la misma llave en la API, en el libro mayor y en la bandeja de tareas)
  assert.strictEqual(R.prizeRef('mensual', '2026-12', 'extra', null, 'u-1'), 'vip-srt-mensual-2026-12-x-u-1'); assert.strictEqual(R.prizeRef('gran', '2026-12-01_2027-01-31', 'mid', '2026-12-15', 'u1'), 'vip-srt-gran-2026-12-01_2027-01-31-m2026-12-15-u1');
  console.log('✔ 3 modos: girox con lo apostado y rollover · mijoker y manual sólo por cargas, sin rollover · manual: el premio lo carga un agente'); }
// #264b: (M1) el ORDEN del ranking en un solo lugar: sort de Mongo, "va antes que" (tu puesto) y comparador dicen lo mismo, con empates.
// (M2) sin stats: mínimo de fábrica $10.000 (lo guardado se respeta), desempate por total cargado; `depositsNeedBank` apagado de fábrica.
{ const G = R.rankOrder({}), N = R.rankOrder({ noWager: true });
  assert.deepStrictEqual(R.rankSort(G), { points: -1, wagered: -1, firstDepositAt: 1, userId: 1 }); assert.deepStrictEqual(R.rankSort(N), { points: -1, depositTotal: -1, firstDepositAt: 1, userId: 1 });
  assert.deepStrictEqual(Object.keys(R.rankSort(G)).slice(0, 3), ['points', 'wagered', 'firstDepositAt'], 'girox: el mismo orden de BUFFALOGIROX (userId sólo lo hace total)');
  const D = (h) => new Date('2026-12-0' + h + 'T12:00:00Z'); const rows = [];
  for (const points of [10, 20]) for (const depositTotal of [20000, 30000]) for (const day of [1, 2]) for (const userId of ['a', 'b']) rows.push({ userId: userId + points + depositTotal + day, points, depositTotal, wagered: depositTotal * 2, firstDepositAt: D(day) });
  rows.push({ userId: 'sinfecha', points: 10, depositTotal: 20000, wagered: 40000, firstDepositAt: null });
  rows.push({ userId: 'sintotal', points: 10, firstDepositAt: D(1) }); rows.push({ userId: 'sinnada', points: 10 }); // #264c (B-6): campos ausentes
  // "va antes" evaluado como lo haría Mongo ($or de igualdades + una comparación estricta)
  const ok1 = (r, c) => Object.keys(c).every((k) => { if (k === '$or') return c[k].some((o) => ok1(r, o)); const v = c[k], x = r[k]; if (v === null) return x == null; if (v && typeof v === 'object' && '$ne' in v) return x != null; if (v && typeof v === 'object' && !(v instanceof Date)) { if (x == null) return false; const xn = x instanceof Date ? x.getTime() : x, vn = (v.$gt !== undefined ? v.$gt : v.$lt); const vv = vn instanceof Date ? vn.getTime() : vn; return v.$gt !== undefined ? xn > vv : xn < vv; } if (v instanceof Date) return x instanceof Date && x.getTime() === v.getTime(); return x === v; });
  for (const order of [G, N]) { const sorted = rows.slice().sort(R.rankCmp(order)); // #264c (B-6): TODAS las filas, también las que no tienen fecha o total
    { const of = (id) => sorted.findIndex((r) => r.userId === id); const sec = order[1][0]; const peers = sorted.filter((r) => r.points === 10 && r[sec] === (sec === 'wagered' ? 40000 : 20000));
      assert.strictEqual(peers[0].userId, 'sinfecha', 'sin fecha ordena como en Mongo (null primero en ascendente)'); assert.ok(of('sintotal') > of('a10200001') && of('sinnada') === of('sintotal') - 1 && of('sintotal') === sorted.length - 1, 'sin total: al final de los de sus puntos (null último en descendente), y entre ellos primero el que no tiene fecha: ' + sorted.map((r) => r.userId).slice(-3)); }
    sorted.forEach((me, i) => { const before = sorted.filter((r) => R.rankBefore(order, me).$or.some((c) => ok1(r, c))).length; assert.strictEqual(before, i, 'puesto de ' + me.userId + ': ' + (before + 1) + ' ≠ ' + (i + 1)); });
    assert.strictEqual(new Set(sorted.map((r) => r.userId)).size, sorted.length); }
  const srt = rows.filter((r) => r.firstDepositAt).sort(R.rankCmp(N)).map((r) => r.userId); assert.deepStrictEqual(srt.slice(0, 4), ['a20300001', 'b20300001', 'a20300002', 'b20300002'], 'sin stats: puntos ↓ total ↓ fecha ↑ id ↑: ' + srt.slice(0, 4));
  { const b = R.rankBefore(N, { userId: 'x', points: 10 }); assert.ok(b.$or.length === 3 && b.$or[1].depositTotal.$ne === null && b.$or[2].depositTotal === null && b.$or[2].firstDepositAt === null, '#264c B-6: sin total ni fecha el filtro igual se arma, con null: ' + JSON.stringify(b)); }
  assert.strictEqual(R.normalize({}, { noWager: true }).mensual.dayDepositMin, R.NO_WAGER_DEPOSIT_MIN); assert.strictEqual(R.NO_WAGER_DEPOSIT_MIN, 10000); assert.strictEqual(R.normalize({}, { noWager: true }).gran.dayDepositMin, 10000);
  assert.strictEqual(R.normalize({ mensual: { dayDepositMin: 3000 } }, { noWager: true }).mensual.dayDepositMin, 3000, 'lo que guardó el owner se respeta'); assert.strictEqual(R.normalize({ mensual: { dayDepositMin: 0 } }, { noWager: true }).mensual.dayDepositMin, 0);
  assert.strictEqual(R.normalize({}).mensual.dayDepositMin, 2000, 'girox: el mínimo de BUFFALOGIROX'); assert.strictEqual(R.normalize({}, {}).gran.dayDepositMin, 2000);
  assert.strictEqual(R.normalize({}).depositsNeedBank, false); assert.strictEqual(R.normalize({ depositsNeedBank: 'si' }).depositsNeedBank, false); assert.strictEqual(R.normalize({ depositsNeedBank: true }, { noWager: true }).mensual.needBank, true);
  assert.ok(/más cargó en total/.test(R.tieText({ noWager: true })) && /apostó más/.test(R.tieText({})));
  const nb = R.normalize({ depositsNeedBank: true }, { noWager: true, brand: '' }); const tb = R.terms(nb, 'mensual', new Date('2026-12-15T15:00:00Z')).map((y) => y.d).join(' ');
  assert.ok(/transferencia verificada por el banco/.test(tb) && /la sala puede anular/.test(tb) && !/GANAMOS/.test(tb), 'sin marca configurada (mijoker sin BRAND_NAME): "la sala", nunca GANAMOS');
  // #264c (M-2): UNA regla — sólo existen las cargas del mínimo o más, y todos los textos lo dicen igual
  { const rt = R.rulesText(nb.mensual); assert.ok(/día con una carga de \$10\.000 o más/.test(rt.pts) && /sólo cuentan las cargas de \$10\.000 o más \(las más chicas no suman, tampoco juntando varias\)/.test(rt.pts) && /ticket por cada día con una carga de \$10\.000 o más/.test(rt.tickets) && /sólo cuentan las cargas de \$10\.000 o más/.test(rt.tickets), JSON.stringify(rt));
    assert.ok(/Con cargas menores a \$10\.000 no se suman puntos ni tickets y no se puede ganar/.test(tb) && /al menos una carga real de \$10\.000 o más/.test(tb), tb);
    const g = R.rulesText(R.normalize({}).mensual); assert.ok(/una carga desde \$2\.000/.test(g.pts) && !/sólo cuentan las cargas de/.test(g.pts + g.tickets), 'girox: textos de BUFFALOGIROX');
    const z = R.normalize({ mensual: { dayDepositMin: 0 } }, { noWager: true }); assert.ok(!/sólo cuentan las cargas de/.test(R.rulesText(z.mensual).pts), 'mínimo 0: no se inventa una regla'); }
  assert.ok(/cargas reales de \$10\.000 o más/.test(R.extraWho(nb.mensual.extra, 'en el mes', nb.mensual)) && !/o más/.test(R.extraWho(R.normalize({}).mensual.extra, 'en el mes', R.normalize({}).mensual)));
  console.log('✔ #264b: orden del ranking único (sort = puesto = comparador, con empates) · mínimo $10.000 sin stats · depositsNeedBank · marca neutra'); }
console.log('✅ reglas de sorteos v2: OK · constante', c.points, 'pts /', c.tickets.total, 'tickets · pico', w.points, 'pts /', w.tickets.total, 'tickets');
