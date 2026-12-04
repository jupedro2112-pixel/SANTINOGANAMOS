/**
 * #263 Bono general de carga (réplica #267/#268/#270/#270b de BUFFALOGIROX) — test en frío (sin DB ni API).
 * Recorta de server.js las funciones REALES y las corre en un vm con dobles:
 *   - fecha de fin (hora argentina) y cálculo del bono (tope + % del resto);
 *   - getGeneralDepositBonusConfig: activo / vencido / sin fecha, y lo que se apaga según la plataforma;
 *   - _pendingBonusFor: "va el mayor" (contra instalar / ruleta / lote), límites fixed_min/fixed_max, saldo máximo
 *     (saldo alto ⇒ sin bono; saldo que no responde ⇒ bono + aviso), rollover propio solo si la plataforma lo permite;
 *   - _settlePendingBonuses: con el general no consume nada;
 *   - _depositDupBonus: qué bono informa cada plataforma en una carga repetida (duplicate);
 * y verifica que los candados de los llamadores (carga manual y automática del banco) sigan en el código.
 * Uso: node scripts/test-general-bonus.js
 */
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
function cut(name) {
  const re = new RegExp('(?:^|\\n)(async )?function ' + name.replace(/\$/g, '\\$') + '\\(');
  const m = re.exec(src);
  if (!m) throw new Error('no encontré ' + name);
  const i = m.index + (src[m.index] === '\n' ? 1 : 0);
  // el cuerpo empieza en la primera '{' DESPUÉS del cierre de los parámetros
  let p = src.indexOf('(', i), dp = 0, k = p;
  for (; k < src.length; k++) { if (src[k] === '(') dp++; else if (src[k] === ')') { dp--; if (!dp) break; } }
  let d = 0; const j = src.indexOf('{', k);
  for (let q = j; q < src.length; q++) { if (src[q] === '{') d++; else if (src[q] === '}') { d--; if (!d) return src.slice(i, q + 1); } }
  throw new Error('sin cierre: ' + name);
}
function constLine(name) {
  const m = new RegExp('^const ' + name + ' = .*$', 'm').exec(src);
  if (!m) throw new Error('no encontré const ' + name);
  return m[0];
}
let ok = 0, bad = 0;
const t = (name, cond) => { if (cond) ok++; else { bad++; console.log('✗ ' + name); } };

// ---------- 1) fecha y cálculo ----------
const base = { INSTALL_BONUS_RULE_DEFAULT: { pct: 100, capArs: 5000, excessPct: 20 } };
vm.createContext(base);
vm.runInContext(cut('_generalBonusUntilMs') + '\n' + cut('computeInstallBonus'), base);
const until = base._generalBonusUntilMs, bonus = base.computeInstallBonus;
t('fin del día 30-nov en hora argentina', until('2026-11-30') === Date.UTC(2026, 11, 1, 3, 0, 0) - 1);
t('el último minuto del día todavía vale', new Date('2026-12-01T02:59:59Z').getTime() < until('2026-11-30'));
t('pasada la medianoche argentina ya no vale', new Date('2026-12-01T03:00:00Z').getTime() > until('2026-11-30'));
t('31 de noviembre no existe', until('2026-11-31') === null);
t('30 de febrero no existe', until('2026-02-30') === null);
t('29 de febrero de un año bisiesto sí', until('2028-02-29') === Date.UTC(2028, 2, 1, 3, 0, 0) - 1);
t('mes 13 no existe', until('2026-13-01') === null);
t('texto roto', until('30/11/2026') === null && until('') === null && until(null) === null && until('2026-1-5') === null);
t('31 de diciembre vale (cruza de año)', until('2026-12-31') === Date.UTC(2027, 0, 1, 3, 0, 0) - 1);
t('20% sin tope', bonus(10000, { pct: 20, capArs: 0, excessPct: 0 }) === 2000);
t('20% hasta 50.000 y 5% del resto', bonus(100000, { pct: 20, capArs: 50000, excessPct: 5 }) === 12500);
t('con tope y resto en 0 el bono se frena en el tope', bonus(100000, { pct: 20, capArs: 50000, excessPct: 0 }) === 10000);
t('carga menor al tope', bonus(1000, { pct: 20, capArs: 50000, excessPct: 5 }) === 200);
t('carga justo en el tope', bonus(50000, { pct: 20, capArs: 50000, excessPct: 5 }) === 10000);
t('redondea para abajo', bonus(999, { pct: 15, capArs: 0, excessPct: 0 }) === 149);
t('carga 0 o inválida no da bono', bonus(0, { pct: 20, capArs: 0, excessPct: 0 }) === 0 && bonus('x', { pct: 20, capArs: 0, excessPct: 0 }) === 0);

// ---------- 2) motor con dobles ----------
function engine(opts) {
  const o = Object.assign({ mode: 'girox', gbRaw: null, user: {}, lote: null, platformCfg: { bonus: { multipliers: [0, 2, 3, 5], fixed_min: 0, fixed_max: 0 } }, balance: { success: true, balance: 0 }, balanceDelayMs: 0 }, opts);
  const notes = [], consumed = [];
  const ctx = {
    console, Date, Math, Number, String, Array, Object, Promise, setTimeout, Infinity, JSON,
    logger: { info() {}, warn() {}, error() {} },
    PLATFORM_NO_ROLLOVER: o.mode !== 'girox',
    PLATFORM_FEATURES: { balance: o.mode !== 'manual', rollover: o.mode === 'girox' },
    PLATFORM_MANUAL: o.mode === 'manual',
    INSTALL_BONUS_RULE_DEFAULT: { pct: 100, capArs: 5000, excessPct: 20 },
    _installBonusCfgCache: { pct: 100, capArs: 5000, excessPct: 20 },
    getConfig: async (k, d) => (k === 'generalDepositBonus' ? o.gbRaw : d),
    getInstallBonusConfig: async () => ({ pct: 100, capArs: 5000, excessPct: 20 }),
    _getActivePromoBonus: async () => o.lote,
    User: { findOne: () => ({ select: () => ({ lean: async () => ({ storyBonus: null }) }) }) },
    girox: {
      PLATFORM_MODE: o.mode,
      getPlatformConfig: async () => ({ success: true, config: o.platformCfg }),
      getUserBalance: (u, opt) => new Promise((r) => setTimeout(() => r(o.balance), o.balanceDelayMs)),
      PlatformTask: { findById: () => ({ select: () => ({ lean: async () => o.task }) }) },
      PlatformOp: { findOne: () => ({ select: () => ({ lean: async () => o.op }) }) }
    },
    _emitAdminOnlyChatNote: async (...a) => { notes.push(a[2]); },
    _consumeRoulettePercent: async () => { consumed.push('roulette'); return null; },
    _consumeStoryBonus: async () => { consumed.push('story'); return null; },
    PromoBonus: { findOne: () => ({ sort: () => ({ lean: async () => { consumed.push('lote'); return null; } }) }) }
  };
  ctx.User.findOneAndUpdate = () => { consumed.push('install'); return { select: () => ({ lean: async () => null }) }; };
  vm.createContext(ctx);
  vm.runInContext([constLine('GENERAL_BONUS_BALANCE_TIMEOUT_MS'), constLine('GENERAL_DEPOSIT_BONUS_DEFAULT'),
    cut('_generalBonusUntilMs'), cut('getGeneralDepositBonusConfig'), cut('computeInstallBonus'), cut('installBonusRuleText'),
    cut('_loteCfgFor'), cut('_loteBonusAmount'), cut('_loteCapTxt'), cut('_pendingBonusFor'), cut('_settlePendingBonuses'), cut('_depositDupBonus'),
    'this.__api = { getGeneralDepositBonusConfig, _pendingBonusFor, _settlePendingBonuses, _depositDupBonus, GENERAL_BONUS_BALANCE_TIMEOUT_MS };'].join('\n'), ctx);
  return Object.assign(ctx.__api, { notes, consumed });
}
const day = (offsetDays) => { const d = new Date(Date.now() - 3 * 3600e3 + offsetDays * 86400e3); return d.toISOString().slice(0, 10); };
const on = (extra) => Object.assign({ enabled: true, pct: 20, capArs: 0, excessPct: 0, untilDate: day(5), rolloverX: null, maxBalanceArs: 0 }, extra);

(async () => {
  // config
  let e = engine({ gbRaw: null });
  let c = await e.getGeneralDepositBonusConfig();
  t('sin config: apagado por defecto', c.enabled === false && c.active === false && c.pct === 20);
  e = engine({ gbRaw: on() }); c = await e.getGeneralDepositBonusConfig();
  t('prendido con fecha futura: activo', c.active === true);
  e = engine({ gbRaw: on({ untilDate: day(0) }) }); c = await e.getGeneralDepositBonusConfig();
  t('vale todo el día de hoy (inclusive)', c.active === true);
  e = engine({ gbRaw: on({ untilDate: day(-1) }) }); c = await e.getGeneralDepositBonusConfig();
  t('fecha vencida: se apaga solo', c.active === false && c.enabled === true);
  e = engine({ gbRaw: on({ untilDate: null }) }); c = await e.getGeneralDepositBonusConfig();
  t('sin fecha de fin nunca está activo', c.active === false);
  e = engine({ mode: 'manual', gbRaw: on({ rolloverX: 5, maxBalanceArs: 1000 }) }); c = await e.getGeneralDepositBonusConfig();
  t('GANAMOS manual: sin rollover propio ni saldo máximo', c.rolloverX === null && c.maxBalanceArs === 0 && c.active === true);
  e = engine({ mode: 'mijoker', gbRaw: on({ rolloverX: 5, maxBalanceArs: 1000 }) }); c = await e.getGeneralDepositBonusConfig();
  t('mijoker: sin rollover propio pero CON saldo máximo', c.rolloverX === null && c.maxBalanceArs === 1000);

  // va el mayor
  e = engine({ gbRaw: on() });
  let out = await e._pendingBonusFor({ id: 'u1', username: 'juan' }, 10000);
  t('sin otros bonos: va el general', out.generalOnly === true && out.total === 2000 && out.parts.length === 1 && out.parts[0].kind === 'general');
  e = engine({ gbRaw: on() });
  out = await e._pendingBonusFor({ id: 'u1', username: 'juan', firstChargeBonusStatus: 'pending' }, 10000);
  t('bono por instalar mayor (100% hasta 5000 + 20%) le gana al general', !out.generalOnly && out.total === 6000 && out.parts[0].kind === 'install');
  e = engine({ gbRaw: on({ pct: 50 }) });
  out = await e._pendingBonusFor({ id: 'u1', username: 'juan', dailyRoulettePendingPct: 10 }, 10000);
  t('general mayor que la ruleta: la REEMPLAZA (no se suman)', out.generalOnly && out.total === 5000 && out.parts.length === 1);
  e = engine({ gbRaw: on({ pct: 10 }) });
  out = await e._pendingBonusFor({ id: 'u1', username: 'juan', dailyRoulettePendingPct: 10 }, 10000);
  t('empate: queda lo que ya había', !out.generalOnly && out.parts[0].kind === 'roulette');
  e = engine({ gbRaw: on(), lote: { id: 'pb1', sourceRuleCode: 'lote', percent: 30, sourceRuleName: 'lote' } });
  out = await e._pendingBonusFor({ id: 'u1', username: 'juan' }, 4000);
  t('lote vigente mayor que el general: va el lote', !out.generalOnly && out.parts[0].kind === 'lote');
  e = engine({ gbRaw: on({ pct: 50 }), lote: { id: 'pb1', sourceRuleCode: 'lote', percent: 30, sourceRuleName: 'lote' } });
  out = await e._pendingBonusFor({ id: 'u1', username: 'juan' }, 4000);
  t('general mayor que el lote: va el general', out.generalOnly && out.total === 2000);
  e = engine({ gbRaw: on({ untilDate: day(-1) }) });
  out = await e._pendingBonusFor({ id: 'u1', username: 'juan' }, 10000);
  t('vencido: la carga va sin bono general', out.total === 0 && !out.generalOnly);

  // límites de la plataforma
  e = engine({ gbRaw: on(), platformCfg: { bonus: { multipliers: [0], fixed_min: 5000, fixed_max: 0 } } });
  out = await e._pendingBonusFor({ id: 'u1', username: 'juan' }, 10000);
  t('debajo del mínimo de bono: sin general + aviso', out.total === 0 && /menor al mínimo/.test(out.generalRangeNote || ''));
  e = engine({ gbRaw: on(), platformCfg: { bonus: { multipliers: [0], fixed_min: 5000, fixed_max: 0 } } });
  out = await e._pendingBonusFor({ id: 'u1', username: 'juan', firstChargeBonusStatus: 'pending' }, 10000);
  t('debajo del mínimo pero el general no iba a ganar: sin aviso', !out.generalRangeNote && out.parts[0].kind === 'install');
  e = engine({ gbRaw: on(), platformCfg: { bonus: { multipliers: [0], fixed_min: 0, fixed_max: 1500 } } });
  out = await e._pendingBonusFor({ id: 'u1', username: 'juan' }, 10000);
  t('arriba del máximo: se recorta al máximo + aviso', out.total === 1500 && out.parts[0].amount === 1500 && /como máximo/.test(out.generalRangeNote || ''));

  // saldo máximo (#268)
  e = engine({ gbRaw: on({ maxBalanceArs: 500 }), balance: { success: true, balance: 800 } });
  out = await e._pendingBonusFor({ id: 'u1', username: 'juan' }, 10000);
  t('saldo ≥ tope: sin bono general + aviso', out.total === 0 && /tenía \$800/.test(out.generalSkippedNote || ''));
  e = engine({ gbRaw: on({ maxBalanceArs: 500 }), balance: { success: true, balance: 499 } });
  out = await e._pendingBonusFor({ id: 'u1', username: 'juan' }, 10000);
  t('saldo menor al tope: va el general, sin avisos', out.generalOnly && !out.generalSkippedNote && !out.generalUncheckedNote);
  e = engine({ gbRaw: on({ maxBalanceArs: 500 }), balance: { success: true, balance: 0 }, balanceDelayMs: 3600 });
  const t0 = Date.now();
  out = await e._pendingBonusFor({ id: 'u1', username: 'juan' }, 10000);
  t('saldo que no responde: no demora más del tope y va CON bono + aviso', Date.now() - t0 < 3500 && out.generalOnly && /SIN revisar/.test(out.generalUncheckedNote || ''));
  e = engine({ mode: 'manual', gbRaw: on({ maxBalanceArs: 500 }), balance: { success: false } });
  out = await e._pendingBonusFor({ id: 'u1', username: 'juan' }, 10000);
  t('GANAMOS manual: no se lee saldo y no hay aviso de "sin revisar"', out.generalOnly && !out.generalUncheckedNote && !out.generalSkippedNote);

  // rollover propio
  e = engine({ gbRaw: on({ rolloverX: 5 }) });
  out = await e._pendingBonusFor({ id: 'u1', username: 'juan' }, 10000);
  t('rollover propio permitido por la plataforma: viaja', out.mult === 5);
  e = engine({ gbRaw: on({ rolloverX: 7 }) });
  out = await e._pendingBonusFor({ id: 'u1', username: 'juan' }, 10000);
  t('rollover propio NO permitido: sale el general (mult null)', out.generalOnly && out.mult === null);
  e = engine({ mode: 'mijoker', gbRaw: on({ rolloverX: 5 }) });
  out = await e._pendingBonusFor({ id: 'u1', username: 'juan' }, 10000);
  t('mijoker: nunca rollover propio', out.generalOnly && out.mult === null);

  // settle
  e = engine({ gbRaw: on() });
  let done = await e._settlePendingBonuses({ id: 'u1', username: 'juan' }, 'auto-hgcash', { amount: 10000, bonus: 2000, parts: [{ kind: 'general', pct: 20, amount: 2000 }] });
  t('con el general no se consume ningún otro pendiente', done.length === 1 && done[0] === 'general' && e.consumed.length === 0);
  e = engine({ gbRaw: on() });
  done = await e._settlePendingBonuses({ id: 'u1', username: 'juan' }, 'auto-hgcash', { amount: 10000, bonus: 2000, parts: [{ kind: 'roulette', pct: 10, amount: 1000 }] });
  t('sin el general se consume como siempre', e.consumed.includes('install') && e.consumed.includes('roulette') && e.consumed.includes('lote'));

  // duplicate
  e = engine({ mode: 'girox' });
  t('girox duplicate: bono informado por la plataforma', await e._depositDupBonus({ success: true, duplicate: true, data: { wagering: { bonus: { amount: 2000 } } } }) === 2000);
  t('girox duplicate sin wagering: no se sabe', await e._depositDupBonus({ success: true, duplicate: true, data: { wagering: null } }) === null);
  t('no duplicate: null', await e._depositDupBonus({ success: true, duplicate: false }) === null);
  e = engine({ mode: 'manual', task: { bonus: { amount: 1500 } } });
  t('manual duplicate: bono de la PlatformTask original', await e._depositDupBonus({ success: true, duplicate: true, taskId: 't1', data: {} }) === 1500);
  e = engine({ mode: 'manual', task: { bonus: { amount: null } } });
  t('manual duplicate: tarea original sin bono = $0', await e._depositDupBonus({ success: true, duplicate: true, taskId: 't1', data: {} }) === 0);
  e = engine({ mode: 'mijoker', op: null });
  t('mijoker duplicate sin operación -bonus = $0', await e._depositDupBonus({ success: true, duplicate: true, data: { reference: 'vip-hg-1' } }) === 0);
  e = engine({ mode: 'mijoker', op: { amount: 900, status: 'unknown' } });
  t('mijoker duplicate con -bonus sin confirmar: no se sabe', await e._depositDupBonus({ success: true, duplicate: true, data: { reference: 'vip-hg-1' } }) === null);

  // ---------- 3) candados en los llamadores ----------
  t('carga manual: el general no pisa un bono MAYOR del cajero', src.includes("if (_pend.total > 0 && !(_pend.generalOnly && (parseFloat(bonus) || 0) > _pend.total))"));
  t('carga manual: el general no gasta la promo/lote ni el fueguito', (src.match(/!\(_autoBonus && _pend\.generalOnly\)/g) || []).length === 2);
  t('carga manual: bono mayor del cajero no consume pendientes', src.includes('if (bonusActuallyApplied && !(_pend.generalOnly && !_autoBonus))'));
  t('los dos llamadores pasan parts al settle', (src.match(/await _settlePendingBonuses\(.*parts: /g) || []).length === 2);
  t('los dos llamadores mandan el rollover propio con ignoreGlobalRollover', (src.match(/\{ ignoreGlobalRollover: true \} : \{\}\)/g) || []).length >= 2);
  t('los dos llamadores avisan saldo / límites / sin revisar', (src.match(/generalSkippedNote\)\.catch/g) || []).length === 2 && (src.match(/generalRangeNote\)\.catch/g) || []).length === 2 && (src.match(/generalUncheckedNote\)\.catch/g) || []).length === 2);
  const _hgI = src.indexOf('async function hgcashAutoCarga(');
  const hg = src.slice(_hgI, src.indexOf('\nasync function ', _hgI + 10));
  t('banco: duplicate con el MISMO bono ⇒ camino normal', /_known != null && !result\.bonusFailed && Math\.abs\(_known - _hgBonus\) < 1/.test(hg));
  t('banco: duplicate dudoso no liquida nada', hg.indexOf('if (_hgDupUnsure) {') > 0 && hg.indexOf('if (_hgDupUnsure) {') < hg.indexOf('_settlePendingBonuses('));
  t('banco: la carga se marca acreditada apenas la plataforma confirma', hg.indexOf('charged = true; // #263') > 0 && hg.indexOf('charged = true; // #263') < hg.indexOf('const txId = uuidv4()'));
  t('el POST es solo del admin general', /app\.post\('\/api\/admin\/general-deposit-bonus'[\s\S]{0,200}req\.user\.role !== 'admin'/.test(src));
  t('el POST rechaza saldo máximo sin saldo en la plataforma', /maxBalanceArs > 0 && !PLATFORM_FEATURES\.balance\) return res\.status\(400\)/.test(src));
  t('el POST limita el tope', /capArs > 100000000\) return res\.status\(400\)/.test(src));
  const dups = (src.match(/^(async )?function [A-Za-z0-9_$]+/gm) || []).map((s) => s.split(' ').pop());
  t('ninguna función declarada dos veces en server.js', new Set(dups).size === dups.length);

  // ---------- 4) #263b correcciones de la auditoría ----------
  // (a) carga repetida SIN bono en juego no es "dudosa"
  t('banco: duplicate sin bono (ahora ni antes) no deja aviso falso', hg.includes('} else if (_hgBonus > 0 || (_known || 0) > 0) {'));
  // (b) error local con la plata ya acreditada: auto_charged + aviso, nunca needs_review
  const _chI = hg.indexOf('if (charged) {');
  const chBlk = hg.slice(_chI, hg.indexOf('} else {', _chI));
  t('banco: carga acreditada con error local queda auto_charged (no needs_review) + "NO la cargues de nuevo"',
    _chI > 0 && /matchStatus: 'auto_charged'/.test(chBlk) && /falló el registro local/.test(chBlk) && /NO la cargues de nuevo/.test(chBlk) && !/matchStatus: 'needs_review'/.test(chBlk) && /matchStatus: \{ \$in: \['claiming', 'pending'\] \}/.test(chBlk));
  // (c) ROI: el bono mayor del cajero no gasta el LOTE
  t('carga manual: si el bono del cajero le gana al general, el ROI no marca usado el lote',
    src.includes("if (_pend.generalOnly && !_autoBonus) _roiQ.sourceRuleCode = { $ne: 'lote' };"));
  // (d) POST: apagar nunca falla; prender valida el rollover con la config FRESCA
  function cutRoute(sig) {
    const i = src.indexOf(sig); if (i < 0) throw new Error('no encontré ' + sig);
    const a = src.indexOf('async (req, res) => {', i), j = src.indexOf('{', a);
    let d = 0; for (let q = j; q < src.length; q++) { if (src[q] === '{') d++; else if (src[q] === '}') { d--; if (!d) return src.slice(a, q + 1); } }
    throw new Error('sin cierre: ' + sig);
  }
  async function post(body, o) {
    const saved = [], cfgCalls = [];
    const ctx = { console, Date, Math, Number, String, Array, Object, Promise, setTimeout, JSON,
      logger: { info() {}, warn() {}, error() {} }, PLATFORM_NO_ROLLOVER: false, PLATFORM_FEATURES: { balance: true, rollover: true }, PLATFORM_MANUAL: false,
      INSTALL_BONUS_RULE_DEFAULT: { pct: 100, capArs: 5000, excessPct: 20 },
      getConfig: async (k, d) => (k === 'generalDepositBonus' ? (saved.length ? saved[saved.length - 1] : o.cur) : d),
      Config: { set: async (k, v) => { saved.push(v); } },
      girox: { getPlatformConfig: async (a) => { cfgCalls.push(a || null); if (o.cfgDown) throw new Error('caída'); return { success: true, config: { bonus: { multipliers: [0, 2, 5] } } }; } } };
    vm.createContext(ctx);
    vm.runInContext([constLine('GENERAL_DEPOSIT_BONUS_DEFAULT'), cut('_generalBonusUntilMs'), cut('getGeneralDepositBonusConfig'), cut('installBonusRuleText'), cut('computeInstallBonus'),
      cut('_generalBonusPublic'), 'this.__h = ' + cutRoute("app.post('/api/admin/general-deposit-bonus'") + ';'].join('\n'), ctx);
    const res = { code: 200, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
    await ctx.__h({ body, user: { role: 'admin', username: 'owner' } }, res);
    return { res, saved, cfgCalls };
  }
  const cur = on({ pct: 30, capArs: 50000, excessPct: 5, rolloverX: 5, maxBalanceArs: 2000 });
  let p = await post({ enabled: false, pct: 'x', excessPct: 999, rolloverX: 7, untilDate: 'roto' }, { cur, cfgDown: true });
  t('apagar con datos inválidos y la plataforma caída NO falla', p.res.code === 200 && p.res.body && p.res.body.success === true && p.res.body.enabled === false);
  t('apagar conserva la config vigente y no consulta la plataforma', p.saved.length === 1 && p.saved[0].enabled === false && p.saved[0].pct === 30 && p.saved[0].capArs === 50000 &&
    p.saved[0].excessPct === 5 && p.saved[0].rolloverX === 5 && p.saved[0].maxBalanceArs === 2000 && p.saved[0].untilDate === cur.untilDate && p.cfgCalls.length === 0);
  p = await post({ pct: 20 }, { cur });
  t('sin enabled:true también es apagar', p.res.code === 200 && p.saved[0].enabled === false && p.saved[0].pct === 30);
  p = await post({ enabled: true, pct: 20, capArs: 0, excessPct: 0, untilDate: day(5), rolloverX: 5 }, { cur: null });
  t('prender con rollover propio: valida con la config FRESCA (force)', p.res.code === 200 && p.saved[0].enabled === true && p.saved[0].rolloverX === 5 && p.cfgCalls.length === 1 && p.cfgCalls[0] && p.cfgCalls[0].force === true);
  p = await post({ enabled: true, pct: 20, untilDate: day(5), rolloverX: 7 }, { cur: null });
  t('prender con un rollover no permitido sigue dando 400', p.res.code === 400 && p.saved.length === 0);
  p = await post({ enabled: true, pct: 20, untilDate: day(5), rolloverX: 5 }, { cur: null, cfgDown: true });
  t('prender con la plataforma caída sigue dando 400 (no se adivina)', p.res.code === 400 && p.saved.length === 0);

  // (e) panel: el bono general NUNCA se escribe en el campo Bonificación (el server lo tomaría como bono del cajero)
  const adm = fs.readFileSync(path.join(__dirname, '..', 'public', 'adminprivado2026', 'admin.js'), 'utf8');
  function cutAdm(name) {
    const i = adm.indexOf('\nfunction ' + name + '('); if (i < 0) throw new Error('no encontré ' + name + ' en admin.js');
    const j = adm.indexOf('{', adm.indexOf(')', i)); let d = 0;
    for (let q = j; q < adm.length; q++) { if (adm[q] === '{') d++; else if (adm[q] === '}') { d--; if (!d) return adm.slice(i + 1, q + 1); } }
    throw new Error('sin cierre: ' + name);
  }
  function panel(u, mode) {
    const els = { depositPendingBonusGroup: { style: {} }, depositPendingBonusHint: { innerHTML: '' }, depositAmount: { value: '' }, depositBonus: { value: '' } };
    const ctx = { Math, Number, String, parseFloat, escapeHtml: (s) => String(s), selectedUserId: 'u1',
      window: { _chatUserInfo: Object.assign({ id: 'u1', username: 'juan' }, u), _chatPromoBonus: null, _platformMode: mode || 'girox' },
      document: { getElementById: (id) => els[id] || null, querySelectorAll: () => [] } };
    vm.createContext(ctx);
    vm.runInContext('let _depositSuggestedBonus = null;\n' + cutAdm('renderDepositPendingBonus') + '\nthis.__r = renderDepositPendingBonus;', ctx);
    return { els, render: (amount) => { els.depositAmount.value = String(amount); ctx.__r(); } };
  }
  const gbU = { generalDepositBonus: { pct: 20, capArs: 0, excessPct: 0, untilDate: day(5), maxBalanceArs: 0 } };
  let pn = panel(gbU);
  pn.render(10000);
  t('panel: el general solo NO va al campo Bonificación', pn.els.depositBonus.value === '' && /NO lo pongas en Bonificación/.test(pn.els.depositPendingBonusHint.innerHTML) && /≈/.test(pn.els.depositPendingBonusHint.innerHTML));
  pn = panel(gbU, 'manual'); pn.render(10000);
  t('panel GANAMOS: avisa que en GANAMOS se carga monto + bono', pn.els.depositBonus.value === '' && /en GANAMOS cargale el monto \+ este bono/.test(pn.els.depositPendingBonusHint.innerHTML));
  pn = panel({ dailyRoulettePendingPct: 10 }); pn.render(10000);
  t('panel: otro bono pendiente (sin general) se sigue precargando como antes', pn.els.depositBonus.value === 1000);
  pn = panel({ firstChargeBonusStatus: 'pending', installBonusRule: { pct: 100, capArs: 5000, excessPct: 20 }, generalDepositBonus: { pct: 50, capArs: 0, excessPct: 0, maxBalanceArs: 0 } });
  pn.render(4000);
  t('panel: si gana el bono por instalar, se precarga ese', pn.els.depositBonus.value === 4000);
  pn.render(100000);
  t('panel: cuando pasa a ganar el general, se limpia lo que había precargado la sugerencia', pn.els.depositBonus.value === '');
  pn.els.depositBonus.value = '7777'; pn.render(120000);
  t('panel: lo que tipeó el cajero se respeta', pn.els.depositBonus.value === '7777');
  t('panel: el toast usa el bono que aplicó el server', /const _appliedBonus = \(data\.autoBonus && Number\(data\.autoBonus\.total\) > 0\)/.test(adm));
  const admDups = (adm.match(/^(async )?function [A-Za-z0-9_$]+/gm) || []).map((s) => s.split(' ').pop());
  t('ninguna función declarada dos veces en admin.js', new Set(admDups).size === admDups.length);
  console.log(`\n${bad ? '❌' : '✅'} bono general: ${ok} OK, ${bad} con error`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('💥', e); process.exit(1); });
