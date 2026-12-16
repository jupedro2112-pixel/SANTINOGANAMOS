#!/usr/bin/env node
/* #271 (réplica #279c de BUFFALOGIROX): el alta PÚBLICA nunca vincula un jugador que ya existe en la plataforma.
 * Chequeo de texto sobre server.js: cada ruta pública rechaza `alreadyExists` ANTES de User.create, y el login
 * sigue vinculando solo después de validar la clave contra la plataforma. Uso: node scripts/test-signup-no-link.js */
'use strict';
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');

let fails = 0;
function ok(cond, msg) { console.log((cond ? 'OK   ' : 'FAIL ') + msg); if (!cond) fails++; }

function routeBody(sig) {
  const i = src.indexOf(sig);
  if (i < 0) return null;
  const rest = src.slice(i + sig.length);
  const m = rest.search(/\n(app\.(get|post|put|patch|delete)\(|(async )?function [A-Za-z_$])/);
  return rest.slice(0, m < 0 ? rest.length : m);
}

const routes = [
  { name: '/api/auth/register', sig: "app.post('/api/auth/register', ", re: /if \(jgResult\.alreadyExists && !PLATFORM_MANUAL\) \{[\s\S]{0,300}?status\(400\)\.json\(\{ error: 'Ese nombre de usuario ya está en uso\. Elegí otro\.' \}\)/ },
  { name: '/api/auth/register-quick', sig: "app.post('/api/auth/register-quick', ", re: /if \(jgResult\.alreadyExists && !PLATFORM_MANUAL\) return res\.status\(400\)\.json\(\{ error: 'Ese nombre de usuario ya está en uso\. Elegí otro\.' \}\)/ },
  { name: '/api/landing/signup', sig: "app.post('/api/landing/signup', ", re: /if \(result\.alreadyExists && !PLATFORM_MANUAL\) \{[\s\S]{0,300}?status\(409\)\.json\(\{ error: 'No pudimos crear tu cuenta con ese nombre\. Probá de nuevo\.' \}\)/ },
];

for (const r of routes) {
  const body = routeBody(r.sig);
  ok(!!body, `${r.name}: ruta encontrada`);
  if (!body) continue;
  const m = body.match(r.re);
  ok(!!m, `${r.name}: rechaza alreadyExists (fuera del modo manual)`);
  const iCreate = body.indexOf('User.create(');
  ok(iCreate > 0, `${r.name}: tiene User.create`);
  if (m && iCreate > 0) ok(m.index < iCreate, `${r.name}: el rechazo va ANTES de User.create`);
  for (const other of ['ChatStatus', 'ReferralEvent']) {
    const io = body.indexOf(other);
    if (m && io >= 0) ok(m.index < io, `${r.name}: el rechazo va ANTES de ${other}`);
  }
  // Con modo manual sí puede quedar 'linked' (el adaptador siempre dice alreadyExists); fuera de eso, el rechazo
  // tiene que estar antes de cualquier "linked".
  const iLinked = body.indexOf("'linked'");
  if (m && iLinked >= 0) ok(m.index < iLinked, `${r.name}: el rechazo va antes de marcar 'linked'`);
}

// register-quick sigue cerrado con 410.
const rq = routeBody("app.post('/api/auth/register-quick', ") || '';
ok(/^[^\n]*\n\s*return res\.status\(410\)/.test(rq), 'register-quick: sigue cerrado con 410');

// El login sigue vinculando a un jugador existente, pero solo DESPUÉS de validar su clave.
const login = routeBody("app.post('/api/auth/login', ") || '';
const iVal = login.indexOf('girox.validateCredentials(username, password)');
const iInvalid = login.indexOf('if (!gxAuth.valid)');
const iLoginCreate = login.indexOf('User.create(');
ok(iVal > 0, 'login: valida la clave contra la plataforma');
ok(iInvalid > iVal, 'login: corta con clave inválida');
ok(iLoginCreate > iInvalid, 'login: crea la cuenta local recién después de validar');

console.log(fails ? `\n${fails} FALLA(S)` : '\nTodo OK');
process.exit(fails ? 1 : 0);
