# WORKLOG — Estado vivo del proyecto

> Se actualiza tras cada cambio significativo (ver regla en `CLAUDE.md`). El detalle
> commit por commit está en `git log --oneline`. Esto captura decisiones, umbrales de
> negocio y pendientes que NO se ven leyendo el código.
>
> **Última actualización: 2026-12-16** (última entrada: #272c)
- **#264g (decisión del owner, 2026-12-05):** en las plataformas SIN API de lo jugado (modo manual GANAMOS y mijoker) los Sorteos quedan sin poder habilitarse: `_sorteosOn()` devuelve siempre apagado con `PLATFORM_NO_STATS` y `POST /api/admin/features` rechaza prender `sorteos` (400). En modo girox sigue igual. El código de "sólo cargas" (#264b/c/d) queda sin uso, no se borró.
- **#264f (prueba real de CARGASGIROX):** un quincenal del mes anterior sin pagar (siempre pasa con el de los últimos días: se revela el 1°) no aparecía en el panel ⇒ no había botón "Acreditar" (la ruta sí pagaba). `GET /api/admin/sorteos` devuelve además `prevMidDraws` (actas `mid` del período anterior) y el panel las muestra en "Quincenales del mes anterior".
- **#264e (hallado por la prueba real con navegador en PAUTANUEVA):** con Sorteos APAGADO el botón "🏆 Sorteos" del menú ☰ se veía igual: la regla del menú `.main-menu .menu-item { display:flex !important }` pisaba el `display:none` en línea. Ahora el botón nace con `display:none !important` y `sorteos.js` lo muestra / esconde con `setProperty(..., 'important')`. SW v143.
- **#264d (prueba real de punta a punta: server real ×2 + mongod real + plataformas simuladas, 3 modos — 165/167 manual, 152/153 mijoker, 124/125 girox):** dos errores hallados y corregidos. (1) Sin stats, el ticket de una carga que el agente RECHAZÓ después seguía entrando a la lista congelada del 1° premio y de los quincenales (el puntaje sí bajaba): `_sorteoEligibleTickets` ahora deja afuera a quien no tiene ninguna carga que cuente en el período (`SorteoScore.deposits` 0; sin puntaje guardado no se excluye; girox igual que BUFFALOGIROX). (2) Previo a Sorteos: el admin inicial de una base NUEVA no podía entrar (la clave se hasheaba dos veces: `bcrypt.hash` + pre-save) — igual que BUFFALOGIROX #225. Observaciones sin corregir: el aviso semanal invita a anotarse a quien sólo tiene cargas debajo del mínimo; el reenvío de webhooks hgcash tiene por default `www.autoreembolsos.com` cuando no hay `HGCASH_FANOUT_URL` (confirmar con el owner si es lo querido en esta app).

---

> ## 👉 PRÓXIMO PASO (lo primero que tenés que hacer al retomar)
>
> **Contexto en 10 segundos:** el repo opera en **`PLATFORM_MODE=manual`** (GANAMOS sin
> API: el cliente pide por el chat y un agente carga/retira a mano desde el panel
> "⏳ Pendientes GANAMOS"). El modo `ganamos_api` (#191–#193) **se ELIMINÓ el 2026-09-29
> (#194)** porque GANAMOS bloquea su API con Cloudflare + Servicepipe; no volver a
> intentarlo salvo que GANAMOS dé acceso oficial (el código queda en el git log). Detalle
> en `docs/ARCHITECTURE.md` §0.
>
> **NUEVO (#231, 2026-10-21): tercer modo `PLATFORM_MODE=mijoker`** para la copia de
> GANAMOS que SÍ tiene API (Operator API v0.1 de mijoker.com, doc transcripta en
> `docs/API-MIJOKER-OPERATOR-v0.1.md`). Cliente `src/services/mijokerService.js`, mismo
> contrato que los otros dos; idempotencia por libro mayor local `PlatformOp` porque la API
> no acepta `reference`. Está escrito y testeado EN FRÍO (`node scripts/test-mijoker-adapter.js`),
> **NO probado contra la API real todavía**. Para activarlo: ver "Pendientes del modo mijoker"
> en la entrada #231 (URL base real, token, nombre del agente, PLAY_URL).
>
> **Pendientes del modo manual (el owner):**
> 1. Confirmar que `GANAMOS_PLAY_URL` en SSM tenga la URL REAL de GANAMOS (el default del
>    código es `https://ganamos.net` desde #196).
> 2. Cargar los equipos (prefijo/nombre/Telegram/WhatsApp) y el WhatsApp + Telegram
>    GENERAL en el panel → COMANDOS → card "👥 Equipos" (#212–#214). ⚠️ El **WhatsApp
>    general** es obligatorio: sin él, "No recuerdo mi usuario" y los usuarios sin equipo
>    ven "todavía no hay un WhatsApp cargado" (el 01/10 estaba vacío en el deploy).
>    ⚠️ **Cada equipo tiene que tener SU Telegram cargado en su fila** (#224): un equipo
>    sin Telegram manda a sus clientes a la comunidad GENERAL (= "todos caen en la misma").
>    Verificalo con el probador "🔎 Probar con un usuario" de la misma card: dice qué equipo
>    detecta y de dónde sale el link (equipo / general / card Comunidad).
> 3. Encender el motor de recordatorios si se lo quiere activo: arranca APAGADO (panel →
>    Inactivos → "Motor ENCENDIDO" + guardar, #209).
> 4. Revisar en deploy que el ticker del login cargue (`/api/claims-feed`, ver #200).
> 5. Probar en deploy el flujo completo: boot dice "MODO MANUAL"; crear usuario desde el
>    panel + link de acceso → entra sin ver saldo ni reembolsos; CASINO abre GANAMOS en
>    pestaña; transferencia hgcash → tarea pendiente + "recibimos tu transferencia" →
>    ✅ Hecha → "ya te cargamos"; ruleta → premio en la bandeja; Depositar/Bonificación/
>    pagar retiro NO generan pendientes; registro público da 410.
>
> 7. **Deploy en AWS:** la lista de variables (qué va en EB, qué en SSM y qué NO cargar)
>    está en `docs/ARCHITECTURE.md` §0.2. Ojo con `PUBLIC_BASE_URL`, `ALLOWED_ORIGINS` y
>    `HGCASH_FANOUT_URL` (tienen defaults que no sirven para GANAMOS).
> 6. **Reembolso semanal (#215):** probar en deploy con una planilla chica (ver checklist
>    de la entrada #215) ANTES de subir la primera semana real.
>
> 8. **Funciones replicadas de PICA ROJA (#235–#238):** TODAS arrancan APAGADAS en COMANDOS → "🧩 Funciones"
>    (Datos IA, Alertas de estafa, Centro de avisos, piloto automático, Historias, sistema anterior de
>    notificaciones). Prender de a una y mirar. El registro queda como estaba (410 por plataforma).
> 9. **🔴 REDEPLOY URGENTE (#239):** el deploy de las 19:05 del 26/10 dejó el panel SIN poder iniciar
>    sesión ("Error de conexión" para todos los agentes; las sesiones ya abiertas siguen). El fix está
>    en `main` (commit de #239): hay que volver a desplegar. Verificar: login en el panel → "Login
>    exitoso" y en el log `Admin connected: <agente>` después de cada login.
>
> **Tests que corro antes de tocar nada** (no hay node_modules, sólo esto):
> `node scripts/test-weekly-refund.js` · `node scripts/test-weekly-refund-flow.js` ·
> `node scripts/test-ganamos-adapter.js` · `node scripts/check-tdz.js` ·
> `node scripts/test-cashback-formula.js` · `node scripts/test-rollover-multicuenta.js` ·
> `node scripts/test-finpro-accounts.js` · `node scripts/test-finpro-webhook.js` · `node scripts/test-bank-rotation.js` (bancos, #251) ·
> `node scripts/test-sorteos-rules.js` / `test-sorteos-server.js` / `test-sorteos-modes.js` / `test-sorteos-front.js` (sorteos, #264) · `node scripts/test-payout-guard.js` (candado anti pago doble, #253) · `node scripts/test-payout-source.js` (de qué cuenta sale un retiro, #262) · `node scripts/test-general-bonus.js` (bono general de carga, #263).
>
> **⚠️ Seguridad:** las capturas que el owner pegó el 2026-09-29 tenían cookies de
> sesión VIVAS de la cuenta de agente `metawin100`. Se le avisó que cierre sesión para
> invalidarlas.

---

## Sesión 2026-12-16

### #273 hgcash rechazaba TODOS los retiros: `webhookUrl must be a public https URL` (2026-12-17)

Desde el 17/12 hgcash contestaba 400 a cada retiro, con cualquier cuenta (TECNO SYNTRA y LOGISTICA). `/pay` y las bajadas armaban esa dirección con
`req.protocol` + host del pedido. Las cuentas estaban bien cargadas. Ahora `hgcashService.publicWebhookUrl` manda la de `PUBLIC_BASE_URL` (https), o
la del pedido si es https pública, o ninguna; si hgcash la rechaza SOLO por ese campo, un único reintento sin ella (mismo `externalID`). El poller de
pagos mira también `lastSendAt` (un retiro viejo reintentado hoy no se seguía). Los rechazos no aparecían en los logs de AWS: `src/utils/logger.js` no
escribe en consola en producción; ahora salen por `console.error`. Auditado. Test: `node scripts/test-hgcash-webhook-url.js`.
- **Pendiente (ya existía, hallado por el auditor):** en las BAJADAS (`/api/admin/bank/sweeps`) un timeout / 5xx queda `failed` como si hgcash la
  hubiera rechazado: si se repite, puede salir dos veces. Falta tratarlo como "sin confirmar", igual que en `/pay`.

### 👥 Registro compartido: lista de quiénes usan el mismo comprobante en varias apps (2026-12-17)

Pedido del owner: ver quiénes son, SIN bloquear a nadie. Botón en la tarjeta del registro (🏛️ Bancos — Configuración), solo admin general:
`GET /api/admin/shared-ledger/repeats` → `sharedLedger.repeats()`. Es la misma lista en todas las apps conectadas. Sale de los avisos
(`events`, 60 días) y de la colección nueva `repeats` (180 días) de la base común. Cuenta comprobantes (`ref`), no avisos; distingue "lo mandaron
en las dos" de "la transferencia ya la tenía la otra app"; las devueltas no entran. Solo lectura: no colgarle bloqueos sin que el owner lo
pida. No cubre: dos cuentas de la MISMA app, ni la segunda cuenta de una app con un comprobante ya repetido ahí (eso sale como nota en el chat).
Auditado; las correcciones de la auditoría se probaron pero no se re-auditaron. Sin probar contra un Mongo real ni en un navegador.

### 🔗 Registro compartido: avisa al llegar el comprobante si esa transferencia ya se cargó en otra app (2026-12-17)

Prueba del owner: el mismo comprobante en PICAROJA (23:29) y en PAUTANUEVA (23:46), los dos en "frenar": la segunda no avisó y decía "cargá a
mano". `_sharedReceiptCheck` solo miraba si el COMPROBANTE estaba anotado en otra app (los que llegaron antes de prender el registro no están).
Ahora mira también la TRANSFERENCIA por su COELSA (`lookup`): "YA SE CARGÓ / está tomada en X". Solo avisa: el freno de la carga no cambió.

### 272c. 🔗 Registro compartido: detalles de la segunda auditoría

- **GANAMOS manual:** si al registrar una que el registro ya había cerrado falla la base, conserva "ya cargada en…" y suma la duda: el reintento funciona.
- **Tarea rechazada:** avisa "sigue tomada" solo si el reclamo es de esta app (no en rechazadas de antes de prender la función ni si la tiene otra).
- **Ciclo:** una duda propia que otra app ya cargó se avisa una vez en el chat y el cartel "tomada (sin terminar)" pasa a "ya cargada en…".
- El mismo comprobante mandado dos veces cuenta como uno. "Soltar" libera solo reclamos de OTRAS apps.
- **Riesgo aceptado:** el agente rechaza la tarea, igual la carga a mano con un comprobante SIN COELSA y alguien suelta la transferencia en la otra app:
  ahí se puede cargar dos veces (nada las relaciona salvo el aviso por mismo titular y monto).
- **Tests:** `test-shared-ledger.js` 130 (10 nuevos).

### 272b. 🔗 Registro compartido: correcciones de la auditoría independiente (con #251d del origen) — admin-sw v89

Con la llave apagada nada cambia. `src/services/sharedLedger.js` no se tocó.

- **GANAMOS manual, carga a mano:** el agente registra algo que YA hizo ⇒ no se frena nunca (`_sharedClaim(..., { doneAlready:true })`): aviso en el
  chat, se registra y el ciclo da la alerta de carga doble. Vale también para una que el registro había cerrado como "ya cargada". La automática y
  la asignada sí se frenan.
- **GANAMOS manual, tareas:** el ciclo mira la `PlatformTask` (`vip-hg-…`). Pendiente ⇒ sigue `claimed` (`sharedSync:'task'`, renovada cada 10 min);
  hecha ⇒ `charged`, aunque pasen más de 3 días (hasta 60); rechazada ⇒ `sharedSync:'rejected'`, no se marca ni se suelta sola: la suelta una persona
  con 🔓 desde la otra app a los 30 min. Si la tarea se creó con la base caída y otra app la tiene, avisa antes de que el agente la haga.
- **Forzar con otra igual:** la siguiente también se reclama antes de usarla; las de otra app se saltean con su nota (`excludeIds`).
- **A mano antes del aviso del banco:** con UN solo comprobante del mismo monto y con COELSA queda anotada (`c:<COELSA>`).
- **Modo sombra:** con el registro prendido, la carga a mano sin elegir también toma las `shadow_matched` del cliente de las últimas 24 h.
- **No suelta lo que usa la automática:** una candidata no elegida se suelta solo si sigue como se la vio (estado e intentos), reservándola un instante.
- **Dudas propias:** una carga a mano sin respuesta clara deja "SIN CONFIRMAR: verificar en la plataforma". El ciclo no cierra una con duda; los
  caminos de carga sí, conservando la duda en el texto y con nota de posible carga doble (así no se repite el 409).
- El ciclo anota primero lo más nuevo. Panel: el botón de forzar dice el motivo; "Soltar" limpia el cartel si ya no la tiene nadie.
- **Tests:** `test-shared-ledger.js` 120 (39 nuevos; 29 fallaban antes). Ya fallaban: `test-sorteos-server.js` (línea 131) y, a veces,
  `test-weekly-refund-flow.js` ("fecha en el pasado", compara milisegundos).

### 272. 🔗 Registro compartido de transferencias entre apps (APAGADO de fábrica) — réplica #251 / #251b / #251c de AUTOREEMBOLSOSjygactivo (18dc8af) — admin-sw v88

Pedido del owner: las apps comparten banco y ninguna sabía si una transferencia ya se había cargado en otra. Todas anotan en una base de
Mongo chica y aparte (`BANK_SHARED_URI` en los secrets; nombre de la app = `BANK_SHARED_APP` o el dominio de `PUBLIC_BASE_URL`) antes de
acreditar. Llave `sharedLedger` en 🏛️ Bancos — Configuración. Modo `warn` (de fábrica: carga igual y avisa) o `block` (frena). Apagado no
cambia nada. `src/services/sharedLedger.js` es copia byte a byte del origen (es el protocolo común: no tocarlo acá).

- **Reclaman antes de la plataforma:** `hgcashAutoCarga` (automática hgcash y Finpro, reintentos, asignada desde la bandeja) y la carga manual
  (`POST /api/admin/deposit`: la transferencia elegida, o la que la carga iba a consumir: `_hgManualCandidate`, sacada del consumo sin cambiar el
  criterio). Un ciclo por minuto anota lo cargado por cualquier otro camino (p. ej. "vincular").
- **Propio de este repo:** la plataforma no marca resultados dudosos ⇒ `_sharedNotSent(result)` suelta SOLO con rechazo 4xx o falla antes de
  enviar; timeout, 5xx, 429, cola local llena, `unknown_outcome`, `in_progress`, `task_write_failed` o una excepción ⇒ el reclamo queda (el
  reintento de acá, con la misma reference, lo vuelve a conseguir). La llave y el modo se leen directo de la base en forma estricta (acá
  `featureFlags` da "apagado" con la base caída). El ciclo mira también `shadow_matched` y las acreditadas sin `chargedAt` (#263b), y no cierra
  sola una transferencia con un intento de carga propio.
- **Límites:** (tarea rechazada y modo sombra: corregidos en #272b). No ve fichas cargadas directo en el panel de la plataforma. Finpro sin COELSA y con otro id en cada app no se detecta.
- **No se replicó:** carga sin comprobante (#252), #253, PEPEPAY, #246b/c, #250.
- **Test:** `node scripts/test-shared-ledger.js` (dos apps simuladas con el código real + compatibilidad de claves y hash con el origen).
- **Pendiente:** cargar `BANK_SHARED_URI` en los secrets, prender en modo aviso y mirar antes de frenar. `test-sorteos-server.js` ya fallaba antes
  de este cambio (línea 131, "pasada automática dentro de los 50 min").

### 271. 🔒 Alta pública = nunca vincular un jugador que ya existe en la plataforma (réplica #279c de BUFFALOGIROX, commits fa32b86 + 5407782)

**Bug (robo de cuenta, plata real):** en `PLATFORM_MODE=girox`, `girox.syncUserToPlatform` devuelve `success:true, alreadyExists:true`
cuando el username ya existe en 1girox y nuestra key lo ve. `/api/auth/register` (y `register-quick`, hoy cerrado con 410) y
`/api/landing/signup` (rama master, sin key de publicista) lo tomaban como "vinculado" y creaban la cuenta local con la clave de quien
se registraba, sin probar la del jugador real: cualquiera con un SMS propio se quedaba con la cuenta y el saldo de un jugador que nunca
usó la app.

**Fix:** en esas tres rutas, `alreadyExists && !PLATFORM_MANUAL` ⇒ 400 "Ese nombre de usuario ya está en uso. Elegí otro." (landing:
409 "No pudimos crear tu cuenta con ese nombre. Probá de nuevo.", el nombre lleva sufijo al azar), ANTES de crear User / ChatStatus /
ReferralEvent. Modo MANUAL queda igual (el adaptador de GANAMOS siempre contesta `alreadyExists` porque no hay cuenta que leer: rechazarlo
rompería el alta pública con `PUBLIC_REGISTER_ENABLED=1`). mijoker ya rebotaba (`selfSignup:true` ⇒ `username_taken`). La rama de la
landing con key de publicista ya devolvía 502 (`createUserAsPublisher` da `success:false` si existe).

**Sin tocar:** login (valida la clave con `validateCredentials` antes de crear la cuenta local), `POST /api/users`, `POST /api/admin/users`,
alta del publisher-admin, auto-reparación del SSO (`platformSessionHandler`), clientes de plataforma.

**Test nuevo:** `node scripts/test-signup-no-link.js` (texto sobre server.js: rechazo antes de User.create/ChatStatus/ReferralEvent/'linked'
en las tres rutas; login sigue validando antes de crear). Falla con el server.js anterior.

### 270. 💸 Reembolsos — pantalla con la última lectura buena (no $0) y cobro con UN intento < 60 s (réplica #278 de BUFFALOGIROX, commits bd1974e + 04bbc49 + c679951)

**Problema (visto en BUFFALOGIROX):** la pantalla `/api/refunds/status` pide diario + semanal + mes anterior en cada apertura; para los
jugadores grandes el mes entero tarda más de 20 s ⇒ el perfil mostraba $0. Y el reclamo (lee con `fresh`) podía fallar una y otra vez o,
con reintentos, pasar el corte de 60 s de nginx (el cliente veía "error" y la plata entraba igual; sin pago doble).
**Arreglo (solo el camino PLATFORM_MODE=girox; manual / mijoker ignoran las opciones nuevas: su `getPlayerStats` no tiene stats):**
- `giroxService.getPlayerStats(..., { staleOk:true })` (solo la PANTALLA): con una lectura buena guardada (`_statsLastGood`, sin
  vencimiento, tope 20.000 claves) contesta AL INSTANTE; si tiene más de 10 min se refresca de fondo (50 s, un intento, 3 min de espera
  tras un fallo). Sin lectura guardada: UNA lectura larga de fondo por clave (`_statsLongReads`, 50 s); la pantalla espera ~18 s y si no
  llegó contesta `code:'pending'` (la ruta lo trata como $0 momentáneo, como antes) y el valor queda guardado para la próxima apertura.
- Reclamos diario / semanal / mensual: `{ fresh:true, retryable:false, timeoutMs:_REFUND_CLAIM_STATS_TIMEOUT_MS, maxQueueWaitMs:5000 }`
  (env `REFUND_CLAIM_STATS_TIMEOUT_MS`, 35 s, rango 5–40 s; `maxQueueWaitMs` nuevo en `_request` → `_acquireSlot`). **Una lectura vieja
  NUNCA llega a un pago:** con `fresh` se ignora `staleOk` y ningún reclamo lo pasa. No subir el tope sin subir antes el corte de nginx / ALB.
- Límite: la lectura buena vive en memoria de cada instancia (se pierde al desplegar).
- Test: `node scripts/test-refund-slow.js` (12 OK).

### 269. 👑 Niveles VIP — lectura PARCIAL del batch de stats (réplica #277 de BUFFALOGIROX, commits b63b6f4 + c743b03)

**Problema (visto en BUFFALOGIROX):** el tick VIP pide el apostado en tandas de 100; `getPlayersStatsBatch` arma un request por KEY
(master + uno por publicista) y **si un grupo fallaba, devolvía fallo para toda la tanda**. Las lecturas con key de publicista se cortan
a los 20 s muy seguido ⇒ el progreso VIP de casi todos quedaba congelado días. Este repo tenía el mismo código (agrupa por key), así que
el error aplica igual cuando corre en `PLATFORM_MODE=girox` (en manual / mijoker el VIP no lee de 1girox).
**Arreglo (opt-in, solo VIP):**
- `getPlayersStatsBatch(..., { partial:true, timeoutMs })`: sigue con los otros grupos y devuelve los que contestaron + `failed` /
  `partial:true` (con `partial`, un `error` junto a `success:true` NO es fallo); si NINGÚN grupo contestó, fallo común. Sin `partial`
  el contrato es el de siempre (reembolsos, sorteos, referidos: "falla un grupo ⇒ sin datos ⇒ no se paga de más").
- `_request` acepta `timeoutMs` (por defecto `GIROX_TIMEOUT_MS`, 20 s).
- `vipLevelService._statsOpts()` = `{ partial:true, retryable:false, timeoutMs: VIP_STATS_TIMEOUT_MS || 35000 }` en mes corriente y
  meses pasados; una tanda parcial deja warn + `summary.errors += 1` y sigue. Lo cortado se reintenta en el próximo tick / sweep (un
  mes pasado cortado no queda `closed`). Seguro con la plata: buckets con `$set` por usuario y acumulado con `$max` (a lo sumo se
  DEMORA una suba, nunca se paga de más).
- Test nuevo: `node scripts/test-vip-partial.js` (7 OK).

## Sesión 2026-12-15

### 268. 🏦 Carga manual — vincular la transferencia DESPUÉS de crear la carga (réplica del #162 de AUTOREEMBOLSOSjygactivo)
- **Causa:** en `POST /api/admin/deposit`, si el agente NO eligió movimiento, `hgcashConsumeOnManualDeposit(...)` corría sin
  esperar ANTES del `Transaction.create` (cientos de líneas antes). Marcaba el `BankMovement` como `manual_charged` con
  `transactionId` y hacía `Transaction.updateOne({id}, metadata.movementId)`, que no encontraba la carga (todavía no existía).
- **Efecto:** la carga quedaba sin `metadata.movementId`; el movimiento ya tenía `transactionId`, así que el cierre diario
  (`consumedUnlinked` exige `transactionId:null`) no podía revincularla → "carga_sin_transferencia" falsa todos los días. Y el
  CBU por DNI (#244/#267) contaba esa carga en el tope de la cuenta especial (filtra por `metadata.movementId: null`).
- **Fix (sin tocar ningún movimiento de plata):** (1) el consumo se sigue LANZANDO donde estaba (misma condición `!_bankClaimed`,
  mismos argumentos y mismo id): así reclama la transferencia apenas se acreditó la carga, como siempre. Diferencia con el origen
  (que movió la llamada entera después del create): moverla abría una ventana de segundos (mensajes, lectura de saldo) con la
  transferencia todavía `pending` y sin Transaction de la carga manual, en la que una auto-carga podía tomar la misma transferencia
  (las guardas de "carga manual sin vínculo" no la ven si la Transaction no existe). La promesa queda en `_consumeP` y DESPUÉS del
  `Transaction.create` (tras el enganche `_dniCbuUsageTouch()`) se espera con `await` dentro de `try`; si vinculó, se lee el
  movimiento con `transactionId` = id de la carga y se persiste `metadata.movementId` (solo si estaba vacío). Si la carga quedó
  marcada para el CBU por DNI se vuelve a invalidar la memoria de lo cargado (deja de contar). Nada entre la posición de la llamada
  y el create dependía del vínculo del lado de la carga (mensajes, bonos, PromoBonus, `_dniCbuDepositAcct`, que ya recibe `null`).
  (2) El cierre (`bankCloseService.js`) reconoce el vínculo desde el lado del movimiento (`BankMovement.transactionId` = id de la
  carga) y persiste `metadata.movementId` (`linkedByClose`): los cierres ya marcados se limpian al recalcular. La parte (3) del #162
  (reintento automático) NO se porta.
- **Test:** `node scripts/test-dni-cbu.js` (4 chequeos nuevos #162, probados por mutación). Todos los `scripts/test-*.js` OK salvo
  `test-sorteos-server.js` (falla de antes). Para las diferencias viejas: 🏦 Banco → Cierre → Recalcular.

- **Auditoría independiente (2026-12-15):** correcto, sin cambios de plata. Corregido: el vínculo después del create ya no depende de lo que
  devolvió el reclamo (`if (await _consumeP)`): puede haber reclamado y fallado en un paso posterior; se busca siempre por `transactionId`.

### 267. 🪪 CBU por DNI — hasta 3 CUENTAS ESPECIALES con tope diario / mensual y rotación (APAGADO de fábrica, dentro de #265) — réplica #244 de AUTOREEMBOLSOSjygactivo (commit a4fb8c4) — admin-sw v87

**Pedido del owner (2026-12-15, en el origen):** que el CBU especial pueda tener hasta 3 cuentas "como en todos", que roten según lo
que entra por día, con el tope en la configuración; como esas cuentas no tienen API, se mide lo que entra por lo que se CARGÓ a mano.
Decisiones del owner: (1) cuando todas llegan al tope se ELIGE en la tarjeta: ver el CBU de todos o arrancar otra vuelta; (2) tope
diario y/o mensual; (3) cada cuenta con su propio tope; (4) sin aviso por Telegram por ahora.

- **Config** (`Config['dniCbu']`, tarjeta 🪪 de 🏛️ Bancos — Configuración, solo admin general): `accounts[]` hasta 3 — `{ key 's1'|'s2'|'s3',
  cbu, alias, titular, banco, limitDay, limitMonth, paused }` — + `onAllFull: 'normal' | 'restart'`. La clave es la FILA del panel
  (una fila vacía en el medio no corre a la de abajo; fila sin CBU ni alias = vacía, así se saca una cuenta). Lo guardado con la forma
  vieja (una sola cuenta arriba) se lee como `s1` sin topes; el valor nuevo repite arriba (`cbu`, `alias`, …) la 1ª cuenta SIN pausar
  (compatibilidad con un server viejo). Tope vacío / 0 = sin tope; el tope acepta puntos solo de miles ("3000000.00" se rechaza).
- **Qué cuenta ve el cliente** (`dniCbu.pickAccount`, sin estado ⇒ igual en todas las instancias): la PRIMERA sin pausar, en orden,
  que no llegó a su tope (diario o mensual). Todas llenas: `normal` ⇒ `_cbuForUser` devuelve el CBU de todos (`why:'full'`);
  `restart` ⇒ "otra vuelta": cada cuenta recibe de nuevo hasta su tope DIARIO (tope × vuelta); el MENSUAL es duro (todas con el mes
  lleno ⇒ CBU de todos + aviso en la tarjeta). Sin poder leer lo cargado ⇒ la primera sin pausar (sigue separando a esos clientes).
  `_cbuForUser` anota en el usuario la cuenta mostrada (`User.cbuShownKey` / `cbuShownCbu` / `cbuShownAt`, select:false, sin esperar,
  condicional a lo leído).
- **Cómo se mide lo que entró** (`_dniCbuDepositAcct`, en `/api/admin/deposit` ANTES de crear la Transaction; nunca frena la carga):
  una carga MANUAL cuenta para una cuenta especial si NO fue elegida de la bandeja (`movementId`) y su origen no es `hgcash`
  (`sin_movimiento`, el origen de fábrica del modal, SÍ cuenta; sin origen declarado también). La cuenta sale del comprobante reciente
  (24 h) del cliente a una especial (`Comprobante.dniCbuAcct` / `dniCbuCbu`) o, si al cliente le corresponde el especial, de la última
  que se le mostró (sin registro: la primera), siempre por CBU. Va en `Transaction.metadata.dniCbuAcct` + `dniCbuCbu`; después del
  create, `_dniCbuUsageTouch()`. `_dniCbuUsage` suma (hoy / mes ARGENTINO, `dniCbu.artBounds`) las cargas marcadas SIN
  `metadata.movementId` (si después se vinculan a un banco con API salen solas), por cuenta Y CBU (`dniCbu.usageForCfg`: cambiar el CBU
  de una fila arranca de cero; reordenar filas no pierde lo cargado). Memoria 20 s por instancia con generación, una lectura a la vez,
  5 s sin reintentar tras un fallo; índice parcial `dniCbuAcct_ts` en Transaction.
- **Panel:** 3 filas (banco, titular, CBU, alias, tope diario, tope mensual, pausada) con "Hoy $X de $Y (n cargas) · Mes … · 🟢 EN USO
  (vuelta N)", selector "Cuando TODAS llegan al tope", avisos (todas llenas / mes lleno / no se pudo leer lo cargado). Cartel del chat:
  qué cuenta especial se le mostró al cliente.
- **Lo NUESTRO:** todas las cuentas especiales (pausadas incluidas) cuentan como CBU / alias / titular nuestros; el comprobante a
  cualquiera de ellas nace `special_cbu` con su cuenta (`dniCbuAcct` / `dniCbuCbu`).
- **Adaptaciones a este repo:**
  - Sin PEPEPAY: no se trajo el cambio de `_ppOurCbuSet` (no existe acá). Sin IA de auditoría de chats: no hay `_systemFactsForAi`
    ni `_factsCache` que tocar.
  - La ruta de carga manual tiene los mismos nombres que el origen (`_bankOrigin` 'hgcash' / 'otro_banco' / 'sin_movimiento',
    `_bankClaimed` / `_bankMovementId`): enganche idéntico.
  - **Modo manual (GANAMOS):** una carga cuya tarea de GANAMOS el agente RECHAZÓ (`metadata.platformTaskStatus:'rejected'`) no cuenta
    para el tope (mismo criterio que #264 en Sorteos). Es solo para el conteo; no mueve plata.
  - Otros caminos de carga revisados que NO se marcan (igual que en el origen): `hgcashAutoCarga` (banco con API), devoluciones de
    retiros (`payout_refund`) y `/api/movements/deposit` (autocarga del propio staff, sin Transaction).
- **Límites conocidos:** mide lo CARGADO, no lo que llegó a la cuenta (una transferencia todavía sin cargar no suma); un cliente que
  transfiere a un CBU viejo después de rotar suma en ese viejo; con la memoria de 20 s y varias instancias una cuenta puede pasarse
  del tope por las cargas de esos segundos; una carga "sin transferencia" de un cliente del especial (p. ej. una corrección) también
  suma (lado seguro: rota antes).
- **Despliegue por tandas (sin código):** mientras convivan instancias viejas no tocar la tarjeta 🪪 (una vieja guardaría la forma de
  una sola cuenta) y las cargas de esas instancias no se marcan.
- Tests: `node scripts/test-dni-cbu.js` → 452 OK (59 nuevos: la sección 11 del origen + el chequeo de las tareas rechazadas, con mutaciones). Falla previa sin relación: `test-sorteos-server.js` (B3, depende del reloj), igual en HEAD.

### 266. 🔌 CBU por DNI se prende en 🏛️ Bancos — Configuración (no en COMANDOS) — réplica #245 de AUTOREEMBOLSOSjygactivo (commits 74e376e + cf813a6) — admin-sw v86

> **Auditoría 2026-12-15 (réplica del #225b de AUTOREEMBOLSOSjygactivo):** `featureFlags.set` leía las llaves de la memoria de 30 s
> (`getAll()`) y grababa el objeto completo: guardar una llave podía devolver a su valor viejo otra cambiada hace segundos en otra
> instancia, y con la base caída se grababan los valores de fábrica en TODAS. Ahora lee la base directo (`invalidate()` +
> `Config.get`) y, si no contesta, tira: la ruta responde error y no se guarda nada.


**Pedido del owner:** "que todo lo que sea BANCO, CBU, etc. se active desde BANCOS CONFIGURACION y no desde COMANDOS".
- La tarjeta **🪪 CBU por DNI** (`dniCbuHeader` / `dniCbuForm`, la versión de UNA cuenta del #265, movida tal cual) pasó de COMANDOS
  a 🏛️ Bancos — Configuración, debajo de "💳 Datos de pago que ve el cliente (CBU)".
- Bloque nuevo **🔌 Funciones de banco — prender / apagar** (solo admin general, oculto hasta que `loadBankFeatures()` lo muestra) con
  la llave `dniCbu`. Misma llave (`Config['features']`) y misma ruta (`/api/admin/features`); `featureFlags.BANK_KEYS = ['dniCbu']` y el
  GET devuelve `bankKeys`. COMANDOS → 🧩 Funciones ya no lista las llaves de banco (ni en "Prendidas") y ya no llama a `loadDniCbuCard()`.
- Con lo corregido en la auditoría del origen (cf813a6): al guardar se mandan SOLO las llaves que cambiaron respecto de lo dibujado,
  se redibuja con la respuesta del POST (sin releer: otra instancia puede tener memoria vieja) y solo se recarga la tarjeta cuya llave cambió.
- `loadBanksConfigSection()` llama a `loadBankFeatures()` (que después llama a `loadDniCbuCard()`). Textos del label y del 404
  `FEATURE_OFF` apuntan a 🏛️ Bancos — Configuración → 🔌 Funciones de banco.
- **Adaptación:** acá no hay PEPEPAY (#243 del origen) ni las 3 cuentas del #244: nada de eso se trajo. Regla nueva del owner en CLAUDE.md.
- Tests: `test-dni-cbu` 393 OK (3 chequeos nuevos #266; el del enganche de la tarjeta ahora mira `loadBankFeatures`; el de la versión del SW
  acepta v86 o posterior). Falla previa sin relación: `test-sorteos-server` B3 ("pasada automática dentro de los 50 min"), igual en HEAD.

## Sesión 2026-12-06

### 265. 🪪 CBU por DNI — a los clientes de un rango de DNI se les muestra un CBU ESPECIAL (APAGADO de fábrica) — réplica del #242 / #242b / #242c de AUTOREEMBOLSOSjygactivo (commit 37e50bd) — admin-sw v84

**Estado: auditado en dos pasadas (con las correcciones #265b y #265c de abajo). Apagado de fábrica: desplegar no cambia nada. No toca `platformService.js`, los clientes de plataforma ni Sorteos. PWA sin cambios
(sigue v143).** En el código las marcas conservan el número del ORIGEN (`#242 CBU POR DNI`), como se hizo con Sorteos (`#271`):
**ojo, acá "#242" a secas también es el alta por landing** — son cosas distintas.

**Pedido del dueño (2026-12-06):** identificar a cada cliente por su DNI; los que caen en un rango configurable ven un CBU especial
(cuenta SIN carga automática: se acredita a mano y el cajero ve un cartel); el resto y los de DNI desconocido ven el CBU de siempre.
Con opción manual por cliente. Textual: "q tome bien de donde saca el dni porq sino es un descontrol… siempre hay q agarrar el DNI
si o si" y "q no confunda el dni del q envia con el banco titular y lo anote mal al cliente".

- **Dos llaves:** `featureFlags.dniCbu` (COMANDOS → 🧩 Funciones nuevas) + `Config['dniCbu']` (`enabled, desde, hasta, cbu, alias,
  titular, banco, ownDocs, updatedBy/At`; tarjeta "🪪 CBU por DNI" en COMANDOS, solo admin general). Llave apagada o config incompleta ⇒
  todo igual que antes: no se escribe ningún campo nuevo, no se consulta al usuario en el camino del CBU, el pedido a la IA es el mismo.
- **Reglas puras en `src/services/dniCbu.js`** (copiado TAL CUAL del origen, idéntico byte a byte); bloque de `server.js` entre
  `// ===== #242 CBU POR DNI` y `// ===== fin #242 CBU POR DNI =====` (el test lo recorta por esos textos: no renombrarlos).
- **Función central `_cbuForUser(userId)` → `{ cbu, special, why }`.** Todo lo que le muestra el CBU a un cliente pasa por ahí. En
  ESTE repo las salidas son las mismas 4 que en el origen (se buscó en `server.js`, `src/`, `public/` y `landing/`: no hay otra):
  `GET /api/config/cbu`, `POST /api/cbu/request`, `POST /api/messages/welcome` (`{cbu}`), botón CBU del panel (`/api/admin/send-cbu`).
  Cualquier falla ⇒ el CBU de todos. El especial vive SOLO en `Config['dniCbu']`: la rotación y "USAR ESTA" no lo tocan.
- **De dónde sale el DNI (siempre el DNI, nunca el CUIT/CUIL — `dniCbu.dniFromIdDoc`):** jerarquía manual (admin general) > banco >
  comprobante, sin pisar (el distinto queda en `dniOther*`; el banco reemplaza al del comprobante y deja `dniPrev*`).
  1. **banco**: SOLO una transferencia ENTRANTE que la carga AUTOMÁTICA vinculó con el comprobante de ese mismo cliente
     (`matchStatus:'auto_charged'` + `chargeSource:'auto'`; único enganche: `hgcashAutoCarga` cuando NO es `assign`). En modo manual
     (GANAMOS) eso es el momento en que la transferencia quedó "verificada con el banco" y nace la tarea pendiente: vale igual, el
     documento es el de quien transfirió. hgcash = `fromCUIT`; Finpro = clave de origen inequívoca o la marca `fromCUITSource:'coelsa:<doc>'`.
  2. **comprobante** (IA): con la función activa se piden `documento_origen` y `documento_destino` por separado. Se aprende SOLO si es
     una transferencia HACIA nosotros (destino leído = cuenta nuestra, origen / ordenante que no somos nosotros) y si la lista de
     documentos propios se pudo leer del banco (`autoOk`).
  Siempre se descarta un documento igual al del destinatario o a uno NUESTRO (`ownDocs` + CUIT de las cuentas Finpro + los que el
  banco informa solos).
- **Comprobante al CBU especial:** nace `bankMatchStatus:'special_cbu'` (valor nuevo del enum), fuera del matcheo con el banco, con
  nota al cajero. Los avisos y el DNI van después de crear el comprobante y SIN `await`.
- **Panel:** cartel en el chat (`#chatDniCbuBanner`), distintivo en Usuarios (`cbuSpecial`), tarjeta en COMANDOS. **Roles (lista de
  permitidos):** ver = admin, depositor, withdrawer; cambiar modo = admin, depositor; DNI a mano, config y recorrida = admin.
  `comunidad`, publicistas y clientes: nada (las notas internas del chat, que `comunidad` sí recibe, NO llevan el DNI).
- **Privacidad:** los 16 campos nuevos de `User` son `select:false` y sin default; DNI enmascarado en logs; ninguna ruta de cliente
  recibe DNI ni modo. Índices parciales `dni_exists_1` / `cbuMode_exists_1`.

**#265b — correcciones de la auditoría independiente de esta réplica (2026-12-06):**
- **El documento podía quedar guardado en `Comprobante.rawText`** si la IA contestaba una lista (`[{…}]`), envolvía el objeto
  (`{"comprobante":{…}}`) o lo anidaba: el borrado miraba solo el primer nivel. Ahora, con documentos pedidos, lo guardado sale de
  `_safeRawText`: SOLO las 11 claves de siempre y SOLO valores escalares (lista blanca); una lista, un objeto anidado en cualquier
  clave o un valor que repite un documento leído ⇒ `rawText: null`. Nunca el texto crudo. Sin documentos pedidos, igual que `main`.
- **El pedido con documentos es UN pedido coherente** (`_buildDocsText`): las dos viñetas van ANTES de "Respondé ÚNICAMENTE…" y hay
  UNA lista final de claves con todas (antes era un "ADEMÁS…" pegado al final, que contradecía "exactamente estas claves" e invitaba
  a contestar dos objetos). Se arma por dos anclas del `PROMPT`; ancla faltante o repetida ⇒ `USER_TEXT_DOCS = null`, no se piden
  documentos (pedido de siempre), un `logger.warn` una sola vez, no tira al cargar.
- **Rescate (`_firstJsonObject`):** solo con documentos pedidos y solo si el parseo de siempre devolvió null, se toma el primer
  objeto JSON balanceado (respeta strings y escapes) que traiga `es_comprobante`; los documentos, solo de ESE objeto. Regla: pedir
  documentos nunca deja en error un comprobante que apagado se leía (dos objetos ⇒ antes error ⇒ carga automática perdida).
  `parseJsonLoose` no se tocó (byte a byte la de `main`).
- **Test:** dos mutaciones que sobrevivían ahora se notan (`if (!own.autoOk)` → caso `skip:'own_unknown'`; chequeo de rol de
  `_dniCbuDecorateUsers` → caso por rol + único escritor de `cbuSpecial`), más los casos y mutaciones de los tres puntos de arriba.
- Los comentarios de los enganches dicen `#242 CBU POR DNI (#265)` (acá "#242" a secas es el alta por landing).

**#265c — réplica del #242d del origen + cierre de la auditoría (2026-12-06):**
- **La fuente BANCO lleva la misma defensa que el comprobante:** sin haber podido leer del banco qué documentos son NUESTROS
  (`own.autoOk === false`), `_dniCbuLearnFromMovement` no aprende (`{ op:'none', skip:'own_unknown' }`). Criterio del dueño: ante la
  duda no se guarda ningún DNI. El enganche de la carga sigue SIN `await`.
- **Recorrida** (`POST /api/admin/dni-cbu/backfill`) en ese estado: 503 `OWN_UNKNOWN`, mirado ANTES de buscar la tanda; no recorre ni
  avanza el cursor (si recorriera con todo frenado, esas transferencias quedarían salteadas para siempre). El panel muestra el motivo
  y ya no lo tapa con "Listo: 0 transferencias…" (`admin-sw` v85).
- **Avisos en la tarjeta:** "NO se toma ningún DNI solo…" mientras no haya lista leída; "Hace N h que no se pueden releer…" si la
  relectura falla hace más de 1 h (`failSince` conserva el PRIMER fallo; `autoOk` no cambia: la última lista se sigue usando).
- **Una sola lectura en curso** por instancia (`_dniCbuOwnAuto` comparte la promesa de `_dniCbuOwnAutoRead`, que nunca tira).
- **Qué se recupera después y qué no:** lo salteado del BANCO, tocando "🔎 Tomar DNI de transferencias anteriores" (camina
  `BankMovement`). Lo salteado de un COMPROBANTE no lo recupera nadie: ese cliente sigue con el CBU de todos (lado seguro) o se le
  carga el DNI a mano.
- **Límite conocido (no se cambia):** `autoOk`, `failSince` y los dos avisos son de LA INSTANCIA que atiende la tarjeta; con varias
  instancias la tarjeta puede no mostrar el problema de otra. `autoOk` arranca en `false` tras cada deploy: la primera lectura se hace
  en la primera carga automática (sin demorarla); solo queda sin aprender si esa lectura falla, y se reintenta al minuto.
- **Condiciones del destino verificadas:** todo lo que puede fallar en `_dniCbuOwnAutoRead` está dentro del `try`; las dos
  agregaciones llevan `.option({ maxTimeMS: 8000 })`; la conexión que usa `server.js` (`config/database.js`) tiene `socketTimeoutMS: 45000`.
- **El rescate de la IA EXIGE `es_comprobante`:** `_firstJsonObject` ya no cae a "el primer objeto que haya" cuando ninguno trae la
  clave principal; en ese caso no hay lectura (error como siempre, sin texto crudo).
- **Conocido y PREVIO (no es de este cambio, no se arregló):** `scripts/test-weekly-refund-flow.js` es intermitente también en
  `main` (caso "fecha en el pasado = sale ahora, una sola tanda": compara `availableAt <= new Date()` al milisegundo). Medido
  2026-12-06: 3 de 25 en una copia de `main`; en la rama, 1 de 12 en una tanda y 0 de 10 en otra.
- Test: `node scripts/test-dni-cbu.js` 392 OK (345 antes del #265c).

**Qué DIFIERE del origen (y por qué):**
1. **IA de comprobantes:** acá el pedido es UN solo texto (`PROMPT`) con respuesta en JSON libre (no hay `output_config` / esquema de
   salida). Con la función activa se manda `USER_TEXT_DOCS` (el `PROMPT` con las dos viñetas y las dos claves intercaladas, ver
   #265b); sin la función el pedido es byte a byte el de siempre. `_docsRequest` exporta `{ USER_TEXT_DOCS, USER_TEXT }` (sin
   esquemas). Sin esquema forzado la IA puede omitir las claves: ahí no hay documento ⇒ no se aprende (lado seguro).
2. **No existe la IA de auditoría de chats** (`_systemFactsForAi` / `_factsCache`): no se enganchó la línea "segunda cuenta" ni el
   reinicio de esa memoria al guardar la config.
3. **No existe `other_cbu`** (`_comprobanteForeignCbu`) en este repo: un comprobante a un CBU ajeno queda `none` como siempre.
4. **`if (_dcSpecial) return;`** va DESPUÉS del chequeo "MULTICUENTA POR TITULAR" (#184, que el origen no tiene en ese lugar), justo
   antes de `hgcashMatchFromComprobante(`: un comprobante al CBU especial sigue disparando esa alerta.
5. **Distintivo de Usuarios:** va antes de `${vipBadge}` (acá no hay `platformBadgeHtml`). Botones de la tarjeta con las clases de
   este panel (`btn btn-primary` / `btn btn-secondary`).
6. **Llave:** `dniCbu` al final de `DEFAULTS` / `LABELS` de este repo (lista propia: `datosIa … sorteos, dniCbu`).
7. **Bloque de `server.js`:** después de `POST /api/upload/presigned-url` (acá no hay marca "#231 REGISTRO POR INVITACIÓN"), después
   de `authMiddleware`.
8. Se sumó `scripts/_mini-mongo.js` (ayudante del test; no existía acá).

**Límites conocidos (los mismos del origen):** el DNI "por el banco" es el de QUIEN PAGÓ; lo asignado o cargado a mano no enseña;
un comprobante sin CBU/alias de destino no enseña; si hgcash no manda `fromCUIT`, el DNI sale del comprobante o a mano; los
comandos con un CBU tipeado a mano son texto fijo; cierre diario: lo que entra a la cuenta especial se carga a mano con origen
"otro banco"; base nueva sin movimientos del banco ⇒ cargar "Documentos NUESTROS" al activar. El webhook de Finpro no se probó de
punta a punta (solo regla + parser).

**Verificación:** `node scripts/test-dni-cbu.js` 392 OK (299 antes del #265b, 345 antes del #265c) (mismas verificaciones y control de mutación; adaptadas: lista de
dependencias sin `_factsCache`, 10 lectores de `getConfig('cbu')`, pedido a la IA sin esquema, distintivo, versiones v84 / v143);
`node scripts/check-tdz.js` OK; sin `function` duplicadas en `server.js` ni `admin.js`; los 20 `scripts/test-*.js` exit 0. E2E local
con el server real en modo manual (mongod en memoria, IA falsa, todo en 127.0.0.1): llave apagada = 17 salidas idénticas a `main`
(CBU por las 4 vías, carga por banco, comprobantes, lista de usuarios, pedido a la IA byte a byte, nada nuevo escrito); prendida 29/29.
**No verificado:** navegador real (el panel se probó ejecutando el bloque con un DOM mínimo); modos `mijoker` y `girox` (solo
manual); Finpro de punta a punta; dos instancias a la vez.

## Sesión 2026-12-04

### 264c. 🏆 Sorteos — correcciones de la SEGUNDA revisión independiente (sobre el #264b) — SW v142 · admin-sw v83

La segunda revisión del commit `60abb68` no encontró nada grave para la plata; estos puntos se corrigieron. Sigue APAGADO de fábrica.

- **M-1 — índices del ranking.** `rankOrder` termina en `userId` pero los dos índices de `SorteoScore` terminaban en `firstDepositAt`
  ⇒ Mongo ordenaba en memoria. Ahora los dos terminan en `userId: 1`. El repo no usa `syncIndexes` (Mongoose `autoIndex` sólo CREA):
  si existieran los índices viejos quedarían sin uso, inofensivos; como Sorteos nunca se desplegó no deberían existir. No se agregó
  ningún borrado de índices al arranque (a propósito).
- **M-2 (+B-5) — sin stats, UNA sola regla.** Antes el día contaba por la SUMA del día y la elegibilidad por carga: dos cargas de
  $5.000 daban puntos, tickets y "puesto #2" sin poder ganar. Ahora en manual / mijoker **sólo existen las cargas de `dayDepositMin` o
  más** para TODO: días, puntos, tickets, hitos, `depositTotal`, `firstDepositAt`, elegibilidad, SORTEO EXTRA y el requisito "al menos
  una carga" (por sorteo: `_sorteoDepMatch(cfg, s)` pone `amount >= mínimo`; lo usan el motor, el GET y la inscripción). Se quitó
  `depositsAll`. Reglas, Bases, explicación, app y panel dicen lo mismo: "sólo cuentan las cargas de $X o más (las más chicas no
  suman, tampoco juntando varias)". girox NO cambia (BUFFALOGIROX: cuentan todas, el día por la suma).
- **B-1 — "✅ Resuelto a mano"** (`POST /api/admin/sorteos/:key/pay-manual-done`, admin general, nota obligatoria): para el premio
  que se pagó por fuera del botón (el agente rechazó la tarea porque "ya lo cargué a mano") y para el callejón de `amount_mismatch`.
  Cierra el premio en el acta (`paid.<userId>.manualResolved` + quién, cuándo, nota), NO acredita, NO crea ni toca tareas (la
  rechazada queda rechazada), deja la Transaction `srt-<ref>` en `cancelled` + `metadata.manualResolved` (la crea si faltaba), mismo
  lock que pagar / reabrir. Después `/pay` y `/pay-reopen` responden 409 `MANUAL_RESOLVED`. Se niega con la tarea pendiente o hecha, con
  un premio ya acreditado por API y con un intento sin respuesta clara (primero "Verificar y registrar"). El confirm de "Reabrir"
  ahora muestra quién rechazó y el motivo y pide mirar el historial; el panel ya no afirma "el premio NO se cargó".
- **B-2 — reabrir lee al cliente:** bloqueado ⇒ no se reabre; la tarea vuelve a la bandeja con el `username` / `userId` de HOY
  (`reopenTask(ref, { by, username, userId })`).
- **B-3 — nada se escribe con una foto vieja de la tarea.** `_sorteoPrizeTxState(ref)` ya no recibe el estado: LEE la tarea y escribe;
  `_sorteoTaskMarkSync(dk, uid, ref)` hace lo mismo con la marca del acta (pendiente ⇒ sin marca). Lo usan `pay-reopen` (antes borraba
  la marca a ciegas), `_sorteoTasksFill` (ahora se espera) y el listener (un aviso tardío no pisa una reapertura). `_sorteoPrizeTx`
  crea la Transaction con el estado que corresponde a la tarea (rechazada ⇒ `cancelled`).
- **B-4 — se eligió la opción chica: corregir el comentario y los docs, NO tocar reportes.** `cancelled` saca el premio rechazado de
  los reportes que filtran por estado (Datos IA y el total de regalos de por vida, `status $nin ['failed','cancelled']`); los
  listados que no miran `status` lo siguen mostrando, con `metadata.platformTaskStatus`. No se tocó ningún reporte.
- **B-6 — `rankBefore` / `rankCmp` con campos ausentes:** un `firstDepositAt` / total ausente ordena como en Mongo (null primero en
  ascendente, último en descendente) y el filtro "va antes" se arma igual.
- **B-7 — mínimo de fábrica $10.000 sin stats:** `normalize` sólo lo aplica si la config guardada no trae `dayDepositMin`; el PUT
  guarda la config normalizada, así que una guardada siempre trae el suyo. La función nunca se desplegó con el mínimo viejo.
- **Tests:** `test-sorteos-modes.js` suma dos cargas de $5.000 por día (sin puntos, tickets, puesto ni "carga hecha"; anotarse pide
  "una carga de $10.000 o más"), resuelto a mano (manual y mijoker), reabrir con cliente bloqueado / renombrado y la carrera
  reabrir-rechazar; `test-sorteos-rules.js` los textos y los campos ausentes. Verificado con mutaciones (cada corrección quitada hace
  fallar su test). Los 19 `scripts/test-*.js` pasan.
- **Sin verificar:** nada corrió contra un Mongo real (índices nuevos, `$or` anidado de `rankBefore`) ni contra GANAMOS / la API de
  MIJOKER reales; el panel se probó por función, no en un navegador.

### 264b. 🏆 Sorteos — correcciones de la auditoría independiente del #264 (ranking con empates, cargas que cuentan, tarea rechazada) — SW v141 · admin-sw v82

La auditoría no encontró ningún camino de pago doble en ningún modo; sí estos defectos, ya corregidos:

- **M1 — "Tu puesto" mal con empates.** `_sorteoRankOf` contaba "los que van antes" sólo por puntos y apostado, pero el orden real
  también desempata: sin stats (empates masivos) todos veían "#1". Ahora el ORDEN sale de UN lugar — `sorteosRules.rankOrder(env)` — y
  de ahí salen el `.sort()` (`_sorteoSort`), el puesto (`rankBefore`), lo congelado (`rankTop`) y el comparador de los tests. Los
  vecinos quedan bien por la misma razón; `gapTo3 === 0` ahora viaja como `tieTo3` y la app dice "estás empatado con el 3°".
- **M2 — sin stats (manual / mijoker), cargas mínimas sacaban el máximo.** SÓLO con `env.noWager` (girox queda igual que BUFFALOGIROX):
  una carga cuenta para `deposits` (hito de 10 cargas, 1ª carga, mínimo del SORTEO EXTRA, elegibilidad) sólo si es de `dayDepositMin` o
  más (#264c: esa regla pasó a valer para TODO y `depositsAll` se quitó); desempate = puntos ↓ · **total cargado en el período** ↓ · primera carga válida ↑ ·
  userId ↑; el `dayDepositMin` de fábrica pasa a **$10.000** (elegido: el mínimo de carga del repo es $2.000 — `minChargeARS` —, así
  que $2.000 no filtraba nada; lo que el owner guarde en el panel se respeta). Bases, reglas, explicación (`{desempate}`) y app lo dicen.
- **M4 — opción `depositsNeedBank`** (panel, admin general, apagada de fábrica): sólo cuentan las cargas con `metadata.movementId`
  (vinculadas a un movimiento del banco) para puntos, tickets, hitos, SORTEO EXTRA y el requisito "al menos una carga". Protege de
  cargas inventadas por un agente. Quien se queda sin cargas que cuenten pasa a 0 puntos (los tickets ya emitidos no se retiran:
  prenderla antes del período).
- **M3 — tarea rechazada en manual sin cierre.** Nuevo `POST /api/admin/sorteos/:key/pay-reopen` (admin general) +
  `ganamosPlatformService.reopenTask(reference)`: la MISMA tarea vuelve de `rejected` a `pending` (atómico; doble click / dos
  instancias ⇒ una sola), deja rastro en `meta.reopenedBy/At/rejectedNote/rejectedBy`, vuelve a la bandeja con su nota y NO se le
  avisa de nuevo al cliente. Al rechazar, la Transaction `srt-<ref>` pasa a `status:'cancelled'` (+ `metadata.platformTaskStatus`; ver #264c B-4: sólo la excluyen los reportes que filtran por estado) y
  vuelve a `completed` al reabrir / hacer. La rama "ya acreditado" (`credited`) mira el estado real de la tarea antes de marcar
  `paid`. El panel muestra cada falla con su texto y su acción (TASK_REJECTED → ♻️ Reabrir tarea; AMOUNT_MISMATCH → sin "reintentá";
  sin confirmar → "Verificar y registrar") y `GET /api/admin/sorteos` lee el estado de la tarea por reference si el acta no lo tiene.
- **Menores:** mijoker guarda `reconciled` / `ambiguous` en `credited` y `paid` (el panel avisa si la conciliación fue ambigua) y ya no
  duplica la nota al staff (la deja el listener del libro mayor); la marca no está fija en los textos (`BRAND_NAME`; sin ella sólo el
  modo manual dice GANAMOS, los demás "la sala"); las tarjetas del inicio salieron de `#homePanel` (se ven en el modo por defecto
  "reembolsos"; ocultas con "Menú cerrado"); índice de `SorteoScore` para el orden sin stats.
- **z-index de `.srt-modal` (26500): no se tocó.** Lo único que abre solo al entrar es `appCheckModal` (`.modal`, 10000: queda abajo).
  Los 99998 / 99999 (reembolso semanal, "instalá la app" de la ruleta, casino, banner de notificación) se abren por una acción del
  cliente o por otro deep link, no encima del sorteo.
- **Regla de operación nueva:** no cambiar `PLATFORM_MODE` con un período en curso o premios sin pagar (cambian el orden del ranking,
  qué carga cuenta y cómo se paga; una reference ya usada en un modo no existe en el libro del otro).

**Tests:** `test-sorteos-modes.js` ahora monta `ganamosPlatformService` y `mijokerService` REALES sobre modelos en memoria + los dos
listeners REALES de server.js (tareas y libro mayor): task_write_failed, excepción del adaptador, rechazo, reabrir (1 tarea, 1
Transaction, doble click, dos a la vez), amount_mismatch, in_progress, unknown_outcome sin nota duplicada y re-conciliación; ranking con
28 clientes empatados (28 puestos distintos, vecinos, rankTop), cargas mínimas y `depositsNeedBank`. `test-sorteos-rules.js` y
`test-sorteos-front.js` suman sus casos. Los 19 `scripts/test-*.js` pasan.

**Sin verificar:** nada corrió contra un server / Mongo reales (los filtros `$or` del puesto y el `$nin` de `movementId` se probaron
con un evaluador en memoria); el panel se probó sólo la celda de pago en vm, no en un navegador; mijoker nunca contra su API real.

### 264. 🏆 SORTEOS (mensual + Gran Sorteo) — réplica #271…#271d de BUFFALOGIROX (commit ce9d8ae), adaptada a los TRES modos de plataforma — APAGADO de fábrica — SW v140 · admin-sw v81

**Qué es:** dos sorteos (mensual y Gran Sorteo) a los que el cliente se ANOTA desde la app. 1° premio por TICKETS (sorteo verificable:
huella de la semilla + lista congelada al cierre, semilla revelada después), 2° y 3° por ranking de PUNTOS, SORTEO EXTRA en plata entre
los que cargaron N veces, quincenales en plata del Gran Sorteo, aviso semanal a los no anotados, "¿Sirve?" y la explicación desde el chat.

**Doble interruptor, los dos APAGADOS:** flag `sorteos` (COMANDOS → 🧩 Funciones) y `Config['sorteos'].enabled` (panel 🏆 Sorteos). Con
el flag apagado las rutas dan `FEATURE_OFF`, el motor no corre y ni la PWA ni el panel muestran nada.

**Qué hace en cada modo (`_sorteoEnv()` en server.js → `env` en `sorteos.normalize`):**

| | manual (GANAMOS, default) | mijoker | girox |
|---|---|---|---|
| Puntos | sólo por CARGAS: +pts por día con carga y por semana constante | igual que manual | lo apostado con plata real (techo diario) + días con carga + semanas |
| Tickets | 1 por día con carga + hitos (10 cargas, 1ª carga, 4 semanas) | igual que manual | además 1 cada N puntos de juego |
| Stats de la plataforma | NO se piden (no existen) | NO se piden | `getPlayersStatsBatch` |
| Premio en plata | `girox.creditGift` ⇒ **PlatformTask** para el agente (misma reference); `paid` = tarea creada (`paid.manual`, `taskId`) | INCOME por la API con la reference (libro mayor `PlatformOp`) | bono con el rollover propio de los sorteos |
| Rollover de premios | no existe: `payout.rolloverX` forzado a 0, campo oculto | idem | `payout.rolloverX` (el global no lo pisa) |
| Texto al cliente | "los carga un agente en tu usuario de GANAMOS y te avisamos por el chat" | "se acreditan en tu saldo (se pueden retirar)" | con o sin rollover, el que se aplica |

En manual/mijoker NINGÚN texto (Bases, reglas, explicación, app, avisos) nombra lo apostado ni el rollover: no se inventa un dato que la
plataforma no da. El desempate de puntos pasa a ser "quien hizo antes su primera carga del período".

**Pago (los tres modos):** reference fija `vip-srt-…` (`sorteosRules.prizeRef`), en pasos: `credited` → Transaction con id fijo
`srt-<ref>` → `paid` condicional. Doble click / reintento nunca paga ni crea dos tareas. Propio de cada modo:
- **mijoker:** `unknown_outcome` ⇒ 409 `UNKNOWN_OUTCOME`, `payErr.unknown`, nota al staff, SIN "reintentá" (se concilia en 🔁 Operaciones
  plataforma; el mismo botón después reconcilia contra el historial). `in_progress` ⇒ 409. `amount_mismatch` ⇒ 409 `AMOUNT_MISMATCH`.
- **manual:** el listener de tareas llama a `_sorteoOnTaskSettled` (flow `sorteo`): deja en el acta `task.<userId>` = hecha / rechazada
  y el panel lo muestra. Una tarea rechazada con la marca perdida ⇒ 409 `TASK_REJECTED` (la reference es única: se resuelve a mano).
  Al marcarla hecha el cliente recibe el `/sys_ganamos_acreditado` de siempre.

**Adaptaciones respecto del origen (lo que este repo no tiene):** sin equipos (`teamService`): marca única `BRAND_NAME || 'GANAMOS'`;
"solo admin general" = `role === 'admin'`; sin `STAFF_SECTION_API` (no se sumó la sección al STAFF); sin `_ourHolderNames` (el control de
titular repetido no excluye las cuentas propias); sin `_sendUserSystemMessage` (helper local `_sorteoSendMsg`); link de Comunidad =
`/go/comunidad?u=`; sin `_alertMoneyAmbiguous` (nota al staff + op listener de mijoker). La PWA no usa `?v=`: sólo `CACHE_VERSION`.
Se corrigió de paso un detalle del origen: el aviso semanal contaba 0 push enviados (leía `totals.recipients`, que no existe).

**Archivos:** `src/services/sorteos.js`, `src/models/Sorteo{Counter,Entry,Image,Score,Ticket}.js`, bloque `// ===== #271 SORTEOS` de
server.js (+ ganchos: `/api/config/access`, `metadata` en mensajes, `/sys_sorteo_*`, `link` del lote, listener de tareas),
`featureFlags.js`, `NotifBatch.link`, índice de `BankMovement`, `_REF_FLOWS` de los adaptadores manual y mijoker (`vip-srt-` → `sorteo`),
PWA (`public/js/sorteos.js`, `public/css/sorteos.css`, index.html, ui.js, chat.js, stories.js) y panel (admin.js, index.html, admin.css).

**Tests:** `node scripts/test-sorteos-rules.js` · `test-sorteos-server.js` (bloque real, modo girox) · `test-sorteos-modes.js` (bloque
real en manual / mijoker / girox: motor, textos y pago) · `test-sorteos-front.js` (PWA, 3 modos). Los 19 `scripts/test-*.js` pasan.

**Sin probar / riesgos:** nada corrió contra un server ni un Mongo reales (todo en vm con mocks); mijoker nunca se probó contra su API;
en los modos sin stats habrá muchos empates de puntos y los tickets dependen sólo de cargas (cargas mínimas repetidas en días distintos
suman igual: mirar `dayDepositMin`); una tarea RECHAZADA por el agente deja el premio marcado `paid` (el panel lo muestra en rojo: hay
que resolverlo con un regalo manual).

### 263. 🎉 Bono general de carga: un % en TODAS las cargas hasta una fecha, va el mayor — réplica #267/#268/#270/#270b de BUFFALOGIROX — admin-sw v79

**Qué es (pedido del owner en el gemelo):** "dar un 20% en todas las cargas hasta el 30 sin que se tenga que cargar manual; si tiene
varios bonos, el mayor; tope de plata por carga y un % para el resto; rollover configurable; sin bono si el cliente ya tiene saldo".
Acá es la misma regla, ADAPTADA a las tres plataformas de este repo (manual GANAMOS por default, mijoker, girox).

**Qué se hizo**
- `Config['generalDepositBonus'] = { enabled, pct, capArs, excessPct, untilDate, rolloverX, maxBalanceArs }` (`getGeneralDepositBonusConfig`).
  Default APAGADO; para activarlo la fecha de fin es obligatoria (vale hasta las 23:59:59 ART de ese día, máximo ~3 meses; fechas
  inexistentes como 31-nov se rechazan) y se apaga solo. Card "🎉 Bono general de carga" en COMANDOS (debajo del bono por instalar);
  `GET/POST /api/admin/general-deposit-bonus` (POST solo `role === 'admin'`).
- Entra por el pipeline de siempre, `_pendingBonusFor` (carga manual `/api/admin/deposit` y carga automática `hgcashAutoCarga`, hgcash y
  Finpro): **va EL MAYOR**. Si el general supera la suma de pendientes (instalar app, ruleta, historia y — acá — el % del lote, que ya está
  dentro de esa suma) los reemplaza por `{kind:'general'}`; empate ⇒ queda lo de antes. `_settlePendingBonuses` ahora recibe `ctx.parts`
  y con el general NO consume nada (los otros quedan para la próxima carga).
- Carga manual: un bono MAYOR puesto a mano por el cajero no se pisa (y entonces no se consumen los pendientes); con el general no se
  marca usada la PromoBonus (lote/promo) ni el premio del fueguito. **El modal Depositar muestra el general** en la sugerencia del bono
  (el perfil del chat trae `generalDepositBonus`): en GANAMOS el agente carga a mano en la plataforma lo que ve ahí — sin esto el sistema
  registraba un bono que el agente no sabía que tenía que cargar.
- Correcciones de las auditorías del gemelo, incluidas: límites `bonus.fixed_min/fixed_max` (debajo ⇒ sin general, arriba ⇒ recorte);
  carga automática `duplicate`: mismo bono informado ⇒ liquida normal, distinto/desconocido ⇒ no liquida nada + aviso; avisos internos
  (saldo / límites / sin revisar) con la carga ya registrada; tope del POST $100.000.000; `charged = true` apenas la plataforma confirma.

**Diferencias con BUFFALOGIROX (adaptaciones)**
- **Rollover:** solo con `PLATFORM_MODE=girox`. En manual (GANAMOS, #196) y mijoker no existe: el campo se oculta en el panel
  (`platform-norollover`), el getter lo fuerza a null y ningún texto al cliente dice "rollover".
- **Saldo máximo:** solo si la plataforma informa el saldo (girox / mijoker). En manual el campo se oculta (`platform-nobalance`) y el
  POST rechaza un valor > 0 (no hay saldo que leer; si no, cada carga saldría "sin revisar el saldo").
- **Límites de bono:** solo 1girox los informa; manual/mijoker devuelven 0 = sin límite (mismo código).
- **Cómo viaja el bono:** manual = dentro de la PlatformTask (CARGA + BONO, el agente lo carga a mano); mijoker = segundo INCOME
  `<ref>-bonus`; girox = dentro del depósito. El `duplicate` se resuelve por plataforma con `_depositDupBonus` (girox
  `wagering.bonus`; manual la PlatformTask original; mijoker la PlatformOp `-bonus`).
- **Lote:** acá el % del lote es una parte más de `_pendingBonusFor` (#198), no un `claimAutoPromoPercent` aparte ⇒ "va el mayor"
  compara contra la suma con el lote incluido (en el gemelo, con pendientes Y lote a la vez, no miraba el lote: acá sí).
- **Registro del bono:** no existe `_recordAppliedBonusTx` ni la fuente `general_deposit_bonus`: queda en la carga
  (`metadata.generalBonus`) y en la Transaction `bonus` de la carga manual (`metadata.generalBonus:true`, sigue `source:'deposit_bonus'`).
- Sin equipos ni "🚫 sin bonos automáticos" (#243 del gemelo) en este repo. Etiquetas de las notas unificadas en `_pendPartLabel`.

**Validado:** `node --check` (server.js, admin.js, admin-sw.js), `check-tdz`, sin funciones duplicadas (server.js y admin.js),
`scripts/test-general-bonus.js` (62 OK: fecha/cálculo, y `_pendingBonusFor` / `_settlePendingBonuses` / `_depositDupBonus` REALES
corridos en vm con dobles por plataforma) y todos los demás `scripts/test-*.js` (incluido el login del panel).
**NO probado:** contra ninguna plataforma real ni con una carga real; el panel no se abrió en un navegador; no se sabe si 1girox manda
`wagering.bonus` en un `duplicate`. Riesgos anotados (heredados del gemelo): dos transferencias simultáneas del mismo cliente leen el
mismo saldo; no hay "reintentar sin bono" si igual llega un `bonus_out_of_range`; en GANAMOS, si el agente rechaza la tarea de una
carga automática, los bonos ya quedaron liquidados (igual que con los otros bonos pendientes, comportamiento previo). La sugerencia del
modal no conoce el bono de historia (previo) ni el saldo/límites de la plataforma: lo que manda es lo que calcula el server.
**Falta:** la auditoría independiente antes de pushear (regla del owner). → Hecha: ver #263b.

### 263b. 🔧 Correcciones de la auditoría del #263 (bono general de carga) + réplica #270c de BUFFALOGIROX — admin-sw v80

Una auditoría independiente del #263 encontró 1 problema MEDIO y 3 BAJOS; además se trajo el #270c del gemelo (hallazgos de las
auditorías de sus réplicas).
- **MEDIO — el modal Depositar mandaba el general como si fuera el bono del CAJERO.** `renderDepositPendingBonus` escribía el general en
  el campo Bonificación (`#depositBonus`) y `handleDeposit` lo mandaba como `bonus`; el server lo trataba como bono puesto a mano, y eso
  se salteaba: el **saldo máximo** (el cliente lo recibía igual, el aviso "va SIN el X%" mentía y se gastaban la PromoBonus y el
  fueguito), los **límites de 1girox** (`fixed_max` sin recorte / `fixed_min`: 1girox rechaza la CARGA ENTERA) y un general que se
  **apagó** con el modal abierto. Ahora el general es solo una línea informativa ("Bono general X% ≈ $Y — lo aplica el SISTEMA solo:
  NO lo pongas en Bonificación"); si el campo tenía lo que había precargado la sugerencia, se limpia (lo tipeado por el cajero se
  respeta). Los otros bonos pendientes siguen precargándose como antes. El aviso del depósito muestra el bono que aplicó el server
  (`data.autoBonus.total`). **En GANAMOS (manual) alcanza:** el server pone el bono en la `PlatformTask` (la vista de tareas muestra
  "+ bono $X") y deja la nota "🤖 BONO AUTOMÁTICO … salió con $X de bono" en el chat; el modal le dice al agente "en GANAMOS cargale el
  monto + este bono" (mismo cálculo que `computeInstallBonus`; en manual no hay saldo máximo ni límites que lo cambien).
- **BAJO — carga del banco repetida SIN bono marcada "dudosa".** 1girox no manda `wagering` si no hubo bono ⇒ `_known` null ⇒ aviso
  falso. Ahora es dudosa solo si `_hgBonus > 0 || (_known || 0) > 0`.
- **BAJO — mijoker: reintento del `-bonus` con OTRO monto.** `_moneyOp` reenviaba el monto nuevo sin tocar `PlatformOp.amount`: la
  conciliación por historial (que busca por monto) miraba el viejo ⇒ un timeout del reintento quedaba "no figura" ⇒ otro reintento ⇒
  acreditación DOBLE; y `_depositDupBonus` informaba un bono que no fue. **Elegido: RECHAZAR el reintento con otro monto** (`code:
  'amount_mismatch'`, sin llamar a la API; si estaba `unknown` y no figura en el historial queda `failed`), no pisar el monto: con
  `idempotency-key = reference` (#232) el proveedor puede devolver lo que guardó del primer intento y el monto real quedaría distinto del
  anotado. Una reference = un monto. En la carga sale como `bonusFailed` ⇒ el aviso de siempre para aplicarlo a mano.
- **BAJO — ROI de la carga manual.** Si el bono MAYOR del cajero le gana al general, el `PromoBonus.findOneAndUpdate` del ROI ya no
  marca usado un lote (`sourceRuleCode: { $ne: 'lote' }`): los pendientes no se consumen en ese caso y el lote tampoco.
- **#270c (a) apagar nunca falla:** `POST /api/admin/general-deposit-bonus` con `enabled !== true` guarda `enabled:false` conservando la
  config vigente, sin validar ni consultar la plataforma (antes, con 1girox caído o un valor viejo inválido, daba 400 y el bono SEGUÍA).
- **#270c (b)** el rollover propio se valida al guardar con la config FRESCA (`getPlatformConfig({ force: true })`; manual/mijoker
  ignoran el argumento).
- **#270c (c) el lote solo compite si se puede reservar:** acá NO aplica. El % del lote es una parte de `_pendingBonusFor` y el server
  lo aplica SIEMPRE (pisa el bono del cajero); no hay `claimAutoPromoPercent` que pueda no reservarlo. Sin cambio.
- **#270c (d) error local con la plata ya acreditada:** el catch de `hgcashAutoCarga` con `charged` dejaba el movimiento en `claiming`
  para siempre (y un `claiming` viejo se puede volver a asignar desde la bandeja = carga DOBLE). Ahora queda `auto_charged` con
  `chargeError` "ACREDITADA … falló el registro local" (NO `needs_review`, que se puede reasignar) y nota interna "NO la cargues de
  nuevo" (en GANAMOS: "hacé solo la tarea que ya está en Pendientes GANAMOS"). Sin `transactionId`, el cierre diario la marca.

**Validado:** `node --check` (server.js, admin.js, mijokerService.js, admin-sw.js, tests), `check-tdz`, sin funciones duplicadas
(server.js y admin.js), `scripts/test-general-bonus.js` (79 OK: + POST real en vm — apagar con datos inválidos y la plataforma caída,
`force:true` —, `renderDepositPendingBonus` real en vm — el general nunca va al campo, GANAMOS, limpieza de lo precargado, respeto de lo
tipeado —, y candados del banco/ROI), `scripts/test-mijoker-adapter.js` (caso 10b: reintento con otro monto rechazado, mismo monto sí)
y todos los demás `scripts/test-*.js`. **NO probado:** en un navegador ni contra plataformas reales. **Falta:** push (no se pusheó).

## Sesión 2026-11-25

### 262. 💸 ¿De qué CUENTA salen los retiros? — en uso / fija / la de más saldo, saldos a la vista y "🏦 Elegir cuenta" en cada retiro — réplica #223 de AUTOREEMBOLSOSjygactivo — admin-sw v77

**Reporte del owner (2026-11-25, en el gemelo):** se puso una cuenta de hgcash EN USO para que pague y el retiro salió de OTRA
cuenta. Pidió: elegir de qué cuenta paga, o que pague sola la que más plata tenga, poder elegir otra si una falla, y ver el
saldo de cada cuenta. En el gemelo ya está desplegado y el owner lo probó en producción; acá es la misma lógica.

**Causa (leída en el código):** un token de hgcash puede ver VARIAS cuentas (`GET /accounts`). Al cargar un perfil se guardaba
como suya "la primera en pesos" (`_hgValidateCreds` → `apiAccountId`) y, al pagar, `resolveHgcashAccountId` buscaba por CBU y,
si no coincidía, por ese id guardado → varios perfiles con el mismo usuario de hgcash terminaban debitando de la misma cuenta.
La nota interna decía el nombre del PERFIL, no la cuenta real.

**Qué se hizo** (este repo ya usa hgcash + Finpro con varias cuentas y rotación, así que aplica tal cual)
- `_hgPickApiAccount(perfil, lista, moneda)`: la cuenta de un perfil es, en orden: la **fijada a mano** (`payAccountId`, campo
  nuevo del perfil) → la única que ve el token → la de su **CBU** → la de su **titular** (nombre normalizado, UNA sola
  coincidencia) → el id guardado → recién ahí adivina (`how:'guess'`). Una cuenta adivinada con varias a la vista ya NO se
  guarda como propia del perfil. Al cargar/editar un perfil con token nuevo que ve varias cuentas tampoco se toma "la primera"
  (y se limpia `payAccountId`). `_hgLastApiPick` recuerda lo último resuelto.
- **`Config['payoutSource'] = { mode, fixed }`** (`getPayoutSource`): `active` (default, lo de siempre: la cuenta EN USO del
  banco de retiros) · `fixed` (siempre esa cuenta, `hgcash:a2` / `finpro:f1`) · `richest` (la que más saldo tenga en el
  momento, entre las cuentas de los DOS bancos que pueden pagar, `_paySlots()`).
- `_payoutPickSource(body, monto)` decide de dónde sale cada pago: `body.source` (elegida a mano para ESE retiro) >
  `body.provider` (#251, "pagar con otro banco" de un panel viejo cacheado) > el modo. `/api/admin/payouts/:id/pay` deja el
  resultado en `req._paySrc`; el camino de hgcash (`_hgKeyPay` / `_hgAcctPay`) y `_payPayoutViaFinpro` pagan con ESA cuenta
  (perfil + token/credenciales). El candado #253, VERIFICANDO #255, `hgAccountKey` / `fpAccountKey` y el recibo no se tocaron:
  ya trabajaban por cuenta y reciben la cuenta REAL que paga.
- Saldos: `_paySlotInfo` (hgcash `netBalance`/`balance` de `GET /accounts`; Finpro `accounts/balance`), caché 20 s (8 s al pagar).
- Panel (🏛️ Bancos — Configuración → 🏦 Bancos automáticos): bloque **"💸 ¿De qué CUENTA salen los retiros?"** con los tres
  modos, la lista de cuentas con su saldo y la cuenta REAL que debita cada perfil; si el token ve varias, un selector para
  fijarla. En el cartel del retiro, **"🏦 Elegir cuenta"** abre la lista con saldos (reemplaza "Pagar con otro banco" cuando hay
  más de una cuenta). La nota interna agrega `— debitó de "X"` cuando la cuenta real no se llama como el perfil.
- Endpoints: `GET/POST /api/admin/payout-sources` (ver: quien paga retiros; guardar: admin general) y
  `POST /api/admin/hgcash/accounts/:key/pay-account` (admin general).

**Diferencias con el gemelo (más estrictas, a propósito)**
- Si la cuenta elegida para un pago (a mano / fija / la de más saldo) desaparece o queda sin token entre que se eligió y que se
  paga, el pago se corta con un 400 ("ya no está disponible") en vez de caer a la cuenta en uso: nunca salta sola a otra cuenta.
  Vale para hgcash y para Finpro.
- `resolveHgcashAccountId` para un perfil que NO es el que está en uso ya no cae en "el accountId del último movimiento" si la
  API de hgcash no responde (ese id puede ser de OTRA cuenta): devuelve vacío y el pago no sale. Para la cuenta en uso queda igual.

**Otros lugares que mandan plata al banco (revisados):** el ÚNICO que paga un retiro por API es `/api/admin/payouts/:id/pay`
(hgcash y Finpro). `pay-other-bank` solo marca pagado (no llama al banco). No hay pago masivo ni reintento automático que
reenvíe: `_pollPayingPayouts` / `_finproSyncPayout` / webhooks solo CONSULTAN, con la cuenta guardada en el pago. Las bajadas
(`BankSweep`) siguen saliendo de la cuenta en uso: no se tocaron (sí usan `resolveHgcashAccountId`, o sea que ahora también
identifican la cuenta por titular antes que por el id guardado).

**Comportamiento que NO cambia:** con el modo por defecto (`active`) todo sale como antes, salvo que la cuenta de hgcash se
identifica por titular antes que por el id guardado. La rotación automática (#251 / #256, `_rotManualOk`) no se tocó: sigue
cambiando la cuenta EN USO; con `fixed` / `richest` eso ya no cambia de dónde salen los retiros (está avisado en el panel).
"La de más saldo": si ninguna cuenta alcanza, el pago se frena ANTES de descontar fichas; si no se puede
leer ningún saldo, usa la cuenta en uso (no frena los pagos).

**Validación:** `node --check` (server.js, admin.js, admin-sw.js, el test), `node scripts/check-tdz.js` OK, y los 14
`scripts/test-*.js` en verde antes y después (nuevo: `test-payout-source.js`, 33 casos: los 29 del gemelo + 4 del cableado
propio de arriba).
**NO probado:** contra hgcash ni Finpro reales desde ESTE repo, ni el panel en un navegador (no hay node_modules: no se puede
levantar el server). No se conoce la forma exacta de `GET /accounts` cuando el token ve varias cuentas (se asume que trae
`name`): lo primero a mirar tras el deploy es el bloque nuevo del panel, que muestra qué cuenta real debita cada perfil.

**#262c — correcciones de la AUDITORÍA independiente del #262 (2026-11-25, réplica #223c de AUTOREEMBOLSOSjygactivo, admin-sw v78):**
dos auditorías independientes revisaron el cambio en el gemelo; acá se trajo lo que corrigieron.
- *Titulares* (`_hgPickApiAccount`): igualdad exacta primero ("S.A." = "SA", forma compacta `_hgNameKey`; titular, accountName y
  etiqueta); "contiene" solo por PALABRAS ENTERAS (`_hgNameWords` / `_hgNameContains`) y nunca por la etiqueta del perfil. Antes
  un titular matcheaba por un pedazo de palabra, y un titular exacto perdía si otra cuenta lo contenía. `_hgDebitNote` usa el
  mismo criterio.
- *Alta / edición de perfil:* `_hgValidateCreds` conserva CBU / CVU / número de cuenta / titular / alias de cada cuenta que ve el
  token, así un token que ve varias se identifica por CBU al cargarlo (`_hgIdForNewToken(perfil, v)`). La ruta vieja
  `/api/admin/hgcash/credentials` tampoco toma ya "la primera": limpia `payAccountId` y deja `Config['hgcash'].accountId` vacío
  si el token ve varias.
- *Pago doble (lo más importante):*
  1. `resolveHgcashAccountId({ acct })`: un pago con perfil fijado ya NO usa "la cuenta del último movimiento" como respaldo si
     hgcash no responde, **esté o no en uso ese perfil** (el #262 solo lo cortaba para un perfil que no era el que está en uso;
     ahora es igual al gemelo). Ese id podía ser de otra cuenta y el `externalID` no deduplica entre cuentas → sin cuenta
     cierta, el pago no sale. Las bajadas (sin `acct`) y un pago con el token de AWS sin perfiles quedan como estaban.
  2. El envío anota la cuenta REAL del banco (`PendingPayout.lastSendAccountId`, campo nuevo; también en `sendLog[].accountId`)
     y `_payoutResendGuard(…, realAccountId)` solo considera "misma ruta" si también coincide esa cuenta → mismo perfil con otra
     cuenta real = espera de 2 minutos + confirmación. El reintento interno por 403 actualiza el campo. Finpro no pasa cuenta
     real (una credencial = una cuenta): queda en null, como antes.
  3. En modo "la de más saldo", un REINTENTO de un retiro cuyo envío anterior no quedó RECHAZADO con claridad vuelve por la MISMA
     cuenta (`_payoutPickSource(body, monto, prev)` → `why:'retry-same'`), si esa cuenta sigue pudiendo pagar. Cambiar de cuenta
     en un reintento solo lo hace una persona con "🏦 Elegir cuenta" (y ahí el candado pide esperar y confirmar).
  4. Un perfil de hgcash sin secreto de webhook propio no entra en la elección automática cuando OTRO perfil sí tiene secreto
     (`_paySlotNoWebhook`: en ese caso sus salidas no avisan y el candado queda ciego). Si ningún perfil tiene secreto (avisos por
     el de AWS) participan todos. El panel lo marca.
- *Otros:* alcanza con que la cuenta ELEGIDA tenga token (antes `/pay` exigía `hgcashPay.isEnabled()`, o sea el de la cuenta en
  uso); la respuesta del pago trae `paidFrom` (hgcash y Finpro) y el aviso muestra "SALIÓ POR …" (escapado); el selector de cuenta
  a fijar muestra moneda y estado.
- **Lo que este repo ya tenía y se dejó:** el 400 si la cuenta elegida ya no existe al pagar (hgcash y Finpro) y sus tests.
  La rotación (`_rotManualOk`, #256) no se tocó.
- **Queda SIN hacer:** no hay alarma de "posible pago doble" entre dos cuentas del MISMO banco (solo entre bancos y por salidas sin
  vínculo); un retiro fallado ANTES de este deploy no tiene `lastSendAccountId` (el candado se comporta como antes para ese
  retiro: mirarlo en el banco antes de reintentar); los perfiles con id guardado de antes que no matcheen por CBU / titular
  siguen con ese id → revisarlos UNA vez en el panel ("¿De qué CUENTA salen los retiros?" muestra de qué cuenta real debita cada
  uno). El "retry-same" no aplica si el modo es `active` o `fixed` (ahí la cuenta la define la config, y el candado frena el cambio).
- **Validación:** `node --check` de los 6 archivos tocados, `check-tdz` OK, los 14 `scripts/test-*.js` en verde antes y después
  (`test-payout-source.js` 50 casos — incluye "ninguna función declarada dos veces en server.js" —, `test-payout-guard.js` 14);
  chequeo de funciones duplicadas en server.js y admin.js vacío antes y después.
- **NO probado:** contra hgcash ni Finpro reales, ni el panel en un navegador. Sigue sin conocerse la forma exacta de `GET /accounts`
  con varias cuentas (se asume `name` / `holderName` / `alias` y `cbu` / `cvu` / `accountNumber`): si no trae CBU ni un nombre que
  coincida, el perfil queda sin cuenta y hay que fijarla a mano en el panel.

> **Réplica #236–#239 de CARGASGIROXactivo** (regalos que 1girox anotaba como "Carga"). Acá llevan los números #258–#261.
> ⚠️ **Este repo corre en `PLATFORM_MODE=manual` (GANAMOS, sin API): hoy NADA de esto se ejecuta en producción.** Todo vive en
> `giroxService` y detrás de `girox.PLATFORM_MODE === 'girox'`; en manual / mijoker las descripciones, las Transactions y el panel
> quedan exactamente como estaban. Queda listo para el día que una sala de este código use 1girox.

### 261. 🏷️ Descripción detallada hacia 1girox de TODO bono / regalo / reembolso — réplica #239 de CARGASGIROXactivo
Cada acreditación manda a 1girox un texto que empieza con el TIPO en mayúsculas y sigue con el detalle. Solo cambia el texto que
viaja a 1girox: montos, references, rollover y la descripción de la Transaction local NO cambian.
- `REEMBOLSO diario del <fecha>` / `semanal del <desde> al <hasta>` / `mensual …` · `REEMBOLSO EN VIVO — N% de la pérdida acumulada`
  · `REEMBOLSO semanal por planilla — …` (el de #215, si alguna vez corre con 1girox).
- `REGALO — Rakeback semanal VIP del … al …: N% de $X apostados` · `REGALO — Fueguito (racha diaria): <premio>` ·
  `REGALO — Premio de la ruleta diaria: <premio>` · `REGALO — Fichas de regalo del lote de notificaciones "<nombre>"`.
- `BONO manual — bonificación otorgada por el agente <usuario> desde el panel` · `BONO — Bono sorpresa por el código de bienvenida` ·
  `BONO — Premio por alcanzar el nivel VIP <nivel>`.
- `COMISIÓN de referidos — …` (variable aparte `platformDescription`: la Transaction y el payout siguen con el texto de antes) ·
  `DEVOLUCIÓN de retiro rechazado — parte del retiro que era bono` (antes iba sin texto).
- **Diferencia con el origen:** acá hay tres plataformas. El helper `_platDesc(detallado, deSiempre)` de server.js (y el chequeo
  `girox.PLATFORM_MODE === 'girox'` en `vipLevelService` / `referralPayoutService` / bloque del reembolso por planilla) manda el texto
  nuevo SOLO a 1girox; en manual / mijoker viaja el de siempre, porque ahí la descripción la lee el agente en "⏳ Pendientes GANAMOS"
  / "🔁 Operaciones plataforma". No existe acá `BONO de la carga —` (no hay bono wager, #226–#228 del origen).
- Regla: todo flujo nuevo que acredite manda `description` con ese formato vía `_platDesc`.

### 260. 🏷️ Regalo que igual sale por depósito: la descripción en 1girox avisa que es un BONO — réplica #238
- `giroxService._giftAsDepositDesc`: todo regalo que cae a `/deposit` (los dos caminos: con rollover y depósito libre) viaja con
  `BONO (contar como BONO, NO como carga): <qué regalo es> — sale como depósito por una limitación de la API de 1girox`.
- Los reembolsos diario / semanal / mensual ahora mandan descripción (antes llegaban a 1girox sin texto).
- Casos que caen ahí con "Unificar" activo: regalo fuera de `fixed_min/fixed_max` (ej. $1), bono cumplido sin reclamar, total sobre el
  máximo de bono, rechazo de la plataforma, no poder leer al jugador.

### 259. 🔗 Regalo a un jugador con bono activo → se UNIFICA con el bono anterior — réplica #237
- **Causa (confirmada con logs de producción del origen, no de acá):** con el rollover GLOBAL encendido, un regalo a un jugador que ya
  tenía un bono activo caía a depósito con rollover (= "Carga" en 1girox) para no pisarle el bono; era la gran mayoría de los regalos
  anotados como Carga.
- **Cómo se unifica** ("bono sobre bono": otorgar un bono a quien ya tiene uno debita lo que le queda del viejo — "Cancelación de
  bono" — y rige la config del nuevo): `creditGift` otorga UN bono por **resto del viejo (`bonus_locked`) + regalo** con el rollover
  vigente y la MISMA reference. El jugador gana solo el regalo; todo queda bajo rollover, barra desde 0. El resultado trae
  `mergedOld`, `mergedTotal`, `giftAmount`; **la contabilidad local registra SIEMPRE el monto pedido**, nunca `mergedTotal`.
- **Modo** en `Config['bonusRolloverGlobal'].fallback`: `'merge'` (DEFAULT) | `'deposit'` | `'bonus0'`. Radios en la card
  "🎯 Rollover GLOBAL de bonos". El POST conserva el modo anterior si el body no lo trae.
- **No se unifica (va por depósito con rollover, marcado):** bono cumplido sin reclamar (`claimable_total > 0`), total sobre el máximo
  de bono, monto fuera de rango, rechazo de la plataforma. Resto de bono ≤ $50: bono normal como siempre.
- **Control de plata:** con el saldo de la respuesta de `/bonus`, si subió bastante más que el regalo (1girox no debitó el viejo) →
  `setGiftMergeAnomalyHook`: la unificación SE APAGA sola (vuelve a `'deposit'`), log `[gift-merge]` y Telegram.
- **Para el cierre:** la Transaction local guarda el regalo + `metadata.mergedBonus`; tarjeta "Bonos anteriores unificados".
- El mensaje del fueguito al cliente usa el rollover realmente aplicado y, si se unificó, el objetivo sobre `mergedTotal`
  (también `rolloverMultiplier` / `rolloverTarget` de la respuesta; en el origen esos dos campos siguen con el valor del flujo).

### 258. 🎁 Regalos que 1girox anotaba como CARGA → modo elegible + marcas para el cierre — réplica #236
- `giroxService`: `setGiftFallbackResolver` / `_giftFallbackMode()`; opción `'bonus0'` = el regalo que no puede salir como bono con
  rollover va como BONO SIN rollover (figura como Bono, queda retirable). server.js inyecta el resolver y el hook (con guarda
  `typeof … === 'function'`); los adaptadores manual y mijoker solo suman los dos setters como NO-OP, porque sus tests exigen que
  tengan las mismas exports que `giroxService` (no cambia nada de lo que hacen).
- `_giftMeta(result)` (devuelve `{}` fuera de 1girox): reembolsos diario / semanal / mensual y rakeback guardan
  `metadata.creditedAs:'deposit'` + `giftFallback` (motivo) cuando salen por depósito, o `mergedBonus` cuando se unifican. Fueguito,
  reembolso en vivo y ruleta ya guardaban `creditedAs`; ahora suman `mergedBonus`. **Extra respecto del origen:** el bono de nivel VIP
  (`vipLevelService`) también guarda esa marca (en el origen no se cuenta en las tarjetas).
- Transacciones: tarjetas **"Regalos que 1girox muestra como Carga"** (`summary.giftsAsDeposit`) y **"Bonos anteriores unificados"**
  (`summary.mergedBonus`); el backend solo las calcula con `PLATFORM_MODE=girox` (en manual `creditedAs` no significa eso).
- El reembolso en vivo devuelve el rollover REALMENTE aplicado (`rolloverApplied`).
- **No arregla hacia atrás.** Lo ya anotado como Carga en 1girox queda así; los regalos viejos no tienen la marca.

**Validado (#258–#261):** `node --check` de todo lo tocado, `check-tdz`, test nuevo `scripts/test-gift-fallback.js` (25: 13 con la API
de 1girox simulada + 12 estáticos del cableado) y toda la suite `scripts/test-*.js`. admin-sw v76 (la PWA del cliente no cambió).
**NO probado:** nada contra 1girox real (este repo ni siquiera corre en ese modo). Sin verificar en vivo: (a) que lo que 1girox debita
al unificar sea exactamente `bonus_locked`; (b) que la cancelación le devuelva esa plata al saldo del AGENTE (si no, cada unificación
le cuesta al cajero el resto del bono viejo); (c) cómo queda escrito en el panel de 1girox y cuántos caracteres de la descripción
muestra; (d) que un reintento con la misma reference y OTRO monto (el bono viejo cambió entre intentos) responda `duplicate:true` y no
un error. Hay una ventana de milisegundos entre leer el bono y otorgar el nuevo: si el jugador apuesta justo ahí, la diferencia queda
a favor o en contra de él. En un reintento ya acreditado, `metadata.mergedBonus` puede quedar con un valor inexacto (informativo).
**Antes de encender 1girox en una sala con este código: mirar el primer caso real** (log `[girox] unificación de X: saldo A → B`).
Tampoco se levantó el server ni se probó el panel en un navegador (no hay node_modules).

## Sesión 2026-11-22

> **Las tres entradas de hoy (#253, #254, #255) son RÉPLICA de AUTOREEMBOLSOSjygactivo #219, #220 y #221** (commits `b9a92ed`, `5e75dab`,
> `2798db2`, `541fe6c` de aquel repo). El análisis del incidente del 20/11 (3 retiros pagados dos veces, $2,4M) se hizo ALLÁ, con los logs de
> AWS de aquella página: el segundo pago de los 3 retiros se hizo por FUERA de la app, directo en hgcash (salientes sin `externalID`). Acá no
> hubo incidente propio: se replica el código porque este repo tiene los mismos dos bancos, las mismas cuentas múltiples y la misma rotación
> (#249–#252). En el código, los comentarios de este porteo dicen `#253` / `#254` / `#255` (allá `#219` / `#220` / `#221`).

### 257. 👀 Webhooks salientes: evento nuevo "visita" (el jugador abrió la página / la app) — réplica #235 de CARGASGIROXactivo
Pedido de un publicista (23/11): recibir las visitas (PageView) de cada persona, identificada igual que en los demás eventos, para tener
la actividad de último ingreso.
- **Qué manda:** evento `visita`, OPCIONAL por destino (casilla "Visitas a la página" en 🔗 Webhooks salientes; apagado por defecto, los
  destinos que ya existen no reciben nada nuevo). Mismo body y mismas cabeceras/firma que el resto: `user.id` identifica al jugador (el
  username sigue sin viajar), `occurred_at` = momento del ingreso, `visit.installed` (app instalada o navegador), `amount` /
  `transaction_id` en null. Respeta el alcance por publicista del destino y los datos extra tildados.
- **Cuándo:** cuando un jugador CON SESIÓN INICIADA abre la página o la app: `_notifyVisit(req.user)` en `/api/auth/verify` y en
  `/api/activity/ping` (primera línea, así sale aunque Datos IA esté apagado). **A lo sumo una cada 30 minutos por jugador**
  (`outboundWebhook.VISIT_GAP_MS`): reclamo atómico sobre `User.lastVisitWebhookAt` (campo nuevo), sirve con varias instancias.
  Si ningún destino lo pidió, no se toca la base (`outboundWebhook.wants('visita')`). Solo rol `user`.
- **Lo que NO cubre:** visitantes anónimos (sin sesión no hay a quién identificar).
- **Archivos:** `outboundWebhookService.js`, `server.js`, `User.js`, panel (index.html / admin.js, admin-sw v75), test nuevo
  `scripts/test-webhook-visit.js` (7). **Validado:** `node --check` y tests en frío. **NO probado** con un receptor real.

### 256. 🔁 La rotación automática ahora funciona también en una sala que carga A MANO (sin cargas automáticas)
Reporte de un encargado (22/11): en GANAMOS "ninguna rota, porque no hay automático", aunque el panel sí muestra cuánto entró por cada cuenta.
- **Causa (confirmada en el código):** `_rotSlotBlocked` descartaba como destino toda cuenta de un banco con las cargas automáticas apagadas
  ("hgcash no recibe cargas automáticas"). En GANAMOS las cargas son a mano → TODAS las cuentas quedaban descartadas y el motor nunca tenía
  a dónde rotar.
- **De dónde sale "lo ingresado":** de `BankMovement` (lo que el BANCO avisa que entró a cada cuenta), no de las cargas. El webhook guarda
  el movimiento SIEMPRE, con las cargas automáticas prendidas o apagadas (lo único que se saltea con `enabled:false` es el matcheo/carga
  sola, `hgcashMatchFromMovement`). Por eso la tabla ya mostraba montos. No conviene medirlo por `Transaction`: una carga manual no dice a
  qué cuenta del banco entró la plata (salvo que el agente la vincule) y no cuenta lo transferido que todavía no se cargó.
- **Qué se hizo:** `_rotManualOk(cur, hgCfg, fpCfg)`: si la cuenta EN USO hoy tampoco carga sola, esa condición ya no frena (rotar no empeora
  nada). Se mantiene todo lo demás: cuenta pausada, sin token/CBU, fuera de la rotación, en su tope o caída no se elige; y desde un banco
  que SÍ carga solo no se rota hacia uno que no. Lo usan `_bankRotate` y la tabla del panel (deja de decir "no rota acá").
- **Validado:** `node --check`, `check-tdz`, `test-bank-rotation` (22, uno nuevo). **NO probado** en producción.
- **Para que rote hace falta además:** rotación ENCENDIDA, "topes" tildado y un tope de día o mes cargado en la cuenta en uso (sin tope
  solo rota por caída), que el cliente vea una cuenta de banco del panel (no un CBU cargado a mano) y que el webhook de cada cuenta
  llegue a esta app (si no, "ingresado" queda en 0). El control corre cada 2 minutos.
- **Solo en este repo** (decisión del owner 22/11): los gemelos tienen el mismo límite pero ahí las cargas son automáticas.

### 255. 🛑 Retiro "VERIFICANDO" cuando el banco no responde + el cartel del chat muestra EN PROCESO / FALLADO (réplica #221 de AUTOREEMBOLSOSjygactivo) — admin-sw v74
Pedido del owner (en el gemelo): "a veces un pago da error y en realidad sí salió; ¿cómo evitar que viendo ese error lo paguen de nuevo?".
- **Hallazgo:** el cartel del retiro en el chat solo pedía `pending_review`. Apenas un pago fallaba (o quedaba en proceso) el cartel
  DESAPARECÍA: el operador se quedaba con un toast de error y sin botón → el único camino era pagarlo a mano en el banco, sin poder ni
  marcarlo. Y "rechazado" y "no se sabe si salió" se veían igual ("No se pudo iniciar el pago").
- **Qué se hizo (hgcash; Finpro ya consultaba su lote y queda `paying`):**
  - Envío sin respuesta clara (red / 5xx / 408 / 429) → `failed` + `hgSendUnknown` + **`verifyUntil` = ahora + 3 min** (`PAYOUT_VERIFY_MS`),
    y se anota `paidVia:'hgcash'` + `hgAccountKey`. Respuesta 409 `{verifying, wait}` con cartel fijo. Un 4xx claro sigue siendo 400, ahora
    con el texto "El banco RECHAZÓ el pago (no salió)".
  - Mientras dura la ventana (`_payoutVerifyBlock`): `/pay` (los dos bancos), `/pay-other-bank`, `/cancel` y `/dismiss` devuelven 409.
  - Si el banco avisa: webhook de estado con nuestro id (PENDING/PROCESSING → `paying`; DONE → pagado + aviso + comprobante) o la SALIDA
    con nuestro `externalID` en el webhook de movimientos (→ DONE). Nota interna "✅ el pago que había dado ERROR SÍ SALIÓ". Un ERROR claro
    libera la ventana ("confirmó que NO salió"). A los 3 min sin aviso: nota "⏱️ el banco no informó ninguna salida, ya se puede reintentar".
  - Panel: el cartel pide `status=chat` (pendiente + en proceso/fallado con envío en las últimas 24 h) y tiene 4 caras: RETIRO PENDIENTE,
    🛑 VERIFICANDO (sin botones, cuenta regresiva), ⏳ PAGO EN PROCESO (sin botones de pago, "🔄 Consultar estado"), PAGO FALLADO (rojo, dice
    si fue rechazo claro o sin respuesta; botones de siempre). Se refresca solo (evento `payout_update` + cada 15 s). Los errores de pago
    ahora son `alert` (un toast se perdía).
- **Límite honesto:** hgcash no tiene (que sepamos) consulta por nuestro id sin el id del pedido: en la ventana solo se ESPERA su aviso. Pasados
  los 3 min "no informó ninguna salida" no es prueba de que no salió; por eso reintentar por otra cuenta/banco sigue pidiendo confirmación (#253).

### 254. 🧾 Comprobante de los pagos por Finpro + 🛑 alerta de pagos salientes hechos por FUERA de la app (réplica #220 de AUTOREEMBOLSOSjygactivo)
Sigue al #253. En el gemelo, los logs de AWS y los chats mostraron que los 3 pagos dobles del 20/11 NO salieron dos veces por la app: el
segundo fue una transferencia cargada directo en hgcash. Hipótesis del motivo (sin confirmar): cuando paga Finpro el cliente recibía solo
texto, sin comprobante, y con hgcash el comprobante tardó 100–130 s → el operador no ve comprobante y paga a mano.
- **Comprobante Finpro** (`maybeSendFinproReceipt`, server.js): al confirmarse un pago por Finpro (rama DONE de `handlePayoutStatusWebhook`)
  el cliente recibe un comprobante en TEXTO: monto, fecha, titular de la cuenta que pagó, destino, CBU y **código COELSA**. Finpro no da PDF.
  Editable en COMANDOS: `/sys_payout_receipt_finpro` (comando nuevo, se siembra solo; vacío = no se envía). Idempotente por `receiptSentAt`
  (mismo campo que hgcash).
- **Alerta de saliente externo** (`_alertUnknownOutbound`): cuando el banco (hgcash o Finpro) informa una salida `outKind:'unknown'` (no es
  de un retiro ni de una bajada) → Telegram SIEMPRE; si coincide en monto + CBU con un retiro de las últimas 48 h, además nota interna roja
  en el chat: "🛑 POSIBLE PAGO DOBLE" (el retiro está pagado / pagándose por la app) o "⚠️ RETIRO PAGADO POR FUERA DE LA APP" (pendiente o
  fallado: no pagarlo de nuevo). Espera 20 s (y reintenta a 60 s / 120 s) antes de decidir, porque el vínculo con un pago nuestro puede
  llegar después (`hgTxId`, coelsa). Una alerta por movimiento (`raw._extAlertAt`). Log: `[bank-out-externo]`.
- **Candado** (`_payoutResendGuard`, paso 1b): si desde que se pidió el retiro ya salió por fuera de la app el mismo monto al mismo CBU, el
  botón de pagar pide confirmación ANTES del primer envío.
- **Límite:** la app avisa, no impide. Impedir un pago hecho en el panel del banco depende de quién tiene acceso para transferir ahí.
- **Ojo en ESTE repo:** si las cuentas de hgcash/Finpro se operan a mano seguido (transferencias cargadas en el panel del banco), cada una
  va a mandar un Telegram "saliente por fuera de la app". Es lo buscado; si molesta, avisar al owner antes de tocarlo.

### 253. 🛑 Candado anti PAGO DOBLE entre cuentas/bancos + la IA lee el código COELSA + Finpro ya no deja comprobantes sin cargar + sacar una cuenta de la rotación (réplica #219 de AUTOREEMBOLSOSjygactivo)
Cuatro temas (reportes de los encargados del gemelo, 20 al 22/11).

**1) Pago doble.** En el gemelo, tres retiros se pagaron DOS veces el 20/11. Causa vista en los logs de AWS de aquel repo: cada retiro pasó
UNA sola vez por `POST /api/admin/payouts/:id/pay`; el segundo pago llegó como saliente de hgcash sin `externalID` (creado por fuera de la
app). O sea: el candado tapa un agujero real del código (reintento por otra cuenta/banco) pero no habría frenado esos tres; para eso está la
alerta del #254.
- **`_payoutResendGuard`** (server.js, antes de `_payPayoutViaFinpro`), llamado por los DOS caminos antes de reclamar el retiro:
  1. Si ya hay una **salida del banco con el id de ese retiro** (`BankMovement` Outbound) → no se paga otra vez, ni confirmando.
  2. Si después del envío anterior **salió el mismo monto al mismo CBU/CVU** sin estar ligado a otro retiro → pide confirmación.
  3. Reintento por **otra cuenta u otro banco**: espera **2 minutos** desde el envío anterior (`PAYOUT_RESEND_COOLDOWN_MS`) y, si aquel no
     fue un rechazo claro, pide confirmación. Por la MISMA cuenta no espera.
  Cada envío se anota ANTES de mandarlo (`PendingPayout.lastSendAt/Bank/Account/Result` + `sendLog`, últimos 20). Un ERROR informado por el
  banco deja `lastSendResult:'rejected'`.
- **hgcash:** la cuenta que paga queda FIJA para todo el pedido (perfil + token + `accountId`): `createCashOut({ token })`, `lookupAlias(…, token)`,
  `resolveHgcashAccountId({ acct })`. Si un token ve varias cuentas, se usa la del CBU (o id) de ESE perfil, no "la primera de la lista".
- **Operador:** nota interna "💸 Retiro ENVIADO por <banco · cuenta>" al mandarlo; el cartel de confirmación dice **SALE POR: <banco · cuenta>**;
  la nota de fallo aclara si el pago PUDO haber salido.
- **Costo operativo:** si un pago falla y se quiere reintentar por otra cuenta/banco, hay que esperar hasta 2 minutos.
- Test nuevo: `node scripts/test-payout-guard.js` (12 con los casos de #254 y #255).

**2) Finpro "no detecta el COELSA" y "carga muy pocos".**
- La IA solo extraía `numero_operacion`. Ahora devuelve además `codigo_coelsa` (`Comprobante.coelsaCode`, validado con `normCoelsa`: 22
  alfanuméricos con letras y números). Lo usan `_finproVerifyInputFor` (consulta por código = respuesta exacta) y
  `_comprobanteMatchesMovement` (regla 1b). Si por código no aparece (mal leído), se prueba también por monto.
- **El bug de fondo:** una búsqueda por monto ambigua dejaba el comprobante en `needs_review`, y el aviso del banco que llegaba segundos
  después ya no lo podía matchear → no cargaba sola. Ahora una búsqueda por MONTO inconclusa no saca al comprobante del matcheo.
- **Adaptado a mano en este repo:** `src/services/comprobanteAiService.js` acá es la versión VIEJA (prompt libre que pide el JSON, sin salida
  estructurada ni `system`/`USER_TEXT`, modelo por env). El parche del gemelo no aplicaba: se agregó `codigo_coelsa` al prompt y a la lista de
  claves del JSON, `_normCoelsa` + export `normCoelsa`, y `coelsaCode` en el resultado. No se portó el resto del servicio del gemelo.

**3) Texto del aviso interno del comprobante.** "✅ Comprobante verificado — no es duplicado" ahora dice "Comprobante NO repetido… que la
plata ENTRÓ lo confirma el aviso CARGA AUTOMÁTICA o el banco", y si no tiene ni N° ni COELSA lo avisa.

**4) Sacar una cuenta de la rotación automática.** Tilde "entra en la rotación" por cuenta (`bankRotation.limits[id].skip`): destildada no
se elige nunca como destino y, si está en uso a mano, el motor no la cambia. Sigue recibiendo cargas. Test: `test-bank-rotation.js` (21).

**Cómo se portó (las tres entradas):** el parche del gemelo entró casi entero con `patch` (el código de bancos de los dos repos es el mismo
desde #251); a mano: `comprobanteAiService.js` (arriba), 3 bloques de `server.js` y 1 de `admin.js` que solo diferían en el número de un
comentario, y el `socket.on('payout_update')` del panel (el `patch` lo había puesto en otra función; quedó en `initSocket`). Después se
comparó función por función contra el gemelo (`_payoutResendGuard`, `_alertUnknownOutbound`, `maybeSendFinproReceipt`, `_payoutVerify*`,
`_payPayoutViaFinpro`, `handlePayoutStatusWebhook`, `resolveHgcashAccountId`, `/pay-other-bank`, `/dismiss`, `_comprobanteMatchesMovement`,
`_finproVerify*`, `payPayout`, rotación): idénticas salvo los números de comentario. Las rutas `/pay` y `/cancel` conservan lo propio de
este repo (devolución por `girox.*`, sin `plat.*` ni mudanza).
- **Distinto al gemelo (a propósito):** allá el botón "💸 Pagar" quedó con `title=""Sale por …` (comilla doble de más → se pierde el tooltip);
  acá NO se copió ese typo. No existe acá `scripts/test-platform-migration.js` (no hay `plat.*`).
- **Archivos:** `server.js`, `public/adminprivado2026/admin.js`, `public/admin-sw.js` (v74), `src/models/PendingPayout.js` (`lastSend*`,
  `sendLog`, `verifyUntil`), `src/models/Comprobante.js` (`coelsaCode`), `src/services/comprobanteAiService.js`,
  `scripts/test-payout-guard.js` (nuevo), `scripts/test-bank-rotation.js`.
- **Validado (en frío):** `node --check` de todo lo tocado · `check-tdz` · `test-payout-guard` (12) · `test-bank-rotation` (21) ·
  `test-finpro-accounts` (43/43) · `test-finpro-webhook` (17) · `test-admin-panel-login` · adaptadores ganamos/mijoker · weekly-refund ×2 ·
  rollover-multicuenta · cashback-formula. (`test-weekly-refund-flow` falló UNA vez de ocho corridas en el caso "fecha en el pasado", al
  correrlo en paralelo con los demás; es de tiempos y no toca nada de esto.)
- **⚠️ NO probado:** contra hgcash/Finpro reales, la IA real, Telegram ni en navegador (no hay node_modules). Mirar el cartel del retiro en
  el primer pago real tras el deploy; confirmar que el comprobante Finpro llega y que la alerta de saliente externo no salta con pagos propios.

## Sesión 2026-11-20

### 252. 🏦 Cambiar la cuenta en uso desde cualquier pantalla (todos los roles menos comunidad) + registro de quién la cambió — admin-sw v73
- **Pedido del owner (2026-11-20):** que TODOS los roles del panel puedan cambiar la cuenta en uso, salvo `comunidad`, y que quede
  registro de quién, con qué rol y a qué hora se hizo cada cambio manual.
- **Botón fijo "🏦 <cuenta>"** (abajo a la izquierda, `bankQuickChip` en `admin.js`, se dibuja solo): abre un cuadro con el selector de
  todas las cuentas de los dos bancos + "USAR ESTA" + el registro. No depende de ninguna sección, así que lo ven los encargados aunque no
  entren a 🏛️ Bancos — Configuración. Usa `GET/POST /api/admin/bank-in-use`, ahora con `_bankCanSwitch` (cualquier rol del panel menos
  `comunidad` / `publisher_admin`).
- **Registro:** `Config['bankSwitchLog']` (últimos 200: `at, by, role, bank, account, from, via`), escrito por `_bankSwitchLog` desde la
  barra y desde el "USAR ESTA" de las cards de hgcash y de Finpro. Se lee con `GET /api/admin/bank-in-use/log`. La rotación AUTOMÁTICA
  sigue en su propio "Últimos cambios".
- Validado solo con `node --check`, `check-tdz` y los tests de bancos; **no probado en navegador**.

### 251. 🟣 FINPRO como segundo banco con API (hasta 3 cuentas) + "🏦 Bancos automáticos" + 🔁 rotación automática de cuentas + barra única en 🏦 Banco + pagar un retiro por el otro banco (réplica #202 y #207–#216 de AUTOREEMBOLSOSjygactivo) — admin-sw v72
- **Owner:** replicar "tal cual quedó" todo lo de BANCOS de AUTOREEMBOLSOSjygactivo. Este repo ya tenía las 3 cuentas hgcash (#249) y la sección
  "🏛️ Bancos — Configuración" (#250); faltaba Finpro entero y todo lo posterior. En el código, los comentarios de este porteo dicen `#251`
  (allá son #202, #207, #208, #209, #210, #212, #213, #214 y #216).
- **Tres llaves generales** en 🏛️ Bancos — Configuración → **🏦 Bancos automáticos**: (1) por dónde ENTRAN las cargas (hgcash / Finpro / los dos /
  ninguno → `hgcash.enabled` + `Config['finpro'].enabled`), (2) por dónde SALEN los retiros (`Config['bankProvider']`, default hgcash), (3) qué
  cuenta VE el cliente (`Config['bankShown']`: `hgcash` default = igual que antes · `finpro` · `manual`). Solo el banco elegido reescribe `Config['cbu']`.
- **Cuentas Finpro (hasta 3)** — `Config['finproAccounts']` (cifrado con la clave derivada de JWT_SECRET; panel > SSM `FINPRO_*`), mismo modelo que
  las de hgcash: una EN USO y las otras de respaldo; USAR ESTA / Pausar cargas / Editar / Borrar; modo "todas / solo la en uso". Antes de guardar
  se prueba token + saldo contra Finpro. Una cuenta (hgcash o Finpro) **no se guarda sin CBU/CVU de 22 dígitos + alias**.
- **Cargas:** mismo pipeline (`hgcashAutoCarga`: candados, `HgcashCharge`, multicuenta, bonos pendientes, bandeja, cierre). Entran por el webhook
  `POST /api/finpro/webhook` (HMAC; la cuenta se reconoce por el CVU destino) y por la verificación del comprobante (`_finproVerifyComprobante`,
  re-verifica cada 2 min hasta 90 min). El movimiento lleva `provider:'finpro'` + `accountKey`. Modo sombra/auto propio de Finpro.
  **En este repo (modo manual) el resultado es el mismo que con hgcash:** en sombra → nota "COMPROBANTE OK — VERIFICADO CON EL BANCO (Finpro)" +
  `/sys_comprobante_ok`; en auto → `PlatformTask` pendiente (flow `hgcash`, sin cambios) en "Pendientes GANAMOS". La plata va por el MISMO
  `girox.depositToUser(...)` de siempre (la fachada de `platformService`); no se tocó ni se agregó ninguna capa de plataforma.
- **Retiros:** `POST /api/admin/payouts/:id/pay` deriva a `_payPayoutViaFinpro` si el banco de retiros es Finpro, o si el body trae
  `provider:'finpro'|'hgcash'` (pagar ESE retiro por el otro banco). Mismo `_deductChipsAtConfirm` y mismo guard `debitConfirmed !== true`. El pago
  guarda `fpAccountKey` y se consulta SIEMPRE con esa cuenta (`_fpCtxFor`). Sin respuesta → queda "en proceso" y se consulta
  (`_finproSyncPayout`, poll hasta 24 h, callback `POST /api/finpro/callback`); nunca se reenvía a ciegas. Anti doble pago entre bancos:
  `PendingPayout.hgSendUnknown`, 409 `needsConfirm` / `confirmOtherBank`, alerta "POSIBLE PAGO DOBLE" (chat + Telegram).
  Botones del banner del chat: **💸 Pagar $X** / **🔁 Pagar nuevamente $X** · **🏦 Pagar con otro banco** (el otro banco con API, si está listo) ·
  **✅ Ya lo pagué por fuera** (el viejo "Pagar con otro banco" que solo marca pagado a mano).
- **🔁 Rotación automática** (card nueva, TODO apagado por defecto): `Config['bankRotation']`, motor `_bankRotationTick` cada 2 min por instancia.
  Rota la cuenta en uso del banco que ve el cliente por CAÍDA (N controles sin respuesta) o por TOPE de plata entrante día/mes (hora AR); destino
  elegible por cuenta ("Al rotar pasa a"), otro banco solo con `crossBank`, mover retiros con `movePayouts` (solo por caída), vueltas (`loop`,
  `Config['bankRotationLap']`: en la vuelta N el tope del día vale N×; el del mes no da vueltas). Candado `Config['bankRotationLock']` (5 min).
  Avisa por Telegram. "Entró hoy/mes" cuenta también los movimientos sin `accountKey` (por CVU / única cuenta del banco).
- **🏦 Banco:** barra única "👁️ El cliente transfiere a…" con las cuentas de los dos bancos + USAR ESTA (`GET/POST /api/admin/bank-in-use`,
  admin/depositor/withdrawer); barra "Cuenta Finpro en uso"; etiqueta de banco/cuenta en movimientos y bandeja; filtro `?provider=` en movimientos.
- **Nota interna nueva:** si la transferencia entró por una cuenta que NO es la que está en uso → "⚠️ OJO: transfirió a la cuenta X…"
  (`_bankOffAccountNote`; acá se agrega también a la nota de sombra y a la de "PENDIENTE de cargar en GANAMOS", no solo a la de carga acreditada).
- **Cambios de comportamiento sobre lo que YA estaba (hgcash):**
  - `_hgApplyActiveToConfigs` ya NO hereda banco/titular/CBU/alias de la cuenta anterior al reescribir `Config['cbu']`, y solo lo reescribe si
    `bankShown` es `hgcash` (default). `POST /api/admin/hgcash/accounts` exige CBU de 22 dígitos + alias (una cuenta vieja sin esos datos hay que
    completarla para poder editarla).
  - `handlePayoutStatusWebhook`: un ERROR/CANCELLED solo pasa a `failed` un pago que esté `paying`; un aviso de un banco no toca un pago que salió
    por el otro (o marcado "por fuera"). `/pay` por hgcash deja `paidVia:'hgcash'` antes de enviar y marca `hgSendUnknown` si no hubo rechazo claro.
  - El bloque de hgcash estaba DUPLICADO en el HTML desde #250 (copia oculta en COMANDOS con los mismos ids → `getElementById` agarraba la oculta).
    Se sacó la copia de COMANDOS (eran idénticas).
- **Distinto a la fuente (a propósito):** no existe acá `plat.*` / mudanza → no se portó; no existe la detección "CBU de otro proyecto"
  (`ownCbus` / `_comprobanteForeignCbu`) ni `_systemFactsForAi` → esos dos retoques del #202 no aplican (solo se sumó el helper `_cbuSameAccount`
  que usa Finpro); no se portaron `bankOldBanner` / `bankControlRow` (son de otra función de allá).
- **Archivos:** `src/services/finproService.js` (nuevo, copia), `server.js`, modelos `BankMovement` (`provider`, `processedEvents`),
  `PendingPayout` (`fp*`, `hgSendUnknown`), `Comprobante` (`finproVerify*`), panel (`index.html`, `admin.js`), `admin-sw.js` v72, tests nuevos.
- **Pruebas (en frío, sin red):** `node scripts/test-finpro-accounts.js` (43/43) · `node scripts/test-finpro-webhook.js` (17) ·
  `node scripts/test-bank-rotation.js` (19) — corren los bloques REALES de este `server.js` — + `node --check`, `check-tdz` y los 7 tests que ya había (verdes).
- **⚠️ NO verificado:** nada corrió contra Finpro ni hgcash reales desde este repo, ni se levantó el server (no hay node_modules). **Arrancar Finpro
  en modo SOMBRA** y con un retiro chico de prueba. La URL base por defecto (`https://mw-dev.finpro.com.ar`, bankId `creedence`) es la que el owner
  confirmó como PRODUCCIÓN en AUTOREEMBOLSOS.
- **Para dejarlo andando (owner):** 1) Bancos — Configuración → 🟣 Finpro → ➕ Agregar cuenta (API Key, Secret, n° de cuenta, CVU, alias, secreto de
  webhook). 2) Darle a Finpro las dos URLs que muestra el panel (`/api/finpro/webhook` y `/api/finpro/callback`; dependen de `PUBLIC_BASE_URL`).
  3) 🏦 Bancos automáticos → elegir cargas / retiros / cuenta que ve el cliente. 4) Sombra primero.

## Sesión 2026-11-04

### 250. Sección propia "🏛️ Bancos — Configuración" debajo de COMANDOS (réplica del #224 de CARGASGIROXactivo) — admin-sw v71
- **Owner:** "lo de separar bancos de comandos, la última modificación de CARGASGIROXactivo, implementala en todas". Es el mismo cambio del #224
  de CARGASGIROXactivo: solo panel, sin cambios de back ni de endpoints.
- `index.html`: ítem de menú `data-section="banksConfig"` (`.nav-item-banks-config`, solo admin general) debajo de Comandos y
  `<section id="banksConfigSection">` con TODO lo de bancos movido tal cual desde COMANDOS (mismos ids y funciones): datos de pago que ve
  el cliente (card CBU, ahora con nota de que USAR ESTA la completa sola), 🏦 Banco automático (hgcash) con sus credenciales, 🏦 Cuentas hgcash, 🔁 reenvío de avisos y 🏦 Movimientos del banco. COMANDOS queda con lo demás (título "Comandos y Configuración").
- `admin.js`: `switchSection('banksConfig')` → `loadBanksConfigSection()` (= `loadCBUConfigOnly()` + `loadHgcashConfig()`, que a su vez
  carga credenciales, cuentas, fan-out y movimientos); `loadCBUConfig()` (COMANDOS) ya no llama `loadHgcashConfig()`;
  `_hgcashPanelVisible` mira `banksConfigSection` (antes `commandsSection`) para el refresco en vivo de movimientos; al activar una cuenta
  se recarga la card CBU solo si la sección está abierta.
- Docs: ARCHITECTURE (panel: dónde vive lo de bancos), CLAUDE.md (gotcha de cuentas hgcash: dónde está).

### 249. Hasta 3 cuentas hgcash a la vez + cuenta ACTIVA rotable con un botón + qué cuentas cargan solas (réplica #223/#223b de CARGASGIROXactivo) — admin-sw v70
- **Owner:** "replicá lo de hgcash nuevo de poner más de 1 hgcash disponible en los 8 repos; prolijo, sin romper nada". Antes había UNA sola
  cuenta hgcash cargada desde el panel (un token, un secreto, un titular/CBU) y rotar era pegar credenciales nuevas cada vez.
- **Modelo:** `Config['hgcashAccounts'] = { accounts: [{ key 'a1'|'a2'|'a3', label, tokenEnc/tokenLast4, secretEnc/secretLast4, accountId,
  accountName, cbu, alias, bank, titular, incomingEnabled, updatedBy/At }], activeKey, switchedBy, switchedAt, incomingMode 'all'|'active' }`
  (cifrado con la misma clave derivada de JWT_SECRET que las credenciales de antes). **Migración automática:** la primera lectura sin
  `hgcashAccounts` convierte `Config['hgcashCredentials']` + `hgcash.accountName/cbu/accountId` + `Config['cbu']` en la cuenta `a1` activa →
  no hay que reconfigurar nada tras el deploy.
- **Qué manda la cuenta ACTIVA:** `hgcashPay.setTokenOverride(activa.token)` (retiros, bajadas, saldo, alias-lookup); al activar,
  `_hgApplyActiveToConfigs` escribe `hgcash.accountName/cbu/accountId` (matcheo) y `Config['cbu']` (titular/banco/CBU/alias que ve el cliente).
  Si la cuenta no tiene titular/CBU/alias cargados, avisa y deja el CBU anterior.
- **Las cargas entran por TODAS (default):** `_hgcashWebhookSecretEntries()` devuelve `[{key, secret}]` de todas las cuentas (sin ninguna → SSM,
  regla de siempre); el webhook identifica por cuál secreto entró (`matchedKey`) y lo guarda en `BankMovement.accountKey` (campo nuevo);
  `ensureHgcashAccountIdSaved(accountId, key)` guarda el `accountId` en ESE perfil y solo cachea en `hgcash.accountId` si es la activa;
  `_comprobanteToOurBank` reconoce el CBU/titular de cualquiera. **Qué cuentas cargan solas:** `incomingMode` `'all'` | `'active'` (solo la en
  uso) y `accounts[].incomingEnabled` (pausa por cuenta) → `_hgAccountReceives(a)`; `_hgMovementAutoOff(m)` da el motivo: la transferencia a una
  cuenta que no recibe se registra igual pero queda `pending` en la bandeja de 🏦 Banco con `chargeError` explicativo (`hgcashMatchFromMovement` no la carga,
  `hgcashMatchFromComprobante` no la toma de candidata, `_comprobanteToOurBank` ignora su CBU/titular); asignarla a mano desde la bandeja sigue andando.
- **Pagos atados a su cuenta:** `PendingPayout.hgAccountKey` y `BankSweep.hgAccountKey` (campo nuevo) guarda qué perfil pagó; `hgcashService`
  acepta `token` opcional en TODAS las llamadas y las consultas de estado/recibo pasan `_hgTokenFor(hgAccountKey)` → un pago hecho desde A se
  sigue consultando con el token de A aunque se rote a B. El pago y la bajada llaman `_loadHgcashCredentials()` antes de resolver la cuenta (el
  cambio desde otra instancia aplica al instante; la recarga periódica bajó de 60 s a **15 s**). `resolveHgcashAccountId` usa el `accountId` del
  perfil activo como fallback y lo cachea ahí cuando lo resuelve por API.
- **Endpoints:** `GET /api/admin/hgcash/accounts` (admin/depositor/withdrawer; `canEdit` solo admin), `POST` (admin: upsert con `key?`, label,
  token?, webhookSecret?, titular, cbu 22 díg. o vacío, alias, bank; prueba el token contra `GET /accounts` y toma `accountId`; máximo 3; cuenta
  nueva exige token; sin secreto avisa), `DELETE /:key` (admin; la activa no se borra si hay otras), `POST /:key/activate` (admin/depositor/withdrawer
  = **el encargado rota**), `POST /accounts/incoming-mode {mode}` y `POST /:key/incoming {enabled}` (avisan si no queda ninguna cuenta recibiendo).
  Legacy `POST /api/admin/hgcash/credentials` escribe sobre la activa (o crea `a1`); `DELETE` borra TODAS y vuelve a SSM. Los movimientos del
  panel llevan `hgAccount {key,label,active}`.
- **Panel:** la card 🔐 de una sola cuenta pasó a **"🏦 Cuentas hgcash (hasta 3)"** (mismo lugar, Comandos → Banco automático): lista con ● ACTIVA,
  token/secreto …últimos 4, datos de pago, estado de cargas (⚡ recibe / ⏸️ pausada / ⚪ no carga sola por el modo), botones **🔁 USAR ESTA** /
  ⏸️ Pausar cargas / ▶️ Reanudar / ✏️ Editar / 🗑️, radio "⚡ Cargas automáticas: por todas / solo por la cuenta en uso", formulario Agregar/Editar y
  "Borrar todas y volver a AWS". En **🏦 Banco** hay una barra "Cuenta hgcash en uso: X [select] 🔁 USAR ESTA" + select del modo (visible con 2+ cuentas; la ve el encargado).
  Movimientos del banco y la bandeja muestran una etiqueta con la cuenta por la que entró (`_hgAccountTag`, verde = en uso).
- **Pendiente del owner tras el deploy:** cada cuenta hgcash nueva necesita el webhook dado de alta en hgcash apuntando a la MISMA URL
  (`/api/hgcash/webhook`) con su propio secreto; cargar titular/CBU/alias en cada cuenta para que el cliente vea los datos correctos al rotar.
- Validado con `node --check` (server.js, hgcashService, modelos, admin.js, admin-sw) + `check-tdz`. Docs: ARCHITECTURE (auto-carga hgcash),
  CLAUDE.md (gotcha de cuentas hgcash).

## Sesión 2026-10-30

### 248. 🔗 Webhook a PulWin: `user.source` = URL de ORIGEN fija del registro (las cargas llegaban con `cargasganamos.com/`)
- **Reclamo de PulWin (grupo "Publi - GanaCargaX - PulWin", 30/10):** reprocesaron 112 eventos desde `www.grupoganamos.com/ganamos`
  (107 registros + 5 primeras cargas por ARS 18.000), pero **5 primeras cargas por ARS 22.000 quedaron sin contabilizar** porque llegaron
  con origen `cargasganamos.com/`, distinto del registrado para esos jugadores. Piden que `user.source` conserve la URL original de
  captación (dominio, ruta y parámetros como `lpcode`) en registro, primera carga y cargas, con el mismo ID de jugador. Con y sin `www`
  son dominios distintos para ellos.
- **Causa:** `buildPayload` mandaba `source = User.landingUrl`, y ese campo es last-touch: el login de la PWA lo pisa con la URL donde
  entra el cliente (`campaign.js` la captura si hay fbclid / `p=` / código de campaña inyectado por la cookie de vanity) ⇒ después del
  alta por la landing, el primer login dejaba `https://cargasganamos.com/...` y todas las cargas salían con ese origen.
- **Fix:** campo nuevo **`User.originUrl`** (first-touch): lo guardan los 3 registros (PWA, `/api/landing/signup` con API y sin API) con
  el mismo valor que `landingUrl` del alta, y nada más lo escribe (el login sigue pisando `landingUrl` para Meta, sin cambios).
  `outboundWebhookService.buildPayload`: `user.source = originUrl || landingUrl`; en `attribution`, `landing_url` = origen y `last_url` =
  último toque (campo nuevo). Migración del boot: copia `landingUrl → originUrl` en las cuentas viejas, MENOS las altas por landing cuyo
  `landingUrl` ya es la app (su origen real se perdió: se listan en el log `⚠️ #248: N altas por landing con el origen pisado…`).
- **Las 5 cargas que reclama PulWin:** sus eventos ya salieron con el origen equivocado y esas cuentas probablemente tienen el origen
  pisado. No se reenvían solos. Lo correcto es que PulWin las reprocese a mano con el origen del registro de cada jugador (ellos lo tienen:
  es el mismo `user.id`). El `event_id` de un evento es estable (`primera_carga_<userId>_<txId>`), así que un reenvío no duplicaría.
- Validado: `node --check` (server.js, User.js, outboundWebhookService.js), `check-tdz`, adaptador manual, flujo del reembolso semanal.
  **Necesita deploy EB.**

## Sesión 2026-10-28

### 247. 🎰 La página del CASINO se cambia desde COMANDOS (`/sys_casino_url`)
- **Owner:** "la página de casino que estaba cargada dejó de funcionar, quiero poder cambiarla desde COMANDOS". Antes salía sólo de
  `GANAMOS_PLAY_URL` (EB) y cambiarla pedía tocar el entorno y redeployar.
- **Hecho:** comando nuevo **`/sys_casino_url`** (tipo info, arranca vacío = la de siempre). `ganamosPlatformService` y `mijokerService`
  exponen `setPlayUrlOverride(url)`; `getPlayUrl()` = override → env → default. server.js: `_cleanCasinoUrl` (sólo http/https con dominio;
  `ganamos.vip` → `https://ganamos.vip`; texto inválido ⇒ 400 al guardar) y `_refreshCasinoUrl()` (al arrancar, cada 60 s para las otras
  instancias de EB, y al guardar/vaciar el comando en esta instancia). Todo lo que ya usaba `girox.getPlayUrl()` toma la nueva: botón
  PÁGINA CASINO AQUÍ (vía `/api/public/config`, que la PWA pide sin caché al abrir), `/api/auth/verify`, el enter-casino y los textos con
  el sitio de juego. En girox no aplica (SSO; giroxService no tiene override).
- Validado: `node --check`, `check-tdz`, tests de los adaptadores manual y mijoker. Necesita deploy EB; después se carga en COMANDOS.

### 246. "Menú cerrado" oculta también el reembolso semanal + bienvenida de la landing sin "un agente está creando"
- **Owner:** "queda mal, en menú cerrado aparece reembolsos también". El reembolso semanal vive FUERA de `#homePanel` (#217), así que
  el modo cerrado de #244 no lo tocaba. Ahora `applyHomePanel` (app.js) pone `body.home-mode-closed` y el CSS de index.html oculta
  `#weeklyRefundBanner` en ese modo. "Menú cerrado" = PÁGINA CASINO AQUÍ + RETIRAR MI PREMIO. Completo y Reembolsos lo siguen mostrando. SW **v139**.
- En la misma captura, la bienvenida de un alta por landing decía "⏳ Un agente está creando tu usuario en GANAMOS" (seed viejo de
  `/sys_landing_cuenta_pendiente` que quedó en la base; el seed usa `$setOnInsert`). Migración del boot: si todavía tiene "agente está
  creando" / "estamos creando", pasa al texto neutro actual. Un texto editado por el owner sin esas palabras no se toca. Necesita deploy EB.

## Sesión 2026-10-27

### 245. 🎁 La landing de GANAMOS vuelve a mostrar el BONO DE BIENVENIDA (editable en COMANDOS)
- **Owner:** "no muestra ningún bonus la landing de GANAMOS pero sí la que teníamos vieja" (la de PICA ROJA: BONO DE BIENVENIDA / 100% /
  EN TU PRIMERA CARGA / +50% EXTRA instalando la app). En #242 se había sacado el bono de la landing.
- **Hecho:** card verde con el diseño de PICA ROJA arriba del formulario (etiqueta BONO DE BIENVENIDA, % grande, línea de abajo, extra chico)
  y la leyenda "Bono sujeto a términos…" al pie. Textos del comando **`/sys_landing_bonus`** (COMANDOS, tipo info, 3 líneas: grande / debajo /
  extra; seed `100%` / `EN TU PRIMERA CARGA` / vacío) vía `GET /api/landing/config` (público, CORS reflejado por `LANDING_OPEN_CORS_PATHS`,
  cache 2 min). Vacío = sin bono. Si el backend no responde, la landing usa el respaldo fijo (`BONUS_BIG/SUB/EXTRA`, mismos valores). Se quitó
  la card dorada "USUARIO GRATIS EN SEGUNDOS".
- ⚠️ Tiene que ser la oferta REAL que el agente cumple en la primera carga (Meta ve lo mismo que el visitante: cloaking = baneo).
- **Fix (misma noche): los banners, el logo y el avatar de soporte desaparecían.** Nacían en el HTML con `src=""` +
  `onerror` que los borraba; un src vacío dispara error al instante y, si el navegador lo procesaba antes del script, la imagen se
  eliminaba antes de recibir la URL real (de a ratos sí, de a ratos no; los juegos no fallaban porque se crean desde el script). Ahora el
  HTML no lleva src ni onerror y `setImg()` asigna la URL y recién ahí el manejador de error. No poner `src=""` en imágenes de la landing.
- **Banners lentos (misma noche):** las imágenes se pedían a `API_BASE` (la app en Elastic Beanstalk): otra conexión TLS a otro dominio y un
  servidor sin CDN ⇒ varios segundos (más por Tor). Ahora viven en **`landing/img/`** (copias de `public/images` y `public/icons`: 3 banners,
  logo, soporte y 10 juegos, ~500 KB) con rutas absolutas `/img/...` (Vercel sirve los archivos antes que el rewrite), preload del primer
  banner, preconnect al backend y caché de 7 días para `/img/*` en `landing/vercel.json`. Si cambia un banner de la app, copiarlo también acá.
- Numeración: el commit `86e5699` dice "#244" porque otra sesión tomó ese número a la vez (PWA, `3965a14`); la entrada correcta es esta, #245.

### 244. 📱 PWA: menú del inicio con 3 modos (arranca en "Reembolsos" y recuerda el último) + todos los pop-ups cerrables (réplica de CARGASGIROX #199–#205)
- **Owner:** replicar acá "los últimos cambios de la PWA de CARGASGIROX sobre el menú que aparece al abrir la app la primera
  vez, el menú de reembolsos, etc." (entradas #199–#205 del gemelo, sesión 2026-10-19/20). Se portó el código real de esos
  commits (`8a72c1c`, `f76c93a`, `f509627`, `08337cf`, `1d7c9f0`, `21dbeaa`, `86cadd6`) adaptado al markup de acá.
- **#199 + #201 + #202(4) + #203 + #205 → barra de MODOS del inicio.** La barra "Ocultar menú / Ver menú" (`#homePanelToggle`,
  antes un `<button>` con `collapsed`) pasó a ser un `<div role=group>` con 3 botones `.hpt-seg[data-mode]`:
  `▼ Menú completo` · `🎁 Reembolsos` · `▲ Menú cerrado`. CSS `#homePanel.mode-full|mode-refunds|mode-closed` en index.html,
  lógica `applyHomePanel` en app.js (misma animación de alto de antes), `VIP.ui.setHomePanelMode(mode)` expuesto.
  - `full` → todo el panel. `refunds` → fila superior `.dash-top` SIN la tarjeta USUARIO (quedan la celda de la ruleta, si
    está activa, y el banner GANAMOS) + `.dash-play` (PÁGINA CASINO AQUÍ; el "saldo" de `.dash-play` ya lo esconde
    `platformmode.js` en modo manual, no se tocó). Se esconden USUARIO, el cartel del bono por instalar y los lotes/promos.
    `closed` → SOLO `.dash-play` arriba de la barra (#205 del gemelo: "PÁGINA CASINO AQUÍ siempre disponible").
  - **Adaptación al markup de acá:** en el gemelo la fila de reembolsos vive DENTRO de `#homePanel` (`.dash-refunds` en
    `.dash-top`); acá el ÚNICO reembolso es el semanal y su barra `#weeklyRefundBanner` está FUERA del panel, debajo de la
    barra de modos (#217, "siempre visible"), igual que RETIRAR MI PREMIO. Por eso **el reembolso semanal se ve en los 3
    modos** y "🎁 Reembolsos" acá significa "lo mínimo + el reembolso semanal": casino + ruleta/banner arriba, reembolso
    semanal + RETIRAR + chat abajo. Si se hubiera escondido `.dash-top` entera, "Reembolsos" y "Menú cerrado" quedaban
    idénticos. Primera vez → `refunds`; `#homePanel.collapsed` ya no existe (sin restos en CSS/JS).
  - **#203:** al tocar otro botón se guarda `localStorage.homePanelMode` y es el modo de arranque siguiente (por
    dispositivo/navegador, no viaja al server). `activity.js` (#236) ya leía esa clave y mandaba `null`: ahora manda el
    modo real cuando el cliente lo cambió (`null` sigue significando "nunca lo tocó" = arrancó en reembolsos); se actualizó
    su comentario, nada más.
- **#200 (cartel "¡Atención! Verificá tu teléfono"):** acá YA estaba apagado desde #222 (SW v130): `refreshVerifyPhoneBanner`
  fuerza `display:none` siempre y el SMS se pide al retirar. No se tocó la función; sólo se dejó el comentario del markup
  acorde (el HTML se conserva para poder volver a encenderlo). `applyHomePanel` mantiene la lógica "sólo en modo completo"
  del gemelo, hoy inerte.
- **#204 (todos los pop-ups cerrables):** `ui.js` → `_ensureModalClosable` llamado desde `showModal`: ✕ sticky inyectado
  (`.modal-xbar > .modal-x`) si el `.modal-content` no trae un ✕/×/✖ propio, cierre tocando el fondo y con Escape;
  excepción `MODAL_NO_CLOSE = ['changePasswordModal']` (obligatorio; `hideModal` lo sigue protegiendo con
  `passwordChangePending`); opt-out por modal `data-no-x` / `data-no-backdrop`. `showModal`/`hideModal` ya no explotan si
  el id no existe. **Auditoría de acá (18 `.modal` estáticos, todos se abren por `showModal`):** 5 no tenían ✕ propio —
  `depositModal`, `appCheckModal`, `notifTestModal`, `settingsModal`, `publisherWelcomeModal` (cerraban sólo con botones
  internos) — y 11 no cerraban tocando afuera (`registerModal`, `depositModal`, `withdrawModal`, `appCheckModal`,
  `settingsModal`, `publisherWelcomeModal`, `notifSurveyModal`, `verifyPhoneModal`, `smsOfferModal`, `loginFeedModal`,
  `resetPassModal`); los 7 restantes ya tenían `onclick` de fondo (se les suma el listener genérico, inocuo).
  `modals.css`: `.modal` con padding `env(safe-area-inset-top/bottom)` (la ✕ nunca bajo la muesca del iPhone con la app
  instalada), `.modal-content` tope **84dvh** (antes `calc(100dvh - 40px)`; `#infoModal` 90/92 → 84) para que quede fondo
  alrededor y se pueda tocar afuera; mismo margen/tope por id para los overlays que no usan `.modal` y existen acá
  (`#reviewModalOverlay`, `#rouletteNeedsAppModal`, `#appTestHelpOverlay`, `#notifBlockedModal`; acá no hay `#profileModal`
  ni `#cashbackModal`, #196). Cartel del bono por instalar: en ≤600px apila ícono+título, línea de la regla y botón a todo
  el ancho (`responsive.css`; se agregó `flex-wrap` porque el markup de acá no lo tenía). El aviso "única vez" de acá
  (`installBonusDirectNotice`, compacto desde #211) NO repetía la regla, así que ese fix del gemelo no aplicaba.
- **NO aplica acá (sin casino embebido, PLATFORM_MODE manual: PÁGINA CASINO AQUÍ abre `GANAMOS_PLAY_URL` en pestaña, #221):**
  #202 items 1–3 (agarradera `#casinoDrawerGrip` del widget, globos del chat del widget, "Volver al MENÚ PRINCIPAL") y lo
  de #205 sobre el casino (selector solo casino / casino + chat `openCasinoChooser`, ✕ sobre el iframe). De #205 sólo se tomó
  "Menú cerrado deja PÁGINA CASINO AQUÍ". **#201 (landing → inicio) NO se tocó:** acá la landing tiene su propio flujo (#242,
  cuenta por crear por un agente); de #201 sólo se aplicó que el modo Reembolsos muestre `.dash-play`.
- **Validado:** `node --check` en app.js, ui.js, activity.js y el SW; index.html con los divs balanceados (337/337; +1 porque la
  barra pasó de `<button>` a `<div>`); sin restos de `collapsed`/`hpt-label`/`hpt-grip`. SW **v138**. No se tocó server.js.
- **Probar tras el deploy (Android y iPhone con la app instalada):** entrar por primera vez → arriba del chat: casino (+
  ruleta/banner), la barra de 3 botones con "🎁 Reembolsos" encendido, el reembolso semanal y RETIRAR; tocar "Menú completo"
  → aparecen USUARIO, bono por instalar y promos; "Menú cerrado" → sólo PÁGINA CASINO AQUÍ arriba de la barra; recargar →
  vuelve al último elegido (borrar `homePanelMode` del localStorage vuelve a Reembolsos). Abrir Depositar / Configuración /
  Retirar → aparece la ✕ arriba a la derecha y cierran tocando afuera; Información del Servicio → se ve fondo arriba y
  abajo; el modal de cambio de contraseña obligatorio NO cierra ni con ✕ ni afuera; cartel del bono a 393px → 3 filas.

### 243. 📣 Píxeles de Meta por publicista desde el PANEL + 🔗 Webhooks salientes a publicistas (réplica de CARGASGIROX #214–#216 y #197)
- **Owner:** "replicá todo lo de los webhooks url para cargar a un publicista que uso en CARGASGIROX, ya sea para publicista por Meta que se
  carga el píxel y el token en el panel, como el de webhooks url a una página personalizada. Todo prolijo sin romper nada."
- **Qué se copió (código real de CARGASGIROX, no la espec):** `src/services/outboundWebhookService.js` y `src/models/OutboundWebhookQueue.js`
  TAL CUAL (User-Agent `ganamos-webhook/1.0`); `src/services/metaCapiService.js` REEMPLAZADO por la versión del gemelo (superset: conserva el
  #241 de la IP/navegador del registro y suma `listPixels` SSM n=1..9 + panel, `_capiDestinations(scopeInfo)` con alcance y dedupe por ID de
  píxel, `resolveEventScope`, `pixelIdsForCampaign`, `stats`, `testPixel` con evento `GanamosTest`, `setConfigPixels`).
- **Píxeles por publicista (`Config['metaPixels']`, token cifrado con `_credEncrypt`/JWT_SECRET):** panel → COMANDOS → card
  "📣 Píxeles de Meta por publicista" (solo admin general): lista SSM + panel (id enmascarado, token sí/no, alcance, qué recibe, últimos
  envíos de la instancia), alta/edición/baja, 🧪 Probar (respuesta de Meta; código 190 = token inválido). Rutas `GET/POST /api/admin/meta-pixels`,
  `DELETE /:id`, `POST /:n/test`, `GET ?campaign=XXXX`. `_metaPixelsLoad()` al arrancar, cada 5 min y al guardar → `metaCapi.setConfigPixels`.
  **Cambio de comportamiento:** un píxel con token recibe por CAPI SÓLO los eventos de los clientes de su alcance (campaña/publicista; `*` =
  todos); el `_2` de SSM sin `META_PIXEL_PUBLISHER_2` sigue recibiendo todo (partner). El mismo píxel en SSM y en el panel manda una sola vez.
- **Píxel del NAVEGADOR en la landing (#198 del gemelo):** `GET /api/meta-pixel-id?c=CODIGO` (público, CORS reflejado vía
  `LANDING_OPEN_CORS_PATHS`, que ahora es un Set con `/api/landing/signup` y `/api/meta-pixel-id`) devuelve los píxeles del publicista de esa
  campaña (nunca el propio ni los "sólo servidor"); `landing/index.html` carga fbevents.js con esos ids, dispara PageView y, al registrarse,
  `CompleteRegistration` con `eventID = metaEventId` (= `reg_<id>`, el mismo `event_id` que ahora usa la CAPI en `/api/landing/signup`) → Meta
  deduplica navegador + servidor.
- **Webhooks salientes (`Config['outboundWebhooks'].destinations[]`, secreto cifrado):** eventos `registro` y `primera_carga` siempre,
  `carga` y `retiro` opcionales por destino; campos `attribution` y `contact` opcionales; alcance TODOS o lista de publicistas
  (`Campaign.distinct('publisher')` o códigos); auth `hmac_ts` (default, `X-Webhook-Signature` = HMAC de `ts.body`) | `hmac_body` | `bearer` |
  `header`; headers `X-Webhook-Event/Id/Timestamp/Signature`; payload SIN username (`user.id` = UUID interno). Entrega fire-and-forget con 3
  reintentos inmediatos y cola Mongo reintentada cada 5 min hasta 10 intentos (4xx salvo 408/429 no se reintenta). Helpers
  `_normalizeOutboundDest / _getOutboundWebhooks / _saveOutboundWebhooks / _outboundDestPublic` al lado del fan-out de hgcash; rutas
  `GET/POST /api/admin/webhooks`, `DELETE /:id`, `POST /:id/test` (solo admin general). **Hooks:** los 3 registros (`registro`), carga manual
  del agente (`carga`, `firstDeposit = _isFirstDeposit(user.id)`, `transactionId = _depTxId`), auto-carga hgcash y carga asignada desde la
  bandeja (`transactionId = txId`), autogestión `/api/movements/deposit` (`unrecorded:true`, `transactionId = selfServiceOrderId`) y
  `notifyPayoutPaid` (`retiro`). `_isFirstDeposit` es nuevo acá (excluye `payout_refund`). Worker `outboundWebhook.startWorker()` junto al de
  fb-ads (los dos arranques). Panel → COMANDOS → card "🔗 Webhooks salientes (avisos a publicistas)": lista con último resultado / en cola,
  editor, "Enviar prueba" (evento `prueba`, `test:true`), "📋 Copiar formato para pasarle" (sólo lo que ese destino recibe) y el formato
  completo plegado (uso interno).
- **No se copió:** el prefijo de usuarios por `Config['usernamePrefix']` (acá ya está `/sys_landing_prefix`, #242) ni `lastTouchCampaign`
  (`resolveEventScope` resuelve por `acquisitionCampaign → giroxOwnerCampaign`; si algún día se agrega el campo, el select ya lo contempla).
  El píxel y fb-ads NO dependen de GANAMOS: salen de eventos de esta web (registro, carga del agente o del banco, retiro pagado).
- **Validado:** `node --check` en server.js, los 3 servicios/modelo, admin.js, landing (script); `check-tdz` OK; `test-admin-panel-login` OK;
  HTML del panel con el mismo balance de divs que antes. admin-sw **v69**. **Back necesita deploy.** PROBAR: COMANDOS → card 📣 → cargar el
  píxel + token de un publicista con su código de campaña → 🧪 Probar (debe decir que Meta aceptó) → abrir la landing con `?p=CODIGO` y ver en
  Meta "Probar eventos" el PageView del navegador; card 🔗 → "+ Nuevo destino" con una URL de prueba (webhook.site) → "Enviar prueba" responde
  200 → registrar un usuario por la landing y cargarle → llegan `registro` y `primera_carga`.

### 242. 👤 Alta por LANDING sin API: la landing crea la cuenta en la web y un agente crea el usuario en GANAMOS a mano (cartel de 2 toques + cambiar usuario) · landing con la marca GANAMOS
- **Pedido del owner:** que la landing cree las "cuentas fantasma" igual, que al agente le salga un cartel para crear ese usuario en
  GANAMOS a mano, que lo marque "usuario creado" con un botón de 2 toques, y que si GANAMOS rechaza el nombre porque ya existe se
  pueda cambiar el usuario desde adminprivado2026. Más adaptar la landing a GANAMOS con las fotos y banners que ya tiene la app.
- **Interruptor:** `Config['features'].landingSignup` ("Alta por LANDING sin API", panel → COMANDOS → 🧩 Funciones nuevas), **apagado
  por default**. Apagado, `/api/landing/signup` sigue dando el 410 de #190. Sólo aplica en `PLATFORM_MODE=manual`; girox/mijoker no cambian.
- **Flujo:** la landing pide el nombre → `User` local con usuario derivado + PIN de 6 dígitos, `giroxSyncStatus:'pending'` y
  `platformAccount:{status:'pending_agent', pin, name, requestedAt}` (**campo nuevo en `User`**) → `PlatformTask kind:'signup'`
  (**kind nuevo**, amount 0, reference `vip-signup-<userId>`, flow `landing_signup`, `meta:{pin,name,campaignCode}`) vía
  `girox.requestAccountCreation()` (**método nuevo del adaptador manual**, idempotente) → chat abierto + bienvenida
  `/sys_landing_cuenta_pendiente` ({name} {username} {password}) → la landing muestra "✅ ¡Tu usuario está listo!" con usuario y
  clave (igual que siempre) y el access-link **sin `ir=casino`** (cae al chat). **El cliente NO se entera de que un agente le crea el
  usuario a mano** (decisión del owner, misma sesión): ningún texto al cliente dice "agente", "te lo estamos creando" ni "ya está
  creado"; la bienvenida sólo da usuario/clave y lo invita a escribir para cargar; `/sys_ganamos_cuenta_creada` es un "¡Todo listo,
  ya podés entrar a jugar!" neutro; `/sys_username_changed` dice "el nombre anterior ya estaba en uso". En la PWA, mientras
  `platformAccountPending` (lo manda `/api/auth/verify`) CASINO no abre GANAMOS: toast neutro "tu acceso se está habilitando, probá
  en unos minutos" (abrirlo haría fallar el login en GANAMOS y lo delataría). **Y (misma tarde, tras verlo en producción): al
  marcar creado NO se le manda nada al cliente**: `/sys_ganamos_cuenta_creada` arranca VACÍO (fallback '' en `_signupTaskSettled`;
  si el owner escribe un texto en COMANDOS, se envía ese) + migración de boot que vacía el texto de seed ya sembrado. El chat le llega al agente solo: la bienvenida
  crea la conversación (`new_message` a admins) y la nota interna 👤 CREAR USUARIO queda arriba, más el toast y la tarea.
- **Panel:** la tarea aparece en ⏳ Pendientes GANAMOS como 👤 CREAR USUARIO (usuario + **clave visible** + nombre) y en el chat del
  cliente como cartel dorado (`#chatPlatformAccountBanner`, `loadPlatformAccountBanner`, `GET /api/admin/users/:id/platform-account`).
  Botón **"✅ Ya lo creé" de DOS toques** (`platformTaskDoneTwice`: el 1º arma el botón 6 s, el 2º confirma; sin `confirm()`) → `settleTask`
  → listener `_signupTaskSettled`: `platformAccount.status:'created'`, **PIN borrado**, `giroxSyncStatus:'linked'`, aviso al cliente
  `/sys_ganamos_cuenta_creada`. **"✏️ Cambiar usuario"** (`POST /api/admin/users/:id/rename`, sólo con la cuenta `pending_agent`):
  valida 3–18 `[a-zA-Z0-9_]` + `girox.validateUsername` + unicidad local CI, actualiza User/usernameLower, ChatStatus, Transaction y la
  tarea pendiente (descripción con "antes X"), guarda `platformAccount.renamedFrom`, avisa `/sys_username_changed` ({username} {old}) y
  deja nota interna. Rechazar una tarea signup pide confirmación extra ("si el nombre ya existe NO rechaces, cambiá el usuario") y deja
  `platformAccount.status:'rejected'`. Roles: `_canSettlePlatformTask(role,'signup')` → admin, depositor (cargas) y comunidad (como las
  cargas). Tabla Usuarios: badge "👤 POR CREAR EN GANAMOS" (`platformAccount.status` sumado a `USERS_LIST_FIELDS`). Socket
  `platform_task` con `kind:'signup'` o `event:'renamed'` refresca el cartel del chat abierto.
- **Usuario y clave (pedido del owner, misma tarde, ya probado en producción):** en modo manual **usuario = PREFIJO + nombre + 3
  dígitos** (`_deriveLandingUsernameManual`: nombre saneado sin acentos/espacios, hasta 12 intentos con 3 dígitos y 6 más con 4,
  único contra la base local CI, máx. 30) y **clave = nombre + 3 dígitos**. El prefijo se edita en COMANDOS → `/sys_landing_prefix`
  (`getLandingPrefix()`, sólo letras/números/_, máx. 10, vacío = sin prefijo, cache 30 s). La respuesta suma `siteUrl`
  (`getPublicBaseUrl()`) y la landing lo muestra en la tarjeta de credenciales como "PÁGINA PARA CARGAR Y JUGAR" (va en la captura).
  Los otros modos siguen con base + sufijo largo y PIN de 6 dígitos. El rename del panel acepta hasta 30 caracteres (regla GANAMOS).
- **Landing (`landing/index.html`):** título y textos GANAMOS (sin ninguna pista de la creación manual), logo (`/icons/icon-192x192.png`), 3 banners rotando
  (`/images/banner-inicio|jackpots|futbol-ganamos.jpg`), tira de 10 juegos (`/images/games/*.jpg`), avatar de soporte: todo se carga
  desde `API_BASE` (`https://www.cargasganamos.com`, pisable con `?api=`), así no hay que copiar imágenes al dominio puente. Sellos
  "Cargás por transferencia / Retiros rápidos / Soporte 24/7"; sin bono en %, sin rollover/VIP/reembolsos. Responde a `pendingAgent:true`
  sólo para no cambiar nada visible (misma pantalla de "usuario listo"). **Vercel (2026-10-27):** el `vercel.json` de la RAÍZ (resto
  de 2025, JSON inválido con coma final, ruteaba todo a server.js) se BORRÓ: hacía fallar el import con "Invalid vercel.json file
  provided" aunque el Root Directory fuera `landing`. Ahora hay `landing/vercel.json` (estático, rewrite `/(.*)` → `/` para que `/CODIGO` sirva la landing
  para que la campaña salga del path, sin caché). Import en Vercel: repo + Root Directory `landing` + preset Other. Vercel: subir SOLO este archivo (el `vercel.json` de la raíz es un resto viejo).
- **Decisiones / trampas:** el PIN queda en claro en `User.platformAccount.pin` y en `PlatformTask.meta.pin` SÓLO mientras está
  pendiente (el agente lo necesita para crear la cuenta); al marcar creado se borra del User (en la tarea `done` queda en meta: si se
  quiere, limpiar también ahí). El cambio de usuario sólo está permitido antes de crearlo en GANAMOS (después, el nombre tiene que ser
  el mismo que en GANAMOS). Un reintento de la landing con el mismo userId no duplica la tarea (reference estable).
- **Tests:** `scripts/test-ganamos-adapter.js` suma el caso 7 (tarea signup, idempotencia, settle). Corridos OK: check-tdz, adaptador
  manual, mijoker, login del panel. SW: admin v68, PWA v137.
- **Cómo lo usa el agente:** panel → COMANDOS → Funciones nuevas → tildar "Alta por LANDING sin API". Llega un cliente por la landing →
  toast + tarea + cartel en su chat → crearlo en el panel de GANAMOS con ese usuario y esa clave → tocar 2 veces "Ya lo creé". Si GANAMOS
  dice que el nombre existe → "Cambiar usuario" → crearlo con el nuevo → marcar.

### 241. 📣 Meta: la CARGA AUTOMÁTICA del banco ahora manda el `Purchase` (antes el píxel recibía el registro pero no la venta)
- **Qué pasaba:** `hgcashAutoCarga` (transferís y se acredita sola, y la carga asignada desde la bandeja) no llamaba a `metaCapi.track('Purchase')` ni al aviso de fb-ads:
  sólo lo hacían la carga manual del agente y la autogestionada. Como casi todas las cargas entran por el banco, Meta (píxel propio y
  píxeles de publicistas) veía registros y casi ninguna compra. PAUTANUEVAsantino lo había arreglado el 2026-08-24; acá nunca se pasó.
- **Fix (réplica del de PAUTA):** en el camino de éxito de `hgcashAutoCarga`, `Purchase` con `content_name 'deposit_hgcash'`, `value/currency`,
  `order_id` = id de la operación, `externalId` del cliente (así va al píxel de SU publicista según el alcance), **IP y navegador del registro**
  (`metaCapiService.buildUserData` ahora usa `userInfo.clientIp/clientUserAgent` cuando no hay request) y `eventSourceUrl` = su landing.
  Esta página no tiene `_isFirstDeposit` ni filtro FTD en el servicio ⇒ se manda cada carga.
  Fire-and-forget dentro de try/catch: nunca frena la acreditación. Sólo servidor (sin SW). Archivos: `server.js`, `src/services/metaCapiService.js`.
- **Ojo (Meta):** si un píxel tiene cargado un "código de prueba" (`META_TEST_EVENT_CODE_n` o el campo del panel), TODOS sus eventos salen como
  prueba y no cuentan como conversiones: dejarlo vacío fuera de las pruebas.

## Sesión 2026-10-26

### 240. FIX Alertas de estafa: "No se pudo cargar: JSON.parse: unexpected character" (504 de nginx por las stats de 1girox)
- **Qué pasaba (primera prueba en producción, 2026-10-26):** `GET /api/admin/fraud/alerts` pedía las estadísticas de juego a 1girox
  (`getPlayersStatsBatch`, 56 jugadores, 30 días) y la Partner API no respondía: timeout de 20 s + reintentos 2/5/15 s ≈ 100 s.
  nginx corta a los 60 s y devuelve un 504 en HTML ⇒ el panel intentaba parsear JSON y mostraba ese error. El radar en sí andaba.
- **Fix:** `getPlayersStatsBatch(..., opts)` acepta `retryable:false` (una sola pasada); la ruta de alertas la llama así y además la
  acota con `Promise.race` a **15 s**: si 1girox no llega, el escaneo sigue SIN las reglas de juego ("retira casi sin jugar" y
  "abuso de bonos" se evalúan sin lo apostado; el servicio ya lo soportaba) y la respuesta trae `playStats {ok, note}`. El panel
  muestra un aviso amarillo con el motivo y 🔄 para reintentar, y si igual llegara un 502/504 lo dice en castellano en vez del
  JSON.parse. admin-sw bumpeado. Mismo fix en las 5 páginas sobre 1girox (CARGASGIROX, AUTOGIROXcompartido, giroxNARDOnuevoo,
  PAUTANUEVAsantino, SANTINOGANAMOS); las de JUGAYGANA no piden stats.

### 239. 🔴 FIX: el panel no dejaba iniciar sesión tras el deploy de #235–#238 ("Error de conexión" con credenciales válidas)
- **Síntoma (captura del owner, 19:27):** login del panel en el dominio de EB → "Error de conexión". Logs de las
  dos instancias: el server responde `Login successful for ignite1000` (y para admin4, admin1…) pero después del
  deploy de las 19:05 **ningún login nuevo llega a `Admin connected`** (socket). Las sesiones abiertas antes del
  deploy seguían andando (reconectan por cookie sin pasar por el login). Sin errores del lado del server.
- **Causa (del lado del navegador, no del server):** en `admin.js`, `handleLogin` y `checkAdminSession` hacían
  `window._platformFeatures = data.platformFeatures || null` (#231) y tres líneas después `setupRoleBasedUI()`
  llama a `_platformFeatures()`, que es una **declaración de función global** (= propiedad de `window`): la
  asignación la PISABA con el objeto (o con `null`) → `TypeError: _platformFeatures is not a function` → el
  `catch` del login muestra "Error de conexión". El bug entró con #231 (21/10) pero el deploy del 25/10
  (`SANTINOGANAMOS11`) no lo traía; el de hoy sí. Reproducido en frío con el HTML real del panel.
- **Fix:** el dato vive en `window._platformFeaturesData` (las dos asignaciones) y `_platformFeatures()` lee de ahí.
  Nada más cambia. `admin.js` se sirve `no-store` y el panel no tiene service worker: con el redeploy alcanza.
- **Test nuevo `scripts/test-admin-panel-login.js`:** evalúa `admin.js` en un DOM mínimo armado con los ids/clases
  REALES de `index.html` (lo que no existe devuelve `null`, como el navegador) y corre `handleLogin()` para los 4
  roles en modo manual, sin `platformFeatures`, mijoker y girox: tiene que terminar en "Login exitoso" sin
  `console.error`. Con la versión rota fallan los 8 chequeos; con el fix pasan. **Correrlo cada vez que se toque
  `admin.js` o `index.html` del panel** (regla sumada a CLAUDE.md).
- **Pendiente del owner:** REDEPLOY (ver "PRÓXIMO PASO" 9).

### 238. RÉPLICA DE PICA ROJA (vía CARGASGIROX #211) — tanda 4: 🧭 CENTRO DE AVISOS (recorrido, aviso del reembolso semanal, preferencias, revisión semanal) y 🤖 PILOTO AUTOMÁTICO de notificaciones (en OFF, dos interruptores en COMANDOS)
- **Interruptores:** `notifCenter` (recorrido por cliente + aviso "reclamá tu reembolso semanal" + revisión semanal + preferencias del
  cliente) y `autopilot` (campaña masiva diaria). Rutas de panel admin-only con `_ncGate(flag)` (404 `FEATURE_OFF` apagado).
  Al **apagar** el piloto se borran sus campañas futuras (`_autopilotClearFuture`, hook `onFeaturesChanged`); al prenderlo se
  programa al toque. **No usan IA:** son reglas (`src/services/retentionJourney.js`, `weeklyReview.js`, `src/utils/arCalendar.js`,
  copiados de CARGASGIROX y **reescritos para GANAMOS**: sin reembolso diario, niveles VIP, referidos, rollover ni "las fichas entran
  solas"; las fichas de regalo dicen "te las cargamos" porque acá las acredita un agente; Día del Amigo sin "link de referidos").
- **Lotes: tope único y filtros de audiencia.** `_resolveNotifBatchAudience` ahora envuelve al resolver de siempre (`…Base`) con
  `appOnly`, `monthlyCap`, `dailyCap` y `rotGroup{n,k}` (hash estable del id ⇒ los nuevos entran solos a un grupo). Contadores
  `_notifDayCounts/_notifMonthCounts` sobre `NotifBatch.recipients` (también cuentan los lotes a mano). `NotifBatch.giftType 'none'`
  (sólo aviso, `amount 0`): `_createNotifBatchFromBody` lo acepta y `_nbChatText` manda sólo el mensaje. El SELECT del resolver suma
  `notifPermission notifPrefs` (acá no había `NOTIF_BATCH_USER_SELECT`; sigue inline).
- **Preferencias del cliente** (`User.notifPrefs {level all|mine|none, fatigue}`): `GET/POST /api/notifications/prefs`; en la PWA la
  fila "🎚️ Qué avisos querés recibir" va en **⚙️ Configuración** (`#pfAvisosRow`, `VIP.notifPrefs` en `notifications.js`; acá no hay
  `refunds.js` ni modal de Perfil; se pinta al abrir el modal, sólo con el Centro prendido). Lo aplican `prefsFilter` en
  `sendNotificationToAllUsers` ('promo') y `sendNotificationToUsernames` ('personal'), y `sendPushIfOffline` (data.kind). **Fatiga:**
  10 promos sin abrir la app pausan las masivas; el ping de actividad la resetea (aunque Datos IA esté apagado). Los lotes
  "Recorrido ·" van como 'personal', el resto 'promo'.
- **Recorrido de retención** (`_journeyTick`, cada 20 min, corre 17–19 h ART una vez por día, lock `_cronClaim('journey')`):
  segmenta por días desde la última carga real (`SCHED_ADAPTER.realDepositMatch`: nuevo / enfriando 7–13 / inactivo 14–29 /
  perdido 30–89 / lejano 90–180), un paso por día por cliente, regalos crecientes (% en la próxima carga o FICHAS según el valor
  del cliente: $2.000/$5.000/$10.000 × multiplicador) ⇒ un lote (`NotifBatch`) por paso vía `_createNotifBatchFromBody` (modo
  ventana, `dailyCap:1`, `monthlyCap`). En modo manual las FICHAS quedan como PlatformTask pendiente para el agente (como todo
  lote de fichas). Marca `User.journey.sent`. ⚠️ Con el flag prendido **regala plata real** a inactivos. Clientes con
  `fraudFlags` o `notifPrefs.level 'none'` quedan afuera. `rolloverX` 0 en modo manual. Panel → "🧭 Centro de avisos"
  (`/api/admin/notif-center` GET/PUT/run).
- **Aviso del reembolso — ADAPTADO (diferencia grande con CARGASGIROX):** allá eran diario/semanal/mensual por netwin de 1girox
  (`RefundClaim` + stats batch). Acá el único reembolso es el **semanal por planilla (#215)** ⇒ `_refundRemindRun` busca
  `WeeklyRefund` `claim_pending`, disponible (`_wrfAvailable`), sin vencer y sin `remindedAt`, **6 h después** de soltárselo
  (`REFUND_REMIND_AFTER_H`; el primer aviso ya lo manda #230), agrupa por el `pct` de cada planilla y manda `kind:'personal'` con
  `url:'/?open=refund'` ⇒ la app abre **Reembolso semanal** (`VIP.weeklyRefund.open()`, app.js, también por el mensaje
  `vip-open` del SW). Marca `WeeklyRefund.remindedAt` (campo nuevo) para todos los candidatos (una vez por reembolso). Corre 11–21 h
  cada 15 min con lock. Texto editable: **sólo `/sys_refund_reminder_weekly`** (sembrado; `{pct}`); NO se sembraron
  `/sys_refund_reminder` ni `_monthly`. Estado `refundRemindLast`.
- **Revisión semanal** (`_weeklyReviewTick`, lunes 10–14 h, lock): mide la semana (`_weeklyMetrics`: cargadores, volvieron,
  regalado/depositado desde `DailyClose.summary` (cargas.total vs transacciones[tipo].total), conversión de cada paso del
  recorrido y de la campaña masiva, **reembolsos semanales reclamados (`WeeklyRefund.claimedAt`, no `RefundClaim`)**, app, avisos
  bajados) y decide con `weeklyReview.decide` ⇒ `Config['journeyTuning']` (nivel −2…+3 ⇒ ×% y ×fichas del recorrido, ± puntos del
  piloto). Informe "REVISIÓN SEMANAL GANAMOS". Panel → "📏 Revisión semanal" (`/api/admin/weekly-review` + `/run`, 📋 copiar).
- **Piloto automático** (`_autopilotTick`, cada 3 h, arranca a los 5 min): pre-programa `ScheduledCampaign` con `autoKey
  'ap-YYYY-MM-DD'` (índice único sparse) para el mes en curso y el que viene: 19:00, 3 tandas cada 30 min, sólo app (`appOnly`),
  tope 8/mes (o el del Centro), grupos que rotan, feriados/fechas comerciales argentinas (`arCalendar`) y cierre de mes para todos,
  bono de 4 h **sin `applyMode/applyScope`** (acá el % del lote lo aplica el sistema en la carga, #198) o aviso. **Textos de GANAMOS**
  (carga "en minutos", página del casino, retiros, soporte, fueguito, app, novedades); los días 10 y 20 va un aviso de servicio
  (app / soporte) en vez del "aviso de reembolso" de allá (acá no se puede nombrar fuera de `/sys_refund_*`). Si Historias está
  prendido, los miércoles no manda. Panel → Cronograma → card "🤖 Piloto automático" (`/api/admin/cronograma-autopilot`, visible sólo
  con el flag) con el plan del año mes por mes; las campañas aparecen en el calendario de siempre y las corre `_schedTick`.
- Modelos: `User.notifPrefs`, `User.journey`; `ScheduledCampaign.autoKey`; `NotifBatch.giftType 'none'` / `amount min 0`;
  `WeeklyRefund.remindedAt`. SW `v135`. `node --check` + `check-tdz` + `test-weekly-refund(-flow)` OK.
- **Riesgo conocido:** `_cronClaim` es fail-open (si Mongo falla devuelve true): el `dailyCap:1` por lote limita el daño. Si se prende
  `legacyNotifs` junto con el Centro, los recordatorios #209 y el recorrido pueden superponerse (dos sistemas de "inactivos").
- **No se trajo:** avisos de reembolso diario/mensual, cohortes de INICIO, ofertas de bienvenida por días (#886 de allá), historia
  "pagos de la semana" (usaba sorteos). Con esto termina la réplica de las 6 funciones (#235–#238).

### 237. RÉPLICA DE PICA ROJA (vía CARGASGIROX #210) — tanda 3: 📽️ HISTORIAS manuales + 📖 automáticas (en OFF, interruptor en COMANDOS)
- **Qué es:** historias estilo Instagram en la app: botón **"Historias"** en el header (antes del ☰, oculto hasta que la
  función esté prendida), **anillo** en la pantalla de ingreso (historias públicas, debajo del banner) y **visor** a pantalla
  completa (`#storyViewer`: barras, tocar derecha/izquierda, mantener = pausa, reacciones 🔥❤️😂👍 una por cliente, toques al
  botón). Archivos nuevos: `src/models/Story.js`, `src/services/storyAutopilot.js`, `src/services/storyImage.js` (SVG
  1080×1920 server-side, sin sharp/canvas), `public/js/stories.js`, `public/images/games/*.jpg` (10 fotos de slots). Todo
  copiado de CARGASGIROX y **rebrandeado a GANAMOS** (logo = `icons/icon-192x192.png`; "GANAMOS · 24/7" al pie de la
  historia de bono; sin dominio).
- **Manuales** (panel → Nuevo → "📽️ Historias", `#storiesSection`, solo admin general): imagen/video/texto, botón (https, /
  o `app:cargar|retirar|ruleta|reembolso|verificar|soporte|instalar|juegos|deportes|casino` — **sin `app:referidos` ni
  `app:vip`**, que acá no existen; `app:reembolso` abre el **reembolso semanal por planilla**), horas visibles, repetir
  semanal, compositor "🎨 armar la foto" (canvas, `stMakeArt`) y **"⚡ Historia de bono en 1 toque"** (sólo % y horas; la
  imagen la arma el server; push a todos). Funciones `loadAppStories/publishAppStory/extendAppStory/toggleAppStory/
  deleteAppStory/saveAppStoriesConfig`. Rutas `GET/POST /api/admin/stories`, `POST …/config`, `PATCH/DELETE …/:id`.
- **Automáticas** (panel → Notificaciones → "📖 Cronograma historias", `#cronohistSection`): `_storyAutoTick` cada 5 min
  (arranca 2 min después del boot): 5 historias de SERVICIO por día a las 00:05–00:09 que rotan sin repetir las de ayer.
  **Temas adaptados a GANAMOS:** cómo funciona, carga ("te lo cargamos enseguida", sin prometer acreditación automática),
  retiros, soporte, juegos, deportes, instalar la app, seguridad — **sin reembolso diario, niveles VIP ni referidos** (no
  existen acá, #196/#207) **y sin notas de rollover** (`rolloverX` 0 en modo manual, `PLATFORM_NO_ROLLOVER`). Lunes el slot
  más jugado (catálogo público de slots; el botón abre la página del casino), miércoles 19:00 el **bono semanal +100 % por
  3 h con push a todos**, partidos del día (ESPN público) sólo con la llave `Config['storyAutoMatches']`. Las de ayer se
  apagan al salir las de hoy. `Story.autoKey` único ⇒ multi-instancia. Diagnóstico en `Config['storyAutoDiag']`. Rutas
  `GET /api/admin/stories-autopilot`, `POST …/remove|republish-today|matches`. Repetición semanal: `_storiesRepeatTick` (1 h).
- **Bono de la historia en la carga (DIFERENCIA con CARGASGIROX):** `POST /api/stories/:id/claim-bonus` deja
  `User.storyBonus {storyId,pct,label,claimedAt,expiresAt}` (bloqueados o con `fraudFlags` no pueden). Se integra al
  pipeline de #189: `_pendingBonusFor` suma la parte `{kind:'story'}` (lee `storyBonus` fresco de la base) y
  `_settlePendingBonuses` → `_consumeStoryBonus`. Como acá **no existe `_recordAppliedBonusTx`** y el bono viaja DENTRO de
  la carga (bonus de la operación / PlatformTask pendiente en modo manual / `metadata.autoBonus` de la Transaction de la
  carga), **no se crea una Transaction 'bonus' aparte** (sería contarlo dos veces): sólo se marca consumido, se suman
  `bonusUses/bonusUsedTotal/bonusDepositTotal` en la Story y queda la nota en el chat ("historia +X%" también en las notas
  🤖 BONO AUTOMÁTICO de la carga manual y hgcash). Vale igual en la carga manual y en hgcash, con el tope de siempre.
- **Push que abre la historia:** `sendNotificationToAllUsers(User, t, b, { url:'/?story=<id>', … })` → el SW
  (`notificationclick`) ahora lee `data.url`: con la app abierta manda `{type:'vip-open', url}` (stories.js la abre), si no
  abre esa URL. Sin URL sigue abriendo `/`. SW `v134`.
- **Interruptor** `featureFlags.stories`: `_storiesGate` (404 `FEATURE_OFF`) en todas las rutas; `/api/stories/active`
  responde `{items:[], off:true}` ⇒ la app esconde el botón; `/api/config/access` publica `features.stories` para el anillo
  del ingreso (`auth.js`); los crons salen sin hacer nada. Menú del panel con `data-feature="stories"`.
- **No se trajo:** la etiqueta `story_bonus` de Transacciones (acá no hay Transaction propia), bono de bienvenida por días,
  las migraciones #845/#911/#931 de PICA ROJA y Render. Links `app:play:<ruta>` abren la página del casino (acá no se puede
  abrir un juego puntual). `node --check` + `check-tdz` OK.

### 236. RÉPLICA DE PICA ROJA (vía CARGASGIROX #209) — tanda 2: 🚨 ALERTAS DE ESTAFA y 🧠 DATOS IA 🔒 (ambas en OFF, interruptor en COMANDOS)
- **Alertas de estafa** (`src/services/fraudRadar.js`, copiado 1:1 de CARGASGIROX): reglas que cruzan los datos (CBU de
  carga/retiro compartido, mismo celular por token de push o ID del celular, mismo número de teléfono, terceros que cargan,
  retiro a nombre de otro, abuso de bonos, retiro casi sin jugar, cuenta nueva con retiro grande, ciclo carga→retiro, granja
  de referidos, marcas previas, sin teléfono) y suman PUNTAJE (60+ alto, 30–59 medio) con la evidencia. **Nada se bloquea
  solo.** Rutas `GET /api/admin/fraud/alerts?days=&fresh=` (cache 5 min), `GET /api/admin/fraud/case/:id` (caso completo),
  `POST /api/admin/fraud/review/:id` (legit/watch/clear → `User.fraudReview` + `fraudNotes`). Bloquear usa el
  `/api/admin/users/:id/block` de siempre. **Solo admin general** (`_fraudGate`) y `featureFlags.fraudRadar` (apagado ⇒
  404 `FEATURE_OFF`). Sin crons. Panel: menú "🚨 Alertas de estafa" (`data-feature="fraudRadar"`, oculto si está OFF),
  sección `#fraudSection`, caso en `#frCaseModal`.
  **Diferencia con CARGASGIROX:** las stats de juego salen de `girox.getPlayersStatsBatch` del ADAPTADOR activo; en modo
  manual (GANAMOS) y mijoker responde `success:false` ⇒ mapa vacío: las reglas "retiro casi sin jugar" / "abuso de bonos"
  quedan sin dato de apuestas (no fallan, no suman). Con `PLATFORM_MODE=girox` funcionan completas. La regla de referidos
  propios sólo puede disparar en modo girox (acá no hay referidos).
- **Datos IA** (`src/services/datosIaService.js` + modelos `AppSession` y `DatosIaSnapshot`, copiados 1:1; **no usa IA**:
  son agregaciones de Mongo sobre Transaction/User/RefundClaim/DailyRouletteSpin/Message/AppSession). Pestañas Panorama
  (inversión y proyección con calibración), Cierre de ayer (base retenida), Análisis por fechas (KPIs, informe con
  semáforos, escalera post 1ª carga, serie, gasto en pauta), Comparativa con "la otra página" (números a mano) e Historial.
  "VENTA (netwin)" acá es depósitos − retiros registrados (no depende de la plataforma). Rutas bajo `/api/admin/datos-ia/*`
  con un `app.use` que exige: función prendida (`featureFlags.datosIa`) → admin general → **clave propia** si está cargada
  (`Config['datosIaPinHash']` sha256, header `x-datos-pin`, 423 `PIN_REQUIRED`; 6 fallos ⇒ 15 min 429). Clave en COMANDOS →
  "🔒 Clave de Datos IA" (`/api/admin/datos-ia-pin`). Cotización USDT manual o de criptoya (público, sin clave).
  **`_diaPromoConfig` adaptado a GANAMOS:** bono de 1ª carga y automático = 0; reembolso diario/mensual = 0 (no existen);
  semanal = % máximo de la escalera del reembolso por planilla (`getWeeklyRefundTiers`, #215); extra por instalar =
  `getInstallBonusConfig()`; ruleta = % promedio ponderado de los premios `percent` (`getDailyRouletteConfig().prizes`, la
  ruleta de acá no tiene `enabled`).
- **Medidor de uso de la app**: `public/js/activity.js` pinguea `POST /api/activity/ping` cada 60 s con la app visible
  (sesión nueva si pasan >3 min) + `window.VIP_DEVICE` (modelo/OS/pantalla, bloque inline en index.html antes de app.js)
  + ID propio del celular (`localStorage.vip_device_id`) → `User.lastDevice` y `User.deviceIds` (últimos 6), que también
  cruzan las Alertas de estafa. Con Datos IA apagado el server responde `{ok:false, off:true}` y la app deja de pinguear en
  esa sesión. `mode` va null (esta PWA no tiene selector de modos del inicio).
- `User`: + `lastDevice`, `deviceIds` (index), `fraudFlags`, `fraudNotes`, `fraudReview`. Panel: `admin.css` suma las
  reglas `.dia` con las variables `--p-*` mapeadas al tema oscuro (las mismas variables `--darker` que CARGASGIROX);
  `authFetch` agrega `x-datos-pin` a `/api/admin/datos-ia/`; `datosIaGate` pide la clave una vez por sesión
  (sessionStorage `datos_pin`); `_featureOnOrToast` avisa si se entra a una sección apagada. SW `v133`. `node --check` +
  `check-tdz` OK.
- Lo que NO se trajo (igual que CARGASGIROX): la sección INICIO de PICA ROJA, "clave para Datos/Datos 2.0/Cierres" y
  `STAFF_DENY_MUTATIONS` (acá se resolvió con admin-only en las rutas nuevas).

### 235. RÉPLICA DE PICA ROJA (vía CARGASGIROX #208) — tanda 1: interruptores en COMANDOS, registro abierto / sólo con invitación, sistema de notificaciones anterior APAGADO y al fondo del menú
- **Owner:** replicar en este repo las seis funciones de `PICAROJA30` ya portadas a `CARGASGIROX` (#208–#211 de allá):
  Datos IA, Alertas de estafa, Centro de avisos, notificaciones programadas automáticas, registro activado/desactivado e
  historias. **Todo en OFF** salvo el registro (ON = abierto) y **todo prendible/apagable desde COMANDOS**. Las
  notificaciones automáticas que hoy corren en esta página quedan apagadas y su menú abajo de todo. Marca GANAMOS en todo
  texto visible. Se hace en 4 tandas; esta es la primera.
- **Hallazgo clave (heredado):** ni "Datos IA" ni las "notificaciones con IA" usan inteligencia artificial: son reglas
  sobre los datos de la base. No hay claves, SSM ni dependencias npm nuevas.
- **Interruptores** — `src/services/featureFlags.js` (nuevo, copiado de CARGASGIROX): `Config['features']` =
  `{ datosIa, fraudRadar, notifCenter, autopilot, stories, legacyNotifs }`, **todos `false` por default**, cache 30 s
  por proceso. Rutas `GET/POST /api/admin/features` (POST solo admin general; `onFeaturesChanged(fn)` para hooks, p. ej.
  borrar las campañas futuras del piloto automático al apagarlo). Panel → COMANDOS → card **"🧩 Funciones (réplica de
  PICA ROJA)"** con un tilde por función (`loadFeaturesCard` / `saveFeatures`). Un ítem del menú con
  `data-feature="x"` se ve sólo si `x` está ON (`applyFeatureNav`, se llama al entrar y al guardar).
- **Sistema de notificaciones ANTERIOR apagado** (`legacyNotifs`, default OFF): `_runNotifRulesEvaluator` (reglas),
  `_runEncuestaTick` (encuesta), `_runRecordatoriosTick` (recordatorios sin regalos #209 — **diferencia con CARGASGIROX**,
  que no tiene ese motor: acá también queda detrás del flag además de su propio `isActive`) y `_runDueSchedules`
  (estrategia programada `ScheduledNotif`, en `notificationRoutes.js`) retornan sin hacer nada mientras el flag esté
  apagado. Inactividad y estrategia de bonos ya estaban apagadas por constante. **Lo manual sigue funcionando**
  (compositor, lotes con regalo, campañas del cronograma creadas a mano, reembolso semanal). Menú: "Notificaciones
  (manual)", "Encuesta" e "Inactivos" bajaron al grupo "No se usa (sistema anterior · apagado en COMANDOS)";
  **Cronograma queda arriba** porque va a alojar el piloto automático nuevo (tanda 4).
- **Registro de clientes** — `Config['registrationMode']` = `'open'` (default) | `'invite'`.
  `_inviteOnlyBlocks(referralCode, campaignCode)`: con `invite`, `POST /api/auth/register` **y**
  `POST /api/auth/send-register-otp` (para no gastar el SMS) responden `403 {code:'INVITE_ONLY', error:<aviso>}` salvo
  que venga un código de referido de un cliente real o una campaña activa. ⚠️ **En este repo el registro público ya
  está apagado por plataforma** (modo manual: `PLATFORM_NO_SELFSIGNUP` → 410 salvo `PUBLIC_REGISTER_ENABLED=1`); el
  tilde se evalúa DESPUÉS de esa regla, así que recién actúa si el registro público está habilitado (modo mijoker/girox
  o la env). La card lo avisa (`regModePlatformNote`, `publicRegister` en `GET /api/admin/registration-mode`). La
  landing externa no cambia. Iniciar sesión siempre abierto. Aviso editable: `/sys_register_invite` (sembrado; texto
  sin "quien te recomendó" porque en GANAMOS no hay referidos). Panel → COMANDOS → card **"👤 Registro de clientes"**
  (`loadRegistrationMode` / `saveRegistrationMode`, `GET/POST /api/admin/registration-mode`).
  PWA: **nuevo** `GET /api/config/access` (público, no-store; acá no existía — CARGASGIROX lo tenía por el prefijo de
  usuarios) devuelve `registrationMode`, `registerInviteText`, `publicRegister` y `features.stories`; `auth.js`
  (`_applyRegistrationMode`, lo guarda en `VIP.state.access`) pone `body.reg-invite` → se esconde "Registrarse"
  (`#registerBtnWrap` y `#adServiceRegisterBtn`) y se muestra `#lgInviteNote`, salvo que haya `?ref=`/código de referido
  cargado o atribución de publicidad. El OTP manda `referralCode` y `campaignCode`. `platformmode.js` sigue ocultando
  el botón por `publicRegister=false` (las dos reglas conviven).
- Diferencias con PICA ROJA, a propósito (heredadas de CARGASGIROX): allá hay 3 modos (`quick`/`sms`/`invite`) + "pantalla
  de ingreso = login" + "regalos para el registro abierto"; acá el tilde es uno solo (abierto / sólo con invitación).
  Allá las funciones no tienen interruptor: acá TODO pasa por `featureFlags`.
- SW `v132`. Sin cambios de modelos. `node --check` + `check-tdz` OK. No hay `admin-sw.js` en este repo (sólo el SW de la PWA).
- **Pendiente de las próximas tandas:** 2) Alertas de estafa + Datos IA · 3) Historias · 4) Centro de avisos +
  piloto automático.

---

## Sesión 2026-10-24

### 234. El testing de seguridad se mudó a un repo propio aparte (`pentest-toolkit`)
- **Decisión del owner:** no atar el toolkit de seguridad a este repo; lo quiere general
  para usar contra sus varias páginas. Se creó un repo nuevo e independiente
  `~/Documents/pentest-toolkit` (fuera de SANTINOGANAMOS) y se SACÓ de acá la carpeta
  `security/zap/` que había dejado el #233 (los planes de ZAP ahora viven allá, genéricos).
- **Qué tiene el toolkit nuevo:** `scan/run-all.sh` (encadena npm audit + semgrep + ZAP
  pasivo/activo + nuclei + el probador de toma de cuenta), `zap/*.yaml` parametrizados por
  `TARGET`, y `tests/account-takeover.js` (Node sin dependencias: IDOR/autorización + JWT
  con secreto débil, alg:none y payload alterado). Apuntable a cualquier sitio por config.
- **No es código de ninguna app** → acá solo queda este registro; sin cambios en
  ARCHITECTURE/CLAUDE.md.

### 233. Testing de seguridad propio con OWASP ZAP (no toca código de la app) — MOVIDO (ver #234)
- **Pedido del owner:** avanzar con lo de ZAP (venía de la charla del 2026-10-23 sobre
  probar la seguridad de la propia página). Es testing defensivo sobre nuestra app.
- **Hecho:** carpeta nueva `security/zap/` con el Automation Framework de ZAP a medida
  del repo (login real `POST /api/auth/login` → cookie httpOnly `admin_api_session`,
  verificación poleando `GET /api/auth/verify`):
  - `zap-baseline.yaml` — spider + reglas PASIVAS (primer barrido, no inyecta ataques).
  - `zap-active.yaml` — spider + escaneo ACTIVO, con usuarios por rol (admin/depositor/
    withdrawer/player) para el testing de autorización/IDOR.
  - `README.md` — instalación offline de ZAP, cómo parar una copia descartable como
    target, correr los planes, y el paso MANUAL de autorización/IDOR/lógica de negocio
    (doble pago, reference duplicada, carrera, firma del webhook hgcash, fuerza bruta
    en login/OTP) + nota de NoSQLi (Mongo) y Semgrep/npm audit.
  - `.gitignore` para no subir los informes HTML (pueden tener datos de la copia).
- **Barreras de seguridad en los planes:** excluidos del escaneo los endpoints que
  gastan plata o mandan SMS reales (OTP, `/api/admin/bulk-sms`, `verify-phone`), el
  webhook `/api/hgcash/webhook`, `platform-login` y `logout`. Regla repetida en el
  README: NUNCA contra producción con jugadores reales, solo copia descartable.
- **Pendiente del owner:** en `zap-active.yaml`, completar los patrones de exclusión de
  las rutas reales de carga/retiro/bono del panel (los dejé con palabras genéricas)
  antes de la primera corrida activa; e instalar la copia aislada con datos de mentira.
- **No cambió ningún flujo ni modelo de la app** → sin cambios en ARCHITECTURE/CLAUDE.md.

---

## Sesión 2026-10-21

### 232. Respuestas del proveedor de mijoker: `idempotency-key` ya se manda, aviso de vencimiento del token, límite local 120/min
- **Contexto:** el owner le mandó al proveedor las 7 preguntas que no responde el Swagger
  (token, agentName, rate limit, SSO/iframe, stats, idempotencia, bonos). Respuestas
  completas en la tabla "Respuestas del proveedor" de `docs/API-MIJOKER-OPERATOR-v0.1.md`.
- **Hecho en código:** (1) `POST /account-transfers` manda el header `idempotency-key: <reference>`
  (el proveedor lo va a soportar y pidió que ya lo enviemos; mientras tanto lo ignoran y
  `PlatformOp` sigue siendo la garantía). (2) El token vence al AÑO: env opcional
  `MIJOKER_TOKEN_EXPIRES_AT=YYYY-MM-DD` → el boot, "Probar conexión" (`ping`) y un
  recordatorio diario (log + Telegram) avisan desde 30 días antes. (3) Hoy no hay rate
  limit (si lo activan: 429 + `Retry-After`, ya contemplado) → `MIJOKER_MAX_RPM` default 120.
- **Sin cambios de código (dependen del proveedor):** SSO/iframe, stats por rango y bonos.
  El diseño ya está condicionado por `FEATURES.mijoker` (`sso`, `stats`, `bonus`): cuando
  entreguen cada cosa, se implementa el método en `mijokerService` y se prende la bandera.
  Un agente por publicista (`agentName` por `Campaign`) es posible pero no está hecho.
- **Pendiente del owner:** responderles (borrador en la conversación del 2026-10-21):
  dominio para el iframe, qué stats (por jugador + batch de hasta 100 usernames; consolidado
  por agente es opcional), y la descripción del sistema de bonos.

### 231. `PLATFORM_MODE=mijoker`: cliente para la copia de GANAMOS CON API (Operator API v0.1 de mijoker.com) + libro mayor `PlatformOp` para tener idempotencia sin que la API la tenga
- **Pedido del owner:** "quiero implementar la api de una copia de ganamos y la documentación a la
  api está en mijoker.com". La página es un Swagger ("Operator API", v0.1) detrás de Cloudflare:
  desde el server/Tails devuelve 403, así que el owner pegó 27 capturas y la spec quedó
  transcripta en **`docs/API-MIJOKER-OPERATOR-v0.1.md`** (única fuente; no volver a bajarla).
- **Qué tiene la API (Bearer token fijo, prefijo `/api/operator/v1`):** `POST /account-transfers`
  `{amount, operation: INCOME|OUTCOME, targetUserName}` → `{newBalance}`; `GET /users?username=`
  → `{id, username, status ACTIVE|BANNED|DELETED, email, createdAt}`; `POST /users`
  `{agentName, playerName, password}` → `{userId}`; `GET /users/{id}/balance-history`
  (`limit` ≤30, `offset`, `dateFrom`, `dateTo` obligatorios, `operations` opcional) → ítems con
  `transactionId, operation (INCOME|OUTCOME|WIN_INCOME|BET_OUTCOME|ROLLBACK), amount,
  balanceBefore/After, createdAt…`; `PATCH /users/{username}/reset-password` (patrón de clave
  3–32 chars ASCII); `PATCH /users/{username}/status` (ACTIVE|BANNED); `GET /users/balance?username=`
  → `{balance, currency}`. **No tiene:** reference/idempotencia, bonos, rollover, netwin/stats,
  SSO, validación de clave del jugador, saldo del agente. La URL base real NO figura (el Swagger
  lista `localhost:3000`): va en `MIJOKER_API_URL`.
- **Diseño — tercer modo, los otros dos intactos:** `src/services/platformService.js` elige
  `mijokerService` con `PLATFORM_MODE=mijoker` y ahora expone **`girox.FEATURES`**
  (`api, tasks, balance, stats, sso, signup, rollover, bonus, cashier`) por modo: girox todo
  true; manual todo false salvo `tasks`; mijoker `api+balance` true, `signup` según
  `MIJOKER_PUBLIC_REGISTER` (default abierto), el resto false. `server.js` deriva de ahí
  `PLATFORM_NO_ROLLOVER / NO_STATS / NO_SSO / NO_SELFSIGNUP` (antes = PLATFORM_MANUAL), así
  mijoker hereda SIN tocar flujos: sin rollover (x0), sin reembolsos por netwin/VIP/cashback/
  referidos (404 + crons cortados + migración de textos `/sys_*`), CASINO en pestaña
  (`MIJOKER_PLAY_URL`), saldo VISIBLE (lo lee la API), registro público abierto (crea al jugador
  en la plataforma). `PLATFORM_MANUAL` sigue siendo sólo manual (bandeja de tareas, hgcash
  pendiente, etc.: en mijoker todo se acredita en el acto, `pending:false`).
- **Cliente `src/services/mijokerService.js`** (mismo contrato que `giroxService`, verificado
  export por export): `createPlatformUser` (POST /users con `MIJOKER_AGENT_NAME`; valida la clave
  contra el patrón de la API ANTES de llamar; 400 "exists"/timeout+GET → `username_taken`),
  `syncUserToPlatform({username,password,selfSignup})`, `getUserInfoByName` (GET users + GET
  balance, cache 8 s con coalescing, `available = balance`, `locked 0`), `getUserBalance`,
  `changeUserPassword` (PATCH reset-password), `setUserStatus` (propio), `createSession` →
  `{redirectUrl: playUrl, openInTab:true}`, `ping` (consulta un jugador inexistente: 404 = API
  viva y token válido; 401/403 = token rechazado), `getUserMovements`/`getBalanceHistory`,
  `getPlayerStats` → `not_supported`, `claimPendingBonus` → vacío, `getPlatformConfig` →
  multiplicadores `[0]`. `depositToUser`/`creditGift`/`creditUserBalance` → INCOME;
  `withdrawFromUser` → OUTCOME; una carga con `wagering.bonusAmount` manda un SEGUNDO INCOME con
  reference `<ref>-bonus`. Rate limit local `MIJOKER_MAX_RPM` (55), reintentos 2/5/15 s SÓLO en
  lecturas y escrituras que no son de plata.
- **⚠️ SEGURIDAD — `validateCredentials` devuelve SIEMPRE `valid:false`:** la API no valida la
  clave del jugador. El login de server.js crea la cuenta local cuando la plataforma "valida",
  así que si devolviera true cualquiera entraría a una cuenta ajena con sólo saber el username.
  Por lo mismo el **registro público / landing pasan `selfSignup:true`** y, si el username YA
  existe en la plataforma, rebota con "ya está en uso" (NO se vincula): vincular una cuenta
  existente sólo lo hace el agente desde el panel (`alreadyExists:true`, como antes).
- **IDEMPOTENCIA SIN IDEMPOTENCIA — `src/models/PlatformOp.js` (libro mayor local):** cada
  operación de plata se registra ANTES de llamar a la API (`reference` ÚNICA, estados
  `pending|done|failed|unknown`, `attempts`, `startedAt`, `balanceAfter`, `platformTxId`,
  `reconciled`, `ambiguous`). `_moneyOp`: `done` → `duplicate:true` SIN llamar; `pending` joven
  (<`MIJOKER_IN_FLIGHT_MS`, 120 s) → `in_progress`; `pending` vieja → `unknown`; `unknown` →
  primero RECONCILIAR; `failed`/`unknown`-no-encontrada → re-claim atómico y se manda de nuevo.
  El POST de plata NUNCA se reintenta solo. 2xx → `done`; 4xx / rate limit local → `failed`
  (sin plata movida, reintentable); timeout/red/5xx → `unknown` y reconciliación inmediata contra
  `balance-history` (misma operación + mismo monto ±0.005 + `createdAt` ≥ `startedAt` − 60 s,
  hasta 3 páginas de 30, excluyendo ítems ya atribuidos a otras ops hechas del mismo usuario por
  `transactionId` o por (monto, balanceAfter)): figura → `done` (`reconciled`, `ambiguous` si había
  más de uno), no figura → `failed`, historial caído → queda `unknown` y el flujo recibe
  `code:'unknown_outcome'` (nunca se reintenta a ciegas). `setOpListener` → server.js deja una
  nota SOLO-AGENTES en el chat del cliente ("OPERACIÓN SIN CONFIRMAR … revisá el historial") y
  emite `platform_op` por socket al panel.
- **Panel:** nueva sección **"🔁 Operaciones plataforma"** (sólo admin general, sólo cuando
  `FEATURES.api && !tasks`): filtros Sin confirmar / Fallidas / En vuelo / Hechas / Todas, badge
  con las `unknown`, botón **Conciliar** (`POST /api/admin/platform-ops/:reference/reconcile` →
  vuelve a buscar en el historial: figura → hecha; no figura → fallida, se puede rehacer).
  `GET /api/admin/platform-ops?status=&username=&count=1`. Además las clases del `<body>` ahora
  salen de las capacidades (`platform-manual` sólo manual; `platform-noextras` sin netwin;
  `platform-norollover`; `platform-nobalance` sólo manual) y `nbRolloverWrap`, los tiles del
  cajero y las cards de rollover/reembolsos usan `_platformFeatures()`. `/api/admin/me` y
  `/api/auth/verify` mandan `platformFeatures`.
- **PWA:** `/api/public/config` suma `features` y `noSso`; `platformmode.js` expone
  `VIP.platform.noSso()`/`hasBalance()`; `enterCasino` abre pestaña si `isManual() || noSso()`;
  en mijoker el saldo se ve y el polling sigue. SW v131 / admin-sw v65.
- **Notificaciones:** la plantilla/plan/reglas de reembolso se apagan por `!FEATURES.stats`
  (`notificationRoutes.js`, `notificationRulesService.js`), no sólo por modo manual.
- **Tests:** nuevo `scripts/test-mijoker-adapter.js` (API falsa en memoria + PlatformOp falso,
  46 chequeos: contrato, alta/candado de registro, duplicate, timeout con/sin acreditación,
  4xx, historial caído → `unknown_outcome` sin segunda llamada, hermanas con el mismo monto,
  pending vencida, carga con bono, lecturas/clave/ping). Pasan también `test-ganamos-adapter`,
  `check-tdz` y `node --check` de todo lo tocado.
- **Pendientes del modo mijoker (el owner, antes de prender):**
  1. Conseguir de la plataforma la **URL base real** de la Operator API, el **token Bearer**, el
     **nombre del agente** (`agentName` del alta) y la URL de juego para el cliente. Cargar en SSM:
     `MIJOKER_API_URL`, `MIJOKER_API_TOKEN`, `MIJOKER_AGENT_NAME`, `MIJOKER_PLAY_URL`
     (opcionales `MIJOKER_MAX_RPM`, `MIJOKER_TIMEOUT_MS`, `MIJOKER_PLAYER_CACHE_MS`,
     `MIJOKER_IN_FLIGHT_MS`). Como **propiedad EB** (se lee al require): `PLATFORM_MODE=mijoker`
     y, si el registro público tiene que quedar cerrado, `MIJOKER_PUBLIC_REGISTER=0`.
  2. Probar en orden: boot dice "Plataforma MIJOKER"; "Probar conexión" del panel (`ping`) da
     OK; crear usuario desde el panel → aparece en la plataforma; carga chica desde el panel →
     saldo sube y la fila queda `done` en "Operaciones plataforma"; retiro; cambio de clave;
     registro público con username nuevo y con uno existente (tiene que rebotar).
  3. Mirar el log del primer `balance-history` real: la doc no dice el formato de `operations`
     ni el orden de los ítems; el cliente tolera 400 sin el parámetro y ordena por `createdAt`.
  4. Seeds y textos `/sys_*` siguen diciendo "GANAMOS": poner `BRAND_NAME` y editar en COMANDOS
     los que nombren a la sala si la copia tiene otro nombre.

## Sesión 2026-10-19

### 230. Reembolso semanal: PROGRAMAR el primer aviso y repartir a los clientes en TANDAS (cada cliente con su plazo completo) + "Soltar la próxima tanda ahora"
- **Pedido (captura de Telegram de un encargado):** "al darle publicar notifica a los 202 usuarios de
  una y explota toda la app, y como no hay API es más lento. ¿Hay forma de agregar lo de programar y
  mandar por tandas?" Owner: que se corrija y que **no se pierda ningún cliente**.
- **Por qué pasaba:** al publicar, los 202 `WeeklyRefund` nacían disponibles con el MISMO `expiresAt`
  (publicación + 48 h) y el motor de avisos les escribía a todos en un minuto → todos reclamaban a la
  vez y los agentes (que cargan a mano en GANAMOS) quedaban tapados. Repartir sólo los AVISOS no
  alcanzaba: un cliente de una tanda tardía habría perdido horas (o todo) de su plazo.
- **Diseño (sobre el #215, sin tocar la mecánica del reclamo ni la reference):**
  - `WeeklyRefund.part` + **`availableAt`**: cada cliente queda en una tanda con su hora. Hasta
    `availableAt` NO se le avisa, NO ve el reembolso en la app (`/status` lo filtra) y NO puede reclamar
    (`/claim` → 409 `notYet` "te avisamos el dd/mm hh:mm"). **Su `expiresAt` = `availableAt` + horas del
    comando** → cada tanda tiene su plazo COMPLETO. Filas sin `availableAt` (anteriores) = disponibles
    (`_wrfAvailable(now)` = `availableAt null | ≤ now`).
  - `RefundBatch.publishAt` (null = al publicar), `parts` (1–20), `partGapMinutes` (5 min–7 días),
    `partsPlan[]` (index, count, total, availableAt, expiresAt, releasedBy); `expiresAt` del lote = el de
    la ÚLTIMA tanda. Reparto round-robin (`_wrfPlanParts`): tandas parejas y mezcladas por equipo.
    Fecha en el pasado = ahora. Hora Argentina (`_wrfParseAt`, mismo criterio que el cronograma).
  - **Motor de avisos:** sólo reclama filas ya disponibles; el lote cierra los avisos (`notifyDone`)
    recién cuando no queda ninguna fila en tanda futura. Una instancia caída no pierde tandas: el tick
    de 60 s las levanta cuando llega su hora.
  - **`POST /api/admin/weekly-refund/batches/:id/release-next`** (admin general): la tanda que sigue
    sale YA (`availableAt` = ahora, `expiresAt` = ahora + horas) y se avisa en el acto; `partsPlan`
    guarda quién la soltó. Para cuando los agentes terminan antes.
  - `POST …/preview` y `POST …/batches` aceptan `publishAt`, `parts`, `partGapMinutes` y devuelven
    `schedule` (plan por tanda). `GET …/batches` suma `publishAt/parts/partGapMinutes/partsPlan`,
    `programados` (clientes en tandas por salir) y `nextPartAt`. `_wrfAdmin` expone `part`,
    `availableAt`, `scheduled`; `_wrfPublic` `availableAt`.
- **Panel (admin-sw v64):** en "Subir la planilla", bloque "📅 CUÁNDO SE AVISA Y EN CUÁNTAS TANDAS"
  (primer aviso ahora / programar fecha-hora AR · dividir en 1–20 tandas · cada N horas/minutos) con
  explicación en vivo; la vista previa muestra la tabla de tandas (clientes, se avisa, vence) y el botón
  pasa a "📅 Programar"; cada semana cargada muestra "N tandas cada X · primer aviso …", "ver tandas",
  chip "📅 En tandas por salir" y el botón **▶️ Soltar la próxima tanda** (admin general); en el detalle
  el estado "📅 Programado (tanda N) · se avisa …"; el cartel del chat dice que el cliente está en una
  tanda y cuándo se le avisa. La PWA no cambia (sólo deja de ver lo que todavía no salió).
- **Validado:** `node --check` (server, modelos, admin.js, admin-sw) ✅, `check-tdz` ✅,
  `test-weekly-refund` ✅, **`test-weekly-refund-flow` ✅ (50 chequeos: 16 nuevos — plan de tandas, 400
  sin separación, programado no avisa ni se ve ni se reclama, listado con programados, tanda 1 avisada y
  reclamable con la 2 sin tocar, soltar la próxima con plazo nuevo, 403/400, fecha pasada = ahora)**,
  `test-ganamos-adapter` ✅, HTML del panel 785/785 divs e ids únicos. Sin server local. **Back necesita
  redeploy.**
- **Probar en deploy:** subir una planilla de prueba con 4 usuarios en 2 tandas cada 5 min programada a
  +3 min → nadie recibe nada hasta la hora; a los 3 min reciben 2 (y sólo esos ven la barra verde); a los
  8 min los otros 2 con su plazo entero; "Soltar la próxima tanda" en una semana con tandas futuras.
  Para la semana real de 202: p. ej. 4 tandas cada 2 h (≈50 por tanda).

## Sesión 2026-10-16

### 229. Programar desde "✉️ Redactar notificación" + calendario con TODAS las notificaciones (réplica #191 de AUTOREEMBOLSOSjygactivo)
- **Owner:** que el compositor (aviso simple sin regalo) también se pueda programar por fecha, que
  eso aparezca en el calendario, y que el 📅 Cronograma muestre TODAS las notificaciones. Igual en
  los 7 repos.
- **Backend:** `src/routes/notificationRoutes.js`: el handler de `POST /api/notifications/send-batch`
  pasó a `sendBatchPush(body)` (stub de `res` → `{http, body}`), la query del segmento a
  `_pushSegmentQuery` y hay `countPushSegment`; exportados en el router. `ScheduledCampaign.kind` =
  `'lote' | 'push'` (+ `manual`, `parts.note`). Cronograma: `SCHED_ADAPTER.sendPush/countPush`;
  `POST /api/admin/cronograma` acepta `kind:'push'` (`{title, body, segment, batchSize, usernames}`,
  sin tandas: sale en lotes de N con pausa de 1,5 s); `_schedRunPart` recorre los chunks hasta
  `remaining = 0` y guarda `note`; `PUT` edita `payload.body` para push.
- **Calendario con todo (`GET /api/admin/cronograma?month=`):** además de las campañas, ítems de
  sólo lectura: lotes enviados A MANO (✋), plantillas automáticas habilitadas (`ScheduledNotif`, 🤖)
  y envíos manuales del compositor (hook `setPushLogHook` → campaña push `manual:true`; lotes
  sucesivos del mismo aviso en 6 h se acumulan). Históricos del compositor previos no existen.
- **Panel (admin-sw v63):** en "Redactar notificación", bloque "📅 Cuándo sale" (ahora / programar
  fecha-hora AR); los botones de enviar pasan a "📅 Programar…". En el cronograma: ícono por tipo
  (🎁 lote · 📱 push · 🤖 automática · ✋ a mano), filas de sólo lectura con "🔎 Ver lote", leyenda.
- **Validado:** `node --check` OK, HTML balanceado. **PROBAR:** programar un aviso a +2 min desde
  el compositor y ver la chip 📱; mandar un lote a mano desde el compositor y ver ✋ en el día.

### 228. 📅 CRONOGRAMA: campañas programadas (fecha/hora AR), calendario mensual, tandas, rangos de días/fechas y comparativo semanal (réplica #190 de AUTOREEMBOLSOSjygactivo)
- **Owner:** "entrar a principio de mes, preparar todas las campañas (bonos, regalos, avisos, activos,
  inactivos, fechas fuertes), revisar todo y dejar el mes completo programado". Igual en los 7 repos.
- **Diseño (plataforma GANAMOS):** CAPA encima de los lotes, sin tocar la mecánica del regalo.
  `ScheduledCampaign` (`src/models/ScheduledCampaign.js`) guarda el MISMO body que acepta
  `POST /api/admin/notif-batches` (`payload`) + `parts[]` (tandas: `runAt`, `status`, `usernames`,
  `batchId`, `count`, `error`). El cuerpo del POST se extrajo a **`_createNotifBatchFromBody(body,
  user)`** (stub de `res` → `{http, body}`); el endpoint real sólo la llama y el programador la usa
  tal cual (código, tope, claim, motor de envío: todo vale igual para lo programado).
- **Programador `_schedTick` (60 s, cada instancia):** claim atómico por tanda (`findOneAndUpdate`
  posicional `scheduled → sending`), crea el lote, marca `sent` (batchId, code, count) o `error`
  (texto visible + Telegram si está configurado). Tanda `sending` colgada >15 min → `error`.
  **Tandas:** la audiencia se resuelve UNA vez al correr la primera y se reparte round-robin en N
  listas sin repetir (el cupo limita el total); cada tanda sale como lote `audienceType:'list'`. En
  modo código la 1ª usa el código elegido y las demás generan uno propio. Estado derivado: scheduled
  | sending | sent | paused | error | cancelled. Reanudar reprograma tandas vencidas a +2 min.
- **Rangos:** este repo no tiene segmento fino: el rango va sobre la audiencia "inactivos" (`_notifInactiveRange`): `audienceDaysMax` ("sin entrar entre X y Y días") o `dateFrom/dateTo` ("último ingreso entre fecha y fecha", hora AR). `NotifBatch` suma `audienceDaysMax/dateFrom/dateTo/audienceLabel` y el historial muestra el texto.
- **Endpoints** (prefijo `/api/admin/cronograma`, no `campaigns` que es de publicistas): `GET ?month=`,
  `GET /:id`, `POST` ({name, payload, runAt | parts:[{runAt}]}; estima la audiencia HOY y rechaza
  si queda vacía), `PUT /:id` (nombre, título, mensaje, notas, fechas de tandas no enviadas), `POST
  /:id/pause|resume|run-now|duplicate`, `DELETE /:id` (si nada salió se borra; si ya salió una tanda,
  cancela las pendientes y queda en el historial), `GET /api/admin/cronograma-report?month=`.
- **Comparativo:** entran TODOS los NotifBatch del mes. Por lote: avisados, les llegó, canjearon,
  acreditados, usaron el bono, **cargaron en 48 h** (clientes y $ reales), conversión =
  cargaron/avisados, costo = bono $ + fichas, x = $ cargado / costo. Semanas por día del mes (1–7,
  8–14, 15–21, 22–28, 29+). Recomendaciones heurísticas (lotes ≥30 destinatarios): REPETIR (top 3),
  REVISAR (≤ mitad de la mediana), mejor franja horaria, mejor regalo, mejor segmento, mejor vs
  peor semana.
- **Panel (admin-sw v62):** en el formulario `nb*` (ids propios: `nbAudienceDaysMax`, `nbDateFrom/To`; bloque "📅 Cuándo sale" con ids `giftBatch*` compartidos con el JS), bloque "📅 Cuándo sale" (ahora / programar fecha-hora AR,
  dividir en 1–12 tandas con una hora por tanda; sin tandas para código público) — el botón pasa a
  "📅 Programar" y manda `{name, payload, parts}` al cronograma. En la audiencia: "hasta Y días
  (opc.)" y "o entre fechas". Sección nueva **📅 Cronograma**: calendario del mes (chips por tanda
  por estado, tocar un día filtra), lista con Editar / Pausar-Reanudar / Enviar ahora / Duplicar /
  Eliminar, "ver lote", tarjeta de edición y "📊 Comparativo del mes".
- **Validado:** `node --check` OK (server.js, admin.js, admin-sw, modelos), HTML balanceado, rutas
  después de `authMiddleware` (TDZ). Sin runtime. **PROBAR tras deploy:** programar un lote de prueba
  a +2 min (1 tanda y 3 tandas), pausar/reanudar, duplicar, borrar; abrir el comparativo del mes.

## Sesión 2026-10-15

### 227. Tope PROPIO por lote: "100% hasta $X y el resto al Y%" configurable en cada lote (réplica #189 de AUTOREEMBOLSOSjygactivo)
- **Owner:** que un lote con bono % se pueda limitar ESE bono: hasta cierto monto el % completo y
  el resto a otro %, en la carga automática por banco y en la manual, marcando el bono usado.
- **Antes:** el % de lote usaba sólo el tope GLOBAL del bono de primera carga / instalar la app
  (réplica #172). Ahora cada lote puede traer el suyo; vacío = global.
- **Modelos:** `NotifBatch.capARS` / `capExcessPct` y `PromoBonus.capARS` / `capExcessPct` (null =
  global; `capARS` 0 = sin tope; `capExcessPct` 0 = el excedente no recibe bono).
- **Backend (plataforma GANAMOS):** `_loteCfgFor(src, globalCfg)` devuelve el tope efectivo con
  la forma de config que usa ESTE repo; lo usan los hooks de carga (banco automático y manual) en
  `_loteBonusAmount` / `_loteCapTxt`, el texto al cliente y el `capTxt` del cartel del agente. El
  claim del lote devuelve `capARS/capExcessPct`; al activar el bono se copian del lote;
  `POST /api/admin/notif-batches` los valida (0–100M / 0–200) sólo para % (si mandan sólo el %
  excedente, el tope se fija al global de hoy). Marcar usado / contar usos: sin cambios.
- **Panel (admin-sw v60 → v61):** bloque "💰 Tope de ESTE bono" (ids `nbCapARS` / `nbCapExcess`, ejemplo en vivo `nbCapHint`) debajo del monto; el historial de lotes muestra "tope $X +Y% resto" / "sin tope".
- **Validado:** `node --check` OK (server.js, admin.js, admin-sw, modelos); HTML del panel
  balanceado. Sin runtime. Redeploy (back + panel). **PROBAR:** lote 100% automático con tope
  $20.000 y 10% resto → carga de $30.000 = $21.000 de bono (auto y manual), bono usado; lote sin
  tope propio → sigue el global.

## Sesión 2026-10-13

### 226. Webhook hgcash: con secreto en el panel, el de AWS (SSM) deja de valer (réplica PAUTANUEVAsantino #323)
- Owner: tras cambiar token + secreto a una cuenta hgcash nueva seguían entrando (y auto-cargándose)
  movimientos de la cuenta VIEJA: la firma se aceptaba con el secreto del panel O el de SSM.
- `_hgcashWebhookSecrets()`: si hay secreto en el panel → SOLO ese; sin secreto en el panel → el de
  SSM. Recuadro 🔐 del panel: "el de AWS ya NO se acepta". admin-sw bump.
- ⚠️ No cubre dos cuentas bajo el MISMO usuario/secreto de hgcash (falta filtro por CBU destino).
  Recomendado además: borrar la URL del webhook en el dashboard de la cuenta vieja.
- `node --check` (server.js, admin.js, admin-sw.js). **Back necesita redeploy.**

## Sesión 2026-10-11 — Banco: "Esa transferencia ya fue acreditada" al anclar una carga a una transferencia con comprobante verificado

### 225. Depositar / Asignar no podían tomar un movimiento en "Match (sombra)" (todas las transferencias con comprobante OK quedaban inasignables)
- **Pedido del owner:** captura del panel con el toast rojo "Esa transferencia ya fue
  acreditada (o la está tomando otro proceso). Refrescá la bandeja." al Depositar eligiendo
  una transferencia de la bandeja; "es un error que sigue pasando". Logs de las 2 instancias
  de EB del 2026-10-11 (BundleLogs): el banco corre en **modo sombra** (decenas de
  `[hgcash] shadow match user=… movement=…`), sin ninguna línea del 409 (no se logueaba).
- **Causa (código, no datos):** en modo sombra el match comprobante↔transferencia NO carga:
  deja el `BankMovement` en `matchStatus:'shadow_matched'`, le avisa al cliente
  (`/sys_comprobante_ok`) y le dice al agente en interno "cargale ese monto en GANAMOS y
  registralo acá con Depositar". El modal Depositar lista la bandeja de pendientes (que
  incluye `shadow_matched`) y, si hay UNA transferencia por ese monto, la propone sola.
  Pero el candado de `/api/admin/deposit` sólo tomaba
  `['pending','no_match','needs_review','error']` → `findOneAndUpdate` no matcheaba → 409
  con un texto que decía "ya fue acreditada" aunque no lo estaba. "👤 Asignar" de la
  bandeja tenía el MISMO filtro en `hgcashAutoCarga({assign})` ("Otro proceso tomó esta
  transferencia"). Resultado: justamente las transferencias YA verificadas contra el
  comprobante eran las que no se podían anclar; el agente terminaba cargando "sin
  movimiento" y el cierre diario las marcaba como diferencia.
- **Fix (server.js):** `BANK_AGENT_CLAIMABLE_STATES` = pending · no_match · needs_review ·
  error · **shadow_matched**, y `_bankAgentClaimFilter(movementId)` que además acepta un
  `claiming` VIEJO (más de `BANK_STALE_CLAIM_MS` = 10 min sin tocarse: proceso caído entre
  el reclamo y la carga; antes quedaba trabado para siempre). Lo usan el anclaje de
  Depositar y la asignación de la bandeja. `_bankReleaseClaim` nunca devuelve a
  `claiming` (un reclamo viejo liberado vuelve a `pending`). Al acreditar, el comprobante
  que había quedado atado por el match en sombra (`matchedComprobanteId`) pasa a
  `bankMatchStatus:'manual_charged'` y el movimiento conserva ese vínculo (la asignación
  lo pisaba con null). Si NO se puede tomar, el 409 ahora dice la verdad según el estado
  real (`_bankClaimFailText`: "ya fue acreditada a @usuario" / "otro proceso la está
  tomando, esperá un minuto" / "marcada como no corresponde, un admin la puede reabrir") y
  queda en el log `[bank] <agente> quiso anclar … estado=…`. Si el movimiento estaba
  matcheado a OTRO usuario y el agente lo ancla a uno distinto, se loguea (no se bloquea:
  el agente manda). `/reopen` (admin general) también destraba un `claiming`.
- **Panel (admin-sw v59):** en la bandeja, "↩️ Reabrir" aparece también para un movimiento
  en "Procesando" (`claiming`), para destrabarlo a mano.
- **Validado:** `node --check` ✅, `check-tdz` ✅, prueba en frío del filtro de reclamo y de
  los textos del 409 ✅. No se puede probar contra Mongo acá. **Back necesita redeploy.**
- **Probar en deploy:** transferencia con comprobante verificado (fila "Match (sombra)") →
  Depositar al cliente con ese monto → la transferencia se propone sola → Depositar →
  OK, la fila pasa a "Cargada manual (manual anclada)". Lo mismo con "👤 Asignar".

## Sesión 2026-10-09 — Comunidad por equipo: detección del inicio del usuario más tolerante + probador en el panel

### 224. "Todo deriva a la misma comunidad de Telegram": revisión completa del camino y endurecimiento
- **Pedido del owner:** "todo está derivando a la misma comunidad de Telegram cuando en
  realidad son de diferentes equipos; que detecte correctamente el inicio del nombre".
- **Revisión (nada mandaba al cliente por fuera del equipo):** todas las salidas a la
  comunidad pasan por `_communityChannelUrl` — `GET /api/config/community` (pill del header
  + ítem del menú, `chat.js`), `/go/comunidad?u=` (fallback y clicks tempranos), la
  mini-encuesta del casino (`ui.js`, usa el href del pill). El SW no cachea `/api/` ni
  navegaciones; la cache de la PWA va por usuario (#213); el JWT lleva `username`. La card
  de la ruleta `_communityRecommendCard` lee `VIP.state.communityLink`, que nadie setea →
  no pinta botones (muerta, inofensiva). "Derivar a Comunidad" del panel es un cambio de
  bandeja del chat, no un link. Conclusión: con la lógica anterior, el cliente caía al
  general cuando (a) el inicio del usuario no coincidía LETRA POR LETRA con el prefijo
  (separadores/mayúsculas/acentos distintos entre lo que escribió el agente en GANAMOS y lo
  cargado como prefijo) o (b) la fila del equipo NO tenía Telegram cargado (cae al general
  por diseño). Ninguna de las dos se podía ver desde el panel.
- **(1) Comparación CANÓNICA del inicio (`_teamNorm`):** username y prefijo se comparan sin
  acentos, en minúsculas y sólo con letras/números (se van espacios, `.`, `-`, `_`, `@`…).
  `MAR_juan`, `Mar.Juan`, `mar-juan`, `marjuan` y `Márcelo` son del prefijo `mar`; el
  prefijo cargado como `ARG-` agarra `arg_pepe` y `argpepe`. Sigue ganando el prefijo MÁS
  LARGO (por largo canónico) y el equipo tiene que estar AL INICIO (`juan.mar` → nada).
  `getTeamsConfig` agrega `key` (prefijo canónico) y descarta prefijos que normalizan a
  vacío; `resolveTeamForUsername` calcula la key al vuelo si la config es vieja.
  `resolveTeamLoose` (login) también acepta la forma canónica en sus candidatos.
- **(2) El username de la sesión sale de la BASE:** `authMiddleware` pone en `req.user` el
  `username` vigente del `User` (antes el del token, emitido hasta 90 días antes).
- **(3) Fuente del link:** `_communityChannelResolved(team, teamsCfg, communityCfg?)` →
  `{url, source}` con `source` ∈ `equipo | general | comunidad | legacy | ''`;
  `_communityChannelUrl` es ahora un wrapper. `/api/config/community` devuelve además
  `teamName` y `communitySource`, y loguea `[teams] comunidad para <user>: equipo=… fuente=…`
  (una línea por login / apertura del menú); `/go/comunidad` loguea igual.
- **(4) Probador en el panel (admin-sw v58):** `GET /api/admin/teams/resolve?username=`
  (admin general) + bloque "🔎 Probar con un usuario" al pie de la card Equipos: muestra el
  equipo detectado (misma regla ESTRICTA que la app), el usuario de la base si existe, la
  forma canónica, la comunidad que abre la app y su fuente, el WhatsApp del login, y avisa
  en naranja si el equipo detectado NO tiene Telegram (cae al general) + la lista de
  equipos sin Telegram propio.
- **Validado:** `node --check` (server.js, admin.js, admin-sw.js) ✅, `check-tdz` ✅, prueba
  en frío con las funciones REALES extraídas de server.js (31 casos: separadores, acentos,
  prefijo más largo, equipo al final, config vieja sin `key`, loose único/ambiguo, fuente
  equipo → general → card → legacy → nada) ✅. **Back necesita redeploy.**
- **Qué hacer en el deploy:** panel → COMANDOS → Equipos → probar con un usuario REAL de
  cada equipo. Si dice "fuente: Telegram GENERAL" con equipo detectado → falta el Telegram
  en la fila de ese equipo. Si dice "Ningún equipo coincide" → el prefijo cargado no es el
  inicio real de los usuarios de ese equipo (corregirlo en la fila). En los logs:
  `[teams] comunidad para …`.

## Sesión 2026-10-07 — hgcash desde el PANEL: credenciales cifradas + reenvío de avisos a otras páginas (réplica #320/#326 del gemelo)

### 223. Aplicada tal cual `AUTOGIROXcompartido/docs/ESPEC-HGCASH-PANEL.md` (los 6 bloques; acá no había nada de eso)
- **Origen:** espec portable del gemelo AUTOGIROXcompartido (WORKLOG #320 credenciales y #326
  reenvío, 2026-10-06). Se verificó antes que en este repo NO existía ninguna parte (ni
  `setTokenOverride` ni `/api/admin/hgcash/credentials` ni las cards): se copió todo.
- **(1) `src/services/hgcashService.js`:** `setTokenOverride` / `getTokenSource` /
  `getToken()` (panel > SSM); `getAccounts(withToken)` prueba un token nuevo sin pisar el
  vigente. Todas las llamadas ya usaban `getToken()`/`_headers()`.
- **(2) server.js, bloque #320 (antes del fan-out):** `Config['hgcashCredentials']` con
  token y secreto CIFRADOS (AES-256-GCM, clave = sha256(JWT_SECRET + sal)); `_loadHgcashCredentials`
  a los 8 s del arranque y cada 60 s por instancia; `_hgcashWebhookSecrets()` = panel + SSM.
  El webhook acepta la firma con CUALQUIERA de los dos (cambio de cuenta sin perder avisos)
  y loguea el origen de los rechazos (#277 del gemelo). Fail-closed en producción sin
  ningún secreto. ⚠️ Si cambia `JWT_SECRET`, lo guardado no se descifra → se usa SSM y la
  card lo avisa.
- **(3) server.js, bloque #326:** el fan-out viejo (una sola `HGCASH_FANOUT_URL`) pasa a
  destinos desde el panel: `Config['hgcashFanout'].urls` (hasta 5, sólo https, sin
  localhost/IP privada/credenciales, nunca la URL propia); si ese Config existe manda el
  panel (lista vacía = no reenviar), si no vale `HGCASH_FANOUT_URL` (default autoreembolsos,
  `off` apaga). Cache 30 s. Anti-círculo: un aviso que llega con `X-Forwarded-By` no se
  reenvía. Stats por destino en memoria (`_hgcashFanoutStats`).
- **(4) Endpoints (admin general):** `GET/POST/DELETE /api/admin/hgcash/credentials`
  (el POST PRUEBA el token contra `GET /accounts` antes de guardar y limpia el `accountId`
  cacheado, #53) y `GET/POST/DELETE /api/admin/hgcash/fanout`. `GET /api/admin/hgcash/config`
  → `secretConfigured` mira panel o SSM.
- **(5/6) Panel (admin-sw v57):** en Comandos → Banco automático, cards "🔐 Cuenta hgcash
  conectada (token y secreto)" (estado: token en uso PANEL/AWS/NINGUNO, secreto, último
  cambio, aviso si no se pudo descifrar; "Probar y guardar", "Volver a usar AWS (SSM)") y
  "🔁 Reenviar los avisos de hgcash a otras páginas" (una URL por línea, URL propia para
  cargar en la otra, último resultado por destino). `loadHgcashConfig` las carga; la línea
  de estado dice "falta el secreto del webhook: cargalo abajo o en SSM".
- **Para GANAMOS en particular:** con esto `HGCASH_API_TOKEN`, `HGCASH_WEBHOOK_SECRET` y
  `HGCASH_FANOUT_URL` pueden no estar en SSM (ARCHITECTURE §0.2 actualizado). Si GANAMOS NO
  comparte la cuenta hgcash con otra página, guardar la lista de reenvío VACÍA desde el
  panel (o `HGCASH_FANOUT_URL=off`): sin nada, el default sigue reenviando a autoreembolsos.
- **Validado:** `node --check` (hgcashService.js, server.js, admin.js, admin-sw.js) ✅,
  `check-tdz` ✅, HTML del panel 734/734 divs e ids únicos, prueba en frío de
  `_credEncrypt/_credDecrypt` (ida y vuelta, otro JWT_SECRET falla, sin JWT_SECRET no cifra)
  y de `_normalizeFanoutUrl`/`_fanoutUrlKey` (12 casos) ✅. Sin server local.
- **Probar en vivo (tras subir la versión):** (1) panel → Comandos → Banco automático: las
  dos cards nuevas con el estado (token AWS/panel/ninguno); (2) pegar un token inválido →
  "hgcash rechazó ese token" y no cambia nada; token válido → lista la cuenta y el saldo
  hgcash del panel se actualiza; (3) transferencia real → el webhook entra (firma con el
  secreto del panel o de SSM) y la auto-carga queda en Pendientes GANAMOS; (4) reenvío: con
  una URL cargada, tras una transferencia la card muestra "✅ último reenvío OK" y el
  movimiento aparece en la otra página; con la lista vacía, nada se reenvía; (5) "Volver a
  usar AWS (SSM)" en las dos cards vuelve al estado anterior; (6) en el log del arranque no
  tiene que aparecer "credenciales del panel NO se pudieron descifrar".

## Sesión 2026-10-02 (8ª) — Fuera el cartel "Verificá tu teléfono" del inicio

### 222. La verificación por SMS se pide sólo al retirar, no con un cartel fijo
- **Pedido (captura):** el cartel dorado "¡Atención! Verificá tu teléfono" arriba de todo
  "es lo que más ocupa" y hace que se pierda el chat. Que aparezca cuando quiera retirar.
- **Cómo estaba:** `refreshVerifyPhoneBanner` (auth.js) lo mostraba a todo usuario con
  `phoneVerified !== true`. El retiro YA pedía la verificación en su propio modal
  (`withdraw.js`: sin teléfono verificado pasa al paso `otp-phone` — número + código SMS —
  antes de procesar) y el server la exige en sus gates.
- **Cambio (SW v130):** `refreshVerifyPhoneBanner` deja el cartel SIEMPRE oculto. El HTML
  y el botón quedan (los referencian auth.js y el colapsado del menú), sin uso visible.
  No cambia nada del retiro ni del backend.
- `node --check` ✅. Solo front.

## Sesión 2026-10-02 (7ª) — PÁGINA CASINO: abre GANAMOS aparte y ya no reemplaza la app

### 221. Fix: el botón del casino abría la pestaña nueva Y ADEMÁS reemplazaba la app
- **Pregunta del owner:** "cuando abre la página ¿se reemplaza la que está o se abre una
  aparte? Quiero que abra una aparte."
- **Bug encontrado (venía de #190):** `enterCasino` en modo manual hacía
  `window.open(url, '_blank', 'noopener')` y después `if (!win) window.location.href =
  url`. Con `noopener`, `window.open` devuelve `null` aunque la pestaña se abra → el
  "respaldo" corría SIEMPRE: GANAMOS se abría en otra pestaña y la app también navegaba a
  GANAMOS (el cliente perdía el chat y tenía que volver atrás).
- **Fix (`ui.js`, SW v129):** helper `VIP.ui._openInNewTab(url)` — crea un
  `<a target="_blank" rel="noopener noreferrer">` y lo clickea dentro del gesto del
  usuario. Abre siempre aparte, no lo frena el bloqueador de pop-ups y no depende de un
  valor de retorno. Sin respaldo que reemplace la página: la app nunca se pisa.
- `node --check` ✅. Solo front (no necesita reiniciar el server, sí subir la versión).
  **Probar:** tocar PÁGINA CASINO AQUÍ → GANAMOS en otra pestaña y la app sigue en su
  lugar; en la app instalada, GANAMOS abre en el navegador y la app queda atrás.

## Sesión 2026-10-02 (6ª) — Limpieza tras el primer deploy en AWS: comandos huérfanos + log de arranque sin ruido

### 220. COMANDOS marca y deja borrar los `/sys_*` que no son de este proyecto; fuera dos avisos falsos del boot
- **Contexto (#219):** el log mostró que entre las 03:08 y las 03:28 UTC el entorno corrió el
  código de OTRO proyecto (login a JUGAYGANA) contra la base de GANAMOS. Ese código
  siembra sus propios `/sys_*`; con este repo quedan huérfanos (nadie los usa) y desde el
  panel no se podían borrar (el 🗑️ de un `/sys_*` sólo lo vacía, #152).
- **Comandos huérfanos:** `_knownSysCmds` = los nombres que ESTE código siembra (los 35 de
  `systemCmds`; verificado que todo `/sys_*` que el código usa está sembrado). Al arrancar
  se loguea `⚠️ N comando(s) /sys_* que este proyecto NO usa: …`. `GET /api/admin/commands`
  los marca `unknown:true`; el panel (admin-sw v56) les pone el cartel naranja "⚠️ NO ES DE
  ESTE PROYECTO — se puede borrar" y el 🗑️ los BORRA de verdad (sólo admin general). Los
  `/sys_*` propios siguen como siempre (borrar = vaciar).
- **Ruido del arranque, eliminado:** (a) "ALLOWED_ORIGINS no configurado en producción"
  salía siempre (se evaluaba antes de cargar SSM) y desde #219 ya no aplica; (b)
  `validate: { keyGeneratorIpFallback: false }` en dos limiters: la opción es de
  express-rate-limit 8.x y con la 7.5.1 del lockfile imprimía un `ValidationError
  ERR_ERL_UNKNOWN_VALIDATION` en cada boot (la nota de #123 que decía "con 7.5.1 es válida"
  estaba mal). Sin la opción no hay aviso.
- **Aclaración sobre #219:** el `JWT_SECRET` corto (30 caracteres) era del arranque con la
  config del OTRO proyecto (`/autoreembjyg/prod`); en los arranques de GANAMOS no aparece
  el aviso → el de GANAMOS tiene 32+.
- **Queda del lado del owner (no es código):** en Elastic Beanstalk → Configuration →
  Environment properties quedaron variables del proyecto del que se clonó el entorno
  (Firebase se inicializa ANTES de cargar SSM, o sea que su credencial está ahí; el login a
  JUGAYGANA funcionaba, o sea que `PLATFORM_USER`/`PLATFORM_PASS` siguen cargadas en EB o
  en SSM). Dejar sólo `SSM_PATH`, `AWS_REGION`, `NODE_ENV` (+ Firebase si se la quiere
  ahí) y borrar el resto.
- `node --check` ✅, `check-tdz` ✅. Sin server local.

## Sesión 2026-10-02 (5ª) — Primer deploy en AWS: el login fallaba por CORS (el sitio se bloqueaba a sí mismo)

### 219. Mismo origen siempre permitido en CORS + canal propio del adapter de Redis
- **Síntoma (owner, deploy en Elastic Beanstalk):** el panel devolvía "Algo salió mal" y la
  web "Error de autenticación" al entrar, con usuario y clave correctos.
- **Diagnóstico (logs de las 2 instancias):** arranque sano (14 parámetros de
  `/ganamos/prod`, Mongo conectado, MODO MANUAL, admin verificado) y en cada intento de
  login `CORS bloqueado para origen: https://ganamos.eba-….elasticbeanstalk.com`. El
  navegador manda la cabecera `Origin` también en los POST del propio sitio, y el CORS
  sólo aceptaba lo listado en `ALLOWED_ORIGINS` → entrando por una URL no listada (la de
  EB), el sitio se rechazaba a sí mismo. El comentario del código decía "same-origin
  siempre pasa", pero eso sólo era cierto para requests SIN cabecera Origin.
- **Fix (server.js):** `corsOriginAllowed(origin, req)` — si el host del `Origin` es el
  mismo `Host` al que llegó el request, se permite sin mirar la lista (no es un pedido
  cruzado; un sitio ajeno no puede falsear esas cabeceras desde un navegador).
  `ALLOWED_ORIGINS` queda para orígenes realmente distintos (ej. `www.` vs sin `www.`).
  El CORS de Express y el de Socket.IO pasaron a la forma delegate `(req, cb)` para tener
  el request; se fue `corsOriginFn`. Probado en frío (12 casos: EB, dominio propio, Host
  con puerto, sitio ajeno, dominio parecido, Origin "null"/inválido, lista).
- **De paso — Redis compartido entre proyectos:** el log muestra el adapter de Redis
  activo y este entorno se clonó de otro proyecto. `createAdapter` usaba el canal por
  defecto (`socket.io`) y el pub/sub de Redis NO se separa por número de base → dos
  proyectos en el mismo Redis se cruzan los eventos de socket (la sala `admins` de uno
  recibe mensajes del otro). Ahora el canal es `socket.io:<dominio de PUBLIC_BASE_URL>`.
  ⚠️ La nota de #146 ("base lógica /1, sin cruce") era incorrecta para el pub/sub.
- **Otros hallazgos del log (sin tocar código):** el aviso `ALLOWED_ORIGINS no configurado`
  sale SIEMPRE al arrancar aunque esté en SSM (se evalúa antes de cargar SSM: es ruido);
  el `ValidationError keyGeneratorIpFallback` de express-rate-limit es el ruido conocido
  de #123; entre 03:08 y 03:28 UTC el entorno corrió el código de OTRO proyecto (login a
  JUGAYGANA) contra la base de GANAMOS → pueden haber quedado comandos `/sys_*` y datos
  sembrados por ese código: revisar COMANDOS.
- `node --check` ✅, `check-tdz` ✅. **Necesita redeploy.** Sin redeploy, el atajo es
  agregar la URL de EB a `ALLOWED_ORIGINS` y reiniciar.

## Sesión 2026-10-02 (4ª) — Marca: el panel pasa a "ADMIN GANAMOS" y los SMS dejan de decir VIPCARGAS

### 218. Título/manifest/login del panel → GANAMOS; SMS de verificación con la marca y el dominio del deploy
- **Reporte del owner (captura del deploy en AWS):** la pestaña del panel decía "ADMIN
  VIPCARGAS". Era un resto a propósito del #161 ("sólo lo ve el staff"); ahora se cambia.
- **Panel (admin-sw v55):** `<title>` y metas → **ADMIN GANAMOS**; `manifest.json` (nombre
  de la app instalada) → "ADMIN GANAMOS"; el subtítulo del login "Sala de Juegos" →
  "GANAMOS"; título por defecto de las notificaciones del panel; ayuda del logo del chat;
  el ejemplo de link de campaña ya no muestra vipcargas.com y `buildCampaignLink` cae a
  `window.location.origin` (antes a `https://vipcargas.com`) si el server no inyectó la URL.
- **SMS de verificación (encontrado al revisar la marca; pendiente desde #151/#161):**
  `otpService.buildOtpMessage` mandaba "VIPCARGAS: codigo … vipcargas .com" a los clientes
  de GANAMOS. Ahora la marca sale de `BRAND_NAME` (default GANAMOS, pasada a ASCII) y el
  dominio de `PUBLIC_BASE_URL` (con el espacio anti-spam antes del último punto: "GANAMOS:
  codigo de verificacion 123456. Valido 5 min. cargasganamos .com"). Sin `PUBLIC_BASE_URL`
  el SMS sale sin dominio. Lectura lazy (SSM). Test jest actualizado (no se puede correr
  acá: sin node_modules); la función se probó en frío: ASCII puro y < 160 caracteres.
- **Texto al agente:** "Usuario creado en VIPCARGAS, PERO NO en la plataforma" → "…en la web…".
- **Sobre el "Algo salió mal" del login en la captura:** NO es de este cambio. Es el error
  genérico del server; lo más probable es CORS: la URL de Elastic Beanstalk no está en
  `ALLOWED_ORIGINS` (ver ARCHITECTURE §0.2). Se le indicó al owner.

## Sesión 2026-10-02 (3ª) — Reembolso SEMANAL siempre visible arriba del chat ($0 hasta que haya uno)

### 217. La barra "REEMBOLSO SEMANAL" queda fija arriba del chat y marca $0 para reclamar
- **Pedido:** que Reembolsos aparezca del lado del usuario aunque no tenga nada ("0 para
  reclamar" hasta que se cargue el reembolso), que sea sólo el SEMANAL (el único que hay
  en GANAMOS), y que esté arriba del chat, más llamativo, para reclamar desde ahí.
- **Antes (#215):** el cartel sólo aparecía cuando había algo por reclamar o reclamado, y
  vivía dentro de `#homePanel` (se iba con "Ocultar menú").
- **Ahora (PWA, SW v128):** `#weeklyRefundBanner` salió de `#homePanel` y está justo arriba
  de "RETIRAR MI PREMIO" / el chat → siempre visible. Tres estados (`weeklyrefund.js
  _renderBanner`): sin reembolso → "REEMBOLSO SEMANAL · $0 para reclamar" (sobrio, borde
  dorado; el HTML inicial ya trae este estado, así se ve aunque el fetch tarde); con
  reembolso → verde, "$X para reclamar · Semana … · vence en …" + botón RECLAMAR;
  reclamado → "$X RECLAMADO · un agente te lo está cargando" y $0 para reclamar. Tocarla
  abre la pantalla del detalle, que ahora arranca con "DISPONIBLE PARA RECLAMAR $X" (o
  $0). El ítem del menú ☰ pasó a llamarse "Reembolso semanal".
- **Textos:** el aviso `/sys_refund_available` (seed y fallback) y el cartel del agente
  dicen "REEMBOLSO SEMANAL (arriba del chat)" en vez de "REEMBOLSOS" / "menú ☰". En una
  base ya sembrada con #215 el comando conserva el texto viejo: se edita en COMANDOS.
- `node --check` ✅, `check-tdz` ✅, `test-weekly-refund-flow` ✅, humo del front ✅
  (barra en $0, con monto y en "reclamado"). HTML 325/325 divs, ids únicos.

## Sesión 2026-10-02 (2ª) — Comprobante verificado con el banco: aviso al cliente + nota interna "COMPROBANTE OK"

### 216. `/sys_comprobante_ok`: "recibimos tu comprobante, en 1 minuto tenés tu carga" + nota interna explícita al agente
- **Pedido:** cuando la IA + hgcash detectan un comprobante OK y verificado, avisarle al
  agente en interno que está OK y mandarle al cliente un mensaje automático ("estamos
  verificando el comprobante, en 1 minuto tendrá su carga"), editable desde COMANDOS.
- **Cómo estaba:** la IA sola dejaba la nota interna "✅ Comprobante verificado — no es
  duplicado" (sin mensaje al cliente). Con el match del banco: en modo `auto` el cliente
  recibía `/sys_ganamos_carga_pendiente` y el agente "TRANSFERENCIA hgcash DETECTADA";
  en modo `sombra` (el default) el cliente no recibía NADA y el agente veía "MATCH hgcash
  (MODO SOMBRA)".
- **Ahora (`hgcashAutoCarga`, server.js):** comando nuevo **`/sys_comprobante_ok`**
  (seed; variables `{username}`, `${amount}`, `{bonus}`; vacío = no se envía), helper
  `_hgComprobanteOkMessage`. Se manda UNA vez, cuando el comprobante coincide con una
  transferencia que el banco confirmó:
  - **Modo sombra:** se le manda al cliente y la nota interna pasa a "🏦 ✅ COMPROBANTE OK
    — VERIFICADO CON EL BANCO (hgcash): … 👉 Cargale ese monto en GANAMOS y registralo acá
    con Depositar. Al cliente ya se le avisó…".
  - **Modo auto (tarea pendiente en GANAMOS):** reemplaza a `/sys_ganamos_carga_pendiente`
    cuando la carga la disparó un comprobante; la nota interna dice "✅ COMPROBANTE OK —
    VERIFICADO CON EL BANCO … ⏳ PENDIENTE de cargar en GANAMOS". Nunca salen los dos.
  - `/sys_ganamos_carga_pendiente` queda para la transferencia ASIGNADA por un agente
    desde la bandeja del banco (sin comprobante).
- **A propósito NO se manda** con la sola lectura de la IA (sin que el banco confirme la
  transferencia): prometer "en 1 minuto tenés tu carga" por una foto que puede ser falsa o
  de otro banco sería un riesgo. Tampoco si el monto es menor al mínimo, si la
  transferencia ya estaba acreditada (duplicado) o si hay varias que coinciden: ahí sólo
  va la nota interna de siempre.
- **Validado:** `node --check` ✅, `check-tdz` ✅, helper probado en frío (texto default,
  texto editado con variables, comando vacío → no envía). Sin server local. **Probar en
  deploy:** transferir a la cuenta hgcash, mandar el comprobante por el chat → el cliente
  recibe el mensaje y en el chat del panel aparece la nota verde interna.

## Sesión 2026-10-02 — REEMBOLSO SEMANAL POR PLANILLA (subir la planilla → cada cliente reclama → el agente entrega)

### 215. Los reembolsos que se daban a mano por WhatsApp pasan a la web: planilla semanal, cálculo automático, reclamo en la app y "Marcar como entregado"
- **Pedido del owner:** hoy carga los movimientos de la semana en un Google Sheet y un
  Apps Script le manda a Telegram cuánto le toca a cada usuario; los agentes lo entregan
  a mano por WhatsApp. Quiere: subir el archivo los lunes, que calcule solo, que el
  cliente vea el detalle en una sección REEMBOLSOS y toque RECLAMAR (2 días máximo,
  editable desde COMANDOS), que al agente le llegue "$X a reclamar" verificado por el
  sistema (no un mensaje armado por el cliente), con un botón para marcarlo entregado
  cuando ya lo cargó en GANAMOS, y que ahí salga el aviso automático al cliente.
- **Regla de cálculo (la del script, tal cual):** por usuario `neto = Σ deposit − Σ
  withdraw/withdrawal`; BRONCE neto ≥ 50.000 → 3% · PLATA ≥ 100.001 → 5% · ORO ≥ 300.001
  → 10%; menos de 50.000 → sin reembolso; `beneficio = neto × %`. Diferencias con el
  script: el reembolso se redondea a pesos enteros; el usuario se agrupa sin distinguir
  mayúsculas; el equipo sale de la card Equipos (prefijo) y no de un `includes`; los
  rangos son editables desde el panel.
- **Diseño:** se montó sobre lo que ya había — el reclamo con vencimiento de la ruleta
  (#197) y la bandeja Pendientes GANAMOS (#190). Detalle completo (modelos, endpoints,
  flujo, front) en `docs/ARCHITECTURE.md` §0.1. Resumen:
  - **Parte pura** `src/utils/weeklyRefund.js`: parser de la planilla (CSV o celdas
    pegadas; tab/`;`/`,`; encabezado opcional; montos con o sin separador de miles) +
    cálculo + validación de rangos.
  - **Modelos** `RefundBatch` (la semana; `activeKey` único = no se sube dos veces) y
    `WeeklyRefund` (cada cliente; único por lote + usuario).
  - **Backend** (bloque "#215 REEMBOLSO SEMANAL POR ARCHIVO" de server.js): vista previa,
    publicar, listar, anular, rangos, cartel del chat, marcar entregado; del lado del
    cliente `GET /api/weekly-refund/status` y `POST /api/weekly-refund/claim`. El reclamo
    va por `girox.creditGift` con reference `vip-wrf-<semana>-<usuario>` (flow
    `weekly_refund`) → tarea pendiente; el listener de tareas refleja ✅/❌ en el
    WeeklyRefund (`_wrfOnTaskSettled`) y manda `/sys_refund_delivered`.
  - **Avisos:** al publicar, cada cliente con cuenta recibe `/sys_refund_available` por
    chat + push (motor reanudable `_processWeeklyRefundNotifyQueue`, cada 60 s).
  - **PWA (SW v127):** `public/js/weeklyrefund.js` — cartel verde en el inicio "¡Tenés $X
    de reembolso para reclamar!", ítem **Reembolsos** en el menú ☰, pantalla con el
    detalle por semana (cargaste / retiraste / neto / rango / reembolso / vence en…),
    botón RECLAMAR, estados (reclamado, acreditado, vencido) y "¿cómo funciona?".
  - **Panel (admin-sw v54):** sección **💸 Reembolsos semanales** (admin, cargas y
    comunidad; subir/rangos/anular sólo admin general): "Reclamados — por entregar" con
    **✅ Marcar como entregado**, subir planilla con **vista previa obligatoria** (totales,
    resumen por equipo, sin cuenta, filas descartadas), rangos editables, semanas cargadas
    con conteo por estado y detalle filtrable. En el chat del cliente, cartel verde
    "💸 REEMBOLSO RECLAMADO: enviarle $X — ✅ Verificado por el sistema" con el mismo
    botón. En Transacciones vuelve el filtro/tarjeta "Reembolsos".
  - **Comandos nuevos (seed):** `/sys_refund_claim_hours` (48), `/sys_refund_available`,
    `/sys_refund_claimed`, `/sys_refund_delivered`. La migración GANAMOS del boot (pisa
    los `/sys_*` que digan "reembolso") ahora saltea `/sys_refund_*`.
- **Garantías de plata:** el monto sale de la planilla (el cliente sólo manda el id);
  doble toque / dos pestañas → un solo reclamo (reserva atómica); misma semana subida dos
  veces → 409; semana anulada y resubida → quien ya cobró queda afuera y la reference
  repetida no genera otra tarea; marcar entregado dos veces → un solo aviso y una sola
  Transaction; fuera de plazo → vencido.
- **FIX de paso (bug de #207):** al sacar referidos se habían borrado por error las
  semillas de `/sys_roulette_claim_hours`, `/sys_roulette_won` y `/sys_roulette_claimed`
  (#197). En una base ya sembrada seguían existiendo; en una base nueva no aparecían en
  COMANDOS. Restauradas.
- **Lo que NO se hizo (decidir con el owner):** no se lee `.xlsx` directo (hay que
  descargar CSV o pegar las celdas: no hay librería y no hay node_modules para sumarla);
  no hay tarjeta de reembolsos en "Información del Servicio"; la planilla no se conecta
  sola al Drive; al rechazar una tarea de reembolso no sale mensaje al cliente.
- **Validado:** `node --check` en todo lo tocado, `check-tdz` ✅, `test-ganamos-adapter`
  ✅, `scripts/test-weekly-refund.js` ✅ (parser + cálculo, cortes 50.000/100.001/300.001),
  `scripts/test-weekly-refund-flow.js` ✅ (34 chequeos ejecutando el bloque REAL de
  server.js contra una base falsa: permisos, vista previa, publicar, avisos, reclamo con
  doble toque, entrega, vencimiento, anular/resubir, rangos) y una prueba de humo de los
  dos fronts con un DOM mínimo (16 chequeos). HTML: PWA 323/323 divs, panel 725/725, ids
  únicos. **No se pudo levantar el server ni abrir un navegador.**
- **Checklist post-deploy (hacerlo con una planilla de 3–4 filas y un usuario de prueba
  propio antes de la primera semana real):** boot sin errores → panel → Reembolsos
  semanales → pegar filas → Vista previa (ver totales y el usuario) → Publicar → al
  usuario le llega el mensaje y la notificación → app: cartel verde + menú ☰ →
  Reembolsos → RECLAMAR → en el panel aparece en "por entregar", en su chat el cartel
  verde y en Pendientes GANAMOS → Marcar como entregado → le llega "ya está acreditado"
  y en Transacciones figura como Reembolso. Después: anular esa semana de prueba.

## Sesión 2026-10-01 (2ª) — Cartel del login: SÓLO WhatsApp (fuera la comunidad)

### 214. El cartel de acceso del login ya no ofrece la comunidad de Telegram
- **Corrección del owner (captura del deploy):** tocó "No recuerdo mi usuario" y le
  apareció sólo "📣 Comunidad general". "Acá comunidad general no: debería ser WhatsApp
  general, para que se comuniquen ahí y les den atención." El botón de comunidad lo
  había agregado yo en #213 leyendo de más el "o comunidad general" del pedido.
- **Por qué no salía el WhatsApp:** en ese deploy el **WhatsApp general está vacío** en
  la card Equipos (`hasWhatsapp:false`), y el #213 mostraba la comunidad como reemplazo.
  Hay que cargarlo en el panel.
- **Cambio:** `GET /api/config/team` vuelve a devolver sólo WhatsApp (`whatsappUrl`,
  `hasWhatsapp`, `whatsappIsTeam`, `matched`, `teamName`, `general`); ya no expone
  `telegramUrl`/`telegramIsTeam`. PWA: fuera `#teamTelegramLink` y su lógica; textos
  "Escribinos al WhatsApp general…" y botón "Escribir al WhatsApp general". Sin número
  cargado: "Todavía no hay un WhatsApp cargado. Escribinos por el soporte de Telegram
  de arriba." La comunidad por equipo DENTRO de la app (#213) no cambia.
- `node --check` ✅, `check-tdz` ✅, prueba en frío de equipos ✅. SW **v126**, admin-sw
  **v53** (ayuda de la card).

## Sesión 2026-10-01 — Equipos: comunidad por equipo sin fugas + cartel del login con búsqueda tolerante

### 213. Se cierran los huecos del #212 (el owner volvió a pedir la feature con capturas del gemelo: ya estaba hecha, faltaba esto)
- **Pedido:** "según el inicio del usuario encontrar su equipo; si no lo recuerda pone lo
  que recuerda y lo deriva al WhatsApp de su equipo; adentro, 'unirse a comunidad' tiene
  que entrar a la comunidad de SU equipo y no a la de otro; botón 'no recuerdo mi
  usuario' → WhatsApp general o comunidad general; sin coincidencia → general".
  El #212 ya traía la card Equipos, el cartel del login y el Telegram por equipo en
  `/api/config/community`. Revisando el código contra el pedido aparecieron 4 huecos:
- **(1) Fuga a la comunidad de OTRO equipo (`/go/comunidad`):** el pill "Unite a la
  Comunidad" y el ítem del menú arrancan apuntando a `/go/comunidad`, que redirigía
  SIEMPRE al canal de la card Comunidad (ni siquiera al general de Equipos): un click
  antes de que cargue la config mandaba al cliente a otra comunidad. Ahora
  `/go/comunidad?u=<username>` resuelve el equipo y la PWA arma el fallback con el
  usuario logueado (`chat.js _applyCanalUrl`). Sin `u` → general.
- **(2) Cache de la comunidad compartida entre usuarios:** `communityCfgCache`
  (localStorage) no guardaba de quién era → otro cliente en el mismo celular veía el
  canal del anterior hasta que llegara el fetch (y si entraba dentro de los 30 s del
  throttle, ni se refrescaba). Ahora la cache lleva `u` (username), se ignora si no
  coincide (o si es vieja, sin `u`), hay copia en memoria (`_communityCfgMem`, Tor no
  deja usar localStorage) y el throttle se reinicia al cambiar de usuario.
- **(3) "Pone lo que recuerda":** `resolveTeamLoose` (sólo para el cartel del login):
  primero la regla normal (el texto empieza con el prefijo, gana el más largo); si no,
  acepta MENOS que el prefijo o el nombre del equipo ("arg" → argen, "royal" → Royal)
  siempre que apunte a UN único equipo; ambiguo ("ma" con mar y marte) o 1 letra →
  general. Normaliza acentos, mayúsculas, espacios y "@". La comunidad dentro de la app
  sigue usando la regla ESTRICTA (`resolveTeamForUsername`, username completo).
- **(4) Comunidad en el login + textos** (⚠️ el botón de comunidad del login se QUITÓ en
  #214: ahí va sólo WhatsApp)**:** `GET /api/config/team` devuelve además
  `telegramUrl` (equipo → general de Equipos → card Comunidad), `telegramIsTeam` y
  `whatsappIsTeam`. El cartel muestra el botón verde de WhatsApp y debajo "📣 Comunidad
  de <equipo>" / "Comunidad general"; si el equipo no tiene WhatsApp ya no dice
  "Escribir a <equipo>" con el número general (decía mal): dice "soporte general". Si no
  hay WhatsApp pero sí comunidad, ofrece la comunidad. "No recuerdo mi usuario" pasó de
  link subrayado a BOTÓN visible. Título del cartel: "¿Necesitás tu acceso o no podés
  entrar?".
- **Única fuente del link de comunidad:** `_communityChannelUrl(team, teamsCfg,
  communityCfg?)` (server.js, junto a los helpers de equipos). La usan
  `/api/config/community` y `/go/comunidad` (y, hasta #214, `/api/config/team`). Un link de comunidad
  nuevo sale de ahí, nunca directo de `communityConfig`.
- **Panel (admin-sw v52):** ayuda de la card Equipos reescrita (comunidad por equipo,
  general, el Soporte NO se divide por equipo). Sin cambios de lógica en el panel.
- **Validado:** `node --check` (server.js, app.js, chat.js, SWs) ✅, `check-tdz` ✅, y
  prueba en frío de las funciones REALES extraídas de server.js (18 casos: prefijo más
  largo, tolerante único/ambiguo, comunidad equipo → general → card → legacy, URL de
  WhatsApp) ✅. SW PWA **v125**. **Back necesita redeploy.** PROBAR: cargar 2 equipos con
  Telegram distinto + general → entrar con un usuario de cada uno → "Unite a la
  Comunidad" abre la de su equipo (también tocando apenas carga la app); usuario sin
  equipo → general; en el login buscar "arg" → equipo Argentum con WhatsApp y comunidad;
  "No recuerdo mi usuario" → soporte general + comunidad general.
- **Nota:** `/api/config/team` y `/go/comunidad?u=` son públicos: quien conoce un
  prefijo ve el WhatsApp y el link de la comunidad de ese equipo (son datos pensados para
  darle al cliente). No revelan si una cuenta existe.

## Sesión 2026-09-30 (13ª) — Equipos por inicio del usuario: cartel del login "a qué WhatsApp escribir"

### 212. Réplica del gemelo: `Config['teams']`, `GET /api/config/team`, card Equipos en el panel, cartel verde en el login
- **Por qué:** en GANAMOS el username empieza con el nombre del equipo; sin SMS vinculado el
  cliente no puede recuperar la clave solo (y no hay registro público). Ahora en el login
  pone su usuario → se lo deriva al WhatsApp de SU equipo (por prefijo, gana el más largo)
  para que le restauren la clave; si ningún prefijo coincide → WhatsApp general; "No
  recuerdo mi usuario" → WhatsApp general con otro texto (le crean usuario si hace falta).
  El endpoint sólo compara prefijos: no revela si la cuenta existe.
- **Backend:** `getTeamsConfig`, `resolveTeamForUsername`, `buildWhatsappUrl`, `GET
  /api/config/team?username=&mode=forgot` (público), `GET/POST /api/admin/teams` (admin
  general). `/api/config/community` devuelve el Telegram del equipo del usuario (o el
  general de Equipos) si está cargado; si no, el de la card Comunidad.
- **PWA (SW v124):** cartel `#teamAccessBanner` arriba del formulario: usuario + Buscar →
  mensaje + botón "Escribir a <equipo>" / "Escribir al soporte general"; link "No recuerdo
  mi usuario". "Recuperar Contraseña" (SMS) sigue para los verificados.
- **Panel (admin-sw v51):** card "👥 Equipos (por inicio del usuario)" en COMANDOS con
  general (Telegram opcional + WhatsApp) y filas prefijo/nombre/Telegram/WhatsApp.
- `node --check` ✅, `check-tdz` ✅. **Pendiente del owner:** cargar los equipos y el
  WhatsApp general en el panel.

## Sesión 2026-09-30 (12ª) — Cartel del bono por instalar compacto + regla editable desde COMANDOS

### 211. `/sys_install_bonus_pct` / `_tope` / `_excedente` mandan sobre la regla del bono app; cartel de una fila
- **Cartel (#installBonusBanner):** de tres párrafos + aviso largo a UNA fila: 🎁 + "¡100% de
  bono hasta $5.000 en tu próxima carga!" + línea corta "Por instalar la app · por única vez ·
  sobre lo que cargues de más, 20%" + botón "Reclamar". El aviso para registro directo es
  una línea. La regla larga (`installBonusRuleText`) queda oculta.
- **Regla desde COMANDOS:** tres comandos tipo info sembrados con 100 / 5000 / 20.
  `getInstallBonusConfig()` lee Config['installBonus'] y encima aplica los comandos
  (válidos → mandan; cache 30 s). Como cartel, Información del Servicio, modal de pauta,
  modal Depositar, carga automática hgcash y tope del % de lote leen esa función, cambiar
  el comando se refleja en todos lados. Guardar la card del panel también escribe los
  comandos (una sola verdad). SW v123.

## Sesión 2026-09-30 (11ª) — Fix: vuelven el botón PÁGINA CASINO y el cartel del bono por instalar

### 210. Bloques del home borrados por error en #196, restaurados
- **Qué pasó:** al sacar la fila de reembolsos del dashboard (#196) el corte terminó en
  un `</div>` equivocado y se llevó también `.dash-play` (botón "🎰 PÁGINA CASINO AQUÍ"
  + saldo, que en manual va oculto) y el cartel `#installBonusBanner` (bono por instalar
  la app: título, regla, botón Reclamar y aviso de registro directo). El owner lo notó
  por la captura: "falta la página de casino ahí".
- **Fix:** ambos bloques restaurados tal cual estaban en el commit anterior a #196
  (`44b9a22`), en su lugar original dentro de `#homePanel` (dash-play dentro de
  `.home-dash`, el cartel debajo). `installbonus.js` vuelve a encontrar sus ids. SW v122.
- **Lección (para la próxima limpieza):** cortar bloques HTML por rango de líneas
  verificado, nunca "hasta el próximo `</div>` con esta sangría".

## Sesión 2026-09-30 (10ª) — Recordatorios automáticos SIN regalos + pushes de ruleta habilitadas

### 209. Motor `recordatoriosService` (texto puro) + candado de ruleta apagado
- **Pedido:** "reactivar inactivos, que entren a jugar, que no se olviden de su giro… sin
  regalar nada; antes se pausó todo porque regalaba bonos a todos por todos lados".
- **Qué NO se tocó:** los motores con bonos siguen apagados (`INACTIVIDAD_DISABLED`,
  `BONUS_STRATEGY_DISABLED`, `CHARGE_BONUSES_DISABLED`). El motor nuevo no crea
  PromoBonus ni acredita nada: sólo `sendNotificationToAllUsers` con texto.
- **Motor nuevo (`src/services/recordatoriosService.js`, cron cada 30 min, DUERME salvo
  `Config['recordatorios'].isActive`):** (1) **inactivos**: escalera por días sin ENTRAR
  (`lastLogin`): 3/7/14/30 días con título+texto editables, y después uno cada
  `repetirCadaDias` (15); se reinicia cuando vuelve a entrar. (2) **giro disponible**: 24 h
  después de su último giro (y no más de `giroMaxHoras`=48), una vez por ventana, sólo a
  quien puede girar (`canSpin`: usuario de prueba, o app instalada si se exige + cargas
  mínimas). (3) **premio por vencer**: premio por reclamar que vence en ≤ 3 h, con
  `{premio}` y `{vence}`. Candados: horario silencioso 00–09 ART, tope 1 aviso (inactivo+
  giro) por persona y día, idempotencia por `RecordatorioFire.fireKey` (multi-instancia).
- **Pushes de ruleta:** `notificationService.ROULETTE_PUSH_BLOCKED = false` (se exporta);
  `isRouletteText` deja pasar todo y la migración de reglas que borraba menciones a la
  ruleta queda condicionada al flag.
- **Panel (admin-sw v50):** en "Recuperación de inactivos", card "🔔 RECORDATORIOS
  AUTOMÁTICOS (SIN REGALOS)": interruptor del motor, no molestar, tope diario, escalera
  de inactivos (tabla), repetición, aviso de giro (con tope de horas), aviso de premio
  (horas antes), textos editables, estadística de 7 días. `GET/POST
  /api/admin/recordatorios/config` (POST sólo admin general). El motor arranca APAGADO:
  hay que tildar "Motor ENCENDIDO" y guardar.
- `node --check` ✅, `check-tdz` ✅. **Probar en deploy:** encender, poner tu usuario de
  prueba con último login viejo (o esperar 24 h de un giro) y ver el push; en el log
  `[recordatorios] tick: inactivos=… giro=… premio=…`.

## Sesión 2026-09-30 (9ª) — Sin referidos en GANAMOS + ruleta cada 24 h reales

### 207. Referidos eliminados en modo manual (sin API no hay netwin; sin registro público el link no sirve)
- **PWA (SW v120):** fuera el ítem "Mis Referidos" del menú, el modal de referidos, las
  cards "Referidos: 3% mensual" (Información del Servicio y bienvenida por pauta), la
  línea "Sistema de referidos" del welcome de publicista, el autocompletado `?ref=` y el
  botón "Registrarse con código"; el campo de código en el registro queda oculto.
- **Backend:** `/api/referrals/*` responde 404 en manual; seed sin `/sys_referral_pct`
  (la migración GANAMOS lo borra de la base) y la bienvenida sin la línea de referidos
  (marcadores `{referral_pct}`/`referid` en `STALE_RE` → se re-siembra); `/api/public/
  config` sin `referralPct` en manual. `referralRate.js`, controlador y servicios quedan
  para `PLATFORM_MODE=girox`.
- **Panel (admin-sw v48):** `body.platform-manual` oculta el nav "Referidos", el filtro
  y la stat card de comisiones.

### 208. Ruleta: el giro se renueva 24 h REALES después del último giro (no a las 00:00)
- `_rouletteSpinWindow(userId, spinsPerDay)`: cuenta los giros de las últimas 24 h; con
  `spinsPerDay` N son N giros por ventana rodante; `nextAt` = 24 h después del más viejo
  de los últimos N. `status` devuelve `spinsToday` (en la ventana), `spinsLeft`,
  `nextSpinAt`, `alreadySpun = spinsLeft===0` y `spin` = el último giro (de cualquier
  día); el núcleo del giro rebota con "Tu próximo giro se habilita el dd/mm hh:mm" y
  devuelve `nextSpinAt`; el `seq` sigue siendo por `dateKey` (índice único intacto).
  "Reiniciar ruleta" borra los giros de las últimas 24 h que no fueron reclamados.
- **PWA (SW v121):** "1 giro cada 24 h", "Tu próximo giro: en 5 h 12 min (a las 14:30)"
  en el modal (sin premio y con premio) y "En 5 h 12 min" en la celda; menú "(1 giro
  cada 24 h)". Panel: "Giros cada 24 h (desde el último giro)".
- `node --check` ✅, `check-tdz` ✅, HTML balanceado.

## Sesión 2026-09-30 (8ª) — Ejemplos con usernames largos e inventados

### 206. `_CLAIMS_EXAMPLE_NAMES` → 30 usernames inventados de 7+ letras
- Con nombres cortos ("pao", "leo") el tapado dejaba 1–2 asteriscos ("*ao462") y se podía
  adivinar/coincidir con un cliente real. El pool pasa a usernames inventados y largos
  ("lucasgamer", "florenciawin"…): siempre quedan 5+ asteriscos antes de las 2 letras y
  los 3 dígitos ("********er316"). Aplica a los ganadores de ejemplo de la ruleta y al
  ticker del login (mismo pool).

## Sesión 2026-09-30 (7ª) — Rueda: texto realmente centrado en el gajo; ejemplos con 2 letras + 3 dígitos

### 205. Texto de la rueda ajustado al gajo (sin emojis) y nombres de ejemplo bien tapados
- **Centrado (por fin):** el texto estaba centrado en la banda matemática (r=101) pero
  VISUALMENTE quedaba pegado al hub (que con su aro ocupa hasta r≈40) y con aire hacia
  el aro (interior en r≈160). Ahora se centra en r=112 y el tamaño de letra se ajusta al
  largo de la etiqueta para que el texto ocupe como máximo 92 unidades (`fs = 92 /
  (0.62·len)`, entre 11 y 19) → aire parejo a ambos lados. Se sacaron los emojis de
  dentro de la rueda (no renderizaban parejo en todos los navegadores). Verificado con
  render de Inkscape con los premios reales del owner ($5.000, +20%, +15%, +10%, sin premio).
- **Ganadores de ejemplo:** estaban usando `_claimsMaskName` (primera letra + asteriscos,
  el estilo del ticker del login). Ahora usan el `_mask` de la ruleta (igual que los
  reales): últimas 2 letras + 3 dígitos al azar → "****as347".
- SW v119. `node --check` ✅, `check-tdz` ✅.

## Sesión 2026-09-30 (6ª) — Ícono propio de la ruleta

### 204. Mini rueda SVG en vez del emoji 🎰 (celda del inicio, título del modal, ítem del menú)
- `_MINI_WHEEL` / `_miniWheel(size)` en `roulette.js`: rueda de 8 gajos con la misma paleta
  que la grande, aro dorado, hub y puntero. Se usa en `.dash-roulette-avatar` (clase
  `dash-roulette-avatar-svg`, sin el fondo dorado), en el `<h2>` del modal y, como SVG
  estático, en el ítem "Ruleta diaria" del menú ☰. La celda bloqueada mantiene el 🔒.
- SW v118.

## Sesión 2026-09-30 (5ª) — Rueda: sin fichitas, texto mejor centrado; ganadores de ejemplo rotativos

### 203. Fichitas fuera, bloque de texto balanceado en el gajo, y "Ganadores de hoy" con ejemplos mientras no hay público
- **Fichitas de premios** debajo de GIRAR: eliminadas (los premios ya están en la rueda).
- **Centrado:** en el texto radial el eje `y` es transversal al gajo; las dos líneas
  ("$5.000" grande / "EN FICHAS" chica) iban a y=-7/+10 y el bloque quedaba corrido hacia
  un lado. Ahora -4/+12 → el bloque queda centrado en el gajo.
- **Ganadores de ejemplo (`GET /api/roulette/recent-winners`):** si hay menos de 5 reales,
  se completan con ejemplos: nombre tapado con el MISMO `_claimsMaskName` que los reales
  (quedan 2 letras + números finales, ej. "****ca45"), premio elegido entre los
  configurados en el panel (los cash grandes salen poco), horario dentro del día ya
  transcurrido. Cantidad moderada: 1 por cada ~3 h del día, máximo 6, ninguno antes de
  las 00:20. Set estable dentro de cada hora (PRNG con semilla dateKey+hora) → van
  rotando de a poco, igual para todos los clientes. Se sacan solos cuando hay 5+ reales.
- SW v117. `node --check` ✅, `check-tdz` ✅.

## Sesión 2026-09-30 (4ª) — Rueda: textos centrados, sin emojis ni %, y cartel "Agregar a Inicio" cada 24 h

### 202. Ajustes de la rueda (capturas del owner) + porcentajes ocultos + pill de instalar cada 24 h
- **"No está centrado":** (a) los textos de los gajos iban pegados al centro y dejaban hueco
  hacia el aro → ahora van centrados a mitad del radio (`text-anchor:middle`, r=106), con
  letra más chica si la etiqueta es larga; (b) en reposo la rueda arrancaba con el puntero
  sobre el BORDE entre dos gajos → ahora arranca centrada sobre el primer gajo
  (`_wheelAngle = _angleForSeg(0)`). Verificado con render de Inkscape (rueda rotada al
  gajo ganador: cae centrada bajo el puntero).
- **"La carita no es profesional":** el resultado sin premio ya no usa el emoji 😔: ícono
  de trébol dorado en SVG (`_cloverSvg`) + "Hoy no fue tu día · Mañana a partir de las
  00:00 tenés otra chance". Texto sin emojis.
- **Porcentajes ocultos:** las fichitas de premios de la app ya no muestran el % de
  probabilidad y `GET /api/roulette/status` manda `prizes` sólo con {label, emoji, type,
  value} (sin `weight` ni `pct`). El panel los sigue viendo (`/api/admin/roulette/config`).
- **Cartel "📱 Agregar a Inicio":** al cerrarlo con la ✕ se guarda `pwaInstallDismissedAt`
  y NO volvía a aparecer por 3 días; el owner esperaba 24 h → ahora reaparece a las 24 h.
- SW v116. `node --check` ✅, `check-tdz` ✅.

## Sesión 2026-09-30 (3ª) — Rueda de la ruleta REAL (SVG) que gira y frena en el premio

### 201. `roulette.js`: rueda profesional en vez del ícono 🎰 que "ni gira ni hace nada"
- **Pedido (captura de referencia):** rueda con gajos de colores, aro dorado con luces,
  puntero arriba, centro con logo y botón GIRAR grande; "profesional, elegante y que llame
  la atención".
- **Rueda (`_wheelSvg`):** SVG 400×400 generado desde los premios configurados en el panel
  (un gajo por fila, mismo orden, gajos iguales), colores alternados de una paleta de 10,
  texto radial (emoji + etiqueta + "EN FICHAS"/"PRÓX. CARGA"), aro con gradiente dorado y 24
  luces que titilan (más rápido mientras gira), puntero dorado, centro con el logo de
  GANAMOS (`/images/soporte-ganamos.png` recortado), halo y sombra. Botón `.rw-btn` dorado.
- **Giro:** al tocar GIRAR la rueda arranca a girar libre (`.idle`) mientras se llama al
  server; con la respuesta se busca el gajo del premio (`_segIndexFor`: por etiqueta, si no
  por tipo+valor; si hay varios iguales, uno al azar) y se frena con una transición de 5 s
  (`cubic-bezier`) hasta 5 vueltas + ese gajo (con un desvío aleatorio dentro del gajo),
  se resalta el gajo ganador y recién ahí se muestra la caja del premio (reclamar, etc.).
  Ya girada, la rueda queda clavada en el premio (`_wheelAngle`), y se recalcula si cambia
  el día o el spin. Si el server rebota (ya giró / falta app), la rueda vuelve a su lugar.
- **Verificación:** render estático del SVG con Inkscape (premios de ejemplo) para
  revisar el diseño; `node --check` ✅. SW v115. `VIP.roulette._debugWheelSvg` queda sólo
  para ese render de prueba.

## Sesión 2026-09-30 (2ª) — Ruleta: probar como cliente (usuarios de prueba) + elegibilidad configurable (cargas en N días, giros por día)

### 200. Se van los giros desde el panel; "usuarios de prueba" giran desde la app sin PWA; cargas mínimas en un lapso editable; giros por día
- **Pedido:** "quiero girar y ver la ruleta como se ve del lado del usuario, no un giro del
  admin (eso sacalo)" + "cambiar el lapso de días, la cantidad de giros y la cantidad de
  cargas en el lapso que elijamos".
- **Fuera:** `POST /api/admin/roulette/spin-as` (#199) y el simulador `test-spin` con sus
  dos bloques del panel (`rouletteSpinAs`, `rouletteTestSpin`).
- **Usuarios de prueba:** `Config['dailyRoulette'].testUsers` (textarea en la card de
  premios/elegibilidad, hasta 50 usernames). `_rouletteIsTestUser`: en `status` y `spin`
  saltan el requisito de la app y las cargas mínimas → el owner entra a la app con ese
  usuario (aunque sea en el navegador/Tor) y gira de verdad, viendo exactamente lo que ve
  el cliente. Para repetir: "Reiniciar ruleta diaria" o subir los giros por día.
- **Elegibilidad:** `minCargasDays` (1–365, default 30) — `_rouletteIsActiveClient(userId,
  username, minCargas, days)`; el panel dice "Cargas mínimas (más de) N en los últimos D
  días"; la app y el 403 del spin muestran el lapso real (`minCargasDays`).
- **Giros por día:** `spinsPerDay` (1–20, default 1). `DailyRouletteSpin.seq` nuevo y el
  índice único pasa a `(userId, dateKey, seq)` (`unique_userid_datekey_seq`); los índices
  viejos `unique_userid_datekey`/`unique_username_datekey` se borran al arrancar
  (migración idempotente). `status` devuelve `spinsPerDay`, `spinsToday`, `spinsLeft`,
  `alreadySpun = spinsLeft === 0` y `spin` = el ÚLTIMO de hoy; el núcleo del giro cuenta
  los de hoy, asigna `seq` y devuelve `spinsLeft`. PWA: "N giros por día", "Te quedan N
  giros hoy", después de ganar con giros restantes muestra el premio y el botón de girar;
  celda "N GIROS HOY".
- **Validado:** `node --check` (server, modelo, roulette.js, admin.js, SWs), `check-tdz` ✅.
  ⚠️ Durante la edición se borró por error la cola del handler `/api/claims-feed`; se
  restauró desde HEAD antes de commitear (revisar en deploy que el ticker del login cargue).
  **Probar en deploy:** panel → Ruleta → poner tu usuario en "Usuarios de PRUEBA" y
  guardar → entrar a la app con ese usuario → RULETA → girar; cambiar giros por día a 3 y
  ver "Te quedan 2 giros hoy"; cambiar lapso a 7 días y ver el texto en la celda bloqueada.

## Sesión 2026-09-30 — Ruleta en el menú, fila superior completa (usuario + banner) y giro de prueba desde el panel

### 199. Menú ☰ con "Ruleta diaria"; fila superior con RULETA + USUARIO (mi cuenta) + banner GANAMOS rotativo; "Girar por un usuario" en el panel
- **Pedido (capturas):** al sacar reembolsos/perfil VIP (#196) la fila dorada del home quedó
  con la celda de la ruleta sola y vacía; faltaba la ruleta en el menú; y el owner no puede
  instalar la PWA (Tor) para probar el giro.
- **PWA (SW v113):** ítem "🎡 Ruleta diaria (1 giro por día)" en el menú →
  `VIP.roulette.openFromMenu()` (si falta la app muestra los 3 pasos; si faltan cargas,
  toast; si no, abre la ruleta). La fila `.dash-top` vuelve a tener el recuadro **USUARIO**
  (`#dashUserName`, cta "MI CUENTA ▾" → abre Configuración: cambiar contraseña, plan de
  notificaciones, modo oscuro) y a la derecha un **banner GANAMOS** (`.dash-banner`,
  `#dashBanner`, `object-fit:cover` recortado por la izquierda para que se vean logo y
  titular) que rota con los 3 banners cada 5 s junto con el del login (misma rutina en
  `app.js`).
- **Panel (admin-sw v46):** en Ruleta diaria, bloque "🎡 GIRAR POR UN USUARIO (giro REAL)":
  `POST /api/admin/roulette/spin-as` {username, reset} (sólo admin general) hace el giro
  del día a nombre del cliente salteando los requisitos de app/cargas; con `reset` borra
  antes su giro de hoy si no fue reclamado (`no_prize|claim_pending|expired`). Deja nota
  admin-only "🧪 GIRO DE PRUEBA…"; el cliente recibe `/sys_roulette_won` y puede
  reclamar desde la app (la celda bloqueada "Instalá la app" no impide ver/reclamar el
  premio: el modal muestra `openPrize`). El simulador viejo (test-spin) sigue.
- **Refactor:** el núcleo del giro salió de `POST /api/roulette/spin` a
  `_rouletteSpinCore({userId, username, dateKey, rcfg, ip, ua})` → `{http, body}`; el
  endpoint del cliente sólo hace los gates y delega.
- **Validado:** `node --check` (server, app.js, roulette.js, admin.js, SWs), `check-tdz` ✅.
  **Probar en deploy:** menú ☰ → Ruleta diaria; fila superior con 3 celdas prolijas en
  409 px; panel → Ruleta diaria → girar por tu usuario de prueba → en la app aparece
  "¡RECLAMÁ!" (aunque la celda diga "Instalá la app", abrir Ruleta desde el menú muestra
  el premio) → RECLAMAR → Pendientes GANAMOS.

## Sesión 2026-09-29 (9ª) — Réplica #172/#173 del gemelo: lotes con tope del %, bono canjeado vence a las 24 h, resumen por lote

### 198. Lotes con regalo %: tope con la regla del bono app, `useHours` tras el canje, mensaje de código ajeno, resumen canjeó/cargó/venció
- **Origen:** paquete `~/Documents/AUTOREEMBOLSOSjygactivo/docs/replicas/README-2026-09-29-lotes.md`
  + `.patch` (WORKLOG #172 y #173 del gemelo, plataforma JUGAYGANA). Portado sin nada de
  JUGAYGANA: la acreditación va por el camino de este repo (bono en la propia carga).
- **Adaptación clave (este repo NO tenía "lote % automático"):** acá el % de lote era sólo
  cartel verde para que el agente lo sumara a mano. El equivalente fiel del gemelo es que
  el SISTEMA lo aplique en la carga, igual que el bono app y la ruleta (#189): `_pendingBonusFor`
  suma el PromoBonus de lote vigente con **`_loteBonusAmount(amount, pct, cfg)`** (cfg =
  `getInstallBonusConfig()` → `{pct, capArs, excessPct}`; % del lote hasta `capArs`, el
  excedente al `min(pct, excessPct)`; capArs 0 = sin tope) tanto en la carga manual como en
  hgcash; `_settlePendingBonuses` marca el PromoBonus `used` (`cargaMonto`, **`bonoMonto`**
  nuevo) y deja la nota "⚡ BONO DE LOTE AUTOMÁTICO aplicado… +100% (100% hasta $5.000, el
  resto al 20%) = $X … No hay que marcar nada". **`_loteCapTxt`** en la nota, en el cartel
  verde (`capTxt` en `GET /api/admin/promo-bonus`, que también devuelve `username` y
  `sourceRuleId`) y en la sugerencia del modal Depositar (parte 🎟️ "+X% del lote"). Cache
  de módulo `_installBonusCfgCache` para los textos sync.
- **Sin equivalente acá (no se inventó):** `_inDailyWindow` (franja horaria) y `applyMode
  auto/agent` no existen en este repo → no hay nada que tocar; queda documentado.
- **`_tryClaimNotifBatchCode`:** cuenta fuera de la lista → "Este código no es para tu
  cuenta: el lote se envió a otros usuarios." (antes "no es válido").
- **`NotifBatch.useHours`** (default 24, 1–168; POST lee `b.useHours`). `_nbBonusExpiresAt`:
  en modo código el PromoBonus vence a `canje + useHours`; en 'window' sigue el lote. El
  mensaje de canje dice "Válido hasta" con la fecha real del bono; el aviso del código con %
  agrega "(una vez canjeado, tenés Xhs para usarlo en tu carga)" dentro de `{gift}`.
- **`GET /api/admin/notif-batches`:** proyecta `useHours` y suma por lote (aggregate de
  PromoBonus `sourceRuleCode:'lote'`) `usados` (status used), `activos`, `vencidos`,
  `bonoTotal` (Σ bonoMonto). **`GET …/:id`:** vence en DB los bonos pasados, cada
  destinatario trae `outcome` (used|active|expired|cancelled), `bonusExpiresAt`,
  `cargaMonto`, `bonoMonto`, y `summary` {total, canjearon, usaron, activos, vencidos,
  cancelados, bonoTotal}. (Este repo no tiene `usesCount/usesTotalBonus`: usado = status.)
- **Panel (admin-sw v45):** input `nbUseHours` ("⏱ Horas para usarlo tras canjear", sólo
  código + %), enviado como `useHours`; fila del lote (% ) con "N cargaron ($X) · N activos ·
  N vencidos sin usar · ⏱ Nhs para usar"; "Ver lote" arranca con el resumen y cada fila
  usa `outcome` ("canjeó dd/mm hh:mm · cargó con el bono … · carga $X · bono $Y · lo aplicó
  Z" / "activo · vence …" / "venció sin usar (…)" / "cancelado o reemplazado"); cartel verde
  con el tope y "lo aplica el SISTEMA solo al cargar"; ayuda del lote actualizada.
- **Validado:** `node --check` (server.js, modelos, admin.js, admin-sw), `check-tdz` ✅.
  Sin server local. **Checklist post-deploy:** lote % 100% + carga manual de $10.000 con
  tope $5.000/20% → bono sugerido y aplicado $6.000, nota "(100% hasta $5.000, el resto al
  20%)"; lote código + % con horas=1 → canjear → "Válido hasta" una hora después → sin
  cargar, "Ver lote" lo marca "venció sin usar"; canjear y cargar → "1 cargaron ($X)" y
  "cargó con el bono"; canjear con cuenta fuera de la lista → "Este código no es para tu
  cuenta…"; transferencia hgcash con lote vigente → bono con tope y PromoBonus usado.

## Sesión 2026-09-29 (8ª) — Ruleta diaria: RECLAMO del premio con vencimiento + vista del agente

### 197. La ruleta está activa; premios "por reclamar" (N horas desde COMANDOS), requisito app+notifs visible, sección admin con reclamos por tipo y acciones del agente
- **Pregunta del owner: "¿la ruleta está activa? no me aparece".** SÍ está activa (no
  hay flag de apagado). No aparecía porque `renderHomeCard` OCULTABA la celda cuando el
  usuario no tiene la PWA instalada con notificaciones (`needsAppNotifs`), que es el
  caso al probar desde el navegador. Ahora la celda se muestra BLOQUEADA ("🔒 RULETA ·
  Instalá la app") y al tocarla abre el modal con los 3 pasos. El requisito "app
  instalada con notificaciones" ya existía (`requireApp`, token FCM standalone) y queda.
- **Reclamo con vencimiento (pedido):** el premio (dinero o %) ya NO se acredita solo.
  `spin` → `claim_pending` + `claimExpiresAt` (horas del comando nuevo
  **`/sys_roulette_claim_hours`**, default 24) + mensaje `/sys_roulette_won` al chat
  ("tenés {horas} h, vence {vence}"). Nuevo `POST /api/roulette/claim`: dinero →
  `claimed` + `creditGift` (manual: tarea en "Pendientes GANAMOS", `platformTaskId`;
  el listener de tareas pasa el spin a `credited` al ✅ del agente o `credit_failed` si
  la rechaza) + Transaction `roulette` + `/sys_roulette_claimed`; % → `percent_pending`
  + `dailyRoulettePendingPct` (se consume solo en la carga con bono, o "Marcar
  aplicado"). Vencidos: `expired` por barrido perezoso (`_rouletteExpireStale`) en
  status/claim/listados; sin cron. `status` devuelve además `openPrize` (premio de
  otro día aún abierto) y `claimHours`.
- **PWA (SW v112, `roulette.js`):** `_prizeBox` por etapa (por reclamar con cuenta
  regresiva + botón "🎁 RECLAMAR PREMIO", vencido, reclamado "en unos minutos un agente
  te lo carga", cargado, % reclamado/aplicado, fallo); `claim()`; subtítulos
  "¡RECLAMÁ!" / "Venció" / "Cargando…" en la celda; textos sin "se acredita solo".
- **Panel (admin-sw v44):** en Ruleta diaria dos cards: **Premios en dinero** (ganaron,
  reclamaron, por reclamar vigentes, reclamados sin cargar, cargados, vencidos) y
  **Bonificación %** (ganaron el bono, reclamaron, por reclamar, reclamados sin
  aplicar, aplicados, vencidos); nota con las horas vigentes. Historial con estados
  nuevos y acciones: "✅ Ya lo cargué" (marca hecha la PlatformTask, misma que en
  Pendientes GANAMOS) y "✓ Marcar aplicado" (`POST /api/admin/roulette/:id/mark-used`).
  `history?status=agent` filtra lo pendiente del agente.
- **Comandos nuevos (seed):** `/sys_roulette_claim_hours` (número), `/sys_roulette_won`
  ({username} {premio} {horas} {vence}), `/sys_roulette_claimed` ({premio} {detalle}).
- **Modelo `DailyRouletteSpin`:** estados `claim_pending | claimed | expired` +
  `claimExpiresAt`, `claimedAt`, `platformTaskId`, `agentDoneAt`, `agentDoneBy`.
- **Validado:** `node --check` (server, modelo, roulette.js, admin.js, SWs),
  `check-tdz` ✅. No se pudo levantar el server. **Probar en deploy:** girar desde la
  app instalada → mensaje "ganaste… tenés 24 h" → RECLAMAR → aparece en Pendientes
  GANAMOS y en Ruleta diaria → ✅ → cliente recibe "ya te cargamos"; dejar vencer un
  premio → "Venció"; cambiar `/sys_roulette_claim_hours` a 1 y ver el plazo nuevo.

## Sesión 2026-09-29 (7ª) — GANAMOS sin rollover ni reembolsos: limpieza integral + imágenes GANAMOS

### 196. Se eliminan rollover, reembolsos, reembolso en vivo, rakeback y niveles VIP de todo lo que ve el cliente y el agente en modo manual; logo/banners de GANAMOS
- **Pedido del owner (con capturas):** la app mostraba "INFORMACIÓN — Bonos y Rollover
  x3", "¿Qué es el rollover?", cards de reembolsos/VIP/rakeback… "esto está mal, no hay
  rollover en GANAMOS, ni reembolsos. Limpiá toda la repo para que no haya ningún hueco".
  Se inventarió PWA, panel y backend con tres búsquedas exhaustivas y se cerró todo.
- **Backend (server.js):** `PLATFORM_NO_ROLLOVER = MANUAL_MODE` → rollover global
  apagado y fijo x0 (`getGlobalBonusRollover`/`applyGlobalRollover`/`_rolloverNoteText`),
  POST admin de bienvenida/fueguito/lotes/ruleta fuerzan rollover 0; la migración que
  appendeaba `{rollover}` a los comandos sólo corre fuera de manual. `buildEscaleraText`
  = ''. 404 en manual: `/api/refunds/claim/*`, `/api/cashback/claim`,
  `/api/vip/rakeback/claim`, GET admin `bonus-rollover|instant-cashback|refund-tiers|
  vip-levels`; `/api/refunds/history` vacío. Crons VIP cortados. `/api/claims-feed` sin
  reembolsos (ni ejemplos inventados). `solo_reembolsos` deja de ser plan válido.
  **Seeds** de `/sys_deposit`, `/sys_deposit_bonus`, `/sys_bonus`, `/sys_install_app`,
  `/sys_welcome`, `/sys_ganamos_acreditado`, `/sys_welcome_code_cash`,
  `/sys_lote_aviso_cash`, `/sys_lote_canje_cash` sin `{rollover}`, sin link a
  1girox.com, sin "mañana revisá tu reembolso"; la bienvenida usa `{referral_pct}`.
  Mismos cambios en los fallbacks inline. **Migración GANAMOS al boot (manual,
  idempotente):** pisa con la seed cualquier `/sys_*` sembrado cuyo texto aún tenga
  `1girox|reembolso|{escalera}|{rollover}|rakeback|nivel VIP` y quita `{rollover}`/
  `{escalera}` del resto → el deploy actual queda limpio sin tocar la base a mano.
- **Adaptador (`ganamosPlatformService`):** `getPlatformConfig` → multiplicadores `[0]`,
  rollover apagado; `depositToUser` y `creditGift` fuerzan x0 (ignoran el multiplier
  pedido y el resolver global). Test del adaptador actualizado (31 chequeos ✅).
- **Pushes:** `encuestaService` sin "Revisá tus reembolsos"/"beneficios VIP";
  `notificationRulesService` no siembra reglas `refund` en manual y desactiva las
  guardadas; `notificationRoutes` sin plantilla `reembolso` ni plan `solo_reembolsos`
  en manual (tampoco se programan ni disparan).
- **PWA (SW v111):** borrado `public/js/refunds.js` (y sus llamadas en auth.js/app.js);
  fuera del HTML: menú "Mi Perfil (nivel y reembolsos)", fila REEMBOLSOS + recuadro
  USUARIO del dashboard, modales `unifiedRefundModal`/`refundModal`/
  `rolloverInfoModal`, cards Reembolsos/Niveles VIP/Rakeback y línea+botón de rollover
  en Información del Servicio y en la bienvenida por pauta, "Reembolsos diarios…" del
  welcome de publicista, plan "SOLO REEMBOLSOS" de la encuesta; fueguito y ruleta sin
  notas de rollover; ticker del login sin "reclamó reembolso". `platformmode.js` ya no
  necesita ocultar nada de eso.
- **Panel (admin-sw v43):** `setupRoleBasedUI` pone `body.platform-manual`; un bloque
  CSS en `adminprivado2026/index.html` oculta nav "Reembolsos", filtros y stat-cards
  de reembolso/cashback/rakeback/VIP, cards Rollover global / Reembolso en vivo /
  Rangos / Niveles VIP, campos de rollover (bienvenida, fueguito, lotes `nbRolloverWrap`,
  columna Rollover de la ruleta), opciones "Reembolso disponible"/"Solo reembolsos"/
  "Con saldo > 0", columnas Balance; `loadCBUConfig` no llama a esos loaders en manual;
  el cierre bancario no muestra el tile "Cajero 1girox"; ayuda de lotes explica que las
  fichas van a "Pendientes GANAMOS".
- **Imágenes GANAMOS (el owner pasó logo + 3 banners):** generadas con PIL desde
  `~/Downloads`: `public/icons/icon-{32..512}.png` (logo GANAMOS.NET sobre violeta),
  `public/images/soporte-ganamos.png` (avatar del chat y burbuja de carga rápida),
  `banner-inicio-ganamos.jpg` ("Jugá, ganá y cobrá"), `banner-jackpots-ganamos.jpg`,
  `banner-futbol-ganamos.jpg` (800×213). El login rota los 3 banners cada 5 s
  (`app.js`, `#loginBanner`). Borrados `banner-inicio-1girox.jpg` y `soporte-1girox.png`.
  `GANAMOS_PLAY_URL` default → `https://ganamos.net` (config.js y adaptador).
- **Queda tal cual (a propósito):** `/sys_recover_100` ("¿Querés reclamar el 100% de tu
  carga?") es la promo de la Comunidad, no un reembolso; `/sys_vip_levelup` sigue
  sembrado pero nunca se dispara en manual; el CSS muerto de `.refund-*` en
  `header.css`/`responsive.css` no se ve. Modo `girox` conserva toda la lógica.
- **Validado:** `node --check` en todo lo tocado, `check-tdz` ✅, `test-ganamos-adapter`
  ✅, `test-rollover-multicuenta` ✅; HTML de la PWA y del panel con ids únicos y divs
  balanceados; grep de rollover/reembolso/1girox en la PWA sólo deja comentarios.
  **Probar en deploy:** boot con "GANAMOS: N comando(s) … actualizados"; Información del
  Servicio sin reembolsos/VIP/rollover; login con banners GANAMOS; icono de la app
  nuevo (reinstalar la PWA para ver el ícono); panel sin nav Reembolsos ni cards.

## Sesión 2026-09-29 (6ª) — Referidos al 3% editable desde COMANDOS + modal de CBU cierra al tocar afuera

### 195. `/sys_referral_pct`: el % de referidos vive en COMANDOS y lo leen el cálculo y TODOS los textos
- **Pedido del owner:** referidos al 3%, que se refleje en Información del Servicio y
  en todo lo que muestre el porcentaje, y que sea modificable desde COMANDOS.
- **Comando nuevo `/sys_referral_pct`** (seed, `type:'info'`, response `'3'`): NO es un
  mensaje, su texto es el número (acepta "3", "3%", "2,5"). Vacío o inválido → 3.
- **`src/utils/referralRate.js` reescrito:** prioridad comando (cache 30 s) → env
  `GIROX_REFERRAL_COMMISSION_PCT` → `DEFAULT_REFERRAL_PCT=3`; override por usuario
  intacto. Nuevos `getReferralPct()` (async), `refreshReferralPct(force)`,
  `getReferralPctForUser(user)`, `parsePct`. Los getters sincrónicos de siempre
  (`getConfiguredRate`, `getReferralRateForUser`) devuelven el último cache; el motor
  de comisiones (`referralCalculationService`) hace `await refreshReferralPct(true)`
  antes de calcular, así paga con el valor vigente.
- **Dónde se muestra:** `GET /api/public/config` → `referralPct`; `GET /api/referrals/me`
  → `referralPct` (el del usuario, respeta el override); `renderSystemCommand` inyecta
  la variable **`{referral_pct}`** en cualquier `/sys_*` que la use. En la PWA los 5
  textos que decían "8%" (dos cards de Información del Servicio, header y explicación
  del modal Mis Referidos, y el ejemplo "$8.000") pasan a `<span class="referral-pct">`
  / `.referral-pct-example`; `platformmode.js` los pinta al cargar la config y
  `ui.loadReferralData` los repinta con el % del usuario.
- **Modal "Datos para Transferir" (CBU):** ahora se cierra tocando fuera del recuadro
  (mismo patrón `onclick="if(event.target===this)hideModal(...)"` + `stopPropagation`
  que los demás modales). SW v110.
- **Validado:** `node --check` en todo lo tocado, `check-tdz` ✅, helper en frío
  (`parsePct` y fallback sin DB → 3). No hay textos con "8%" de referidos en la PWA
  (los "8%" de `notificationRulesService` son del REEMBOLSO, no se tocan).
- **Para el owner:** el valor se edita en COMANDOS → `/sys_referral_pct`. Las
  comisiones ya calculadas (`ReferralCommission.referralRate`) no cambian retroactivamente.

## Sesión 2026-09-29 (5ª) — Se elimina el modo `ganamos_api`: el repo queda SOLO en manual

### 194. Borrado completo del cliente API de GANAMOS (`ganamosApiService`) y de todo lo que lo activaba
- **Decisión del owner:** "saca la api de ganamos completa, porque no se puede usar,
  que quede modo manual". Fundamento: #192/#193 probaron que la API del panel de
  agente está detrás de Cloudflare (403 desde datacenter) Y de un desafío JS de
  Servicepipe (con IP residencial AR), que exige navegador real; no se va a saltear.
- **Borrado:** `src/services/ganamosApiService.js` y `scripts/test-ganamos-api.js`
  (`git rm`). `platformService.js` vuelve a dos ramas (`girox` / manual por default;
  `ganamos_api` o cualquier otro valor caen a `manual`) y ya no exporta
  `GANAMOS_API_MODE`. En `server.js` se fue `PLATFORM_GANAMOS_API` y la rama de boot
  "MODO API DE AGENTE GANAMOS"; `PLATFORM_NO_STATS/NO_SSO/NO_SELFSIGNUP` quedan (hoy
  todas = `PLATFORM_MANUAL`) para no tocar los 9 usos que ya tenían. Sin cambios en
  `package.json`: `https-proxy-agent` sigue siendo dependencia de los clientes
  JUGAYGANA muertos.
- **Envs que dejan de existir:** `GANAMOS_AGENT_USER/PASS`, `GANAMOS_AGENT_API_URL`,
  `GANAMOS_OP_DEPOSIT/WITHDRAW`, `GANAMOS_TIMEOUT_MS`, `GANAMOS_SESSION_TTL_MS`,
  `GANAMOS_UA`, `GANAMOS_DEBUG_SHAPES`, `GANAMOS_PROXY_URL`/`PROXY_URL`. Si quedaron
  cargadas en SSM/Render no molestan (nadie las lee); conviene borrar las credenciales
  del agente por higiene.
- **Docs:** CLAUDE.md (la nota azul de #191 pasa a "🚫 NO existe modo con API"),
  ARCHITECTURE §0 (el §0.1 se reemplaza por una nota de eliminación; filas de envs
  fuera; cabecera), este bloque PRÓXIMO PASO.
- **Validado:** `node --check` (server.js, platformService.js) ✅, `check-tdz` ✅,
  `test-ganamos-adapter` ✅ (31 chequeos). Grep de `ganamos_api|ganamosApi|GANAMOS_AGENT|
  GANAMOS_OP_|GANAMOS_DEBUG|GANAMOS_PROXY` en código: sólo quedan los dos comentarios
  históricos.
- **Para volver a tenerlo** (sólo si GANAMOS da acceso oficial): `git show 0093e11`
  (cliente + test), `9f79cc6` (logs), `e194b4d` (proxy).

## Sesión 2026-09-29 (4ª) — Proxy de salida para la API de GANAMOS

### 193. `GANAMOS_PROXY_URL` / `PROXY_URL`: todo el tráfico del cliente API sale por un proxy (contra el 403 de Cloudflare)
- **Contexto:** tras el 403 de Cloudflare desde Render (#192), el owner ya tiene un
  proxy residencial ARGENTINO comprado y preguntó si alcanza con cargarlo como
  `PROXY_URL`. El cliente no lo soportaba; ahora sí, con ese MISMO nombre (era el de
  los clientes JUGAYGANA muertos) o `GANAMOS_PROXY_URL` (tiene prioridad).
- **Implementación (`ganamosApiService`):** `_proxyAgent()` lazy (SSM carga después
  del require; `require('https-proxy-agent')` dentro de try/catch → sin la lib o con
  URL rota loguea error y sale SIN proxy) con cache por URL; en el login y en `_req`
  se pasa `httpsAgent`+`httpAgent`+**`proxy:false`** (sin eso axios ignora el agent).
  `getProxySummary()` (host:puerto, SIN credenciales) va en el boot ("MODO API DE
  AGENTE GANAMOS (url, proxy host:puerto)"), en el "login OK" y en el error de
  Cloudflare. `https-proxy-agent` ya era dependencia directa: `package.json` intacto.
- **Límite honesto:** si el bloqueo es por la huella TLS de Node y no por la IP, el
  proxy NO alcanza (mismo 403 desde una IP argentina) y queda solo el whitelisting.
  Se le dio al owner un curl de diagnóstico desde la Windows remota (misma IP que el
  navegador que sí entra) para distinguirlo. Igual conviene pedir whitelisting en
  paralelo: con proxy, toda carga/retiro depende de que el proxy esté vivo.
- **Validado:** `node --check` (service, server), `check-tdz` ✅, `test-ganamos-api`
  ✅ (también con `PROXY_URL` seteada y sin node_modules → cae limpio a sin proxy),
  `test-ganamos-adapter` ✅. Para el owner: cargar `PROXY_URL` en Render, redeploy del
  último commit, y en el log buscar `proxy host:puerto` en la línea de boot y después
  `login OK` o `LOGIN bloqueado`.
- **Resultado (mismo día):** con el proxy de Webshare (`p.webshare.io:80`, rotativo AR)
  el server recibió `HTTP 404 Not Found` con cookies `spid`/`spsc` — NO era el proxy
  (desde Windows `curl -x` al mismo proxy devolvió una IP argentina y funcionó). Con el
  mismo curl contra `/api/sign/login` vía proxy: **200 con la página de desafío JS de
  Servicepipe** (ver bloque PRÓXIMO PASO). Es decir: Cloudflare pasó con IP AR, pero
  hay una segunda protección anti-bot que exige navegador. **Bloqueante definitivo sin
  permiso de GANAMOS.** Fix menor de paso: `getProxySummary()` mostraba `(default)`
  cuando el puerto era el del esquema (80/443); ahora muestra el número.

## Sesión 2026-09-29 (3ª) — Preparación de la PRUEBA REAL del modo API (sin clientes)

### 192. Logs del cliente API visibles en AWS (console) + volcado del login con GANAMOS_DEBUG_SHAPES
- **Contexto:** el owner va a activar `PLATFORM_MODE=ganamos_api` en producción para
  probar la API real (hoy no hay clientes), siguiendo los 4 pasos del "PRÓXIMO PASO".
- **Bug encontrado antes de deployar:** `ganamosApiService` logueaba "login OK" y el
  JSON crudo de `GANAMOS_DEBUG_SHAPES` con `logger.info` de winston, que en producción
  (`NODE_ENV=production`) escribe SOLO a `logs/*.log` — en el log de EB no aparecía
  nada. Ahora `logger.info` del cliente va TAMBIÉN por `console.log` (warn/error ya
  iban). El volcado de shapes pasa de 600 a 4000 chars, incluye el HTTP status y el
  prefijo `SHAPE`, y se suma el volcado del LOGIN (status, nombres de las cookies del
  `set-cookie`, body) para ver si la sesión viene por cookie o por body.
- **⚠️ Hallazgo pendiente (no tocado):** `server.js` NO maneja `indeterminate:true`
  (grep = 0): un pago que pierde la respuesta hoy se reporta como fallo común. Con $1
  de prueba no importa; antes de operar con plata real hay que tratarlo (nota al
  agente "verificar en GANAMOS antes de reintentar").
- **Validado:** `node --check`, `test-ganamos-api.js` ✅, `test-ganamos-adapter.js` ✅.
- **Pasos para el owner (buscar `SHAPE` y `[ganamos-api]` en el log de EB):** ver el
  bloque "PRÓXIMO PASO" al inicio.
- **Resultado (mismo día, en Render):** el owner activó `PLATFORM_MODE=ganamos_api` en
  Render (sin clientes). Boot OK ("MODO API DE AGENTE GANAMOS"); el login dio **403 de
  Cloudflare** (bloqueo directo, no challenge) en cada intento — ver el bloque PRÓXIMO
  PASO. El volcado `SHAPE LOGIN` mostró exactamente eso (set-cookie=ninguna, body HTML
  "Forbidden"), o sea el fix de logs funcionó. La carga de $1.000 de prueba falló limpia
  con "No se encontró al jugador" (nunca llegó a preguntar). Texto menor a corregir: el
  error del alta dice "creado en VIPCARGAS pero NO en 1girox" en modo API.

## Sesión 2026-09-29 (2ª) — GANAMOS con API: cliente automático contra el panel de agente

### 191. `ganamosApiService` — carga/retiro AUTOMÁTICOS por la API del panel de agente (agents.ganamos.co), tercer PLATFORM_MODE
- **Hallazgo (owner pasó capturas del panel):** el panel de agente `agents.ganamos.co`
  SÍ tiene una API JSON (la misma que usa el bot automático de GANAMOS). Endpoints
  confirmados: `POST /api/sign/login` {username,password,language} → cookie `session`
  (JWT); `GET /api/agent_admin/user/search/?username=`; `GET /api/agent_admin/user/{id}/`
  (detalle+saldo); `POST /api/agent_admin/user/{id}/payment/` {operation,amount}
  (operation 0 = carga; retiro se probó como 1, A CONFIRMAR); `GET /api/agent_admin/
  payment/requests/` (reporte). ⚠️ Las capturas traían cookies de sesión VIVAS de la
  cuenta del agente (se le avisó al owner que cierre sesión para invalidarlas).
- **`src/services/ganamosApiService.js` (nuevo):** mismo contrato que giroxService.
  Login automático con `GANAMOS_AGENT_USER`/`GANAMOS_AGENT_PASS` (SSM), cookie en
  memoria con mutex de login (N requests → un solo login) y re-login al 401.
  `getUserInfoByName` = search + detalle por id (mapeo de saldo/id/username tolerante
  a alias, con `GANAMOS_DEBUG_SHAPES=1` que loguea el JSON crudo — VERIFICAR contra una
  respuesta real, las capturas no traían body). `depositToUser`/`withdrawFromUser` →
  POST payment con `_opDeposit()`/`_opWithdraw()` (configurables `GANAMOS_OP_DEPOSIT`/
  `GANAMOS_OP_WITHDRAW`). Regalos → carga directa (el panel no expone bono con rollover
  por API; el rollover pedido se ignora → conviene rollover global de bonos APAGADO en
  este modo). Stats/netwin, alta de jugador, cambio de clave y SSO: NO soportados por
  esta API (createPlatformUser `create_not_supported`; el agente crea el jugador en el
  panel y la web lo vincula).
- **❗ SIN IDEMPOTENCIA (lo más importante):** el body del pago es {operation,amount},
  sin `reference`. El cliente hace UN solo intento del pago; si la respuesta se pierde
  (timeout/red/5xx) devuelve `{success:false, indeterminate:true, code:'unknown_result'}`
  y el caller NO reintenta (verifica saldo/reporte; si duda, a revisión). Las LECTURAS
  sí reintentan. Un 401 en el pago sí re-loguea y reintenta (401 = no tocó plata).
- **Cloudflare:** el dominio está detrás de Cloudflare con anti-bot (un curl desde
  fuera del navegador da 403). Desde el server (AWS EB) el login PUEDE bloquearse →
  se detecta con `code:'cloudflare_blocked'` y log claro ("NO es la clave"). Solución
  si bloquea: whitelistear la IP del server en GANAMOS o usar proxy.
- **Selector (`platformService.js`):** tercer modo `PLATFORM_MODE=ganamos_api` →
  `ganamosApiService` (`GANAMOS_API_MODE=true`, `MANUAL_MODE=false` → el server lo trata
  como plataforma real: carga/descuenta por API, SIN bandeja). `manual` (default) y
  `girox` intactos.
- **server.js:** flags derivados `PLATFORM_GANAMOS_API`, `PLATFORM_NO_STATS`,
  `PLATFORM_NO_SSO`, `PLATFORM_NO_SELFSIGNUP` (= manual || ganamos_api). En modo API:
  reembolsos/VIP/cashback off (sin netwin), casino en pestaña (sin SSO), alta por
  agente (registro público 410 salvo `PUBLIC_REGISTER_ENABLED=1`). El SALDO sí es real
  (no se oculta). Boot loguea "MODO API DE AGENTE GANAMOS".
- **Envs nuevas:** `GANAMOS_AGENT_USER`, `GANAMOS_AGENT_PASS` (SSM), `GANAMOS_AGENT_API_URL`
  (default `https://agents.ganamos.co`), `GANAMOS_OP_DEPOSIT` (0), `GANAMOS_OP_WITHDRAW`
  (1, A CONFIRMAR), `GANAMOS_TIMEOUT_MS`, `GANAMOS_SESSION_TTL_MS`, `GANAMOS_UA`,
  `GANAMOS_DEBUG_SHAPES`.
- **Validado:** `node --check` en todo; `check-tdz` ✅; **`node scripts/test-ganamos-api.js`
  ✅** (contrato, login único, operation 0/1, pago no reintenta + indeterminate, lectura
  reintenta, 401→re-login, Cloudflare). El modo NO se activa solo (sigue en `manual`).
- **ANTES DE USAR CON PLATA REAL (pendiente del owner):**
  1. Confirmar el `operation` del RETIRO con un monto chico (probar $1, ver que descuente).
  2. Correr una carga real de prueba con `GANAMOS_DEBUG_SHAPES=1` y pasarme el JSON de
     `user/{id}/` y de `payment/` para AJUSTAR los nombres de campo (saldo/id/txId).
  3. Ver si Cloudflare deja loguear desde AWS. Si no, whitelisting/proxy.
  4. Recién ahí `PLATFORM_MODE=ganamos_api` + `GANAMOS_AGENT_USER/PASS` en SSM y redeploy.

## Sesión 2026-09-29 — GANAMOS: el repo pasa a MODO MANUAL (plataforma SIN API)

### 190. Adaptador manual `ganamosPlatformService` + bandeja "Pendientes GANAMOS" + PWA sin saldo/SSO/reembolsos + registro sólo por agente
- **Contexto (owner):** este repo es un CLON de VIPCARGASANTINO para la sala
  **GANAMOS**, que **no tiene API**: hoy todo se maneja por WhatsApp y la idea es
  migrar a la web (chat + ruleta + todas las funciones) **sin cargar/retirar desde
  la página**: el cliente PIDE por el chat y **un agente lo ejecuta a mano en el panel
  de GANAMOS**. Decisiones del owner: reembolsos APAGADOS por ahora; hgcash sigue
  (la transferencia detectada queda "pendiente de cargar" y la hace el agente);
  todos los clientes llegan CON usuario de GANAMOS creado (derivados de WhatsApp):
  el agente les crea la cuenta de la web desde el panel con el MISMO username.
- **Diseño (la clave):** no se reescribieron los ~130 puntos de `server.js` que
  hablaban con 1girox. Se creó **`src/services/ganamosPlatformService.js`** con el
  MISMO contrato que `giroxService.js` (mismos nombres, parámetros y formas de
  retorno; test de contrato en `scripts/test-ganamos-adapter.js`) y un selector
  **`src/services/platformService.js`** (`PLATFORM_MODE`: `manual` = DEFAULT de
  este repo, `girox` = el cliente original, que queda entero para volver). Todo
  `require` de girox (server.js, referralPayout/Calculation, giroxUserLink,
  giroxPublisherKeys) pasó al selector. En modo manual cada carga/retiro/bono se
  registra como **`PlatformTask`** (modelo nuevo, `reference` ÚNICA = la misma
  llave de idempotencia de siempre; un reintento devuelve `duplicate:true` sin
  segunda tarea):
  - **La acción del agente en el panel ES la confirmación** (ya lo hizo en
    GANAMOS): Depositar, retiro manual, Bonificación y confirmar pago de un
    retiro pasan `agentExecuted:true` → la tarea nace `done` (source `agent`).
    NO aparecen en la bandeja.
  - **Lo que el server generaba SOLO** (transferencia hgcash, premio de ruleta,
    fueguito, nivel VIP, lotes, código de bienvenida, devolución de retiro
    rechazado, comisión de referidos) nace `pending` (source `server`) y va a la
    sección nueva del panel **"⏳ Pendientes GANAMOS"** (badge rojo, socket
    `platform_task`, filtros pendientes/hechas/rechazadas/todas, buscador por
    usuario, link al chat). El agente lo hace en GANAMOS y marca **✅ Hecha** →
    el cliente recibe **`/sys_ganamos_acreditado`** (variables `{amount}`,
    `{bonus}`, `{motivo}`, `{rollover}`) y queda nota en el chat; **❌ Rechazar**
    exige motivo y NO acredita nada. Roles: admin todo; cargas/comunidad cargas y
    bonos; pagos retiros. Endpoints `GET /api/admin/platform-tasks?status=&username=`
    (`count=1` → sólo contador) y `POST /api/admin/platform-tasks/:id/done|reject`.
    Cada tarea pendiente deja además una nota admin-only "⏳ PENDIENTE EN GANAMOS"
    en el chat del cliente (salvo hgcash, que deja la suya con el detalle).
  - **hgcash (`hgcashAutoCarga`):** con `result.pending` el cliente recibe
    **`/sys_ganamos_carga_pendiente`** ("recibimos tu transferencia, en minutos te
    la cargan") en vez de "acreditado"; la nota al agente dice "TRANSFERENCIA
    DETECTADA — PENDIENTE de cargar en GANAMOS (con bono de $X si corresponde)";
    la Transaction lleva `metadata.platformTaskId/platformTaskStatus` (el listener
    la marca `done`/`rejected` al resolver). BankMovement/Comprobante/HgcashCharge
    se marcan igual que antes (una transferencia = una acreditación).
  - **Retiros autogestionados:** `/api/withdrawal/request` NO valida saldo
    (`balanceBefore:null`, el agente lo verifica en GANAMOS); `_deductChipsAtConfirm`
    en manual registra el débito `done` sin lecturas ni anti-fantasma (el agente ya
    debitó a mano) y crea la Transaction `withdrawal` con `metadata.manualPlatform`.
  - **Saldo/netwin no existen:** `getUserBalance`/`getPlayerStats` → `code:'manual_mode'`;
    `getUserInfoByName` devuelve un jugador "vacío" (`manual:true`, saldo null,
    bonusLocked 0) para que los guards de bono y los lotes no bloqueen;
    `/api/balance(/live)` → `{manual:true, balance:null}`; `/api/refunds/status`,
    `/api/vip/status` y `/api/cashback/status` → `{enabled:false, manual:true}`.
  - **🔒 Login:** `validateCredentials` devuelve SIEMPRE `valid:false` (test 6): el
    login sólo acepta cuentas locales (el camino "existe en la plataforma → crear
    local" no puede validar nada sin API). `/api/auth/check-username` ignora al
    jugador "vacío" (sólo la base local decide si está tomado).
  - **Registro:** `/api/auth/register` y `/api/landing/signup` responden **410**
    en manual salvo `PUBLIC_REGISTER_ENABLED=1`. El alta la hace el agente con
    "Crear usuario" del panel (mismo username que en GANAMOS) + link de acceso.
  - **Botón CASINO:** `platformSessionHandler` en manual devuelve
    `{redirectUrl: GANAMOS_PLAY_URL, openInTab:true}`; la PWA abre GANAMOS en una
    pestaña (dentro del gesto del usuario, sin iframe: otro dominio sin sesión).
  - **Rollover global** sigue: se anota en la tarea (`rolloverX` / `bonus.multiplier`)
    para que el agente lo aplique en GANAMOS; `getPlatformConfig` manual permite
    x0/2/3/5/10.
- **PWA (SW v109):** `public/js/platformmode.js` (nuevo, después de config.js) lee
  **`GET /api/public/config`** (`platformMode`, `playUrl`, `publicRegister`, `brand`)
  antes del login y en manual oculta saldo (`.dash-balance`), reembolsos y "Mi
  Perfil" (`.dash-refunds`, `.dash-user`, menú), el botón Registrarse, y cambia el
  título del CASINO; `ui.syncBalance` corta el polling al ver `manual`;
  `withdraw.js` no exige saldo (tope local desactivado); `refunds.js` oculta el
  bloque con `enabled:false`. Marca: "1GIROX/Cargas 1Girox" → **GANAMOS** en
  index.html, ui.js, manifest.json, auth.js (username por defecto vacío),
  config.js (`PLATFORM_URL` placeholder `https://ganamos.io`). ⚠️ Las IMÁGENES
  `/images/soporte-1girox.png` y `/images/banner-inicio-1girox.jpg` siguen siendo
  las de 1girox: el owner tiene que reemplazar los archivos (mismo nombre).
- **Panel (admin-sw v42):** nav "⏳ Pendientes GANAMOS" (sólo en manual; lo decide
  `platformMode` que ahora devuelve `/api/admin/me`), sección + JS al final de
  admin.js (`loadPlatformTasks`, `platformTaskDone/Reject`,
  `refreshPlatformTasksBadge` cada 60 s), oculta el $ del header del chat y
  "Seleccionar todo el saldo". `/api/auth/verify` también expone `platformMode`.
- **Comandos nuevos (seed):** `/sys_ganamos_carga_pendiente`, `/sys_ganamos_acreditado`.
  `SOPORTE_WA_MENSAJE` → "Vengo de GANAMOS necesito ayuda".
- **Envs nuevas:** `PLATFORM_MODE` (default `manual`), `GANAMOS_PLAY_URL` (⚠️ el
  owner tiene que cargar la URL REAL de GANAMOS en SSM; default placeholder
  `https://ganamos.io`), `PUBLIC_REGISTER_ENABLED`, `BRAND_NAME`. En manual NO hacen
  falta `GIROX_API_URL/KEY` (el boot loguea "Plataforma en MODO MANUAL").
- **Lo que NO cambió y conviene saber:** mensajes en código de fueguito/ruleta/VIP
  siguen diciendo "acreditado" al generar la tarea (el aviso real llega al marcar
  ✅); si molesta, se editan los `/sys_*` o se agrega un texto "en breve" (pendiente).
  Referidos: sin netwin la comisión no se calcula (falla limpio con `manual_mode`).
  `/api/admin/balance/:username` responde 400 en manual (botón oculto).
- **Validado:** `node --check` en todo lo tocado; `check-tdz` ✅; tests fríos
  cashback y rollover ✅; **`node scripts/test-ganamos-adapter.js` ✅** (31 chequeos:
  contrato completo vs giroxService, idempotencia, done/pending, settle, login
  seguro). HTML PWA 415/415 y panel 686/686, ids únicos. No se pudo levantar el
  server (sin node_modules). PROBAR en deploy: boot con "MODO MANUAL"; crear usuario
  desde el panel + link de acceso → entra a la web sin ver saldo ni reembolsos;
  CASINO abre GANAMOS en pestaña; transferencia hgcash → tarea pendiente + mensaje
  "recibimos tu transferencia" → ✅ Hecha → "ya te cargamos"; ruleta → premio en la
  bandeja; Depositar/Bonificación/pagar retiro NO generan pendientes; registro
  público da 410.

## Sesión 2026-09-18 — Ruleta diaria con premios editables + bono por instalar con tope y excedente

### 189. Bonos PENDIENTES 100% automáticos: los aplica el server en la carga (hgcash y manual), pise lo que pise el agente, y los marca usados
- **Pedido del owner:** que el bono del 100% (con tope/excedente) y el % de la
  ruleta sean TODO automáticos: en la carga por hgcash se aplican solos; en la
  carga manual también, aunque el agente cargue sin bono o con un bono mal
  calculado — siempre que al cliente le corresponda — y después que se marquen
  como usados.
- **`_pendingBonusFor(user, amount)`** (server.js, junto a la ruleta): suma el
  bono por instalar (`computeInstallBonus` con la regla del panel) + el % de la
  ruleta pendiente → `{ total, parts }`. **`_settlePendingBonuses(user, agent,
  ctx)`**: marca `firstChargeBonusStatus:'used'` + consume el % de ruleta, con
  las notas admin-only.
- **Carga manual (`/api/admin/deposit`):** si el cliente tiene algo pendiente, el
  server REEMPLAZA el bono que mandó el agente por el calculado (log + nota
  admin-only "🤖 BONO AUTOMÁTICO … en vez de los $X que había puesto …" cuando
  difieren) y la carga sale con `bonus_amount` nativo. La respuesta trae
  `autoBonus`. Sin pendientes, vale el bono del agente como siempre.
- **Carga automática hgcash (`hgcashAutoCarga`, también la asignada desde la
  bandeja):** si hay pendientes y NO es multicuenta (`_dupBank`), el depósito va
  con `bonusAmount` + `bonusMultiplier` (rollover del panel) en la MISMA
  operación (misma reference `vip-hg-*`). La Transaction guarda `bonus`, el
  cliente recibe `/sys_deposit_bonus` (con `{bonus}` y `{rollover}`), la nota al
  agente detalla el bono automático y, al éxito, `_settlePendingBonuses`. Si la
  plataforma rechaza el bono (`bonusFailed`), la carga entra igual, el bono sigue
  PENDIENTE y la nota pide aplicarlo con Bonificación.
- **Panel:** el bloque de bonos pendientes del modal Depositar y los banners
  dicen que lo aplica el sistema solo (admin-sw **v41**).
- **Validado:** `node --check` OK, `check-tdz` ✅. Back necesita redeploy.
  PROBAR: cliente con el 100% pendiente → transferencia hgcash de $10.000 → carga
  con $6.000 de bono en 1girox, mensaje "incluye $6.000 de bonificación", banner
  del chat en gris "ya utilizado"; carga MANUAL de $10.000 SIN bono → sale con
  $6.000 igual y nota 🤖; cliente multicuenta → carga sin bono y el bono queda
  pendiente para revisar.

### 188. RULETA DIARIA: premios editables (dinero con rollover / bonificación % / peso-probabilidad) + elegibilidad editable · BONO por instalar la app con TOPE ($5.000 al 100%) y EXCEDENTE (20%) · sugerencia automática del bono en Depositar
- **Pregunta del owner ("hay veces que la ruleta no le aparece a gente"):** sí, es
  por diseño (#71): la celda de la ruleta solo se muestra si el cliente tiene la
  **app instalada** (token FCM en contexto standalone) **y** es **activo** (MÁS de
  10 cargas reales en los últimos 30 días, sin contar regalos ni devoluciones). Si
  no cumple, la celda directamente no se pintaba y el cliente no sabía por qué.
  Ahora: los dos umbrales son editables desde el panel y la app muestra la celda
  BLOQUEADA 🔒 con "Faltan N cargas" (toque → toast con el detalle).
- **Ruleta — config `Config['dailyRoulette']`** = `{ prizes: [{ label, emoji, type,
  value, rolloverX, weight }], minCargas30d, requireApp }` (`getDailyRouletteConfig`,
  sin cache; sin config rige la pirámide histórica `ROULETTE_PRIZES` + 10 cargas +
  app). Tipos: **`cash`** = fichas que se acreditan solas como BONO vía
  `girox.creditGift` con el `rolloverX` de la fila (si el rollover GLOBAL está
  encendido lo pisa el global; el panel lo avisa y deshabilita la columna);
  **`percent`** = bonificación "+X% EXTRA en la PRÓXIMA CARGA": queda pendiente en
  `User.dailyRoulettePendingPct/Label/SpinId/At` (un % nuevo pisa al anterior), el
  spin queda `percent_pending`, nota admin-only en el chat, banner violeta en el
  chat del panel con "Marcar aplicado" (`POST /api/admin/users/:id/roulette-
  percent/use`), y se consume solo al cargar con bono (`_consumeRoulettePercent`
  → spin `percent_used`); **`none`** = sin premio. `weight` = peso relativo; la
  probabilidad real (`pct`) sale de weight / Σ y se muestra en el panel y en la
  app (chips de premios bajo el botón GIRAR). El budget pacing aplica solo al
  dinero. `DailyRouletteSpin` + `prizeType`, `prizePct`, `rolloverX` y estados
  `percent_pending|percent_used`. Endpoints `GET/PUT /api/admin/roulette/config`
  (PUT solo admin general, valida 1–12 premios, valor > 0 en dinero, 1–500 en %,
  peso > 0). Status/spin/test-spin/recent-winners/history/stats/retry-credit usan
  la config (test-spin y ganadores del día muestran los % también).
- **Panel → Ruleta diaria:** card nueva "🎁 PREMIOS Y PROBABILIDADES": tabla
  editable (emoji, etiqueta, tipo, valor, rollover, peso, Prob. calculada, 🗑️),
  "➕ Agregar premio", valor esperado por giro, y abajo "Cargas mínimas en 30 días
  (más de)" + "Exigir la app instalada" + GUARDAR. Historial con badges "% PENDIENTE
  / % APLICADO" y la columna Premio muestra "+X% próx. carga".
- **Bono por instalar la app — regla con TOPE (owner):** `Config['installBonus']
  = { pct: 100, capArs: 5000, excessPct: 20 }` (`getInstallBonusConfig`,
  `computeInstallBonus(amount)` = min(carga, tope)×pct% + resto×excessPct%,
  `installBonusRuleText`). Ej.: carga $10.000 → $5.000 + $1.000 = $6.000 de bono.
  Endpoints `GET/POST /api/admin/install-bonus` (POST solo admin general) + card
  "📲 Bono por instalar la app (tope y excedente)" en Config con vista previa del
  ejemplo. `/api/install-bonus/status` expone `rule` (con `text`); `GET /api/users/
  :id` expone `installBonusRule` al staff. **Textos:** `/sys_install_bonus` con
  variables nuevas `{pct}`, `{tope}`, `{excedente}` y **`{regla}`** (seed + fallback
  actualizados; migración idempotente que appendea `{regla}` al texto guardado si
  no lo tiene), nota admin-only del reclamo con la regla, cartel del home
  (`installBonusTitle`, `installBonusRuleText`, aviso), botón "Reclamar mi N%",
  Información del Servicio (`infoInstallBonusDesc`) y modal de pauta
  (`adInstallBonusTitle/Desc`) — todos los completa `installbonus.js` con la
  config (`VIP.state.installBonusRule`); el modal "para girar la ruleta" ya no
  dice "$5.000 GRATIS" sino la regla vigente.
- **Modal Depositar (panel):** bloque "bonos pendientes" (`depositPendingBonusGroup`):
  si el cliente tiene el bono de instalación pendiente y/o un % de ruleta, al
  escribir el monto muestra el cálculo (ej. "$5.000 al 100% + $5.000 al 20% →
  $6.000") y **pre-carga "Monto de Bonificación"** con el sugerido (el agente puede
  pisarlo con los botones de %). Al cargar con bono > 0, el server marca solos el
  bono de instalación (`firstChargeBonusStatus:'used'` + nota con la regla y lo que
  correspondía) y el % de ruleta. "Marcar como usado" a mano sigue existiendo.
  `window._chatUserInfo` guarda el user del chat abierto para el modal.
- **Validado:** `node --check` OK (server.js, User.js, DailyRouletteSpin.js,
  roulette.js, installbonus.js, admin.js, SWs); `check-tdz` ✅; tests de cashback y
  rollover ✅; HTML panel 681/681 divs, ids únicos; PWA 415/415. SW PWA **v108**,
  admin-sw **v40**. **Back necesita redeploy** (corre la migración de `{regla}`).
  PROBAR: Ruleta → editar premios (agregar "+20% próx. carga" con peso 10) →
  guardar → en la app las chips muestran los % y al girar puede salir el % (banner
  violeta en el chat del panel); bajar "cargas mínimas" a 0 → la ruleta le aparece
  a todos; Config → regla del bono → cartel del cliente y `/sys_install_bonus`
  muestran "hasta $5.000 … 20% del resto"; Depositar a un cliente con el 100%
  pendiente por $10.000 → sugiere $6.000 y al cargar queda marcado usado solo.

## Sesión 2026-09-16 — Rollover GLOBAL de bonos + multicuenta por TITULAR del comprobante

### 187. HOTFIX deploy caído: `Cannot access 'bonusRollover' before initialization` (TDZ) + chequeo `scripts/check-tdz.js`
- **Incidente (owner, 2026-09-16 17:01 UTC, logs de las 2 instancias):** al subir
  la versión con #184–#186 el server no arrancaba en ninguna instancia (502 Bad
  Gateway, "Impaired services on all instances"); el owner volvió a la versión
  anterior a las 17:05 y quedó OK. Causa: en #184 puse el bloque del rollover
  global (`const BONUS_ROLLOVER_OPTIONS = bonusRollover.BONUS_ROLLOVER_OPTIONS`,
  L482) justo después del `require` de girox, pero el `require` de
  `src/utils/bonusRollover` quedó en L573 → ReferenceError a nivel superior al
  cargar el módulo. `node --check` no lo detecta (es runtime). El otro error del
  log (`ValidationError: options.validate.keyGeneratorIpFallback`) es el aviso
  conocido de express-rate-limit (#123), no fatal. Como crasheó ANTES de
  `initializeData`, no corrió ninguna migración: la base quedó intacta.
- **Fix:** los requires de `bonusRollover` y `holderKey` se movieron arriba, justo
  después de `const girox = require(...)` y antes del bloque que los usa (con
  comentario ⚠️).
- **`scripts/check-tdz.js` (nuevo):** para cada `const X = require(...)` de nivel
  superior busca usos de `X` a nivel superior en líneas anteriores, y rutas
  `app.*` con middleware antes de `const authMiddleware`. Verificado: con el
  código roto reporta exactamente `L482 usa bonusRollover … require en L573`; con
  el fix pasa. Agregado al flujo de trabajo en CLAUDE.md (correrlo siempre que se
  toque server.js).
- **Validado:** `node --check` OK, `node scripts/check-tdz.js` ✅ (81 requires,
  authMiddleware L2929), `node scripts/test-rollover-multicuenta.js` ✅. **Volver a
  deployar esta versión** (incluye #184, #185, #186 + este fix). Al arrancar tiene
  que loguear "✅ {rollover} agregado a N comando(s)" y "Server started".

### 186. Mensajes automáticos de bono con la nota "Este bono tiene ROLLOVER xN" (+ fix del lote)
- **Pedido del owner:** que todos los mensajes automáticos al cliente cuando se le
  da un bono (carga con bonus, Bonificación, reembolsos, etc.) digan que el bono
  incluye rollover "x" (el configurado en el panel).
- **Helper `_rolloverNoteText(x, {short})` / `_rolloverNote(flowValue)`** (server.js,
  junto a `applyGlobalRollover`): "🎯 Este bono tiene ROLLOVER xN: ya podés
  jugarlo, y para poder RETIRARLO tenés que apostarlo N veces (recibís $1.000 →
  apostás $N.000). El rollover se completa jugando slots y casino — las apuestas
  en DEPORTES NO suman." (versión corta para toasts). Con x0 devuelve '' (sin
  nota). `x` = `r.rolloverApplied` del cliente de la API cuando está a mano (lo
  REALMENTE acreditado), si no `applyGlobalRollover(valorDelFlujo)`.
- **Variable nueva `{rollover}`** en los comandos `/sys_deposit_bonus`, `/sys_bonus`,
  `/sys_vip_levelup`, `/sys_welcome_code_cash` y `/sys_lote_aviso_cash` (seeds,
  fallbacks y descripciones actualizados). **Migración idempotente en
  `initializeData`:** a los comandos guardados con texto que NO tengan
  `{rollover}` se les appendea al final (pipeline `$concat`); vaciados a
  propósito no se tocan. `/sys_lote_canje_cash` ya tenía `{rollover}`.
- **Mensajes armados en código:** reembolso diario/semanal/mensual y rakeback
  (toast: nota corta), fueguito (suma "las apuestas en DEPORTES no suman"),
  reembolso en vivo (toast de la PWA con `rolloverX`), ruleta (`rolloverX` en el
  giro y en el status → línea 🎯 en el recuadro "¡GANASTE!").
- **FIX de #184:** `_nbChatText` (aviso del lote al cliente) usaba `_batchRoll`,
  variable local de `_creditNotifBatchGift` → ReferenceError al avisar un lote.
  Ahora resuelve el suyo con `applyGlobalRollover(batch.rolloverX)`. (`node
  --check` no lo detectaba.)
- **Validado:** `node --check` OK (server.js, refunds.js, roulette.js, SW v107).
  Back necesita redeploy (corre la migración de comandos al arrancar y loguea
  "✅ {rollover} agregado a N comando(s)"). PROBAR: carga con bonus → el mensaje
  al cliente termina con la nota x3; Bonificación → ídem; reclamar reembolso →
  toast con "Rollover x3"; COMANDOS → los 5 comandos muestran `{rollover}`.

### 185. PWA: "todos los bonos tienen rollover xN" en Información del Servicio + modal "¿Qué es el rollover?"
- **Pedido del owner (captura):** en la tarjeta "Bonos en tus cargas" del modal
  Información del Servicio, decir que TODOS los bonos tienen rollover "x" (el
  configurado en el panel), con un botón de info que explique cómo funciona el
  rollover y que deportes no cuenta — al estilo del bloque "INFORMACIÓN —
  Reembolso y Rollover" del gemelo.
- **Backend:** `GET /api/refunds/status` suma `bonusRollover: { enabled, x }` con
  el EFECTIVO de `getGlobalBonusRollover()` (validado contra la plataforma = lo
  que se acredita). Apagado → `{enabled:false, x:0}`.
- **PWA (index.html + refunds.js, SW v106):** línea dorada "🎯 Todos los bonos y
  regalos tienen rollover xN" + botón "ℹ️ ¿Qué es el rollover?" en la tarjeta
  "Bonos en tus cargas" del infoModal, y la misma línea a lo ancho (con botón
  "¿Qué es?") al final del grid del adServiceModal (los dos modales van a la
  par). Modal nuevo `rolloverInfoModal`: qué bonos lo tienen, entra YA al saldo,
  qué es el rollover con ejemplo "recibís $1.000 → apostás $N.000", se completa
  jugando SLOTS y CASINO, DEPORTES NO suma (ni para el rollover ni para el
  reembolso), la plata está en el saldo y solo afecta el retiro.
  `updateRolloverLabels(br)` (llamada desde `updateRefundLabels`) completa el xN
  y el ejemplo; con el global apagado oculta la línea. `VIP.refunds.
  showRolloverInfo()` abre el modal.
- **Validado:** `node --check` OK (server.js, refunds.js, SW); index.html 415/415
  divs, ids únicos. Back necesita redeploy (campo nuevo del status); la PWA lo
  toma en la próxima carga. PROBAR: menú → Información del Servicio → tarjeta
  Bonos con "rollover x3" → botón → modal con el ejemplo $1.000 → $3.000.

### 184. (A) ROLLOVER GLOBAL de bonos (x0/x2/x3/x5/x10, default x3) + (B) MULTICUENTA por TITULAR del comprobante (ESPEC-ROLLOVER-GLOBAL-Y-MULTICUENTA-TITULAR.md, tal cual)
- **Pedido del owner:** implementar A y B de la espec (copiada a `docs/`, viene del
  gemelo PAUTANUEVAsantino #278/#279), mostrando antes dónde están acá los 3
  puntos del cliente de la API y la verificación del comprobante, y validando
  con las tablas A.6 y B.6.
- **Dónde estaba cada cosa en ESTA repo (diagnóstico):** (1) `giroxService.
  creditUserBalance` rama con `multiplier` explícito (`/bonus` estricto: botón
  Bonificación, welcome code cash, lotes); (2) rama SIN multiplier = bono 0
  "regalo directo" (reembolsos, ruleta, rakeback, VIP, referidos, devolución);
  (3) `depositToUser` con `wagering.bonusAmount/bonusPercent/bonusMultiplier`
  (carga con bonus del agente); y el helper `_creditGiftWithRollover` de
  server.js (fueguito, reembolso en vivo) que hacía a mano lo que el gemelo
  tiene en `creditGift`. La verificación del comprobante:
  `analyzeComprobanteFromMessage` (server.js), que guarda `originHolder` pero no
  lo cruzaba con nadie; el fraud-check del panel solo miraba dispositivo,
  teléfono e IP.
- **A — cliente de la API (`giroxService`):** `setRolloverResolver(fn)` +
  `_globalRollover()` (server.js inyecta el efectivo o null). Los 3 puntos:
  **`creditGift(username, amount, {rolloverX, reference, description,
  ignoreGlobalRollover})`** NUEVO (mismo nombre/contrato que el gemelo): resuelve
  el global (pisa `rolloverX`), con x0 va por el bono 0 "regalo directo" de
  siempre (`_creditDirectGift`, extraída sin cambios), con x>0 hace los
  prechecks contra GET /config, el guard de bono activo (> $50 bloqueado o a
  reclamar → no pisar) y `/bonus`; si no puede, depósito CON multiplier; devuelve
  `via`, `creditedAs`, `rolloverApplied`, `claimRequired`, `fallbackReason`.
  **`creditUserBalance`** con `multiplier` aplica el global salvo
  `ignoreGlobalRollover` (+ `rolloverApplied`); sin multiplier delega en
  `creditGift` propagando `ignoreGlobalRollover`. **`depositToUser`** aplica el
  global a `bonus_multiplier` solo cuando la carga lleva `bonus_amount`/
  `bonus_percent` (un `multiplier` suelto no se toca). `_creditGiftWithRollover`
  (server.js) quedó como wrapper de `girox.creditGift` (alias `_creditFireReward`
  intacto). **Excluidos:** comisión de referidos (`referralPayoutService`,
  `ignoreGlobalRollover:true`) y la parte bono de la devolución de retiro
  rechazado (`vip-payoutref-bonus-*`); la parte fichas ya iba por depósito sin
  wagering.
- **A — server/panel:** `src/utils/bonusRollover.js` (parte PURA:
  `resolveGlobalRollover(rawCfg, allowed)` → `{enabled, x, effective, allowed,
  snapped, options}` con snap al permitido más cercano hacia ARRIBA;
  `pickRollover`). `getGlobalBonusRollover()` (Config['bonusRolloverGlobal'] +
  `bonus.multipliers` de GET /config, sin cache) y `applyGlobalRollover(flow)`.
  `getGiroxBonusMultiplier` devuelve el global si está encendido (carga con
  bonus + Bonificación). A.4 coherencia: fueguito (status ×2 + claim), reembolso
  en vivo (status → claim), código de bienvenida (status + cash), lotes (crédito
  + mensajes al cliente/agente) usan `applyGlobalRollover`. Endpoints `GET/POST
  /api/admin/bonus-rollover` (POST solo admin general; 400 si x ∉ opciones).
  Card "🎯 Rollover GLOBAL de bonos" en Config (switch + botones x0/x2/x3/x5/
  x10, los no permitidos en gris con ⚠️ y tooltip, hint con el efectivo y aviso
  de `snapped`). **Decisión del owner (2026-09-16): TODO con rollover x3, y ya
  pidió a 1girox que habilite x3 en `bonus.multipliers` de la cuenta** → el
  efectivo es x3 sin aviso (si el GET /config cacheado 10 min todavía trae la
  lista vieja, el snap a x5 dura hasta el redeploy o hasta que venza el cache).
  Default ENCENDIDO x3: al deployar, TODOS los regalos que hasta hoy salían como
  bono 0 (reembolsos, ruleta, rakeback, VIP) pasan a tener rollover x3 — es lo
  pedido. Verificar post-deploy: la card muestra x3 en color normal, sin ⚠️.
- **B — multicuenta por titular:** `src/utils/holderKey.js` (`holderKey`: sin
  acentos/puntuación, mayúsculas, ≥2 palabras y ≥8 letras), campo
  `Comprobante.originHolderKey` (index; se guarda al crear el comprobante),
  `_findHolderConflict(userId, holderName)`: comprobantes verificados
  (unique/no_key) de OTRAS cuentas por key nueva O nombre exacto
  case-insensitive (filas viejas), y movimientos bancarios de OTRAS cuentas por
  `fromKey` o `fromName`. Usado en 3 lugares: (1) al verificar el comprobante →
  nota admin-only "🚨 MULTICUENTA POR TITULAR: … YA cargó en @otro (comprobante
  anterior | transferencia confirmada por el banco). Si se carga a mano, SIN
  bonos automáticos" + log WARN; (2) `hgcashAutoCarga`: cruce de identidad
  bancaria (`_bankIdentityOr` sobre BankMovement, BANK_IDENTITY_STATES) y, si no
  dio, el titular → la carga entra igual + alerta "MULTICUENTA CONFIRMADA POR
  BANCO" (en esta repo la auto-carga no aplica bonos automáticos, así que no hay
  nada que apagar); (3) fraud-check del panel: señales nuevas `bank` (🏦, mismo
  CBU/titular de origen en movimientos matcheados) y `receipt_holder` (🧾, mismo
  titular en comprobantes leído por la IA), ambas fuertes. Fail-open en los 3.
- **Validado:** `node --check` OK (server.js, giroxService.js,
  referralPayoutService.js, Comprobante.js, bonusRollover.js, holderKey.js,
  admin.js, admin-sw.js); `node scripts/test-rollover-multicuenta.js` ✅ (tablas
  A.6 y B.6 completas: la aritmética en frío + chequeos estáticos de los 3
  puntos, exclusiones y los 3 usos del cruce); scan TDZ 0; HTML del panel
  664/664 divs, 26/26 sections, ids únicos. admin-sw **v39**. **Back necesita
  redeploy; panel, recargar.** PROBAR: Config → card Rollover global muestra x3
  seleccionado SIN ⚠️ ("Activo: todos los bonos salen con rollover x3"); carga
  manual con bonus 20% → en 1girox `bonus_multiplier` 3; reclamar fueguito →
  mensaje y bono con x3; reembolso semanal → Bono con x3; apagar el
  switch → fueguito vuelve a su x5 propio y reembolsos a bono 0; comisión de
  referidos y devolución de retiro → sin rollover; comprobante de un titular que
  ya cargó en otra cuenta → nota 🚨 en el chat y señal 🧾 en el banner amarillo.

## Sesión 2026-09-11 — Reembolso EN VIVO acumulativo sobre plata real (ESPEC-REEMBOLSO-1GIROX.md) + 🏦 Banco

### 183. 🏦 BANDEJA DEL BANCO en tiempo real + carga manual ANCLADA + BAJADAS + CIERRE DIARIO (réplica 1:1 del #155 del gemelo AUTOREEMBOLSOS, adaptada a 1girox)
- **Pedido del owner:** exactamente la misma funcionalidad que el gemelo
  (`~/Documents/AUTOREEMBOLSOSjygactivo`, paquete `docs/replicas/README-2026-09-11-
  banco.md` + patch), con los MISMOS nombres de modelos, campos, endpoints, eventos
  de socket y funciones del panel, para que los próximos parches se porten 1:1.
  Objetivo de negocio: ninguna carga de más ni de menos — toda transferencia
  hgcash termina asignada a un usuario (o marcada "no corresponde"), toda carga
  tiene su transferencia (u origen declarado), y un cierre diario automático lo
  cruza y avisa por Telegram.
- **Diferencia de plataforma (1girox ≠ JUGAYGANA), decisiones tomadas:**
  - La acreditación asignada va por `hgcashAutoCarga({assign})` con la MISMA
    reference idempotente `vip-hg-<coelsa|movementId>` (es la misma transferencia:
    un reintento devuelve `duplicate:true` y no paga dos veces). Sin `ambiguous`
    (eso era el HTML/timeout de JUGAYGANA; acá la idempotencia lo resuelve).
  - **Cruce 2 del cierre (cajero) = `sin_datos`:** verificado en el manual
    `docs/PARTNER-APIv1.15.pdf` — `/deposit`, `/withdraw` y `/bonus` devuelven
    SOLO el `balance` del JUGADOR y no existe endpoint de saldo del agente
    (`GET /agents` lista sub-agentes, sin saldo). Igual quedaron `CashierSnapshot`
    y `giroxService.setCashierBalanceHook` cableados: si 1girox agrega
    `agent_balance` (o `agent.balance`) a esas respuestas, el cruce arranca solo.
    **PENDIENTE: pedirle a 1girox el saldo del agente en las respuestas de plata.**
    Rótulo en tiles y Telegram: "Cajero 1girox".
  - Textos al agente y a Telegram dicen 1girox. `girox.errToString` nuevo
    (paridad con el gemelo) para normalizar `.error`.
  - Esta repo no tiene ruleta de bienvenida/diaria %, bono de primera carga ni
    lote automático en la auto-carga (eso es de PAUTANUEVA): `assign` conserva lo
    que SÍ hay acá (mínimo — salteado con assign, candado HgcashCharge por coelsa,
    red de seguridad anti-duplicado — saltable con `force`, mensaje `/sys_deposit`,
    SLA, oferta de recuperación).
- **Modelos:** `BankMovement` + `fromKey` (identidad bancaria normalizada del
  titular, la setea el webhook), `chargeSource` (auto|assigned|manual_link|
  legacy_amount|legacy_name|close_link), `transactionId` (index), `assignedBy/At`,
  `resolution/resolutionNote/resolvedBy/At`, `outKind` (payout|sweep|unknown),
  `payoutId`, `sweepId`, índice `{direction, matchStatus, createdAt}`. Nuevos:
  **`BankSweep`** (bajadas), **`DailyClose`** (cierre por día, diffs con `key`
  estable y marca resuelto), **`CashierSnapshot`** (TTL 120 d; hoy vacío). Sin
  migración (defaults null). Helpers portados a server.js: `_bankFromKey` /
  `_bankIdentityOr` (BANK_IDENTITY_MIN_NAME 8), `_artDateKey/_artHour/_artDayRange`,
  `_projectLabel`. Servicio nuevo `src/services/telegramAlertService.js` (env/SSM
  `TELEGRAM_ALERT_BOT_TOKEN` + `TELEGRAM_ALERT_CHAT_ID`, lazy; sin token no manda
  nada). `src/services/bankCloseService.js` portado con textos 1girox.
- **`hgcashAutoCarga({movement, comprobante, mode, assign})`:** comprobante
  OPCIONAL (`compId`, cada `Comprobante.updateOne` con `if (compId)`); `assign =
  {user, agent, agentRole, agentId, force}` toma también movimientos frenados
  (needs_review/error/no_match), sin mínimo, red de seguridad saltable con
  `force`; Transaction `source:'hgcash_assigned'` con el agente; movimiento
  `manual_charged` + `chargeSource:'assigned'` + `assignedBy/At` +
  `transactionId` (= Transaction.id). **Devuelve `{ok, reason|txId}`**
  (claimed / comprobante_taken / user_not_found / shadow / below_min / duplicate /
  possible_duplicate / deposit_failed / exception). Emite `_emitHgcashUpdate(kind,
  movementId)` en cada salida.
- **Carga manual (`/api/admin/deposit`) ANCLADA:** acepta `movementId`, `origin`
  (hgcash|otro_banco|sin_movimiento) y `originNote`. Con movimiento: monto EXACTO,
  claim atómico ANTES de acreditar; éxito → `manual_charged` + `transactionId` +
  `chargeSource:'manual_link'`; fallo/excepción → `_bankReleaseClaim`. Transaction
  `metadata.{origin, originNote, movementId}`. Sin movimiento:
  `hgcashConsumeOnManualDeposit(…, txId)` ahora también retro-vincula por
  **titular** (originHolder de los comprobantes del cliente en 6 h vs `fromKey`
  de pendientes del mismo monto → `legacy_name`) y guarda el `transactionId` +
  `Transaction.metadata.movementId`.
- **Webhook:** salientes clasificados por externalID (`sweep-<id>` → bajada;
  otro → pago; ninguno → unknown); `fromKey`; `bank_movement` (documento sin
  `raw`) en cada alta Y en cada reentrega; `TRANSACTION_REQUEST` de `sweep-…` (o
  request cuyo `id` es `hgRequestId` de una BankSweep) → `_handleSweepStatusWebhook`.
  Fan-out y guard anti-bucle intactos.
- **Endpoints (bloque "#183 BANDEJA DEL BANCO", justo antes de PAGOS AUTOMÁTICOS,
  después del `const authMiddleware` — scan TDZ 0):** `GET /api/admin/bank/tray?
  tab=pending|today|day&day=&search=&amount=`, `GET …/bank/users-search?q=`,
  `GET …/bank/movements/:id/suggestions`, `POST …/assign {userId, force}`,
  `POST …/link {transactionId}`, `POST …/resolve {note}` (admin), `POST …/reopen`
  (admin), `GET …/bank/balance` (admin|withdrawer, reusa `_hgcashBalanceCache`).
  Bajadas: `GET/POST …/bank/sweeps` (admin|withdrawer; destino guardado, CBU o
  alias vía `hgcashPay.lookupAlias`; chequeo de saldo neto; cash-out con
  externalID `sweep-<id>`; Telegram "🏦 BAJADA"), `POST …/sweeps/:id/sync`,
  `GET/POST …/bank/sweep-destinations` (`Config['sweepDestinations']`; editar
  solo admin). Cierre: `GET …/bank/close`, `GET …/bank/close/:date` (`?live=1`),
  `POST …/close/:date/run {telegram}` (admin), `POST …/close/:date/resolve {key,
  note, reopen}` (admin). Cron `_runDailyCloseTick` cada 5 min: desde las 00:05
  ART corre el día anterior UNA vez por clúster (claim `Config['dailyclose_last']`),
  Telegram con arrastre, socket `bank_close`.
- **Panel (admin-sw v37 → v38):** nav **🏦 Banco** (`nav-item-bank`, admin |
  depositor | withdrawer, badge de pendientes), `bankSection` con tabs ⏳
  Pendientes / 📅 Hoy / 🗓️ Otro día / ⬆️ Bajadas / 🧾 Cierre diario; modales
  `bankAssignModal` / `bankSweepModal` / `bankSweepDestModal`; bloque
  `depositOriginGroup` en el modal Depositar ("¿De dónde viene la plata?": si hay
  UNA pendiente del mismo monto se propone sola y fija el monto); listeners
  `bank_movement` / `hgcash_movement` / `bank_close`; mismas funciones globales
  que el gemelo (bankSetTab, loadBankTray, openBankAssign, bankAssignConfirm,
  bankLink, bankResolve, bankReopen, openSweepModal, submitSweep, openBankClose,
  bankCloseResolve, getDepositOrigin…). Tile del cajero: "🎰 Cajero 1girox".
- **Validado:** `node --check` OK (server.js, giroxService.js, BankMovement.js,
  BankSweep.js, DailyClose.js, CashierSnapshot.js, bankCloseService.js,
  telegramAlertService.js, admin.js, admin-sw.js); scan TDZ: 0 rutas con
  middleware antes de `const authMiddleware` (línea ~2812); HTML del panel
  659/659 divs, 26/26 sections, 560 ids únicos. Sin cambios en la PWA.
  **Back necesita redeploy (+ cargar `TELEGRAM_ALERT_BOT_TOKEN` y
  `TELEGRAM_ALERT_CHAT_ID` en SSM para las alertas); panel, recargar.**
  **PROBAR:** (1) llega una transferencia sin foto → 🏦 Banco → Pendientes al
  instante (sin F5) → Asignar → se acredita (en 1girox con ref `vip-hg-…`), la
  fila pasa a verde y desaparece; (2) Depositar a mano con una pendiente del
  mismo monto → viene preseleccionada → queda "manual anclada" y NO se auto-carga
  cuando después llega la foto; (3) bajada chica a un destino guardado →
  Telegram "🏦 BAJADA" + fila en Bajadas + saliente "Bajada" en la bandeja;
  (4) 🧾 Cierre → Recalcular hoy → tiles y diffs (cajero: "sin datos"); a las
  00:05 ART llega el cierre a Telegram; (5) resolver un diff con nota → ✅ con tu
  usuario y el cierre pasa a "0 diferencias". **Fase acordada en el gemelo
  (aplica acá):** modo espejo primero; cuando el cierre dé 0 varios días, apagar
  la carga manual con monto libre (solo asignar desde la bandeja) — decisión del
  owner.

### 182. Reembolso acumulativo de por vida + reembolsos por período sobre plata REAL (implementación de la espec, tal cual)
- **Pedido del owner:** implementar el reembolso siguiendo
  `docs/ESPEC-REEMBOLSO-1GIROX.md` (copiada desde la repo gemela
  PAUTANUEVAsantino, WORKLOG #254→#276 de allá) tal cual, mostrando antes cómo
  estaba el cálculo acá y validando con la tabla de casos de la §7.
- **Cómo estaba acá (diagnóstico):** SOLO reembolsos por PERÍODO (diario/semanal/
  mensual) con `netLoss = max(0, casinoNetwin)` del período × rango. Diferencias
  con la espec: (§3) no existía el acumulado de por vida — la ganancia "vencía"
  con el período y las pérdidas siguientes cobraban igual; no se descontaba
  NADA de lo regalado (ni local ni `bonus.granted`, que `getPlayerStats` ni
  parseaba) → un cliente que cargó $20k, recibió $20k de regalo y perdió $40k
  cobraba el % sobre los $40k; (§4) sin registro de reclamos en vivo, sin
  descuento de lo ya cobrado, sin tope diario; (§5) el reembolso por período no
  restaba `bonus.granted` ni el cashback ya cobrado en el período. Lo que YA
  cumplía: reserva atómica antes de acreditar, reference derivada del período
  (`vip-rf-*`), solo casino, hora ART, montos en pesos, bono 0 como regalo.
- **Nuevo `src/utils/cashbackFormula.js` (fórmula PURA, §3):**
  `computeCashback({carryNet, liveNet, carryGranted, liveGranted,
  giftedLocalBefore, giftedLocalLive, paidLife, paidToday, pct, maxDailyArs,
  minArs})` → `reclamable = floor(pct% × max(0, (carryNet+liveNet) −
  [max(localViejo,grantedViejo) + max(localVivo,grantedVivo)]) − cobrado)`,
  capado por `topeDiario − cobradoHoy`; `nextFold(anchor, hoy)` = plegado de
  60 días cuando el tramo vivo pasa los 85 (§3.4). Sin DB ni API a propósito:
  `scripts/test-cashback-formula.js` la valida en frío contra la tabla de §7
  (`node scripts/test-cashback-formula.js` → ✅ todos). ⚠️ Nota sobre el caso
  §7.4 ("pierde 100k, cobra 5k, pierde 100k más → $5.000"): con la fórmula de
  la espec (§3.2: lo cobrado cuenta como regalo) da $5.000 solo si continúa al
  caso 3 (también perdió los $5k del reembolso → netwin 205k); si el reembolso
  NO se perdió da $4.750 (es el "efecto aceptado" de §3.2, lado conservador).
  El test cubre las dos variantes.
- **Modelo `CashbackClaim` (nuevo) + campos en `User`:** `cashbackAnchorAt`,
  `cashbackCarryNet` (puede ser NEGATIVO: la ganancia vieja resta para
  siempre), `cashbackCarryGranted`. Índice único `userId+dateKey+seq`
  (`unique_user_day_seq`) = candado del reclamo; `status` pending|credited
  (los pending cuentan como cobrado, §4.2); `creditedAs` bonus|deposit.
  Registrado en `src/models/index.js` y `config/database.js`.
- **`giroxService`:** `getPlayerStats` y el batch parsean el bloque `bonus`
  del /stats (`bonusGranted`, `bonusStillLocked`, 0 si la API no lo manda);
  `opts.includeRaw` devuelve la respuesta cruda sin cachear.
- **Motor `_cashbackStateToday(userId, username, {fresh})` (server.js, tras
  `_refundReference`):** ancla = alta del usuario o `CASHBACK_STATS_EPOCH`
  (2026-07-31, no hay stats previas); plegado con `User.updateOne` condicionado
  a `cashbackAnchorAt` previo (`$inc` carryNet/carryGranted + `$set` ancla; si
  no modificó, relee y sigue → dos instancias no pliegan dos veces); tramo vivo
  `getPlayerStats(ancla → hoy)`; regalos LOCALES por aggregation sobre
  Transaction partida por la MISMA ancla (`< ancla` / `≥ ancla`) — matchea por
  `userId` O `username` porque las Transactions viejas de reembolso no guardan
  userId; suma `deposit.bonus` + tipos bonus/fire_reward/refund/rakeback/
  vip_levelup/referral_commission/roulette (incluye el propio cashback cobrado,
  `metadata.source:'instant_cashback'`, §3.2). ⚠️ **Trampa propia de esta
  repo:** la carga con bonus del agente escribe el bonus DOS veces (campo
  `bonus` del deposit + Transaction 'bonus' aparte "Bonificación incluida en
  depósito…"): la aparte se EXCLUYE de la suma (por `metadata.source:
  'deposit_bonus'`, que se agrega desde hoy, y por regex del description para
  las viejas). Cobrado = CashbackClaim pending+credited. Log `[cashback]
  regalos: local vs plataforma` cuando difieren (§3.3).
- **Endpoints:** `GET /api/cashback/status` (`?fresh=1` sin cache, cooldown
  30s por usuario → 429 con `retryInSec`), `POST /api/cashback/claim`
  (authLimiter; §4 completo: recalcula fresh → mínimo/tope → reserva del seq
  con índice único (2 intentos) → guard anti doble click 20s → acredita con
  `_creditGiftWithRollover(..., 'CASHBACK')` = `/bonus` con el rollover del
  panel, cae a depósito CON multiplier si el jugador tiene bono activo o el
  feat no está — es el helper del fueguito renombrado, `_creditFireReward`
  quedó como alias — reference **`vip-cbk-<userId>-<YYYY-MM-DD>-<seq>`**;
  fallo → se borra la reserva y el reintento reusa el MISMO seq/reference;
  éxito → claim `credited` + Transaction `bonus` con `metadata.source:
  'instant_cashback'` + nota admin-only en el chat). Config: `GET/POST
  /api/admin/instant-cashback` (`Config['instantCashback']` = {enabled, pct,
  rolloverX, minArs, maxDailyArs}; defaults apagado / 5% / x2 / $300 /
  $50.000; POST solo admin general y valida el rollover contra
  `bonus.multipliers`). Diagnóstico `GET /api/admin/girox/stats-raw?username=
  X&days=30` (solo admin general): `parsed.bonusGranted` + respuesta cruda.
- **Reembolsos por PERÍODO (§5) — status + los 3 claims:** `netLoss = max(0,
  casinoNetwin − bonusGranted)` del período (el diario también, para ser
  consistente — la espec habla de semanal/mensual "si el proyecto lo tiene";
  acá el diario existe y se mantiene) y del monto calculado se resta lo ya
  cobrado como reembolso en vivo dentro del período (`_cashbackPaidBetween`,
  claims `credited` por `createdAt`). Imprecisión aceptada por la espec: un
  bono otorgado la semana anterior y perdido esta semana no se descuenta.
- **Panel:** card "📉 Reembolso en vivo" en Config (junto a los rangos; solo
  admin general — se oculta si el GET da 403), `loadInstantCashbackCfg` /
  `saveInstantCashback`. Transacciones: el reembolso en vivo es su propia
  categoría `cashback` (resumen `summary.cashback`, se resta de
  "Bonificaciones", suma a `gifts`; filtro "📉 Reembolso en vivo" → el back
  filtra `type:'bonus' + metadata.source:'instant_cashback'`, y el filtro
  "Bonificaciones" lo EXCLUYE); badge `.type-badge.cashback`. admin-sw **v37**.
- **PWA (`refunds.js` + index.html):** `loadCashbackStatus` corre junto con
  `loadRefundStatus`; botón "📉 Reembolso EN VIVO" en el modal 🎁 Reembolsos
  (oculto si la feature está apagada; muestra "$X para reclamar" cuando hay);
  modal propio `showCashbackModal` y el mismo recuadro arriba de "Tus
  reembolsos" en el perfil: pérdida real acumulada, ya cobrado, rollover,
  tope, botón RECLAMAR (confirm) y 🔄 Actualizar (`?fresh=1`). Tras reclamar
  refresca saldo y los reembolsos por período. SW PWA **v105**.
- **Validado:** `node --check` OK (server.js, giroxService.js, User.js,
  CashbackClaim.js, index.js, database.js, cashbackFormula.js, admin.js,
  refunds.js, SWs) + `node scripts/test-cashback-formula.js` ✅ (todos los
  casos de §7; los de doble click y timeout se cubren por diseño: índice
  único + reference estable). **Back necesita redeploy; panel y PWA,
  recargar.** PROBAR post-deploy: (1) `stats-raw` de un jugador con bonos
  recientes → `bonusGranted > 0`; (2) activar la card en Config con 5% / x2 /
  $300 / $50.000; (3) cliente que perdió → 🎁 Reembolsos → "Reembolso EN
  VIVO" muestra el reclamable, RECLAMAR → saldo sube, en 1girox figura como
  Bono con rollover x2 y ref `vip-cbk-…`, nota admin-only en el chat, fila
  "📉 Reembolso en vivo" en Transacciones; (4) volver a abrir → $0 (arranca de
  0); (5) el semanal/mensual de ese período muestra el monto menos lo cobrado;
  (6) doble toque en RECLAMAR → un solo pago (el segundo: "otro reclamo en
  curso"). Rollback sin deploy: apagar la card (los reembolsos por período
  siguen descontando `bonus.granted`).

## Sesión 2026-09-07 — Regalos como BONO en el panel de 1girox (chau "Carga" para ruleta/reembolsos)

### 181. NINGUNA push puede mencionar la RULETA DIARIA (réplica #204 del original)
- **Por qué:** la ruleta diaria NO está activa (confirmado por el owner para
  esta repo) y a los clientes les llegaba "🔥 La ruleta diaria te espera ·
  Tenés tu giro gratis del día sin usar" (motor de ENCUESTA) → se quejaban
  porque no hay ruleta para tirar.
- **Candado GLOBAL (`src/services/notificationService.js`):** `ROULETTE_TEXT_RE`
  + `isRouletteText(title, body, data)` (también mira `data.source|kind|type`);
  al INICIO de las 5 funciones de envío (toUser / toMultiple / toTopic /
  toAllUsers / toUsernames) si matchea → NO envía, `console.warn('[FCM] 🚫 push
  BLOQUEADA (<fn>): texto de RULETA — "…"')` y devuelve `{ success:false,
  blocked:'roulette', successCount:0, failureCount:0 }`. Cubre motores
  automáticos, reglas/plantillas/lotes editados desde el panel y envíos
  manuales. Exportados `isRouletteText` y `ROULETTE_TEXT_RE`.
- **Biblioteca de la encuesta (`encuestaService.INCENTIVO_MSGS`):** eliminada
  (con lápida) la entrada de la ruleta. Los OTROS incentivos ("Te estamos
  esperando", etc.) siguen saliendo si la ENCUESTA está activa — si el owner
  tampoco los quiere, se apaga desde el panel (isActive).
- **Seed + migraciones de lo GUARDADO:** la seed `PLAN-ACTIVO-DIARIO` pasa de
  "¡Girá la ruleta y jugá!" a "¡Jugá y divertite!". En `seedDefaultRulesIfMissing`
  (antes del loop de altas) migración idempotente: reglas cuyo title/body
  matcheen la regex → si es seed con copy limpio se pisa title/body; si no →
  `enabled:false` + warn para editarla desde el panel. En server.js, tras el
  seed: `NotifTemplate.updateMany({title|body: RE}, {title:'', body:''})` (vacío
  = vuelve al default, que no menciona la ruleta).
- **Botón "Reiniciar ruleta" del panel:** eliminado el checkbox "📲 Avisar a
  todos por notificación" (index.html), su lectura en `resetRouletteDaily()`
  (manda `{}`) y la rama del back que mandaba esa push (`notified` queda en null
  por compat con paneles cacheados). admin-sw a **v36**.
- **Validado:** `node --check` OK (server.js, notificationService.js,
  encuestaService.js, notificationRulesService.js, admin.js, admin-sw.js).
  **Back necesita redeploy.** PROBAR: en los logs del boot buscar `migración
  ruleta` (reglas/plantillas tocadas); envío manual de push desde el panel con
  la palabra "ruleta" → no llega y aparece `[FCM] 🚫 push BLOQUEADA`.
- ⚠️ Si algún día se reactiva la ruleta, sacar el candado de notificationService
  (y revisar #178/#179: la acreditación de premios como bono sigue intacta).

### 180. Username tomado en 1girox por OTRA estructura → el alta FALLA sin dejar cuenta local (réplica #205 del original)
- **Bug (caso real en el original, gxdaiana323):** los usernames de 1girox son
  únicos para TODA la plataforma pero la visibilidad/operación es POR RAMA. Si
  alguien creaba un username que ya existía bajo OTRA estructura (que nuestras
  keys no ven), `girox.syncUserToPlatform` lo trataba como "ya existe → lo
  vinculo" (`alreadyExists:true` → `giroxSyncStatus:'linked'`) → cuenta local
  IMPOSIBLE de operar para siempre: cargas, retiros y SSO dan
  `player_not_found`, y la red de seguridad del depósito intenta crearlo → "ya
  existe".
- **Fix en la fuente (`giroxService.syncUserToPlatform`):** si
  `getUserInfoByName` NO lo ve pero `createPlatformUser` devuelve
  `alreadyExists` → `{ success:false, foreignUsername:true, code:
  'username_taken_foreign' }` (antes success+alreadyExists). La rama "lo VEO →
  vincular" no se tocó.
- **Call sites (todos rebotan SIN cuenta local):** registro PWA y
  `register-quick` → 400 "Ese nombre de usuario ya está en uso. Elegí otro.";
  `POST /api/users` y `POST /api/admin/users` (crean local primero) → en la
  rama de fallo del sync, si es `username_taken_foreign` → `User.deleteOne` +
  400 (antes quedaba creada con `platformWarning`); **alta del publicista**
  (`publisher-admin/create-user`): el sync pasó de IIFE fire-and-forget a
  **await inline** para poder abortar — `result.alreadyExists` con la key del
  publicista (acá sólo llegan ajenos: un jugador nuestro rebota antes en el
  chequeo local) o `username_taken_foreign` en los fallbacks a master → borrar
  + 400; excepción/transitorio → NO aborta (queda y se repara con la red de
  seguridad de la 1ª carga). Costo: el alta espera ~1-2 s. **SSO** (rama
  `player_not_found` → crear al vuelo): si falla con `username_taken_foreign`
  se persiste `giroxSyncStatus:'error'` + `giroxSyncError` antes del 502 →
  cuentas YA rotas quedan marcadas y visibles en el panel. La landing hereda el
  rechazo por la fuente (responde 502 genérico, sin cuenta huérfana).
- **Operativo (pasar a los agentes):** una cuenta ya "vinculada" a un jugador
  ajeno NO se rescata (recrearla no lo mueve de rama): username NUEVO para el
  cliente y bloquear/anotar la cuenta local vieja.
- **Validado:** `node --check` OK (server.js, giroxService.js). **Back necesita
  redeploy.** PROBAR: registrar (PWA) y crear (panel general y publicista) un
  username que exista en OTRA estructura → rechaza con mensaje claro y NO
  aparece en Usuarios; nombre libre → igual que siempre; cliente ya roto →
  CASINO responde "escribinos por chat" y el user queda con sync en error.

### 179. Auditoría "todo lo que no es depósito común = BONO" + Transacciones del panel separadas por tipo
- **Pedido del owner (sobre #178):** chequear que TODO lo que no sea depósito común
  (reembolso, bonificación, ruleta, etc.) vaya como BONUS a 1girox, y que en la
  sección Transacciones del panel admin quede anotado bien, separado.
- **Auditoría de los 6 `depositToUser` que quedaban:** auto-carga hgcash y carga
  manual del agente = depósito común (OK); `/api/movements/deposit` (legacy,
  gateado) = depósito; **fueguito con rollover** = era Carga → cambiado (abajo);
  **devolución de retiro rechazado** (`vip-payoutref-*`) se DEJA como depósito a
  propósito: no es un regalo, es plata real que vuelve por un retiro que no se
  pagó (si el owner quiere verla como Bono, es un cambio de una línea).
- **Fueguito como BONO con rollover (`_creditFireReward`, server.js):** con
  rollover >0 va por `/bonus` con ese multiplier (bloqueado hasta apostar
  multiplier × premio; con `claim_required` el jugador lo libera tocando el
  regalito del casino al completar el objetivo — el mensaje de éxito lo dice).
  Requisitos: bono suelto habilitado, multiplier ∈ `bonus.multipliers`
  ([0,2,5,10,20,40] — el default 5 está), monto dentro de fixed_min/max y que el
  jugador NO tenga bono activo (`bonus_locked + claimable = 0`, lectura fresh):
  otorgar otro lo PISARÍA y le debitaría el resto. Si algo no se cumple → cae al
  depósito CON multiplier de antes (mismo candado, figura como Carga) con warn
  `[FIRE_REWARD] ... va por DEPÓSITO`. Con rollover 0 = regalo directo (bono 0).
  Misma reference `vip-fire-*` en todas las ramas. El POST de `fire-milestones`
  ahora rechaza un rollover que no sea multiplicador de bono permitido (lista en
  el error), igual que hace el welcome code.
- **RULETA: no escribía Transaction** — el premio vivía sólo en
  `DailyRouletteSpin` y era invisible en Transacciones. Tipo nuevo **`roulette`**
  en el enum de Transaction; `_recordRouletteTransaction` (idempotente por
  `metadata.spinId`) se llama en el spin y en el retry-credit del panel.
- **Transacciones del panel:** el resumen de `GET /api/admin/transactions` suma
  `rakebacks`, `vipLevelups`, `roulette` y **`gifts`** (todo lo que no es carga
  ni retiro = lo que en 1girox va como Bono). Panel: etiquetas para
  `rakeback`/`vip_levelup`/`roulette`/`transfer` (antes salían con el nombre
  crudo), botones de filtro 🎡 Ruleta / 💎 Rakeback / 👑 Nivel VIP, tarjetas
  Ruleta (siempre), Rakeback y Nivel VIP (si >0) y **"🎁 Total regalos (no
  cargas)"**, badges con color propio. admin-sw a **v35**.
- **`metadata.creditedAs`** ('bonus'|'deposit') en las Transactions de ruleta y
  fueguito: dice cómo salió DE VERDAD hacia 1girox (si hubo fallback a depósito,
  queda registrado para cruzar con el panel de la plataforma).
- **Validado:** `node --check` OK (server.js, Transaction.js, admin.js,
  admin-sw.js). **Back necesita redeploy; panel, recargar.** PROBAR: girar la
  ruleta con premio → fila "🎡 Ruleta" en Transacciones y Bono en 1girox;
  reclamar un premio de fueguito → en 1girox "Bono" con rollover (o Carga con
  rollover + warn en logs si el jugador ya tenía bono activo); filtros y
  tarjetas nuevas; en Config → Fueguito, poner rollover 3 → rechazado con la
  lista de permitidos.

### 178. `creditUserBalance` pasa de depósito libre a BONO 0 "regalo directo" (Partner API v1.10+, manual v1.15)
- **Reclamo del owner (captura del panel de 1girox, 4/9):** los premios de ruleta
  (`vip-roulette-*`) y los reembolsos (`vip-rf-daily-*`) aparecen como "↑ Carga",
  indistinguibles de las cargas reales de los cajeros/hgcash. Pasó el manual
  **Partner API v1.15** (guardado en `docs/PARTNER-APIv1.15.pdf`).
- **Causa:** `creditUserBalance` sin `multiplier` caía en `depositToUser` (`POST
  /deposit`). Se había decidido así el 2026-07-31 porque con la v1.7 un `/bonus`
  con `multiplier: 0` quedaba "a reclamar". Desde la **v1.10 (2026-08-03)** el
  bono 0 es un **regalo directo**: disponible/retirable al instante, sin reclamo
  ("nunca pasa por el claim") y **no pisa el bono en curso**; en el ledger es
  `type: "bonus"` → figura como Bono. Estaba anotado en ARCHITECTURE §4.11 como
  pendiente de que el owner lo pidiera — lo pidió.
- **Fix central (`giroxService.creditUserBalance`, rama por defecto):**
  1. **Precheck** contra `GET /config` (cacheado 10 min): `bonus.enabled`,
     `standalone_enabled`, `0 ∈ bonus.multipliers`, `fixed_min ≤ monto ≤
     fixed_max`. En la config real del owner `fixed_min=2` → el reembolso de $1 de
     la captura (Argenjose) sigue yendo por depósito, no rebota.
  2. `POST /players/{u}/bonus {amount, multiplier:0, reference}` con la MISMA
     reference de siempre (idempotencia intacta; `vip-rf-*`, `vip-roulette-*`,
     `vip-rake-*`, `vip-lvl-*`, `vip-refcom-*`, `vip-payoutref-bonus-*`).
  3. **Fallback automático a depósito libre con la misma reference** si el
     precheck no pasa o la plataforma responde `feature_disabled` /
     `bonus_out_of_range` / 422 de validación / `player_not_found` (en un 422 no
     se mueve plata → reusar la reference es seguro). Errores transitorios
     (red/429/5xx) NO caen al depósito: se devuelven al caller para que reintente
     con la misma reference. Resultado trae `creditedAs: 'bonus'|'deposit'`.
  4. **Cinturón anti "a reclamar":** si la respuesta trajera el `requirement_id`
     del regalo dentro de `claimable`, se reclama SÓLO ese (nunca claim-all:
     respeta la decisión #162 de no auto-reclamar el regalito previo del cliente).
  5. **Kill switch sin deploy:** `GIROX_GIFT_AS_BONUS=0` → vuelve al depósito.
  - La rama con `opts.multiplier` EXPLÍCITO (incluido 0) queda `/bonus` ESTRICTO
    sin fallback: el botón Bonificación del panel, el welcome code cash y los
    lotes siguen viendo `bonus_out_of_range` como error, no como carga silenciosa.
- **Fueguito (`/api/fire/claim-reward`):** con rollover >0 sigue con depósito CON
  `multiplier` (candado de la plataforma; figura como Carga con rollover — un
  `/bonus` con rollover quedaría a reclamar y pisaría un bono activo); con
  rollover 0 ahora va por `creditUserBalance` → Bono. Misma reference `vip-fire-*`.
- **Visibilidad:** la radiografía de boot `[girox] config:` suma
  `regalos=bono 0 (regalo directo, fallback depósito)`; `GET /api/admin/girox/health`
  expone `regalosComoBono` y `multiplicadoresBono`.
- **Novedades del manual v1.12–1.15 anotadas en ARCHITECTURE §4.11 (sin cablear):**
  reglas automáticas de bono del agente (⚠️ un `/deposit` sin params HEREDA la
  campaña de 1er depósito/promo del agente si la configura en su panel — hoy
  ninguna regla configurada), `embed:true` en `/session`, `GET /chip-requests`,
  whitelist de IPs por key.
- **Validado:** `node --check` OK (giroxService.js, server.js). **Back necesita
  redeploy.** PROBAR: reclamar un reembolso o girar la ruleta con premio → en el
  panel de 1girox la operación figura como **Bono** con la ref `vip-rf-*` /
  `vip-roulette-*` y el saldo `available` del jugador sube (retirable); un
  reembolso < $2 → figura como Carga (fallback, log `va por depósito libre`);
  logs de boot con `regalos=bono 0`. Rollback sin deploy: `GIROX_GIFT_AS_BONUS=0`.

## Sesión 2026-08-25 (3ª tanda) — Identidad de la burbuja: logo 1GIROX + "⚡ CARGA RÁPIDA" + widget abierto

### 177. La burbuja se diferencia del soporte del casino: logo, etiqueta, arranque abierto y pista de arrastre
- **Pedido del owner (sobre #176):** "a simple vista parece que es un soporte
  de la página" del casino — que la diferencia sea CLARA, que se note que se
  puede arrastrar, que el widget aparezca abierto para que vean qué es, y que
  el 🎧 sea el logo de 1girox.
- **4 cambios (todo en ui.js, dentro del overlay del casino):**
  1. **Burbuja con logo + etiqueta:** el 🎧 verde pasa a ser el logo
     `/images/soporte-1girox.png` (redondo 60px, borde verde — el mismo avatar
     del chat) con la etiqueta pill "⚡ CARGA RÁPIDA" DEBAJO, todo dentro del
     mismo button → se arrastra junto. `draggable="false"` +
     `-webkit-user-drag:none` en la img para que el drag nativo de imágenes no
     pise los pointer events en PC. El badge de no leídos queda en la esquina
     del logo (mismo id).
  2. **El header del widget** también muestra el logo (38px redondo) en vez
     del 🎧 — consistencia con "Carga rápida 1Girox".
  3. **El widget arranca ABIERTO** al entrar al casino (`_casinoChatMount()`
     al final de `_showCasinoFrame`): el jugador ve de una el panel verde
     "Carga rápida 1Girox" y entiende que es nuestro. Lo cierra con la ✕ o
     tocando la burbuja, como siempre.
  4. **Pista de arrastre una vez por dispositivo**
     (`_showBubbleDragHintOnce`, localStorage `casinoBubbleDragHint`): al
     PRIMER cierre del widget aparece un globito junto a la burbuja "✋ ¿Te
     tapa el juego? Mantené apretado y arrastrá…" que se esfuma a los 6s. Se
     muestra al cerrar (no al abrir) porque recién ahí la burbuja queda sola;
     posicionado del lado en que esté la burbuja.
- **Validado:** `node --check` OK (ui.js). SW PWA a **v104**. Solo front.
  PROBAR: entrar al casino → widget abierto con header con logo; cerrarlo →
  burbuja con logo + "⚡ CARGA RÁPIDA" y el globito de arrastre (solo la 1ª
  vez); arrastrarla → la etiqueta viaja con el logo; un toque abre el panel.

## Sesión 2026-08-25 (2ª tanda) — Burbuja 🎧 del casino ARRASTRABLE

### 176. La burbuja 🎧 fija tapaba controles de los juegos → arrastrable con imán al borde
- **Reporte de un cliente (captura):** la burbuja de soporte fija abajo a la
  derecha tapaba la botonera de la ruleta y "no hay cómo eliminarla" — lo que
  quedaba debajo era imposible de tocar.
- **Solución elegida por el owner (réplica del #202 del original):** burbuja
  **ARRASTRABLE** estilo Messenger, dedo o mouse. IIFE `_makeBubbleDraggable`
  dentro del `if (!overlay)` de `_showCasinoFrame` (ui.js): pointer events con
  `setPointerCapture` + `touch-action:none`; umbral de 8px separa tap de
  arrastre; límites dentro del viewport; al soltar, imán al borde horizontal
  más cercano (left/right 16px, la altura queda donde la dejó). Sin
  PointerEvent → fija como antes.
- **Guards:** `_bubbleWasDragged` (con auto-limpieza a 400ms) evita que el
  click posterior al arrastre abra el chat; `_bubbleSide` hace que el drawer
  `#casinoChatDrawer` se abra del MISMO lado en que quedó la burbuja
  (`toggleCasinoChat` lo aplica antes de montar/desmontar). La posición dura
  mientras el overlay viva; al reingresar arranca en su rincón default (OK).
- **Validado:** `node --check` OK (ui.js). SW PWA a **v103**. Solo front —
  deploy de estáticos. PROBAR (celu, tras 2 aperturas de la app): arrastrar la
  burbuja a la izquierda → se pega al borde y el control tapado queda usable;
  un toque abre igual que siempre; con la burbuja a la izquierda el panel se
  abre de ese lado; en PC se arrastra con el mouse.

## Sesión 2026-08-25 — Réplica de la gemela: ${amount} literal, retiro real desde el casino, header del widget

### 175. Header del widget del casino: "Soporte Cargas 1Girox" → "Carga rápida 1Girox"
- **Motivo:** los clientes confundían el widget nuestro con el soporte propio de
  la página del casino. Solo el título del header verde (ui.js, const `MARCA`
  pasa a '1Girox' — "Carga rápida Cargas 1Girox" quedaba redundante); el
  subtítulo "EN LÍNEA", la burbuja 🎧 y el resto quedan igual.

### 174. "💸 Solicitar Retiro" del casino abre el FORMULARIO REAL de retiro (→ sector Pagos)
- **Síntoma:** en el widget del casino, "Solicitar Retiro" solo mandaba
  "Quiero retirar mi premio" al chat de CARGAS — el pedido nunca llegaba al
  sector PAGOS, no cargaba datos bancarios y alentecía todo. En el chat normal
  SÍ existe el flujo bueno: modal autogestionado (titular + CBU/alias + SMS) →
  `/api/withdrawal/request` → bandeja de Pagos.
- **Fix (`ui.js`, `casinoQuickAction` case 'retirar'):** abre el MISMO modal
  del chat normal (`VIP.withdraw.openWithdrawModal`, verificado que es
  autocontenido: sus propios ids + fetch de cuenta/saldo). El overlay del
  casino vive en z-index 99999 y los modales en 10000 → se eleva
  `#withdrawModal` a 100001 para que se vea ENCIMA del juego (verificados los
  3 valores en esta repo, idénticos al original). Si el módulo no está, cae al
  mensaje de siempre.
- **PROBAR:** casino embebido → widget → "Solicitar Retiro" → formulario
  ENCIMA del juego → datos + SMS → el retiro cae en la pestaña PAGOS del panel
  con los datos bancarios. Cancelar devuelve al casino intacto.

### 173. El mensaje del bono por instalar la app mostraba "${amount}" LITERAL
- **Síntoma (captura del owner):** al reclamar el bono de la app el chat decía
  "Te acreditamos tu BONO DE ${amount} por instalar la app".
- **Causa:** el `/sys_install_bonus` guardado en la BASE quedó de la era en que
  ese bono acreditaba monto fijo. El flujo actual (100% en la PRÓXIMA carga,
  #100 — no se acredita monto) renderiza solo `{username}` → el `{amount}` del
  texto viejo quedaba sin reemplazar.
- **Fix (server.js, 2 partes):** (1) seed de `systemCmds` actualizado al texto
  vigente ("🎁 ¡Listo {username}! Tenés un *100% de bono en tu próxima
  carga*…" — solo aplica a instalaciones frescas, es $setOnInsert); (2)
  migración one-shot al final de `initializeData` (patrón /sys_reminder #151):
  `updateOne({name:'/sys_install_bonus', response:/\{amount\}/}, {$set:
  {response: <texto vigente>}})`. Idempotente sin flag: tras pisarlo deja de
  matchear; un texto editado a mano sin {amount} no se toca. El owner no tiene
  que borrar/editar nada.
- **Validado:** `node --check` OK (server.js, ui.js, SW). SW PWA a **v102**
  (fixes #174/#175). **Back necesita redeploy** (corre la migración al
  arrancar y loguea "✅ /sys_install_bonus…"). PROBAR: reclamar el bono con un
  usuario de prueba → mensaje sin "${amount}"; COMANDOS → /sys_install_bonus
  con el texto vigente.

## Sesión 2026-08-19 (3ª tanda) — CAUSA RAÍZ del botón CASINO que "carga y falla"

### 172. iframe del casino: `src=''` navegaba a la PROPIA PWA (load espurio)
- **Síntoma:** tocar el casino, empieza a cargar, recuadro vacío / vuelta al
  chat, y a la 2ª quizás entra — AUN con el reintento automático de #169.
- **Causa (verificada en vivo en el original, réplica de su #200):** el reset
  al abrir y el cierre "limpiaban" el iframe con `frame.src = ''` — un src
  VACÍO navega el iframe a la URL BASE (la propia PWA). Con
  `X-Frame-Options: DENY` el contenido se bloquea PERO el `load` dispara
  igual, y el guard `if (!frame.src)` no lo filtraba (la PROPIEDAD `.src` con
  atributo '' devuelve la URL resuelta, truthy) → escondía el "🎰 Entrando al
  casino…" ANTES de que llegara el link SSO. Carrera: el link tarda 2-4s, la
  carga espuria <1s; si el link pierde → pantalla rota; a la 2ª gana y entra.
- **Fix (3 lugares en ui.js):** reset al abrir y `closeCasinoFrame` usan
  `frame.src = 'about:blank'` (NUNCA ''); el guard del listener de `load` lee
  el ATRIBUTO: `const src = frame.getAttribute('src'); if (!src || src ===
  'about:blank') return;` — solo cuenta el load del casino real. El reintento
  automático de #169 queda como red de seguridad para fallas reales.
- **Validado:** `node --check` OK. SW PWA a **v101**. Solo front. PROBAR:
  botón CASINO repetidas veces con red lenta → el "Entrando…" queda visible
  hasta que el casino REAL carga; nunca más recuadro vacío.

## Sesión 2026-08-19 (2ª tanda) — Solo front: SSO con retry, línea blanca iOS, internos en verde

### 169. Botón CASINO: reintento automático del link SSO + timeout (ui.js)
- **Síntoma:** el jugador tocaba el botón del casino, "no ingresaba y quedaba
  en el mismo lugar", y recién al segundo toque abría. Dos causas: el POST
  /api/platform/session no reintentaba (el "reintento" era el jugador), y el
  fetch sin timeout dejaba `_casinoOpening` en true por minutos → botón muerto.
- **Fix:** helper `VIP.ui._fetchCasinoSession(timeoutMs)` (AbortController 20s,
  json() tolerante, `retryable` solo con 5xx/timeout/red — un 4xx no cambia por
  reintentar). `enterCasino`: hasta 3 intentos con "🔄 Reintentando… (n/3)" y
  esperas 1.5s/3s; cortes si el jugador salió del casino (`_casinoOpen`) al
  inicio de cada vuelta, tras cada espera Y antes de setear `frame.src` (sin
  esto el casino arrancaba oculto y quedaba sonando). `openCasinoInTab`: mismo
  helper con 1 reintento (el placeholder ya está abierto dentro del gesto).
- **PROBAR:** con red mala → "Reintentando…" y entra solo; con back caído →
  error con botón Reintentar; el botón nunca queda muerto.

### 170. iPhone PWA instalada: la "línea blanca" de abajo era el fondo del `<html>`
- En standalone (viewport-fit=cover) iOS pinta la franja del home indicator y
  el rebote del scroll con el fondo del documento RAÍZ; el degradé oscuro vivía
  solo en `body` → `<html>` blanco por defecto. Fix: `html { background:
  #0a0015 }` en `public/css/base.css` (color base del degradé del body de ESTE
  repo, verificado). **PROBAR** (iPhone, app instalada, cerrar/abrir 2 veces):
  sin franja blanca abajo, en la app y en el casino.

### 171. Panel: mensajes de sistema INTERNOS en VERDE con "🔒 INTERNO"
- Todos los mensajes de sistema se veían naranjas iguales; la distinción ya
  viajaba en los datos (`adminOnly:true` en historial y socket; el vivo usa el
  mismo `createMessageElement` — verificado, sin render duplicado). Solo se
  pintó: internos → `.message.system.internal` verde + badge "🔒 INTERNO — el
  cliente NO lo ve" sin ícono; automáticos que el cliente SÍ recibió → naranja
  con 🤖 (`.icon-robot` nueva; el 🔒 anterior era engañoso). Hora en ambos.
  Sin backend. **PROBAR:** chat con historial → "Chat cerrado por…" y alertas
  internas en verde; los "¡bono acreditado!" en naranja con 🤖.

### CONTEXTO — Partner API v1.11 (documentado en ARCHITECTURE §4.11, sin código)
- v1.11: `agent_id` en POST /players + GET /agents — es "crear y ENTREGAR"
  (la key creadora pierde al jugador apenas nace bajo el sub-agente); NO
  reemplaza el pool de keys por publicista. Error nuevo `422 agent_not_allowed`.
- v1.10: bono con `multiplier:0` = regalo directo (retirable al instante, no
  pisa el bono en curso). Implicación en los guards bono-sobre-bono PENDIENTE
  de decisión del owner — no implementar sin que lo pida.
- El PDF v1.11 no está en este repo (si se consigue: `docs/PARTNER-APIv1.11.pdf`).
- **Validado:** `node --check` OK (ui.js, admin.js). SW PWA a **v100**,
  admin-sw a **v34**. Todo front — deploy de estáticos, sin backend.

## Sesión 2026-08-19 — Réplica del lote anti-lag + landing + casino widget (bloques A–F)

> Implementación completa del doc de réplica de la repo gemela. Un commit por
> bloque. Env vars nuevas y acciones del owner al final de la entrada #168.

### 163. (A) giroxService: rate limit POR KEY, pools de keys y caches de lectura
- **Contexto:** el límite de la Partner API es 60 req/min POR API KEY (confirmado
  por soporte de 1girox; a pedido lo suben a 180 en keys puntuales). El lag
  nocturno tenía 2 causas: ventana única de rate limit local para TODAS las keys,
  y el poll de saldo de la PWA cada 30s saturando la única key del publicista.
- **Limitador POR KEY** (`_laneTimestamps`): techos master `GIROX_MAX_RPM`,
  publicistas `GIROX_PUBLISHER_MAX_RPM` (default 30, NO heredan el de la master)
  + overrides por key `GIROX_PUBLISHER_KEY_RPM` (`pk_x:90`), keys de consultas
  con sufijo `:rpm`. El warn de saturación dice el techo real del carril.
- **Pool SOLO-CONSULTAS** (`GIROX_API_KEY_CONSULTAS`, coma-separadas, mismo
  agente que la master): `getPlayerStats` y el batch (grupo master) marcan
  `readOnly:true` y firman con la key con más lugar libre. Nunca reemplaza la
  key de un publicista. Sin la env → todo por la master (deploy seguro).
- **Pool del MISMO publicista:** el resolver puede devolver un ARRAY de keys →
  `_pickPublisherKey` elige la de más lugar libre, UNA vez por operación (antes
  del loop de reintentos; la reference no cambia). Nueva
  `readPlayerWithKey(apiKey, username)` (sin cache/resolver/reintentos) para
  que el panel valide keys.
- **Cache corto + coalescing de `getUserInfoByName`** (`GIROX_PLAYER_CACHE_MS`
  8s): solo éxitos; invalidación tras CADA operación de plata (deposit/withdraw/
  bonus/claim) + guard anti-race (`_maybeCachePlayer` compara ts de invalidación
  vs inicio de lectura — una lectura en vuelo no puede escribir el saldo
  pre-operación). Prune cada 60s con unref; ts de invalidación viven 300s.
- **`{fresh:true}` en TODAS las decisiones de plata** (saltea cache y
  coalescing): guard bono-sobre-bono de `/api/admin/bonus`, gate+guard del
  welcome code cash, guard del regalo de lote (notif-batch), y el
  antes/después de la verificación anti-fantasma del retiro
  (`_deductChipsAtConfirm`). Las lecturas de display NO pasan fresh.
- **Cache del netwin** (`GIROX_STATS_CACHE_MS` 90s, clave user|from|to): los
  3 CLAIMS de reembolso (daily/weekly/monthly) pasan `{fresh:true}`; el status
  va cacheado (períodos cerrados → netwin estable).
- **Visibilidad:** warns/errors de giroxService espejados a `console` (el
  winston solo escribe archivos que EB no ve), radiografía `[girox] config:` en
  el boot, `[smsService] OK → SNS MessageId=…` (separa "no se envió" de "no se
  entregó" — el límite de gasto de SMS de SNS descarta en silencio).

### 164. (B) Pool de keys por publicista: modelo + resolver + panel
- `Campaign.giroxApiKeysExtra` (`[String]`, select:false). El resolver de
  server.js selecciona `+giroxApiKey +giroxApiKeysExtra` y devuelve el array
  `[principal, ...extras]` si hay pool; `_giroxKeyCache.clear()` al cambiar
  keys desde el panel (el pool nuevo pega al instante).
- `_parsePublisherKeys(rawKey, code)`: coma-separadas; valida `pk_` y que cada
  key VEA a un jugador muestra de la campaña (`readPlayerWithKey`). TOLERANTE:
  las malas van a `skipped` (enmascaradas) sin rechazar a las demás.
- POST campaigns: `valid[0]` principal + resto extras. PUT: las keys pegadas se
  **SUMAN** al pool existente (dedup) — la guardada puede ser la única copia.
  `clearJugayganaCreds` limpia key + extras + hasGiroxKey.
- Endpoints solo-admin: `GET :code/pool-status` (prueba cada key contra un
  jugador real, `sees:null` si no hay jugadores) y `POST :code/pool-remove`
  `{index}` 1-based (quitar la última → vuelve a la master).
- Panel: campo multi-key (maxlength 600), texto de ayuda del pool, botón
  "🔍 Estado del pool" con 🗑 por fila (confirm), aviso de keys salteadas.
- ⚠️ **ORDEN de deploy:** primero el código, DESPUÉS pegar keys coma-separadas
  (el back viejo guardaría todo el string como UNA key inválida).

### 165. (C) Alta por LANDING externa (solo-nombre, sin SMS)
- `POST /api/landing/signup` (público): nombre 2-60 + campaña activa →
  username único (`_sanitizeUsernameBase` NFD/minúsculas/[a-z0-9]/máx 12 +
  sufijo `crypto.randomInt`, 12 intentos, reglas de 1girox + colisión local CI),
  PIN de 6 dígitos. **1girox PRIMERO** (key del publicista si la campaña la
  tiene → `giroxOwnerCampaign`; si no master) — si falla, no queda cuenta local
  huérfana. User con `acquisitionSource:'landing'` (**agregado al enum** — sin
  eso, 500 por ValidationError), `phoneVerificationPending:true` (el SMS se
  exige recién al retirar), UTM/fbc/fbp/landingUrl/IP/UA. CompleteRegistration
  a Meta CAPI + webhook fb-ads. Respuesta: `{ accessUrl (+&ir=casino),
  username, password }`. Errores con stack a stdout.
- Anti-abuso: `landingIpLimiter` (`LANDING_SIGNUP_MAX_PER_IP_HOUR` default 8,
  Redis compartido entre instancias) + kill-switch `LANDING_SIGNUP_DISABLED`.
- CORS reflejado SOLO para ese endpoint (dominios puente rotan); preflight 204;
  el `cors()` global estricto se saltea para ese path (si no, corsOriginFn lo
  rechazaría). Sin Allow-Credentials.
- El canje del access-link ya NO fuerza `mustChangePassword` si
  `acquisitionSource === 'landing'` (ya vieron su clave en pantalla); las
  cuentas creadas por agente siguen forzando el cambio. Single-use atómico.
- `landing/index.html` (suelto, NO en public/): banner de bono (⚠️ poner la
  oferta REAL — cloaking = baneo), form de nombre, pantalla de credenciales,
  popup de enganche (salida o 12s, una vez), `?api=` para pruebas,
  `?p=`/`?campaign=`/path como código de campaña, fbc de cookie o fbclid.

### 166. (D) Front PWA: casino pantalla completa + widget flotante + poll 90s
- Overlay del casino SIN barra superior (se ve tal cual el sitio del casino);
  safe-area arriba y abajo (iPhone standalone). Al `load` del iframe se cancela
  el watchdog (el aviso "¿no termina de cargar?" tapaba el casino funcionando).
- Burbuja 🎧 (abajo derecha) con badge de no leídos (MutationObserver sobre
  `#chatMessages`, cuenta solo con casino abierto y widget cerrado).
- Widget flotante anclado a la esquina (el juego sigue visible): header verde
  "Soporte Cargas 1Girox · EN LÍNEA", botones "💰 Quiero Depositar" (despliega
  chips $2.000/$5.000/$10.000/$20.000) y "💸 Solicitar Retiro", fila "📋 Pedir
  CBU · ✅ Ya transferí · 💬 Hablar", escapes "↗ Casino aparte · 🚪 Salir".
- El chat real se **MUDA** al widget (placeholders + appendChild de los nodos
  reales — mismos ids/listeners/socket; el agente no ve cambios; cero backend).
  Unmount restaura topbar/min-height y devuelve los nodos; `closeCasinoFrame`
  SIEMPRE desmonta primero.
- Acciones rápidas `VIP.ui.casinoQuickAction` → mensajes al chat del cajero
  (no es un bot; el SMS del retiro se exige recién al procesarlo).
- auth.js: `ir=casino` del access-link (leído ANTES de limpiar la URL) → tras
  loguear abre el casino directo.
- Poll de saldo 30s → 90s (mitad-front del fix del lag; el socket
  `balance_updated` sigue instantáneo).

### 167. (E) `SSM_SKIP_KEYS`: entorno CLON con su propia DB/URL
- `loadSecretsFromSSM` respeta `SSM_SKIP_KEYS` (nombres coma-separados que NO
  se sobreescriben desde SSM) → un clon que comparte el SSM_PATH de producción
  setea su `MONGODB_URI`/`PUBLIC_BASE_URL` propias. El log dice cuántas cargó y
  cuáles salteó. Producción sin la env → idéntico. ⚠️ Las keys de la
  plataforma siguen compartidas: la plata del clon pega a la plataforma REAL.

### 168. (F) Meta CAPI: 2º pixel opcional (partner de tracking)
- `_capiDestinations()` en cada envío: propio + partner si están
  `META_PIXEL_ID_2`/`META_CAPI_ACCESS_TOKEN_2` (+`META_TEST_EVENT_CODE_2`).
  `sendEvent` manda el MISMO evento (mismo `event_id`) a todos los destinos en
  paralelo; un fallo no afecta al otro. Sin env `_2` → idéntico a antes.
  Boot: `[MetaCAPI] pixels: propio=OK · partner(2º)=OK 123456…`.
- **ENV VARS NUEVAS (todas opcionales):** `GIROX_API_KEY_CONSULTAS`,
  `GIROX_PUBLISHER_MAX_RPM` (30), `GIROX_PUBLISHER_KEY_RPM`,
  `GIROX_PLAYER_CACHE_MS` (8000), `GIROX_STATS_CACHE_MS` (90000),
  `LANDING_SIGNUP_MAX_PER_IP_HOUR` (8), `LANDING_SIGNUP_DISABLED`,
  `SSM_SKIP_KEYS`, `META_PIXEL_ID_2`/`META_CAPI_ACCESS_TOKEN_2`/
  `META_TEST_EVENT_CODE_2`. Criterio de techos: límite de la key en la
  plataforma ÷ N instancias (valores propios de ESTE entorno, no los del
  original).
- **ACCIONES DEL OWNER post-deploy:** (1) crear 1-2 keys de consultas (MISMO
  agente que la master) y cargarlas en SSM; (2) para publicistas gigantes,
  generar keys extra desde su panel y pegarlas coma-separadas DESPUÉS de
  deployar; (3) subir `landing/index.html` al dominio puente con su `API_BASE`
  y la oferta real en `BONUS_BIG/SUB`; (4) si los SMS "no llegan" pero el log
  dice `MessageId=…`, revisar el límite de gasto de SMS en SNS; (5) cuando el
  partner mande pixel+token, cargar las env `_2` y verificar el boot.
- **Validado:** `node --check` en todos los JS tocados. SW PWA a **v99**,
  admin-sw a **v33**. PROBAR post-deploy: boot con `[girox] config:` y
  `[MetaCAPI] pixels:`; carga → saldo instantáneo; retiro descuenta y
  confirma; campaña con 2 keys (una mala) → guarda y avisa; landing con
  `?p=CODIGO` → usuario+PIN → cae logueado directo al casino sin cambio de
  clave; widget 🎧 → "$5.000" llega a la bandeja; iPhone: nada bajo el notch.

## Sesión 2026-08-14

### 162. Guard bono-sobre-bono de la Bonificación: montos en el error + piso de $50
- **Problema doble (owner):** (a) el guard de `POST /api/admin/bonus` (botón
  Bonificación) rechazaba sin decir CUÁNTO ni de qué tipo era el bono que
  bloqueaba — el bono NO es saldo: puede haber un resto en rollover o un
  "regalito" sin reclamar invisible en el panel, así que "el cliente no tiene
  saldo, ¿qué bono?" era indiagnosticable; (b) saltaba con CUALQUIER valor
  > $0, hasta centavos residuales de rollovers viejos → rebotes constantes.
- **Fix (SOLO este guard):** `BONUS_GUARD_MIN_ARS = 50` — el guard pasa de
  `(locked>0 || claim>0)` a `locked + claim > 50`: un resto total ≤ $50 NO
  bloquea (la bonificación sale y pisa ese vuelto — decisión del owner:
  preferible a rebotarle la operación al agente). El error ahora detalla los
  montos por partes presentes: "$X de bono con rollover en curso" y/o "$Y de
  bono SIN RECLAMAR (el regalito del casino)", en formato es-AR.
- **Sin tocar a propósito:** los guards espejo del welcome code cash y de los
  lotes (notif-batch) quedan ESTRICTOS en > $0 (flujos automáticos). Decisión
  explícita del owner: NO auto-reclamar el regalito del cliente — solo avisar.
- **Validado:** `node --check` OK. Solo back — necesita redeploy. PROBAR:
  Bonificación a un cliente con bono pendiente grande → error con los montos;
  con resto ≤ $50 → sale normal.

### 161. Marca: textos visibles con VIPCARGAS → 1GIROX (6 lugares, uno más que la gemela)
- Quedaban textos visibles al cliente con la marca de la era anterior. Grep de
  `VIPCARGAS` en public/ y corregidas las apariciones VISIBLES (no comentarios
  de código, no los clientes muertos jugaygana*):
  1. index.html — subtítulo del modal "Información del Servicio".
  2. index.html — banner de atribución de campañas "✨ Bienvenido a…".
  3. index.html — modal "BIENVENIDO A…".
  4. index.html — modal "BENEFICIOS DE JUGAR EN…".
  5. ui.js — botón "Volver a…" del recuadro de error del casino.
  6. **(divergencia respecto de la gemela)** index.html — aviso del modal del
     casino "La contraseña del casino es la misma que usás para entrar a
     VIPCargas" → "…para entrar acá, a Cargas 1Girox".
- Los `vipcargas.com` de código (placeholders/fallbacks de dominio) NO son de
  esta limpieza (los maneja PUBLIC_BASE_URL, #130).
- **Pendiente conocido (decisión de marca del owner, NO tocado):** los SMS de
  OTP (`src/services/otpService.js`) siguen diciendo "VIPCARGAS", y puede
  haber COMANDOS guardados en la base que la mencionen (la migración de #151
  ya loguea al arrancar cuáles responses siguen nombrando vipcargas — revisar
  la sección COMANDOS del panel).
- **Validado:** `node --check` OK (ui.js). SW PWA a **v97**. Solo front.
  PROBAR: menú → Información del Servicio → marca nueva; grep de VIPCARGAS en
  public/ sin resultados visibles al cliente.
- **UPDATE (misma sesión, pregunta del owner "¿no quedó nada?"):** un grep
  integral encontró 2 apariciones visibles MÁS que la gemela no listaba, ambas
  corregidas: (a) `SOPORTE_WA_MENSAJE` (server.js) — el texto que el CLIENTE
  manda al abrir el WhatsApp de soporte, "Vengo de VIPCARGAS…" → "Vengo de
  1GIROX…" (+ el hint del panel que lo documenta); (b) el `label` del
  screenshot en `manifest.json` ("VIPCARGAS - Chat" → "CARGAS 1GIROX - Chat",
  se ve en el prompt de instalación de Android). SW PWA a **v98**. Inventario
  de lo que QUEDA con la marca vieja, todo intencional: SMS de OTP
  (`otpService.js` + su test — decisión de marca pendiente del owner, incluye
  el dominio "vipcargas .com" en el texto); título/metas "ADMIN VIPCARGAS" del
  panel (solo lo ve el staff); comentarios de código; los `vipcargas.com` de
  dominio (los maneja PUBLIC_BASE_URL); y posibles COMANDOS guardados en la
  base (el arranque loguea cuáles — revisar COMANDOS del panel tras el
  deploy).

### 160. iPhone PWA: el overlay del casino respeta el safe-area (barra bajo el reloj + franja blanca)
- **Síntoma (solo app instalada en iPhone; en navegador andaba bien):** la
  barra "↗ Abrir aparte / ← Volver…" del casino embebido quedaba pegada DEBAJO
  del reloj/status bar, y abajo asomaba una franja blanca.
- **Causa:** la PWA usa `viewport-fit=cover` + status bar `black-translucent`
  → en standalone el viewport ocupa notch y home indicator. Todo el front
  compensa con `env(safe-area-inset-*)` en CSS, pero el overlay del casino se
  arma por JS con estilos INLINE (`VIP.ui._showCasinoFrame`, ui.js) sin esa
  compensación; la franja blanca era el fondo de la página del casino asomando
  en la zona del home indicator.
- **Fix (solo estilos inline del overlay):** el contenedor suma
  `padding-bottom:env(safe-area-inset-bottom,0px)` (el iframe termina antes
  del home indicator; esa zona queda del color oscuro del overlay) y la barra
  superior pasa a `padding-top:calc(8px + env(safe-area-inset-top,0px))`. En
  navegador normal env() = 0 → cero cambio.
- **Validado:** `node --check` OK (ui.js). SW PWA a **v96**. PROBAR (iPhone,
  app instalada; cerrar y abrir la app 2 veces para activar el SW): abrir el
  casino → la barra arranca DEBAJO del reloj y no hay franja blanca abajo; en
  Safari normal, igual que antes.

### 159. REVISIÓN del lote #153-#158 — 6 fixes aplicados (4 en el flujo de plata de los lotes)
- Se corrió una revisión de código de alto nivel sobre los 7 commits del lote.
  El rastreador de contratos entre archivos vino LIMPIO (call sites, schemas y
  shapes front-back verificados). 10 hallazgos; 6 corregidos, 2 son
  comportamiento pedido por la spec (se documentan abajo) y 2 quedaron
  cubiertos por los fixes.
- **(1) Lote zombie mataba la cola:** un recipient con fallo PERMANENTE (p.ej.
  jugador inexistente en 1girox) reintentaba para siempre y, como la cola
  procesa los 20 lotes más VIEJOS, 20 zombies frenaban todos los lotes nuevos.
  Fix: al detectar `expiresAt` vencido, `_processOneNotifBatch` cierra los
  pendientes (`delivery:'none'`, creditError 'lote vencido antes de
  completar', arrayFilters) y marca `sendDone` — después del vencimiento no se
  acredita NI notifica nada (tampoco fichas atrasadas si la API estuvo caída).
- **(2)+(3)+(4) LEDGER DE INTENCIÓN en `_creditNotifBatchGift`:** la
  Transaction del regalo ahora se escribe ANTES de acreditar (status
  'pending') y se completa después. Con eso: (a) crash entre acreditar y
  persistir → el reintento encuentra la fila, SALTEA el guard bono-sobre-bono
  (el "bono activo" puede ser el nuestro) y re-llama con la MISMA reference →
  `duplicate:true`, sin pagar dos veces ni marcar "bloqueado" a quien SÍ
  cobró; (b) los topes anti-abuso ya no se evaden por concurrencia entre
  instancias/claims paralelos (el cap-check cuenta pending+completed — la
  reserva de la otra instancia suma); (c) el registro que alimenta los topes
  ya no es fire-and-forget (fallo al completar → queda pending y el próximo
  reintento resuelve por duplicate). Crédito nunca salió → la reserva fresca
  se borra (no infla topes con fantasmas).
- **(5) Guard bidireccional de códigos:** crear un lote ya rechazaba el
  welcome code vigente, pero el setter del welcome code NO miraba los lotes —
  un welcome code igual a un código de lote ACTIVO hacía que el hook
  interceptara TODOS los canjes de bienvenida. Ahora el setter también
  rechaza.
- **(6) totalPages de Cerrados capeado a 50** (mismo tope que el clamp de
  page): el paginador ya no ofrece páginas inalcanzables con >5.000 cerrados
  en 48hs.
- **(7) Guard anti-carrera en `loadConversations`:** si el admin cambiaba de
  pestaña/página con una request en vuelo, la respuesta vieja aterrizaba en el
  cache/render de la pestaña nueva (o pisaba closedPage). Ahora se descarta.
  admin-sw a **v32**.
- **(8) Convención CLAUDE.md (mensajes editables):** los textos automáticos de
  lote al cliente pasan por `renderSystemCommand` — comandos nuevos
  `/sys_lote_aviso_codigo` / `_percent` / `_cash` (el bloque del regalo al
  final del mensaje del lote; vacío = va solo el mensaje del agente) y
  `/sys_lote_canje_cash` / `_percent` (mensajes del canje; vacío = no se
  envía), sembrados en initializeData.
- **NO cambiado (a propósito, es la spec):** (a) `_activateBatchPromoBonus`
  VENCE todos los PromoBonus activos del username antes de crear el del lote —
  "un cartel a la vez", igual que el motor de reglas (⚠️ operativo: un lote %
  masivo pisa regalos pendientes anteriores; elegir la audiencia con eso en
  mente); (b) `forcePush` en el fallback del chat puede duplicar
  la notificación en clientes con front viejo cacheado sin ack — transitorio
  hasta que el SW se actualiza, y el tag 'chat-message' colapsa las cards.
- **Validado:** `node --check` OK (server.js, admin.js). Back necesita
  redeploy (siembra los /sys_lote_* al arrancar).

### 158. Chats CERRADOS: 48 horas paginadas con números (los 101+ ya no son invisibles)
- **Problema:** `GET /api/admin/conversations` cortaba en el top 100 por
  actividad para TODAS las pestañas → en Cerrados, los chats 101+ eran
  directamente inalcanzables. Un chat ABIERTO viejo es trabajo pendiente y
  sigue apareciendo siempre (sin cambios); un cerrado viejo no.
- **Backend (solo `status==='closed'`):** match `{status:'closed',
  lastMessageAt: {$gte: now-48h}}` (los mensajes viven 3 días por TTL, así que
  48h siempre tiene historial completo). Paginado `?page=N` (clamp 1..50 y a
  la última página real si el total bajó): `$skip (page-1)*100` + `$limit 101`
  (para saber `hasMore` sin count extra; slice a 100) ANTES de los lookups,
  + `totalPages` con `countDocuments(match)` (usa el índice
  `{status, lastMessageAt}` existente). La respuesta suma `{page, hasMore,
  totalPages}`.
- **Panel:** paginador arriba de la lista, visible SOLO en Cerrados:
  `‹ [21][22][23][24][25][26] › [N°] Página X de Y · últimas 48hs` — ventana
  de 6 números centrada en la actual (todas si ≤6), botón activo resaltado,
  input para saltar con Enter (clamp 1..total), ‹ › de a 1. Al cambiar de
  pestaña SIEMPRE arranca en página 1 (decisión del owner). El cache de 30s
  por pestaña guarda SOLO la página 1 — helper único nuevo
  `_setConversationsCache()` reemplaza los 5 sets duplicados (las páginas
  viejas ni lo usan ni lo pisan). Si el total baja y quedaste más allá, el
  server reacomoda a la última y el front lo toma. admin-sw a **v31**.
- **Validado:** `node --check` OK. Back necesita redeploy. PROBAR: pestaña
  Cerrados con >100 chats en 48hs → paginador con números; saltar con el
  input; cambiar de pestaña y volver → página 1; Abiertos sin cambios.

### 157. DATOS 2.0 — cohortes de retención (camadas por día de registro)
- **Concepto:** la sección Datos mira el PERÍODO; esta mira las CAMADAS: cada
  día ART es la cohorte de Users registrados ese día, seguida en el tiempo.
- **Endpoint `GET /api/admin/datos2?days=7..90`** (default 30, mismo gate que
  /api/admin/datos — cualquier rol staff): cohortes por `createdAt` en hora
  argentina (UTC-3 fijo, patrón del endpoint Datos); UNA aggregation sobre
  Transaction (`deposit`, sin `payout_refund`) agrupada por username con
  count/total/lastAt/días distintos ($dateToString con timezone ART).
  Retención Dx = la ÚLTIMA carga ≥ createdAt + x días (capta a los que se van
  y VUELVEN); una cohorte solo es ELEGIBLE para Dx si ya cumplió esa edad —
  si no, la celda es null (el front muestra "—", jamás un % falso bajo).
  RET_DAYS = [1,3,7,14,30]. Acumula por día ART Y por campaña: nuevos con
  desglose 📣 pauta (acquisitionCampaign) / 🧑‍💼 agente (createdByEmployeeId) /
  🌱 orgánico, c1/c2/c3 con %, cargas prom por depositante, días con carga,
  $ depositado, **$/nuevo** (sobre TODOS los nuevos — comparable al costo por
  registro de pauta), ret {ok, eligible, pct}. Respuesta: `resumen` (totales +
  **c3Pct10d**: % de 3+ cargas ponderado sobre las cohortes de los últimos 10
  días), `cohortes[]` (día a día, más reciente primero, incluye días sin
  registros), `campanias[]` (publisher resuelto de Campaign + buckets
  'CREADOS POR AGENTE' y 'ORGÁNICO / DIRECTO', orden nuevos desc).
- **Panel:** nav "📊 Datos 2.0" (después de Datos) + sección con explicación
  en criollo, selector 10/14/30/60/90 días, 4 stat-cards (nuevos con desglose
  / % cargó ≥1 / % 3+ últimos 10 días / $ depositado y $/nuevo), tabla
  "📅 Camada por camada" (D1..D30 con semáforo verde ≥30% / amarillo ≥10% /
  rojo, tooltip "X de Y seguían cargando") y tabla "🎯 Rendimiento por
  campaña" + tip de lectura. Botones **"❓ Cómo leer esta hoja"** en Datos Y
  Datos 2.0 (guía compartida: foto del día vs película de la camada, columnas,
  el "—", regla práctica y ejemplo concreto). Hook `loadDatos2` en el switch.
  admin-sw a **v30**.
- **Validado:** `node --check` OK. Back necesita redeploy.

### 156. LOTES DE NOTIFICACIONES CON REGALO (sistema completo)
- **Feature grande portada del proyecto hermano.** Envío masivo con regalo:
  - **Regla de oro (quién pone la plata):** `percent` = lo aplica EL AGENTE en
    la carga (al activarse crea un PromoBonus `sourceRuleCode:'lote'` → cartel
    verde + Marcar usado, exento del cap 30%, ver #155); `fixed` (fichas) =
    SIEMPRE automático vía `_creditNotifBatchGift` (por código al canjear; por
    tiempo al enviarse el lote) — sin PromoBonus, el agente recibe nota
    admin-only "no hay que hacer nada".
  - **Modelo `src/models/NotifBatch.js`** (nuevo): lote con `mode`
    code/window, giftType percent/fixed, amount, rolloverX, code (UPPERCASE),
    isPublic+maxClaims, validHours (1..168, UN reloj por lote), sentAt/
    expiresAt, audiencia, `sendDone`, y `recipients[]` embebidos con channel
    (app/browser/none al enviar), delivery (null/sending/socket/push/none/
    error), claimedAt, promoBonusId, creditedAt/creditTxId/creditError.
    Índices: `{mode, code, expiresAt:-1}` y `{'recipients.userId':1}`.
  - **Candados anti-abuso** (`_creditNotifBatchGift`): máx **3 créditos/24h** y
    **$300.000/7d** POR USUARIO cruzando TODOS los lotes (aggregate sobre
    Transaction `metadata.source:'notif_batch'`); guard bono-sobre-bono contra
    la plataforma; crédito con reference ESTABLE `vip-nbatch-{batchId}-{userId}`
    (reintentos jamás pagan dos veces); auto-claim v1.7; Transaction `bonus`
    (NO cuenta como carga). Rollover validado contra **bonus.multipliers** (⚠️
    no rollover.multipliers). Tope pasado → `_emitNotifBatchSecurityAlert`:
    log ERROR + nota admin-only + `io.to('admins').emit('security_alert')` →
    toast ROJO en vivo en el panel.
  - **Motor reanudable** (`_processNotifBatchQueue`, setImmediate al crear +
    setInterval 45s): claim atómico por destinatario con findOneAndUpdate +
    proyección posicional (multi-instancia EB safe; un 'sending' colgado >10
    min se re-reclama solo). window+fixed acredita y avisa; window+percent
    activa el PromoBonus; notifica con Message de sistema + `sendPushIfOffline`
    (tag notif-batch) y guarda `delivery` real (#154). Pausa 35ms entre
    destinatarios. Cierre → `sendDone` ("COMPLETADO").
  - **Endpoints:** `POST /api/admin/notif-batches/preview` (audiencia sin
    enviar: chips con canal, máx 150 visibles + truncated, notFound, skipped,
    totals), `POST /api/admin/notif-batches` (validaciones completas; código
    de 8 chars sin confundibles autogenerado; sin colisión con el welcome code
    ni con otro lote ACTIVO; audiencias list/inactive/all/public),
    `GET /api/admin/notif-batches` (tamaños por aggregation, sin recipients) y
    `GET .../:id` (detalle por usuario con join a PromoBonus). Roles: enviar/
    preview admin+depositor; historial también withdrawer.
  - **Código PÚBLICO** (Telegram/redes): sin envío (`sendDone:true`,
    recipients vacíos); canje de CUALQUIER role user UNA vez con append
    atómico (`$not $elemMatch` + `$expr $size < maxClaims`); fallo de crédito
    → `$pull` (no consume cupo); vencido → "venció" (no "no válido").
  - **Canje por código:** hook `_tryClaimNotifBatchCode` en
    `POST /api/community-code/claim` ANTES del welcome code (null = no es de
    lote → flujo intacto). Membresía sin revelar códigos ajenos; reserva
    atómica; fixed acredita + mensajes; percent activa cartel + mensajes.
    **SIN gate de app instalada** (la exclusividad es la membresía).
  - **PWA:** modal renombrado "🎁 Reclamar Bono con Código" (menú ☰ ídem);
    CRÍTICO: los estados pending/used/credited del welcome code ahora muestran
    un input extra ("¿Te llegó OTRO código?") → quien ya usó la bienvenida
    puede canjear códigos de lote. SW PWA a **v95**.
  - **Panel:** card "🎁 Lote con regalo" (modo/regalo/rollover/vigencia/código
    con 🎲/título/mensaje/audiencias con radios + Validar lista + confirm con
    conteo real y avisos por caso + guía "❓ Cómo funciona") y card "📤 Lotes
    enviados" (historial con progreso en vivo "⏳ enviando (X/N)", quién lo
    envió, "👥 Ver lote" con detalle por usuario capado a 400 filas). Listener
    `security_alert` → toast rojo. admin-sw a **v29**.
- **Validado:** `node --check` OK (server.js, NotifBatch.js, admin.js, SWs) +
  parse de los 7 scripts inline de index.html. **Back necesita redeploy.**
  PROBAR (mínimo): lote código % a 2-3 cuentas (push+chat, canje → cartel
  verde, código desde cuenta ajena → "no válido"); lote fichas por código
  (saldo entra solo + nota al agente); lote fichas por tiempo a 2 cuentas
  (confirm muestra el total, acredita solo); 4 créditos seguidos a la misma
  cuenta → el 4° se bloquea + toast rojo; código público con cupo 2 → tercera
  cuenta rechazada; usuario que ya usó el welcome code canjea códigos de lote;
  reiniciar el server a mitad de un lote → el motor lo termina solo.

### 155. PromoBonus listo para los lotes: regalos de $ fijo visibles al agente, cap 30% con exención 'lote'
- **Preparación del cartel verde para los lotes de notificaciones (#156):**
- **`_getActivePromoBonus(username, opts)`:** por default sigue filtrando
  `percent > 0`. Con `opts.includeFixed === true` (lo pasa SOLO el endpoint
  admin) suma los regalos de $ fijo (`$or: percent>0 | montoFijoARS>0`). El
  endpoint de la PWA (`/api/promo-bonus/mine`) NO cambia.
- **Cap de lectura de 30%** sobre `percent` queda SOLO para bonos automáticos:
  los de lote (`sourceRuleCode === 'lote'`) están EXENTOS (los configura un
  agente a mano, hasta 200%).
- **`GET /api/admin/promo-bonus`:** agrega `montoFijoARS` a la respuesta y pide
  con `includeFixed`.
- **Panel (`loadChatPromoBonus`):** si `montoFijoARS > 0 && !(percent > 0)` →
  título "REGALO PENDIENTE: $X — sumáselo en su próxima carga"; si no, el "%
  en la carga" de siempre. Origen: lote → `sourceRuleName` ("Lote de AGENTE —
  nombre"); si no, "regla <code>". Vencimiento en horas cuando ≥ 120 min.
  admin-sw a **v28**.
- **Sin tocar:** el depósito con bonus sigue marcando el PromoBonus activo como
  usado automáticamente (con cargaMonto).
- **Validado:** `node --check` OK. Back necesita redeploy.

### 154. Fixes de push: sendPushIfOffline con resultado + forcePush, socket fantasma del chat, badge APP/NAVEGADOR en vivo
- **Base para los lotes de notificaciones (#155+), y 2 bugs reales:**
- **(a) `sendPushIfOffline(user, title, body, data, opts)` ahora DEVUELVE**
  `{ delivery: 'socket'|'push'|'error'|'none', sent, failed, cleaned }`
  ('none' = sin tokens; 'error' = tenía tokens pero TODOS los push fallaron).
  Los ~7 callers viejos ignoran el retorno — sin cambios de comportamiento.
  `opts.forcePush === true` saltea el atajo del socket (`connectedUsers.has`).
- **(b) FIX socket fantasma del chat:** `_maybeSendPushFallback` se llama en
  dos casos donde el socket YA falló (offline real, o socket que no acusó
  recibo en 3s pero SIGUE en `connectedUsers`). En el segundo caso,
  `sendPushIfOffline` veía al usuario "online" y re-emitía por el MISMO socket
  muerto → el push real nunca salía. Ahora ese helper fuerza `forcePush:true`
  (el tag 'chat-message' colapsa duplicados si el mensaje igual llegó por la
  sala).
- **(c) FIX badge en vivo del panel:** el handler socket `user_app_status`
  clasificaba APP INSTALADA / NAVEGADOR con el contexto del ÚLTIMO token → un
  cliente CON app que abría Chrome pasaba a "NOTIS EN NAVEGADOR" hasta
  recargar. Ahora el handler solo hace `loadUserInfo(data.userId)` si es el
  chat abierto (recalcula con la lógica multi-token completa, permisos
  incluidos). admin-sw a **v27**.
- **Validado:** `node --check` OK (server.js, admin.js, admin-sw.js). Back
  necesita redeploy. PROBAR: mensaje de admin a cliente con pestaña suspendida
  → le llega el push; cliente con app instalada abre Chrome → el badge del
  chat sigue diciendo APP INSTALADA.

### 153. Mínimos para COBRAR el reembolso (semanal $1.500 / mensual $5.000, editables)
- **Pedido del owner (lote de features portadas del proyecto hermano):** si el
  reembolso CALCULADO del período da > $0 pero menos que el mínimo, el reclamo
  se rechaza con un mensaje que incluye el mínimo VIGENTE (nunca texto fijo).
- **Backend:** `Config['refundMinimums']` = `{weekly, monthly}` (defaults
  1500/5000, 0 = sin mínimo) + helper `getRefundMinimums()` SIN cache (mismo
  patrón multi-instancia que `getRefundTiersByPeriod`; valor inválido cae al
  default). En los claims weekly/monthly el chequeo va DESPUÉS de calcular con
  la escalera y ANTES de la reserva atómica del RefundClaim → el rechazo NO
  quema el una-vez-por-período. Respuesta: `success:false` + mensaje "🚫 No
  llegaste al mínimo…" con montos `toLocaleString('es-AR')` + `canClaim:true,
  belowMinimum:true, minAmount, amount, netAmount`. El caso netLoss===0
  conserva su mensaje propio. El diario NO tiene mínimo.
- **`GET /api/refunds/status`:** cada período suma `minAmount` y `belowMinimum`
  (= potentialAmount > 0 && < min; daily siempre 0/false). La PWA no necesita
  cambios (muestra el `message` del claim en su toast).
- **`GET/POST /api/admin/refund-tiers`:** el GET suma `minimums`; el POST los
  acepta OPCIONALES (un panel cacheado viejo que no los manda NO pisa los
  vigentes), valida 0..10.000.000 por período y guarda con `Config.set`
  (registra quién). Devuelve los vigentes.
- **Panel:** bloque "💵 Mínimo para cobrar" (2 inputs semanal/mensual) dentro
  del mismo `renderRefundTiersEditor`, guardado con el MISMO botón "Guardar
  rangos" (validación client-side ≥ 0). admin-sw a **v26**.
- **Validado:** `node --check` OK (server.js, admin.js, admin-sw.js). Back
  necesita redeploy. PROBAR: panel muestra 1500/5000 y los guarda; cliente con
  reembolso chico → error con el monto del panel; con reembolso ≥ mínimo →
  cobra normal.

## Sesión 2026-08-06

### 152. Borrar un comando /sys_* ahora = APAGARLO de verdad (causa raíz del #151 confirmada)
- **Owner (con captura del panel en vivo):** "sí se pueden borrar los comandos
  automáticos" — su panel deployado (anterior al candado isSystem de #149)
  muestra 🗑️ en los /sys_*. **Eso confirma la causa raíz del #151:** el owner
  BORRÓ /sys_reminder en su momento → con el comando AUSENTE el handler usa el
  FALLBACK hardcodeado (el texto viejo de vipcargas) → el mensaje seguía
  saliendo aunque no estuviera en la lista. Borrar de verdad es una trampa
  doble: el fallback lo revive Y el seed lo resucita en cada arranque.
- **Fix (borrar = apagar):** `DELETE /api/admin/commands/:name` para los de
  sistema ahora VACÍA la response en vez de borrar el doc (vacío = no se envía,
  regla #43; el doc existente frena el re-seed y el fallback). Gate de admin
  general (paridad con el POST de #149) + 404 si no existe. Los comandos
  comunes se siguen borrando de verdad.
- **Panel:** 🗑️ visible en TODOS los comandos (también /sys_); para los de
  sistema el confirm explica "se APAGA, queda en la lista vacío para
  reactivarlo con texto" y el toast muestra el mensaje del server.
- **Seed de /sys_reminder → VACÍO por defecto** (complementa #151): como el
  owner ya lo había borrado, el re-seed del próximo arranque lo va a recrear —
  ahora nace APAGADO en vez de nacer con texto. En el clon (base nueva) ídem.
- **Dato para el runbook del clon (captura):** panel en
  nuevogirox.sa-east-1.elasticbeanstalk.com → **región sa-east-1 (São Paulo)**.
- **Validado:** `node --check` OK (server.js, admin.js). Back necesita
  redeploy; panel, recargar. PROBAR: 🗑️ sobre un /sys_ → confirm nuevo → queda
  vacío en la lista y el mensaje no se manda; 🗑️ sobre un comando común →
  se borra como siempre.

### 151. /sys_reminder con texto viejo de VIPCARGAS tras cada carga → VACIADO + código saneado
- **Reclamo del owner (captura):** después de cada carga aparecía "🎮 ¡Recuerda!
  Para cargar o cobrar, ingresa a www.vipcargas.com" — texto de la era
  VIPCARGAS. Y "no está en la lista de comandos, no lo puedo borrar".
- **Qué era:** el comando **`/sys_reminder`** (recordatorio post-depósito).
  SÍ figura en COMANDOS (como `/sys_reminder 🔒`, sin botón de borrar por ser
  de sistema — por eso no lo encontraba/podía borrar). El texto viejo estaba
  en DOS lados: sembrado en la BASE desde el primer arranque (seed de
  initializeData) y HARDCODEADO como fallback en el handler del depósito.
- **Fix:** (1) migración idempotente sin flag en initializeData:
  `updateOne({name:'/sys_reminder', response:/vipcargas/i}, {response:''})` —
  vacío = NO se envía (regla #43); si el owner escribe un texto nuevo desde
  COMANDOS, no se vuelve a tocar (el regex ya no matchea). (2) seed y fallback
  reescritos SIN dominio hardcodeado ("entrá siempre a esta misma página") —
  clave también para el CLON (mismo código, otro dominio). (3) la migración
  además loguea (warn) cualquier otro comando cuya response aún mencione
  "vipcargas", para editarlos desde COMANDOS.
- **⚠️ Pendiente señalado al owner (NO tocado, decisión de marca):** los SMS
  de OTP (`src/services/otpService.js`) todavía dicen "VIPCARGAS: codigo ...
  vipcargas .com" — texto visible para el cliente. Cambiarlo cuando el owner
  defina la marca (¿"CARGAS 1GIROX" + cargas1girox.com?).
- **Validado:** `node --check` OK. **Back necesita redeploy** (corre la
  migración al arrancar). PROBAR: cargar fichas → NO debe aparecer más el
  mensaje "¡Recuerda!"; en COMANDOS, /sys_reminder queda vacío y editable.

### 150. CHAU canal-proximamente PARA SIEMPRE: redirects del server /go/comunidad y /go/soporte
- **Reclamo del owner (con video):** el pill "Unite a la Comunidad" y el botón
  "SÍ, quiero entrar" de la encuesta post-carga seguían cayendo en el 404 de
  /canal-proximamente a pesar de #134/#136/#147. En el video se ve el pill con
  el fallback y el menú ☰ con el link real AL MISMO TIEMPO.
- **Causa raíz (por qué los parches anteriores no alcanzaban):** los botones
  arrancan con el fallback HARDCODEADO en el HTML y el link real llega recién
  cuando el CLIENTE logra el fetch de la config (lento/fallando por Tor). El
  cache en localStorage (#147) no ayuda al owner ni a testers porque **Tor
  Browser borra localStorage en cada sesión** → cada sesión nueva reabre la
  ventana de carrera, y la encuesta (ui.js) copia el href del pill en ese
  estado. Era irresoluble del lado del cliente.
- **Fix definitivo (resolución en el SERVER):** endpoints públicos nuevos
  **`GET /go/comunidad`** y **`GET /go/soporte`** — leen la config VIGENTE
  (`communityConfig.channelUrl`/`supportUrl`, con los mismos fallbacks de
  lectura legacy que /api/config/community; soporte hereda de soporteVipTelegram
  si falta) y responden 302 al link real EN EL MOMENTO DEL CLICK. Sin URL
  configurada o DB caída → redirect a `/` (nunca más una página 404).
- **Front:** los 3 hrefs estáticos pasan a los redirects (`/go/comunidad` en el
  pill del header y el ítem del menú; `/go/soporte` en Soporte 24/7);
  `CANAL_FALLBACK_URL` (chat.js) y el fallback de la encuesta (ui.js) ídem.
  El pisado dinámico con el link directo cuando la config carga SE MANTIENE
  (ahorra el hop del redirect) — pero ya no es crítico: el peor caso ahora es
  un 302 al link correcto.
- **Rutas verificadas sin colisión:** `/:code` (vanity de campañas) matchea un
  solo segmento; express.static no tiene carpeta /go; el catch-all `app.get('*')`
  está registrado después. Sin auth ni rate-limit (fuera de /api/) — es un
  redirect barato (1 lectura de Config, sin cache a propósito: multi-instancia).
- **Validado:** `node --check` OK (server.js, chat.js, ui.js, SW). SW a **v94**.
  **Back necesita redeploy** (rutas nuevas). PROBAR: sesión NUEVA de Tor →
  click INMEDIATO en el pill (antes de que cargue nada) → debe abrir el
  Telegram real; ídem "SÍ, quiero entrar" de la encuesta; Soporte 24/7 del
  menú; con la config vacía → va al inicio, no a un 404.

## Sesión 2026-08-05

### 149. AUDITORÍA DE SEGURIDAD COMPLETA — 15 fixes aplicados (4 críticos de robo de plata)
- **Pedido del owner:** auditoría integral ("que sea imposible que me roben").
  Se corrió con 4 auditores en paralelo (auth/roles, flujos de plata,
  inyección/XSS, superficie pública/secretos) + verificación propia de cada
  hallazgo leyendo el código antes de tocar nada.
- **⚠️ Los detalles de lo NO parcheado NO se documentan acá a propósito** (repo
  público — mismo criterio que #96). El owner los tiene en la conversación.
- **CRÍTICOS cerrados (robo de plata directo, todos verificados explotables):**
  1. **Login con contraseña fija**: el auto-import creaba la cuenta local con
     una clave conocida y el login la aceptaba → se entraba a la cuenta de
     cualquier jugador de la plataforma que no hubiera pasado por la app.
     Ahora se valida usuario+contraseña **contra 1girox** (`validateCredentials`)
     y la cuenta se crea con la clave REAL. Fallback de la clave fija ELIMINADO
     + migración one-shot `migration_kill_asd123_done` que neutraliza las
     cuentas ya creadas así (fuerza cambio de clave + sube tokenVersion).
  2. **Alta en la plataforma con la misma clave fija** (`sync-jugaygana`) →
     ahora random (al casino se entra por SSO, nadie necesita esa clave).
  3. **Escalada de privilegios**: `PUT /api/users/:id` dejaba a CUALQUIER rol
     de staff cambiar la contraseña del ADMIN GENERAL. Y `change-password`
     estaba escrito como lista NEGRA, así que el rol `comunidad` (creado
     después) no estaba contemplado y podía hacer lo mismo. Ambos cerrados.
  4. **Desvío de la recaudación**: `POST /api/admin/cbu` (sin gate de rol,
     mientras su gemelo `PUT /api/admin/config/cbu` sí lo tenía) y los comandos
     `/sys_*` (un cajero reescribía la plantilla `/sys_cbu` con su CBU). Ambos
     ahora exigen admin general.
  5. **Doble descuento en retiros**: `POST /payouts/:id/pay` aceptaba reintentar
     un pago `failed` y volvía a entrar al descuento SIN el guard
     `debitConfirmed !== true` (que su gemelo `pay-other-bank` sí tenía) →
     dejaba el payout marcado como "nunca descontado" y el `/cancel` posterior
     NO devolvía las fichas: el cliente perdía la plata y no cobraba.
  6. **Panel admin expuesto en el dominio público**: `ADMIN_HOST` era una const
     evaluada al require y la env llega por SSM DESPUÉS → la protección nunca
     se aplicaba. Ahora es getter lazy (misma trampa que #130).
- **ALTOS/MEDIOS cerrados:** API key de publicista solo admin general (definía
  bajo qué agente caen jugadores y saldos); `login-without-password` limitado a
  admin/depositor; `tokenVersion` ahora sube en TODOS los cambios de contraseña
  administrativos (una cuenta comprometida ya no sobrevive al cambio de clave);
  `requireAdmin` de notificaciones con paridad de authMiddleware (tokenVersion,
  isBlocked, rol de DB); rate limit global ya no se evade con una cookie
  inventada; filtro de push masivas con lista blanca; ruleta (reset-daily y
  budget) solo admin general; bono cash del código de bienvenida solo admin
  general y tope 10M→500k; XSS almacenado en la tabla de COMANDOS del panel
  (nombre interpolado en onclick, robaba el token del admin) cerrado en las dos
  capas (regex server-side + escapado en el render); CSP con `base-uri`,
  `form-action` y `frame-ancestors`; `x-powered-by` desactivado.
- **Confirmado limpio:** sin secretos en el repo ni en los 322 commits del
  historial; idempotencia por `reference` correcta en todos los flujos de plata;
  reservas atómicas OK en reembolsos, ruleta, fueguito, rakeback y código de
  bienvenida; webhook hgcash con HMAC fail-closed; sin IDOR; lockdown de
  publisher_admin sólido; OTP y recuperación por SMS bien implementados.
- **Validado:** `node --check` OK (server, notificationRoutes, admin.js) y
  verificado que el panel no usa los endpoints que cambiaron de permisos.
  **Back necesita redeploy** (corre además la migración one-shot).

### 148. Código de bienvenida v3: APP OBLIGATORIA, tipo bono = % en próxima carga, cash acreditado COMO BONO
- **Pedido del owner (3 cambios sobre #142/#143):**
  1. **App instalada SÍ o SÍ** para canjear (mismo criterio que el bono de
     instalación): gate `_rouletteHasAppInstalled` (token FCM standalone),
     ANTES de la reserva atómica — un rechazo no quema el una-vez-por-cuenta.
     Aplica a los DOS tipos.
  2. **Tipo "próxima carga" pasa de monto fijo a PORCENTAJE** (config nueva
     `communityWelcomePercent`, default 100, rango 1-200, editable por admin
     general y depositor): el agente ve "+X% EXTRA" en el banner del chat y se
     lo suma a la carga. `User.welcomeCodeBonusAmount` congela el % en este
     tipo (el campo guarda monto O % según welcomeCodeBonusType). Mensajes
     (/sys_welcome_code fallback, nota admin, respuesta, modal PWA) en %.
  3. **Tipo cash se acredita COMO BONO** (`creditUserBalance` con multiplier →
     POST /players/{u}/bonus) con el ROLLOVER elegido en el panel → figura como
     Bono en 1girox. Auto-claim (claim_required=true) + guard bono-sobre-bono
     ANTES de la reserva. La validación del rollover en el panel ahora usa
     **bonus.multipliers** ([0,2,5,10,20,40]) — no los de depósito.
- **Gate de saldo (#142) quedó SOLO para el tipo cash** (comparar saldo contra
  un porcentaje no tiene sentido). Reference `vip-welcome-{userId}` intacta.
- **Panel:** card con campo nuevo "% extra en la PRÓXIMA CARGA" + labels que
  aclaran qué campo aplica a qué tipo. **Validado:** `node --check` OK + parse
  inline. SW a **v93**. Back necesita redeploy. PROBAR: canje sin app → error
  claro; tipo % → banner del agente "+50% EXTRA"; tipo cash → en 1girox figura
  como Bono con el rollover.

### 147. Config de Comunidad CACHEADA en el dispositivo (el pill ya no arranca en canal-proximamente)
- **Síntoma (owner):** al abrir la app, el pill del canal apuntaba primero a
  /canal-proximamente y recién al abrir el menú tomaba el link real. Causa: la
  config se lee por RED al arrancar (por Tor tarda o falla) y hasta que llega,
  los botones quedan con los defaults del HTML.
- **Fix:** cada lectura exitosa guarda `{channelUrl, supportUrl, chatLogoUrl}`
  en localStorage (`communityCfgCache`) y `loadCanalInformativoUrl` la APLICA
  AL INSTANTE al arrancar, antes de tocar la red — la red queda solo para
  refrescar cambios del panel. El fallback solo aparece en la primerísima
  visita de un dispositivo (sin cache). Si los 3 intentos fallan, la cache
  aplicada se conserva (ya no se pisa con el fallback).
- **Validado:** `node --check` OK (chat.js). SW a **v92**. Solo front.

### 146. balance_updated por ROOM (fix multi-instancia) + mini-ENCUESTA de Comunidad en la invitación
- **Fix real de multi-instancia:** los 6 emits de `balance_updated` usaban el
  Map LOCAL `connectedUsers` → si el cliente estaba en la OTRA instancia, el
  evento no salía y la invitación al casino esperaba el poll de 30s (por eso el
  cartel "no aparecía tan al instante como los mensajes", que sí van por room).
  Todos migrados a **`io.to('user_<id>')`** (cruza instancias vía el adapter
  Redis): carga manual, bonus, auto-carga hgcash, confirm de payout, webhook de
  payout y devolución de rechazo. Ahora el cartel sale a la vez que el mensaje.
- **Encuesta de Comunidad:** el bloque informativo del código de $5.000 dentro
  de la invitación fue REEMPLAZADO (lápida) por una mini-encuesta: "📣 ¿Ya
  estás en nuestra Comunidad de Telegram?" con **"🚀 SÍ, quiero entrar"**
  (abre el link de la Comunidad — el de la card del panel, leído del pill del
  header con fallback) y **"✅ Ya estoy en la Comunidad"**. Cualquier respuesta
  se recuerda (localStorage `communitySurveyDone`) y la encuesta no se repite;
  el cartel completo sigue desapareciendo a los 15s.
- **Infra completada por el owner (esta sesión):** stickiness ya venía del
  clon; `/1girox/prod/REDIS_URL` cargada apuntando al ElastiCache del entorno
  viejo con **base lógica /1** (sin cruce con la vieja vipcargas).
- **Validado:** `node --check` OK (server, ui). SW a **v91**. Back necesita
  redeploy (zip). PROBAR con 2 instancias: carga → cartel + mensaje AL MISMO
  TIEMPO; encuesta → SÍ abre Telegram y no vuelve a aparecer.

### 145. DIAGNÓSTICO: tiempo real muerto en el entorno AWS nuevo (chats no aparecen sin refresh)
- **Reclamo de los agentes:** los chats nuevos no aparecen sin refresh; todo
  carga más lento que en la vieja vipcargas. Del lado del cliente, ídem.
- **Diagnóstico (probado en vivo contra cargas1girox.com):** el handshake de
  Socket.IO falla — 2ª request del polling → `"Session ID unknown"` (cayó en
  la OTRA instancia). El entorno NUEVOgirox corre **2 instancias SIN sticky
  sessions en el ALB** y **SIN REDIS_URL** en /1girox/prod (el adapter de
  Socket.IO queda en "single-instance mode", warning en el log). Sin tiempo
  real: cliente cae al poll de 30s y el panel a la reconciliación de 180s —
  exactamente el síntoma. NO es bug de código: es infra que el entorno viejo
  tenía y este no.
- **Fix inmediato (indicado al owner):** bajar el entorno a **1 instancia**
  (min=max=1) → sockets instantáneos sin más requisitos.
- **Para escalar a 2+ instancias (futuro):** (1) stickiness en el load
  balancer, y (2) un Redis PROPIO del entorno en `/1girox/prod/REDIS_URL`
  (el server activa el adapter solo). ⚠️ No compartir el Redis con la vieja
  vipcargas: los adapters se cruzarían los eventos.

### 144. CASO ASENTADO: retiro de $85.000 (giroxWalter354) descontado pero NO visible en "Cargas y Retiros" de 1girox
- **Hechos (owner, 2026-08-05 ~10:00 ART, capturas p1/p2):** retiro
  autogestionado de $85.000 de giroxWalter354 (usuario del publicista
  superwhat): el flujo completo anduvo — solicitud, verificación del agente,
  descuento de fichas (saldo quedó en 0), pago automático hgcash y comprobante
  PDF enviado. PERO en el panel de 1girox (logueado como giroxsuperwhat),
  "Cargas y Retiros de Fichas" del día muestra SOLO la carga de $20.000
  (vip-dep-53288d6b…) — Total de retiros $0.
- **Verificación hecha (Partner API directa):** `GET /players/giroxWalter354`
  con la key MASTER → `player_not_found` ⇒ el jugador vive BAJO EL SUB-AGENTE
  superwhat ⇒ el débito de los $85.000 solo pudo ejecutarse con la key de
  superwhat (ruteo #132 funcionando). El descuento es real y verificado
  doblemente (el confirm del payout relee el saldo y exige que haya bajado
  antes de pagar — anti-fantasma #61). **No hay pérdida de plata**: fichas
  descontadas + pago hgcash hecho = operación consistente.
- **Conclusión:** es un problema de VISUALIZACIÓN del panel de 1girox — el
  RETIRO hecho por Partner API con la key del sub no aparece en su vista
  "Cargas y Retiros de Fichas", aunque la CARGA por la misma vía sí aparece.
  Inconsistencia de su lado (¿otra sección? ¿bug de la vista?).
- **Datos para el reclamo a 1girox:** jugador `giroxWalter354`, agente
  `giroxsuperwhat`, 05/08/2026 ~10:00, monto $85.000, operación WITHDRAW por
  Partner API, reference **`vip-payout-2771989b-55bb-47b8-8a09-8f8e2bba1760`**.
  Pedirles que ubiquen el ledger de esa reference y expliquen por qué no
  figura en la vista del agente.
- **Chequeo extra sugerido al owner:** el saldo del AGENTE superwhat debería
  haber SUBIDO ~$85.000 con ese retiro (las fichas del retiro vuelven al saldo
  del agente dueño de la key). Sobre el origen de los $85.000 con una sola
  carga de $20.000 en el día: el filtro era "Hoy" (puede haber cargas de días
  anteriores) y las GANANCIAS de juego no aparecen en esa vista — no es
  anomalía por sí misma.

### 143. El rollover del bono del código de Comunidad ahora es EDITABLE desde el panel
- **Pedido del owner (sobre #142):** el x2 fijo pasa a config. Nuevo
  `Config['communityWelcomeRolloverX']` (default **2**, 0 = sin rollover),
  helper `getWelcomeCodeRolloverX()` sin cache. El canje tipo cash acredita con
  ese multiplier (0 → depósito libre).
- **Panel (card "🎁 Código de bienvenida"):** input "🎯 Rollover del bono cash
  (x)" — lo editan admin general y depositor (misma regla que el monto). El
  POST valida el valor contra los multiplicadores de DEPÓSITO permitidos por
  1girox (`rollover.multipliers`, hoy [0,1,2,5,10]) y rechaza con la lista si
  no está permitido — así el canje nunca falla en la cara del cliente.
- **Validado:** `node --check` OK. Back necesita redeploy; panel, recargar.

### 142. Lote de UI del owner + código de Comunidad con gate de saldo y rollover x2
- **"Ocultar menú"**: el colapsado ahora deja SOLO `.dash-play` (botón "PÁGINA
  CASINO AQUÍ" + TU SALDO) — antes dejaba `.dash-top` (reembolsos + usuario).
  Botón del casino con text-align:center explícito.
- **Recuadro USUARIO**: el pill pasa de "NIVEL Y REEMBOLSOS ▾" (se cortaba) a
  **"VER MÁS ▾"**; username más chico (9px) para que no se corte.
- **Campanita de notificaciones**: ELIMINADA del menú ☰ (a veces ni aparecía) y
  MOVIDA a la cabecera del chat al lado del sol (`.notif-topbar-btn`, MISMO id
  `notificationBtn` → todo el cableado FCM intacto). Solo ícono: 🔔 verde =
  activadas, 🔕 rojo = bloqueadas, 🔔 neutro = tocá para activar (labels del
  FCM inline pasados a emoji pelado; los title explican cada estado).
- **Invitación al casino post-carga (#135)**: ahora incluye el cartel "🎲 Probá
  tu suerte. ¿No te fue bien? Volvé: con el código de la Comunidad reclamás
  $5.000 GRATIS (menú ☰ → Código de Bienvenida)". ⚠️ El "$5.000" es copy fijo:
  si cambia el monto del bono en el panel, actualizar ui.js.
- **Código de Comunidad (`/api/community-code/claim`), 2 cambios de negocio:**
  1. **GATE DE SALDO**: solo canjeable con el saldo REAL de la plataforma por
     DEBAJO del monto del bono (va ANTES de la reserva atómica para no quemar
     el una-vez-por-cuenta; si el saldo no se puede leer → 503 reintentable).
  2. **Tipo cash con ROLLOVER x2 AUTOMÁTICO**: depósito con multiplier 2 (x2
     permitido en la config del owner) — jugable al instante, retirable tras
     apostar 2× el bono. El tipo next_charge no cambia (lo aplica el agente).
- **"GANADORES DE HOY · RULETA DIARIA" del inicio: ELIMINADO para siempre**
  (rouletteRecentWinnersCard + su render en roulette.js, con lápidas). La lista
  de ganadores DENTRO del modal de la ruleta sigue.
- **Validado:** `node --check` OK (server, ui, roulette) + parse inline. SW a
  **v90**. El gate/rollover del código necesita redeploy del back; el resto es
  front. PROBAR: ocultar menú → solo casino+saldo; campanita en la cabecera
  cambia de color según permiso; carga → cartel con el código; canje con saldo
  ≥ bono → rechazado con mensaje; canje con saldo bajo (tipo cash) → acredita
  con rollover x2; el home sin el recuadro de ganadores.

### 141. SMS OBLIGATORIO en el auto-registro (los creados por agente siguen sin SMS)
- **Pedido del owner (revierte la decisión de #74):** el que se registra SOLO
  verifica su teléfono por SMS SÍ O SÍ (sin poder omitirlo); las cuentas
  creadas por un AGENTE siguen sin exigir SMS (tienen su propio flujo, #137).
- **Backend (`/api/auth/register`):** teléfono + otpCode ahora OBLIGATORIOS
  (antes opcionales). El resto ya existía: OTP purpose 'register'
  (`/api/auth/send-register-otp`, público y rate-limiteado), unicidad por
  phoneKey, phoneVerified:true al crear. Los altas del panel no pasan por acá.
- **`/api/auth/register-quick` DESACTIVADO (410):** era el camino sin SMS del
  flujo de pauta — SIN callers en el front (verificado por grep) pero público:
  un curl con un campaignCode real creaba cuentas sin SMS. El código queda
  abajo por si se revierte.
- **Front (index.html + auth.js):** el modal de registro suma teléfono
  OBLIGATORIO (selector de prefijo + número, mismo armado que verify-phone) y
  el registro pasa a 2 FASES con el mismo botón: "📲 Enviarme el código SMS"
  (valida campos y manda OTP) → aparece el campo del código → "✅ Confirmar y
  crear cuenta". Link "↩ Cambiar número / reenviar código"
  (`VIP.auth.resetRegisterOtp`). Se quitó el `maybeOfferSmsVerification`
  post-registro (ya nace verificado) y la nota dorada ahora explica el porqué.
- **⚠️ Impacto en PAUTA avisado:** los que llegan por anuncios de Meta también
  van a tener que pasar el SMS (las webviews de IG/FB a veces complican recibir
  el código — motivo original del registro sin SMS). Si la conversión de pauta
  cae, se puede rehabilitar register-quick para campañas puntuales.
- **Validado:** `node --check` OK (server, auth.js). SW a **v89**. Back
  necesita redeploy. PROBAR: registro nuevo → exige teléfono → SMS → código →
  cuenta creada con phoneVerified; sin código o con código malo → rechazado;
  register-quick por curl → 410.

### 140. FIX real del #139: la lista de multiplicadores era la de BONOS, y el default correcto es 0
- **Los mismos 2 errores persistían.** Causas: (a) el server probado aún no
  tenía el fix deployado, y (b) el fix #139 leía la lista EQUIVOCADA — se
  verificó la config real con `GET /config` directo contra la Partner API:
  `rollover.multipliers=[0,1,2,5,10]` (DEPÓSITOS) vs
  **`bonus.multipliers=[0,2,5,10,20,40]`** (BONOS) — el 1 elegido por #139 no
  está permitido para bonos. Además `claim_required=true` y
  `fixed_min=2/fixed_max=1000000`.
- **Fix:** `getGiroxBonusMultiplier()` lee `bonus.multipliers` y el default
  preferido es **0 = bono SIN rollover** (tipado como Bono en el panel de
  1girox pero retirable como siempre — exactamente el comportamiento histórico
  de los bonos manuales, que es lo que el owner pidió: distinguirlos, no
  cambiarles las reglas). `GIROX_BONUS_MULTIPLIER` (env) sigue pudiendo forzar
  cualquier valor permitido (ahora acepta 0). **Auto-claim TAMBIÉN en la carga
  con bonus** (claim_required=true: el bono adjunto podía quedar "a reclamar").
- **Validado:** `node --check` OK + config real consultada a la API. Back
  necesita redeploy (Render: verificar que tome el último commit — tiene un
  "Payment failed" que puede frenar deploys; AWS: zip nuevo).

### 139. FIX del #138: multiplicador de bono VÁLIDO elegido desde la config de la plataforma
- **Errores reportados por el owner al probar #138:** carga con bonus → "The
  bonus multiplier field is required when bonus percent / bonus amount is
  present" (la API EXIGE `bonus_multiplier` junto con `bonus_amount`); bono
  directo → "The selected multiplier is invalid" (el x1 default NO está entre
  los multiplicadores permitidos de su config de 1girox).
- **Fix:** helper **`getGiroxBonusMultiplier()`** — lee los multiplicadores
  permitidos de `GET /config` (via `girox.getPlatformConfig()`, cache 10 min) y
  elige: `GIROX_BONUS_MULTIPLIER` (env/SSM) si la plataforma lo permite; si no,
  el MENOR permitido (rollover más suave); último recurso 1. Usado en los DOS
  flujos: el depósito con bonus ahora manda `bonusMultiplier` siempre, y el
  bono directo usa el multiplicador válido.
- **Validado:** `node --check` OK. Back necesita redeploy. PROBAR: carga con
  bonus y bono directo — ambos deben acreditar sin error y verse como Bono en
  el panel de 1girox.

### 138. Carga con bonus y bono directo NATIVOS: en el panel de 1girox ya se distinguen de las cargas
- **Reporte del owner (con capturas del panel 1girox):** una "carga con bonus"
  aparecía como DOS operaciones tipo "Carga" (+$1000 y +$1000, refs vip-dep y
  vip-depbonus) — indistinguibles salvo por la descripción. Ídem el botón Bonus.
- **Carga con bonus (`POST /api/admin/deposit`):** ahora es UNA sola operación —
  el bonus viaja NATIVO en el depósito (`bonus_amount` del feat "Rollover y
  Bonos") → la plataforma registra carga y bono como tipos DISTINTOS y le
  aplica al bono su regla de rollover (la configurada en 1girox). Se eliminó el
  segundo depósito (vip-depbonus) y la pausa de 700ms. `result.bonusFailed`
  (carga OK pero bono rechazado) alimenta el aviso admin-only existente.
  ⚠️ Si el bono viola los límites del feat, la plataforma puede rechazar la
  operación COMPLETA (antes la carga entraba y el bono moría) — el agente ve el
  error y corrige montos.
- **Bono directo (`POST /api/admin/bonus`):** ahora usa `POST /players/{u}/bonus`
  (tipo BONO real) vía `creditUserBalance` con `multiplier` =
  **`GIROX_BONUS_MULTIPLIER`** (env/SSM, default 1; debe ser un multiplicador
  permitido en 1girox). Reglas v1.7 cubiertas: **guard previo** que BLOQUEA si
  el cliente ya tiene bono activo o pendiente (otorgar otro lo pisaría y le
  debitaría el resto) + **auto-claim** (`claimPendingBonus`) para que no quede
  "a reclamar"; si el claim falla, warn y el cliente lo reclama del casino.
- **⚠️ Cambio de comportamiento (consecuencia natural del pedido):** la parte
  de bono ahora SIGUE LAS REGLAS DE BONO de la plataforma (rollover, no
  retirable al instante) — antes era plata libre. Avisado al owner.
- **Referencias intactas:** vip-dep-{txId} y vip-bonus-{txId} idénticas
  (idempotencia). **Validado:** `node --check` OK. Back necesita redeploy.
  PROBAR: carga con bonus → en el panel 1girox deben verse Carga + Bono como
  tipos distintos; botón Bonus a cliente sin bono activo → entra como Bono y
  el saldo lo refleja; con bono activo → bloqueado con mensaje claro.

### 137. Bono de instalación SIN SMS para usuarios creados por un AGENTE
- **Pedido del owner:** el bono 100% de instalación exige app instalada + SMS
  verificado. Para usuarios que NO se registraron solos (los creó un agente
  desde el panel), NO pedir el SMS — que puedan completar el teléfono u
  omitirlo. Si el usuario se registró SOLO, sigue TODO igual (app + SMS).
- **Campo nuevo `User.createdByAgent`** (bool): lo setean los DOS altas del
  panel (POST /api/admin/users con role user, y el create-user del
  publisher_admin). Señales de respaldo para cuentas creadas ANTES del campo:
  `acquisitionSource='manual'` (publisher) o `accessLinkCreatedAt` (el link de
  un solo uso siempre lo genera un agente).
- **Gate del claim (`/api/install-bonus/claim`):** el chequeo `phoneVerified`
  se saltea si `_agentCreated`. Los DEMÁS candados siguen para todos: app
  standalone + token FCM + bloqueo por dispositivo que ya cobró
  (DEVICE_ALREADY_CLAIMED). Racional: el creado por agente no puede
  auto-fabricarse cuentas en masa (el alta la controla el agente).
- **Front sin cambios:** installbonus.js solo reacciona a los códigos del
  server; el banner de "verificá tu teléfono" sigue empujando la verificación
  opcional (#115). **Validado:** `node --check` OK. Back necesita redeploy.
  PROBAR: usuario creado por agente + app instalada, SIN teléfono → reclama OK;
  usuario auto-registrado sin SMS → sigue rechazado con
  PHONE_VERIFICATION_REQUIRED.

### 136. Config de Comunidad: reintento continuo + refresh al abrir el menú (los links ya no quedan clavados)
- **Reporte del owner:** con la config de Comunidad BIEN guardada en el panel
  (verificada en su captura: canal y soporte cargados), el cliente seguía
  cayendo en canal-proximamente; y el Soporte 24/7 "también se rompió" — en
  realidad era el MISMO síntoma (ambos fallbacks son 404 del dominio propio y
  se ven iguales; antes soporte caía en el wa.link de METAWIN, que era peor).
- **Causa:** la app aplicaba esa config UNA sola vez, en el arranque de la
  sesión. La sesión del cliente era ANTERIOR al guardado de la config (y por
  Tor la lectura además puede fallar) → hrefs clavados en los fallbacks hasta
  recargar la página.
- **Fix:** `loadCanalInformativoUrl` ahora (a) reintenta en background cada 60s
  hasta lograr aplicar la config, y (b) se RE-EJECUTA al abrir el menú ☰
  (throttled a 30s del último éxito) → un cambio guardado en el panel llega al
  cliente sin recargar. Aclaración al owner: la card estaba bien cargada y SÍ
  está en la sección Comandos del panel (corrección mía previa era errónea).
- **Validado:** `node --check` OK (chat.js) + parse inline. SW a **v88**. Front.

### 135. Link de referidos con dominio real + INVITACIÓN AL CASINO al acreditarse una carga
- **Link de referidos (fix):** `referralController` tenía
  `REFERRAL_BASE_URL='https://vipcargas.com/linkreferido'` como CONST hardcodeada
  → getter lazy `referralBaseUrl()` sobre `PUBLIC_BASE_URL` (misma trampa y mismo
  patrón que #130; default cargas1girox.com). Los 2 usos migrados.
- **Invitación al casino (feature, pedido owner):** cuando el saldo del cliente
  SUBE (carga del agente, auto-carga hgcash, premio, devolución), aparece un
  recuadro grande centrado: "💰 ¡Saldo acreditado! $X — 🎰 JUGAR AHORA EN
  1GIROX" con barra de tiempo; se va solo a los **15 segundos** o con la ✕. El
  botón llama a `VIP.ui.enterCasino()` (el SSO de siempre: entra logueado).
  - **Cableado:** `ui.showCasinoInvite/hideCasinoInvite/handleBalancePush` +
    handler NUEVO `socket.on('balance_updated')` en socket.js — el server YA
    emitía ese evento al acreditar y el cliente NO lo escuchaba (solo polling
    de 30s): ahora la invitación sale al instante; el polling queda de respaldo
    (mismo criterio sube/baja).
  - Guardas: throttle 60s (socket+polling no duplican), no aparece si el casino
    ya está abierto, subida → invitación / bajada → toast de siempre.
- **Validado:** `node --check` OK (referralController, ui.js, socket.js). SW a
  **v87**. El fix de referidos necesita redeploy del back; la invitación es
  front. PROBAR: cargarle a un usuario con la app abierta → recuadro al
  instante con el monto; tocar → casino logueado; dejarlo → se va a los 15s;
  modal de referidos → link con cargas1girox.com.

### 134. Soporte/canal saneados: chau wa.link de METAWIN, botón violeta eliminado, fallbacks al dominio nuevo, login unificado
- **Reportes del owner (verificados los 4):**
  1. "Soporte 24/7" del menú ☰ derivaba a `wa.link/metawin2026` — era el HREF
     DEFAULT hardcodeado en el HTML (resto de la era WhatsApp/metawin); chat.js
     lo pisa con Comunidad→supportUrl, pero si esa carga fallaba (Tor) quedaba
     el default. Nuevo default: `cargas1girox.com/soporte-proximamente` (404 del
     dominio propio, mismo criterio que el canal #106).
  2. El pill "Unite a la Comunidad" caía en `vipcargas.com/canal-proximamente`
     con la config bien cargada → mismo motivo: UN solo fetch sin retry que
     falló por Tor dejó el fallback. `loadCanalInformativoUrl` ahora hace **3
     intentos con backoff** (patrón #133) y los 3 fallbacks del canal pasaron a
     `cargas1girox.com/...`. ⚠️ Aclarado al owner: el canal se configura en la
     card "📣 Comunidad / Canal de Telegram" del panel (channelUrl), NO en
     COMANDOS.
  3. **Botón violeta "💬 Soporte Telegram" del dashboard ELIMINADO** (con
     lápida): communitySection + communitySupportBtn + su script inline. El
     soporte vive SOLO en el menú ☰ (decisión owner).
  4. **Soporte del login unificado:** `GET /api/config/soporte-vip` (público,
     lo usa el botón del login) ahora HEREDA `communityConfig.supportUrl` si la
     card "Soporte VIP" no tiene URL propia → el soporte se configura en UN
     lugar (Comunidad) y alimenta login + menú ☰.
- **Validado:** `node --check` OK (server, chat.js) + parse inline (7 scripts).
  SW a **v86**. El punto 4 necesita redeploy del back; el resto es front.

### 133. FIX bienvenida perdida: reintentos (chat vacío al entrar por link en red lenta)
- **Síntoma (owner, probando por Tor):** entró con el link de acceso y el chat
  quedó VACÍO (sin bienvenida) y el chat tampoco aparecía del lado del admin
  hasta que el cliente escribiera; al recargar la página, la bienvenida salió.
- **Causa:** `sendWelcomeMessages` (ui.js) hacía UN solo POST a
  `/api/messages/welcome` y el catch se tragaba cualquier fallo de red en
  silencio, sin retry. En una red lenta (Tor, 3G) el primer request muere y no
  hay bienvenida hasta la próxima carga de página. Como la bienvenida es la que
  crea el ChatStatus, el admin tampoco veía la conversación.
- **Fix:** 3 intentos con backoff (0/2.5s/7s); el endpoint ya es idempotente
  (throttle 24h server-side) así que reintentar es seguro; si fallan los 3,
  warn en consola y reintenta en la próxima carga (comportamiento previo).
- **Validado:** `node --check` OK (ui.js). SW a **v85**. Solo front.

### 132. RUTEO por dueño: las operaciones de jugadores de PUBLICISTA van con la key del sub-agente
- **Síntoma (owner):** al cargarle desde el panel a un usuario creado por un
  sub-agente (publicista con API key propia), la carga decía "el usuario no
  existe" — aunque desde el panel WEB de 1girox el principal sí puede cargarle.
- **Causa raíz:** la key MASTER **NO VE por Partner API** a los jugadores creados
  bajo un sub-agente (el supuesto de #97 "la master opera sobre toda su
  jerarquía" era FALSO para la API). Solo el ALTA usaba la key del publicista;
  cargas/retiros/saldo/stats/SSO iban con la master → player_not_found.
- **Fix (central, sin tocar los ~60 call sites):**
  - `giroxService.setKeyResolver(fn)`: server.js inyecta un resolver
    `username → apiKey|null` (cache 60s). `_request` acepta `username` (resuelve
    la key del dueño) o `apiKey` explícita; `_headers(override)`.
  - Las 11 operaciones por jugador pasan `username` (create, getPlayer,
    validate, changePassword, session/SSO, deposit + deposit-retry, withdraw,
    bonus, stats, bonusClaim) → firman solas con la key correcta. La red de
    seguridad del deposit (crear jugador al vuelo) también hereda el ruteo.
  - **Batch de stats agrupado por key**: antes un batch único con la master
    devolvía a los de publicista como not_found (reembolsos/VIP/referidos en $0
    silencioso). Ahora agrupa por key resuelta y hace un request por grupo.
  - **`User.giroxOwnerCampaign`** (campo nuevo): se setea SOLO cuando el alta
    del publisher_admin se hizo con la key del publicista OK. null = master.
    El resolver usa ESTE campo (no acquisitionCampaign: los captados por LINK
    de pauta se crean bajo la master y ruteárlos por la sub los rompería).
- **⚠️ Consecuencias operativas (avisadas al owner):**
  1. Los depósitos a jugadores de publicista salen del SALDO del sub-agente en
     1girox → el principal debe mantener fondeados a los sub-agentes.
  2. Los usuarios de PRUEBA creados antes de este fix bajo sub-agentes no tienen
     `giroxOwnerCampaign` → siguen fallando; recrearlos (o marcarlos a mano).
- **Comentario stale de giroxPublisherKeys.js corregido** (afirmaba el supuesto
  falso). **Validado:** `node --check` OK (server, giroxService, publisherKeys,
  User). Back necesita redeploy. PROBAR: crear usuario con un publicista →
  cargarle desde el panel (debe acreditar y descontar del saldo del SUB en
  1girox); botón CASINO del cliente; reclamar un reembolso con pérdida.
- **UPDATE (mismo día):** migración one-shot
  **`migration_backfill_girox_owner_done`** — backfillea `giroxOwnerCampaign` a
  los usuarios creados por publisher_admin ANTES del fix (condición triple:
  acquisitionSource manual + createdByEmployeeId + giroxSyncStatus synced +
  campaña con key). Corre sola en el próximo arranque → los 4 usuarios de prueba
  del owner quedan ruteados sin tocar nada a mano.

### 131. La card de hgcash del panel mostraba el webhook con vipcargas.com hardcodeado
- **Síntoma (owner):** la línea informativa "Webhook a configurar en hgcash:"
  decía `https://vipcargas.com/api/...` — el dominio estaba HARDCODEADO en
  admin.js. Era solo display (lo que vale es la URL cargada en el dashboard de
  hg.cash), pero confundía.
- **Fix:** `GET /api/admin/hgcash/config` ahora devuelve `webhookFullUrl` armada
  con `getPublicBaseUrl()` (lazy, #130) y el panel la muestra tal cual (fallback
  local a cargas1girox.com). Back necesita redeploy; panel, recargar.

### 130. FIX links con vipcargas.com en AWS: PUBLIC_BASE_URL pasó a getter LAZY
- **Síntoma (owner):** en el entorno de AWS, los links de acceso salían con
  `vipcargas.com` aunque `/1girox/prod/PUBLIC_BASE_URL` estaba PERFECTO
  (verificado por CloudShell) y se reiniciara el server.
- **Causa raíz:** `const PUBLIC_BASE_URL = (process.env.PUBLIC_BASE_URL || ...)`
  se evaluaba AL REQUIRE, pero en EB esa env llega desde SSM en el bootstrap
  ASYNC (después) → la const quedaba clavada en el default. La trampa exacta
  contra la que avisa CLAUDE.md (lazy getters de JWT_SECRET). En Render no se
  notaba porque las env llegan directas al proceso.
- **Fix:** la const es ahora **`getPublicBaseUrl()`** (lee process.env en cada
  llamada; comentario "No volver a const"). Actualizados los 4 usos: link de
  acceso (`issueAccessLinkFor`), link del comprobante de pago, y los 2 renders
  de HTML con placeholder (index + admin). Default del fallback actualizado a
  `https://cargas1girox.com` (el dominio canónico nuevo).
- **Validado:** `node --check` OK. **Back necesita redeploy** (es cambio de
  código: en AWS subir zip nuevo, no alcanza el restart). PROBAR: generar link
  → sale `https://cargas1girox.com/?acceso=...`.

### 129. Visto del agente en el panel: verde brillante + etiqueta "Visto" (chau confusión gris/celeste)
- **Síntoma (owner, captura):** en la burbuja violeta del panel, los ✓✓ celestes
  (#53bdeb, leído) casi no se distinguían de los grises (enviado).
- **Fix (solo CSS + markup):** NO leído = ✓✓ blanco translúcido bien apagado;
  LEÍDO = ✓✓ **verde #00e676 con glow** + la palabra **"Visto"** al lado. La
  etiqueta va siempre en el markup y la muestra el CSS con `.msg-read` → el
  pintado en vivo (`user_read_messages` agrega la clase) la enciende sin tocar
  JS. Panel: recargar. Los ✓✓ del CLIENTE en la PWA no se tocaron.

### 128. Cabecera del chat: "Soporte 1Girox" → "Cargas 1Girox"
- Pedido del owner. Cambiado el nombre de la cabecera del chat de la PWA (y el
  alt del avatar). SW a **v84**. Solo texto/front.

### 127. Prefijo default del registro: "VIP" → "girox"
- **Pedido del owner:** en el registro manual de la PWA, el campo de usuario
  venía pre-cargado con "VIP" — ahora arranca con **"girox"** (placeholder
  "giroxtuusuario"). Sigue siendo BORRABLE como antes (es solo un default, no un
  prefijo forzado). Cambiado en index.html (value/placeholder) y auth.js (el
  re-fill al mostrar el form). SW a **v83**. Solo front.

### 126. Los publisher_admin ahora generan LINKS DE ACCESO (al crear y regenerable)
- **Pedido del owner:** el alta de usuarios del publicista no entregaba el link
  de acceso de un solo uso (#111 era exclusivo de admin general/depositor) y
  tampoco se podía regenerar para un usuario ya creado.
- **Backend:** helper **`issueAccessLinkFor(userId)`** (extraído del endpoint del
  admin, misma lógica: token 192 bits, solo se guarda el sha256, regenerar pisa
  el anterior). Lo usan: (a) el endpoint del admin/depositor (refactor, mismo
  comportamiento); (b) **`POST /api/admin/publisher-admin/users/:userId/access-link`**
  (NUEVO) — con el mismo doble check que change-password: SOLO usuarios que ese
  publisher_admin creó (`createdByEmployeeId`), role 'user', no bloqueados; cae
  bajo el prefijo del lockdown así que no se tocó PUBLISHER_ADMIN_ALLOWED_PATHS;
  (c) **`create-user` del publicista** — genera el link en el alta y lo devuelve
  (`accessLink`; si falla, el usuario igual queda creado y se regenera después).
- **Panel (vista publisher_admin):** al crear un usuario se abre el MISMO modal
  del link del flujo admin (#111, showAccessLinkModal) con botón copiar; en "Mis
  usuarios" cada fila tiene el botón **"🔗 Link"** (confirm + modal). El ok del
  alta avisa que el link está en el recuadro.
- **Validado:** `node --check` OK (server.js, admin.js). Back necesita redeploy;
  panel, recargar. PROBAR logueado como publisher_admin: crear usuario → modal
  con link; abrirlo en incógnito → entra logueado y pide contraseña; "🔗 Link"
  sobre un usuario viejo → regenera; intentar el endpoint con un usuario de OTRO
  publicista → 403.

### 125. Variable {escalera} en la bienvenida: los rangos de reembolso se insertan solos
- **Contexto (owner):** la bienvenida guardada decía "DIARIO 20% / SEMANAL 10% /
  MENSUAL 5%" — porcentajes de la era JUGAYGANA, mal para todos. Con los rangos
  editables (#118), cualquier texto fijo queda desactualizado al primer cambio.
- **Fix:** helper **`buildEscaleraText()`** (server.js) — arma el texto de la
  escalera VIGENTE leyendo `getRefundTiersByPeriod()` al momento de ENVIAR cada
  bienvenida: si las 3 escaleras son iguales muestra una sola ("Si perdés hasta
  $30.000 → te devolvemos el 3%…"); si difieren, una línea por período. Nueva
  variable **`{escalera}`** en `/api/messages/welcome` (mismo formato {var} que
  {username}/{cbu}). Fallback y seed de `/sys_welcome` actualizados (afuera el
  20/10/5 stale; la description del comando documenta la variable).
- **⚠️ ACCIÓN OWNER (una vez, por base ya sembrada):** el `/sys_welcome` GUARDADO
  en la base conserva el texto viejo — editarlo desde COMANDOS reemplazando las 3
  líneas de "Reembolso X del N%" por `{escalera}`.
- **Validado:** `node --check` OK. Back necesita redeploy.

### 124. La app pasa a llamarse "CARGAS 1GIROX"
- **Pedido del owner:** cambiar el nombre visible de la app por "CARGAS 1GIROX".
- Cambiado en: `<title>` ("CARGAS 1GIROX | 24/7"), metas `apple-mobile-web-app-title`
  y `application-name` (index.html) y `name`/`short_name`/`description` del
  `manifest.json` → pestaña del navegador + nombre de la PWA instalada.
  ⚠️ Los que YA tienen la app instalada pueden seguir viendo el nombre viejo
  hasta reinstalar (Android cachea el nombre del WebAPK). SW a **v82**. Solo front.

### 123. FIX crash-loop de arranque: el seed del admin inicial ya no tumba el server (E11000 ADMIN001)
- **Síntoma (Render):** deploys fallando en loop con `MongoServerError: E11000 ...
  index: accountNumber_1 dup key: { accountNumber: "ADMIN001" }`. Causa: el seed
  de `initializeData` busca el admin por `ADMIN_USERNAME` y si no lo encuentra lo
  CREA con `accountNumber:'ADMIN001'` (único). Si la base ya tiene un admin con
  ADMIN001 pero con OTRO username (típico: se cambió `ADMIN_USERNAME` en el env
  apuntando a una base ya sembrada), el create chocaba y el rechazo no manejado
  mataba el proceso → deploy en loop.
- **Fix:** try/catch alrededor del create — con E11000 loguea un mensaje claro
  (qué pasó y las 2 salidas: ADMIN_USERNAME = el admin existente, o base nueva en
  MONGODB_URI) y el boot SIGUE. El admin inicial es conveniencia, no puede
  voltear el server.
- **Nota (no tocado):** en Render también aparece un `ValidationError
  keyGeneratorIpFallback ... ERR_ERL_UNKNOWN_VALIDATION` de express-rate-limit:
  es RUIDO no fatal (Render instaló otra versión de la lib que no reconoce esa
  opción de validate; la lib loguea y sigue). En EB con el lockfile (7.5.1) la
  opción es válida.
- **Validado:** `node --check` OK. Back necesita redeploy.

### 122. Premios del FUEGUITO con ROLLOVER x5 (reemplaza el requisito de cargas)
- **Pedido del owner:** cambiar cómo se pagan los premios del fueguito — antes el
  reclamo exigía actividad de cargas del período; ahora el premio se paga SIEMPRE
  pero con **rollover**: para retirarlo hay que apostar X veces el monto (ej.
  premio $10.000 con x5 → apostar $50.000).
- **Cómo se implementó (candado del lado de la PLATAFORMA, cero contabilidad
  local):** el premio se acredita con `girox.depositToUser(..., {multiplier: x})`
  — depósito CON objetivo de apuestas de 1girox. La plata entra al saldo al
  instante (jugable) pero `wagering.available` no la incluye hasta apostar
  multiplier × premio, y el retiro YA validaba contra `available` → no hubo que
  tocar nada del flujo de retiros. ⚠️ NO se usó `/bonus` con multiplier a
  propósito: esa vía queda "a reclamar" en el casino (v1.7) y pisa bonos activos.
  La reference `vip-fire-...` es LA MISMA de siempre (se pasa explícita y
  `_buildReference` no la toca) → idempotencia intacta.
- **Multiplicador configurable:** `Config['fireRolloverMultiplier']` (default
  **5**, rango 0-50, 0 = premio libre como antes), editable en la card "🔥
  Premios del Fueguito" del panel (input nuevo, `Config.set` con username). Sin
  cache (multi-instancia). GET/POST `/api/admin/fire-milestones` lo exponen.
- **ELIMINADO (con lápida) el gate "Req 6"** de `/api/fire/claim-reward`
  (requisito de cargas `milestone.requireDeposits` vía `getDepositsInPeriod`):
  reemplazado por el rollover. Los campos de requisito siguen en la config y en
  la tabla del panel pero YA NO se chequean al reclamar (el hint del panel lo
  aclara). `getDepositsInPeriod` queda sin callers (se conserva).
- **Avisos al cliente:** el recuadro del premio pendiente (fire.js) muestra
  "🎯 Para poder retirarlo: apostá $X (rollover x5)" ANTES de reclamar; la lista
  de hitos dice "(retiro con rollover x5)" (antes decía "requiere actividad del
  mes", stale); el mensaje de éxito del server explica el objetivo y va también
  al chat. `/api/fire/status` expone `rolloverMultiplier`.
- **Nota sobre "en el mes":** el objetivo de apuestas lo administra 1girox y NO
  tiene vencimiento mensual propio de nuestro lado — queda pendiente hasta
  cumplirse (si la config de rollover de la plataforma define expiración, manda
  esa). Si el owner quisiera un vencimiento calendario estricto habría que
  llevar contabilidad local (se le explicó el trade-off).
- **Validado:** `node --check` OK (server.js, fire.js, admin.js). SW a **v81**.
  **Back necesita redeploy.** PROBAR: llegar a un hito → el recuadro avisa el
  rollover → reclamar → saldo sube pero `wagering.available` no; intentar
  retirar → la plataforma lo frena hasta apostar 5×; cambiar el x en el panel.

### 121. Branding v2: íconos TRANSPARENTES, banner de inicio definitivo y logo 1GIROX fijo en el soporte
- **Pedido del owner:** (a) íconos de la PWA con fondo transparente; (b) el banner
  del login pasa a ser `bannerinicio.png` (arte con deportes + ruleta + cartas, no
  el de SLOTS); (c) el logo del chat de soporte seguía sin verse → que quede
  puesto directo desde el código.
- **Íconos:** regenerados los 10 con **alfa real** (badge "1G" al 96% sobre
  transparente). ⚠️ Caveats estándar: iOS pinta NEGRO detrás del
  apple-touch-icon transparente y algunos launchers Android le ponen su propio
  fondo — con branding oscuro se ve bien igual.
- **Login:** `public/images/banner-inicio-1girox.jpg` (800x200, 44KB) reemplaza a
  `slots-1girox.jpg` (ELIMINADO — duró una sesión, #120).
- **Soporte:** el `src` DEFAULT de `#chatTopbarAvatar` (index.html) ahora es
  **`public/images/soporte-1girox.png`** (cuadrado 256px, logo 1GIROX horizontal
  centrado sobre oscuro, pensado para el recorte circular con object-fit:cover)
  — ya no depende de la config del panel para verse; si el panel carga un logo
  (Comunidad), chat.js lo sigue pisando. Sobre el "no se cambia": el guardado
  del panel quedó OK en la base (la preview persiste); la PWA lo aplica al
  ARRANCAR sesión — sospecha de SW/recarga vieja en el emulador del owner. Con
  el default hardcodeado el look deseado queda garantizado.
- **Validado:** íconos y avatar verificados visualmente. SW a **v80**. Solo
  front/assets. PROBAR: reinstalar la PWA → ícono 1G sin placa de fondo; login
  con el banner nuevo; chat con el logo 1GIROX en la cabecera.

### 120. BRANDING 1girox: íconos de la app nuevos + banner SLOTS en el login
- **Pedido del owner:** reemplazar el logo tipográfico "♛ V I P / VIPCARGAS" del
  login por el arte de 1girox, y cambiar los íconos de la PWA instalada por el
  badge "1G" dorado.
- **Íconos PWA:** regenerados los 10 `public/icons/icon-*.png` (32→512) desde el
  arte fuente (badge "1G" 3000x3000): recorte automático al contenido + centrado
  al 90% sobre fondo oscuro #0d0a14, con PIL. **Mismos nombres de archivo** → no
  hubo que tocar manifest.json, los <link> del head, las notificaciones push
  (icon/badge) ni el avatar default del chat (`/icons/icon-96x96.png`) — todo
  apunta a las rutas de siempre y toma el arte nuevo solo. El SW precachea 192 y
  512 → bump a **v79** purga los viejos.
- **Login:** el bloque corona/VIP/VIPCARGAS (entre Reseñas y Regalos) fue
  reemplazado (con lápida) por `public/images/slots-1girox.jpg` (banner SLOTS de
  1girox, 800px, 47KB, borde dorado suave). `public/images/` es carpeta nueva.
- **Sobre "cambio el logo del chat y no se ve":** el guardado del panel FUNCIONA
  (la vista previa persiste tras recargar = quedó en la config). La PWA lo aplica
  en `loadCanalInformativoUrl` que corre EN EL ARRANQUE de la sesión (auth.js) —
  el cliente lo ve al RECARGAR la app (con SW puede necesitar 2 recargas). No es
  bug; es el momento de aplicación. El default del avatar además ahora ya es el
  ícono 1G nuevo.
- **Validado:** íconos verificados visualmente (512px). Solo front + assets — no
  necesita redeploy del back. PROBAR: login con el banner nuevo; reinstalar la
  PWA (o esperar que el SO refresque el ícono) → ícono "1G"; recargar la app del
  cliente → avatar del chat con el logo subido desde el panel.

### 119. "Activar notificaciones" + el botón flotante "Instalar App" ya no tapa la cámara del chat
- **Pedido del owner:** (a) el botón "NOTIS" pasa a decir "Activar notificaciones";
  (b) el cartel flotante "📱 Instalar App" (a los que navegan SIN la app instalada
  les aparece fijo abajo a la derecha) tapaba la CÁMARA y el enviar de la barra del
  chat → los que no tienen la app no podían mandar el comprobante ni fotos.
- **Textos de notificaciones (index.html):** los 5 estados del botón
  ('🔔 NOTIS' → '🔔 Activar notificaciones', '🔕 NOTIS BLOQUEADAS' → '🔕
  Notificaciones bloqueadas', '🔔 NOTIS ACTIVADAS' → '🔔 Notificaciones
  activadas'), el toast de "Firebase cargando" y la etiqueta estática del menú ☰.
  El modo COMPACTO (solo emoji tras la primera vez) queda igual. Los console.log
  internos que dicen NOTIS no se tocaron (no los ve el usuario).
- **Botón flotante de instalación (`.pwa-install-btn`):** estaba en `bottom:20px;
  right:20px` con z-index 9999 — exactamente arriba de la cámara/enviar de la
  barra estilo WhatsApp. Ahora: **`bottom:86px`** (queda ARRIBA de la barra de
  escribir), más chico (padding 9/14, font 13px), con comentario-advertencia en el
  CSS para que nadie lo vuelva a bajar. Además se le agregó una **✕ para
  ocultarlo** (guarda `pwaInstallDismissedAt` en localStorage y no reaparece por
  3 días; `stopPropagation` para que cerrar no dispare la instalación). El texto
  va en un span propio (`pwaInstallLabel`) para que el modo iOS ("Agregar a
  Inicio") no pise la ✕. El ítem "Instalar App" del menú ☰ sigue siempre
  disponible.
- **Validado:** parse OK de los scripts inline (7/7). SW a **v78**. Solo front —
  no necesita redeploy del back (pero puede ir junto). PROBAR en un celular SIN
  la app: el cartel aparece arriba de la barra, la cámara y el enviar quedan
  libres, la ✕ lo oculta y no vuelve al recargar.

### 118. RANGOS de reembolso EDITABLES desde el panel, con escalera PROPIA por período
- **Pedido del owner:** que los rangos (% según pérdida del período) se puedan
  cambiar desde el panel; que el diario, el semanal y el mensual puedan tener
  escaleras DISTINTAS (no las 3 iguales sí o sí); todo personalizable; y que al
  cambiarlos se actualice todo lo que los muestra — con AVISO de lo que hay que
  tocar a mano (los comandos).
- **`src/utils/refundTiers.js` generalizado:** `getRefundTier`/`calcRefund`/
  `listTiers` ahora aceptan una escalera como parámetro (default = la histórica
  Bronce 3% / Plata 6% / Oro 10%, renombrada `DEFAULT_TIERS`; alias
  `REFUND_TIERS` queda por compat). Nuevo **`normalizeTiers(raw)`**: valida y
  normaliza una escalera cruda (1-6 rangos, % 0-100 con 1 decimal, umbrales
  enteros ESTRICTAMENTE crecientes, solo el último sin techo — si ninguno es
  "sin techo" se lo fuerza al último; ordena por umbral así el panel no depende
  del orden) y TIRA errores en castellano para mostrarle al admin.
  Emoji/color salen de la POSICIÓN (`TIER_STYLES`, hasta 6: 🥉🥈🥇💠💎👑).
- **Config:** `Config['refundTiersByPeriod']` = `{daily:[{name,pct,max}],
  weekly:[...], monthly:[...]}` (solo lo editable; min/emoji/color se derivan al
  leer). Helper `getRefundTiersByPeriod()` en server.js — **sin cache a
  propósito** (multi-instancia EB, misma razón que getConfig #91); escalera
  inválida/ausente cae a `DEFAULT_TIERS` por período (una config corrupta jamás
  rompe un reclamo).
- **Aplicado en los 4 lugares:** `/api/refunds/status` (los 3 cálculos, cada uno
  con SU escalera) y los 3 `POST /api/refunds/claim/*`. El status ahora manda
  **`tiersByPeriod`** (las 3 tablas) y conserva `tiers` (= la del diario) por
  compat con PWAs cacheadas viejas.
- **Endpoints nuevos `GET/POST /api/admin/refund-tiers`** (patrón refund-percents:
  adminMiddleware + re-check `role==='admin'`). El POST valida los 3 períodos
  (todo-o-nada), guarda con `Config.set(..., username)` (queda QUIÉN lo cambió) y
  devuelve **`commandWarnings`**: los comandos `/sys_*` activos cuyo TEXTO
  menciona porcentajes (`\d%`) o "reembolso" (`_scanRefundTextCommands`) — esos
  NO se actualizan solos y el panel se los lista al admin para editarlos a mano.
- **Panel:** la card vieja "🎁 Porcentajes de reembolso" (refundPercents, sin uso
  desde #99) fue REEMPLAZADA (con lápida) por **"🏅 Rangos de reembolso"**: 3
  editores (Diario/Semanal/Mensual) con filas Nombre | pérdida hasta $ | %,
  agregar/quitar fila (máx 6, viene del backend), botón **"📋 Copiar Diario →
  Semanal y Mensual"**, confirm al guardar, y `alert` con los comandos a revisar
  si hay `commandWarnings`. Solo admin general (403 → card oculta). Los
  endpoints refund-percents del backend quedan (deprecados, nadie los llama).
- **PWA (refunds.js + index.html):** el modal de perfil muestra la escalera POR
  PERÍODO cuando son distintas (si las 3 son iguales, una sola tabla como
  siempre; backend viejo → fallback a `tiers`). Los textos hardcodeados
  "Reembolsos hasta 10%" / "3, 6 o hasta 10%" de infoModal/adServiceModal se
  GENERICIZARON y ahora `updateRefundLabels()` los completa con el % MÁXIMO real
  (`infoRefundsTitle`/`adRefundsTitle`).
- **Validado:** `node --check` OK (server, refundTiers, refunds.js, admin.js) +
  prueba en frío de normalizeTiers (cortes 30000/30001/100000/100001, escalera
  custom de 4 desordenada, errores de validación, auto-sin-techo). SW a **v77**.
  Back necesita redeploy. PROBAR: card nueva en el panel (solo admin general),
  cambiar la escalera de UN período y ver que el perfil de la PWA muestra 3
  tablas distintas y el % del botón cambia; guardar con umbrales repetidos →
  error claro; el alert de comandos lista los /sys_* con %.

### 117. Login solo con Soporte Telegram + logo del chat de soporte subible como IMAGEN
- **Pedido del owner:** (a) sacar el botón "Soporte WhatsApp" del login (el soporte
  por WhatsApp ya no existe; queda solo Telegram); (b) el "Logo del chat de soporte"
  del panel (Comunidad) solo aceptaba URL — ahora también se puede SUBIR un archivo
  de imagen.
- **Login (PWA):** eliminado el botón `helpWhatsappBtn` (index.html, con lápida) y su
  cableado en app.js. El botón de Telegram queda solo en la fila (ocupa todo el ancho).
  El endpoint `/api/config/soporte-vip` sigue devolviendo el bloque whatsapp (no se
  tocó el backend de eso; ya no lo consume nadie en el login).
- **Logo del chat como imagen (panel Comunidad):** input file + vista previa +
  botón "🗑️ Quitar" junto al campo URL de siempre. La imagen se procesa EN EL
  NAVEGADOR: recorte cuadrado centrado + resize a 128x128 por canvas → data URL
  (PNG si el archivo era PNG —conserva transparencia—, si no JPEG 0.85, ~5-40KB)
  y se guarda en `communityConfig.chatLogoUrl` al tocar "Guardar Comunidad".
  - **Backend (`POST /api/admin/community`):** rama nueva para el logo — acepta
    `data:image/(png|jpeg|webp|gif);base64,...` (cap 300KB, validado por regex) SIN
    pasarlo por `_normUrl` (lo rompía: prefijo https:// + recorte a 300 chars).
    Una URL normal sigue el camino de siempre.
  - **Sin cambios en la PWA:** chat.js ya hace `avatar.src = chatLogoUrl` y la CSP
    ya permite `img-src data:`. El body JSON acepta 10mb → la imagen entra bien.
  - **Lógica del form (admin.js):** `_communityLogoPending` (undefined=sin cambios,
    ''=quitar, data:...=imagen nueva) + `_communityLogoSaved`. Guardar con el input
    URL vacío NO borra una imagen subida (para borrar está "Quitar"); tipear una URL
    pisa la imagen. Un data URL guardado no se vuelca al input de texto (solo preview).
- **Validado:** `node --check` OK (server.js, app.js, admin.js, SW). SW a **v76**.
  Back necesita redeploy (rama nueva del logo). PROBAR: subir una foto en el panel →
  Guardar → la cabecera del chat del cliente muestra la foto; "Quitar" + Guardar →
  vuelve el logo default; login sin botón de WhatsApp.

## Sesión 2026-08-04

### 116. Avisos de formulario del navegador en ESPAÑOL (PWA + panel)
- **Síntoma (owner):** con contraseña corta o el número sin completar, el globo de
  aviso salía EN INGLÉS ("Please fill out this field"). Son los mensajes NATIVOS
  del navegador: salen en el idioma del SISTEMA e ignoran el `lang="es"`.
- **Fix:** interceptor global del evento `invalid` (captura, aplica a TODOS los
  formularios presentes y futuros) que reemplaza el texto vía `setCustomValidity`
  con mensajes en español según el tipo de error (vacío, muy corto — con variante
  para contraseñas —, email/URL inválidos, mín/máx, formato). Se limpia al tipear
  (`input`/`change`) para que el campo se revalide normal. Mismo snippet en la PWA
  (boot inline de index.html) y en el panel admin.
- **Validado:** parse OK de ambos interceptores. SW a **v75**. Solo front.

### 115. El teléfono del cambio de clave obligatorio se puede OMITIR temporalmente
- **Pedido del owner:** al entrar por el link del admin, el cambio de contraseña
  obligatorio está OK, pero el teléfono — que sigue siendo obligatorio a la larga —
  tiene que poder omitirse temporalmente para que el cliente conozca la página; al
  RETIRAR sí o sí debe verificar; y al omitir, avisarle que más adelante va a tener
  que verificar por SMS para evitar cuentas duplicadas.
- **Front only** (el backend YA soportaba cambiar la clave sin teléfono y el retiro
  YA exige teléfono verificado en 3 gates del server — verificado):
  - Botón **"⏭ Omitir por ahora (lo verificás más adelante)"** bajo el campo de
    WhatsApp — visible SOLO en el cambio obligatorio y sin teléfono verificado.
  - Al tocarlo: `confirm()` con el aviso ("podés entrar igual, pero verificar por
    SMS va a ser OBLIGATORIO para retirar y evita cuentas duplicadas") → guarda la
    clave sin teléfono (flag de un solo uso `_skipPhoneOnce`, se resetea siempre
    para que un submit normal no lo herede) + toast recordatorio al éxito.
  - Después de omitir: el banner "Verificá tu teléfono" (existente) queda visible
    empujando la verificación, y el retiro la exige (flujo existente).
  - Hint del campo actualizado: "Obligatorio para RETIRAR y recuperar tu cuenta".
- **Validado:** `node --check` OK (auth.js, app.js). SW a **v74**. Solo front — no
  necesita redeploy del back (pero conviene ir junto con lo pendiente). PROBAR:
  entrar con link de acceso → crear clave → "Omitir por ahora" → entra y ve el
  banner de verificación; intentar retirar → exige SMS.

### 114. Visto para el ADMIN, nivel VIP simplificado con T&C, "Página CASINO" en el menú y "Volver a Chat de cargas"
- **Visto del admin (espejo del #108):** ahora también el AGENTE ve ✓✓ en sus
  mensajes del panel — gris = enviado, celeste #53bdeb = el cliente lo vio en su
  app. Backend: `POST /api/messages/read-received` (lo llama la PWA al mostrar el
  chat — en loadMessages y al recibir un mensaje del agente con la app a la vista,
  con throttle CON COLA de 4s para que el último visto nunca quede colgado; NO toca
  los adminOnly) → marca `read:true` en los mensajes agente→cliente y emite
  `user_read_messages` a los admins; el panel pinta los ticks del chat activo en
  vivo. Ticks en `createMessageElement` del panel usando `message.read`.
- **Nivel VIP simplificado (perfil):** afuera el "apostado total" y el "te faltan
  $X de apuestas" — ahora es "🎁 Progreso de tu nivel para ganar $BONO" con barra y
  % solamente. El detalle (cómo suma, rakeback, escalera completa con umbrales) se
  movió a un desplegable "📄 Términos y condiciones" abajo (elemento <details>).
- **"Página CASINO" en el menú ☰** (mismo SSO de `VIP.ui.enterCasino`) + card nueva
  en Información del Servicio explicando que entra directo con la sesión iniciada.
- **Casino embebido:** el botón "✕ Cerrar" del recuadro pasó a decir
  "← Volver a Chat de cargas" (captura del owner).
- **Validado:** `node --check` OK (server, chat, socket, refunds, ui, admin). SW a
  **v73**. Back necesita redeploy (endpoint nuevo). PROBAR: mandar mensaje desde el
  panel con el cliente mirando la app → ✓✓ celeste en vivo; perfil → progreso simple
  + T&C desplegable; menú ☰ → Página CASINO entra logueado.

### 113. Bono de bienvenida con DOS tipos: monto sorpresa automático o bono en la próxima carga
- **Pedido del owner:** que el bono del código pueda ser (a) un **monto sorpresa que
  se acredita AUTOMÁTICO** al canjear, o (b) el **bono extra en la próxima carga**
  (manual: el agente lo suma y lo marca como usado — el flujo de #112).
- **Config nueva:** `communityWelcomeBonusType` (`cash` | `next_charge`, default
  next_charge). Selector en la card del panel — lo cambian admin general y depositor
  (misma regla que el monto). **Tipo y monto quedan CONGELADOS por cliente al
  canjear** (`User.welcomeCodeBonusType`).
- **Tipo `cash`:** la reserva atómica queda en 'pending' y recién con el crédito OK
  pasa a **'credited'** (enum nuevo). Reference **`vip-welcome-{userId}`** (uno por
  cuenta para siempre → imposible pagar dos veces, aunque se reintente). Si el
  crédito falla, la reserva se RESTAURA (guard en 'pending') y el cliente puede
  reintentar. Transaction type 'bonus' con `metadata.source:'welcome_code'` —
  agregado a los `GIFT_SOURCES` para que NO cuente como carga real en la analítica.
  Mensaje al cliente por **`/sys_welcome_code_cash`** (comando nuevo) y nota
  informativa al agente ("no hay que hacer nada"). El modal de la PWA muestra el
  recuadro verde "$X acreditados" y refresca el saldo del header.
- **Tipo `next_charge`:** sin cambios (#112) — banner azul + marcar como usado.
- **Panel:** banner nuevo para 'credited' (verde informativo, sin botón).
- **Validado:** `node --check` OK + parse del inline. SW a **v72**. Back necesita
  redeploy. PROBAR: canje con tipo cash (saldo sube solo, banner verde en el panel)
  y con tipo próxima carga (flujo manual de siempre).

### 112. CÓDIGO DE BIENVENIDA de la Comunidad de Telegram (bono sorpresa) + "Soporte 1Girox"
- **Pedido del owner:** (a) renombrar la cabecera del chat "Soporte VIPCARGAS" →
  **"Soporte 1Girox"**; (b) ítem "Código de Bienvenida" en el menú ☰: al entrar a la
  Comunidad de Telegram hay un código para usuarios nuevos que da un **bono
  sorpresa**; (c) monto editable en el panel por **admin general y depositor**;
  (d) código editable **solo por admin general**; (e) al canjear, recuadro para el
  admin y para el usuario con "$X de bono para la próxima carga" y que el admin lo
  marque como usado **igual que el bono 100%**.
- **Modelo (`User`):** `welcomeCodeBonusStatus` (none|pending|used, indexado),
  `welcomeCodeBonusAmount` (**CONGELADO al canjear** — cambiar la config después no
  altera bonos ya dados), `welcomeCodeClaimedAt/UsedAt/UsedBy`. **Una vez por cuenta
  PARA SIEMPRE**, aunque el código cambie (reserva atómica con `$nin`).
- **Config:** `communityWelcomeCode` + `communityWelcomeBonusAmount`.
  `GET/POST /api/admin/community-code`: monto → admin general y depositor; código →
  SOLO admin general (a un depositor el GET ni le devuelve el código y el panel le
  oculta el campo). Card nueva en Config → "🎁 Código de bienvenida".
- **Canje:** `POST /api/community-code/claim` (auth + authLimiter). Coincidencia
  case-insensitive. El monto NO se revela antes de canjear (es sorpresa: el status
  sólo lo devuelve con pending/used). Al canjear: mensaje de sistema al cliente
  (**`/sys_welcome_code`** nuevo, editable en COMANDOS) + nota admin-only en el chat
  ("BONO SORPRESA PENDIENTE ($X)") — calco del flujo #100.
- **Panel:** banner AZUL en el chat cuando está pendiente (con monto y botón
  "Marcar como usado" → `POST /api/admin/users/:id/welcome-code-bonus/use`, marca
  atómica pending→used con quién/cuándo); gris cuando ya se usó. Div propio
  (`chatWelcomeCodeBanner`) para no pisar el banner del bono 100%.
- **PWA:** menú ☰ → "🎁 Código de Bienvenida" abre un modal con la explicación +
  input de canje; si ya canjeó muestra el recuadro "tenés $X esperando tu próxima
  carga"; si ya lo usó, el estado gris.
- **Validado:** `node --check` OK (server.js, User.js, admin.js) + parse del script
  inline. SW a **v71**. Back necesita redeploy. PROBAR: configurar código y monto en
  el panel, canjearlo desde la app (recuadro azul en el chat del panel), sumar el
  bono en una carga y marcarlo usado; reintentar canje → rechazado.

### 111. Link de acceso de UN SOLO USO + modal de clave estilo WhatsApp + sin logout
- **Pedido del owner:** (a) sin botón de cerrar sesión; (b) crear usuarios desde el
  panel con un link de un solo uso que loguee automáticamente al abrirlo (y no sirva
  más), regenerable desde el panel; (c) al entrar por el link, recuadro para crear
  una contraseña nueva segura; (d) todo con diseño tipo WhatsApp claro/oscuro.
- **Backend:**
  - `User.accessLinkHash` (+`accessLinkCreatedAt`): se guarda SOLO el sha256 — el
    link en claro lo ve únicamente el admin al generarlo (un dump de la base no
    regala logins). Token: 24 bytes random base64url (192 bits).
  - `POST /api/admin/users/:userId/access-link` — **admin general y depositor**
    (decisión del owner: los depositors también dan de alta clientes;
    withdrawer/comunidad/publisher_admin NO). Regenerar pisa el hash → el anterior
    muere. Solo cuentas role 'user' no bloqueadas.
  - `POST /api/auth/access-link` (público + authLimiter): canje **single-use a
    prueba de carreras** — el findOneAndUpdate borra el hash y setea
    `mustChangePassword:true` + lastLogin en el MISMO paso; dos aperturas
    simultáneas → una sola gana. Emite el mismo JWT de 30d del login. Error
    genérico a propósito (no revela si el link existió).
- **PWA:** `VIP.auth.tryAccessLink()` corre PRIMERO en el arranque (app.js): lee
  `?acceso=`, LIMPIA la URL del historial antes de canjear, guarda el JWT y deja
  que `verifyToken()` complete la sesión — el flujo `mustChangePassword` existente
  abre solo el recuadro obligatorio de contraseña nueva.
- **Recuadro de contraseña — look WhatsApp** (claro y oscuro vía `body.wa-dark`):
  tarjeta blanca/#202c33, inputs pill #f0f2f5/#2a3942, botón verde #00a884.
  **Contraseña segura**: piso del FRONT subido a 8+ caracteres con letras y números
  (el server sigue aceptando ≥6 para no romper claves viejas en el login).
- **Panel:** al crear un usuario cliente (admin general) se genera el link solo y
  aparece un modal con el link + botón copiar; en la tabla de Usuarios hay un botón
  🔗 "Generar link de acceso" (= regenerar) por cliente.
- **Sin logout:** eliminado el botón "Cerrar sesión" del menú ☰ (llevaba oculto por
  default desde siempre; el listener de app.js queda inerte con su guard).
- **Validado:** `node --check` OK en los 5 JS. SW a **v70**. Back necesita redeploy.
  PROBAR tras deploy: crear un usuario desde el panel → copiar el link → abrirlo en
  incógnito (entra logueado + modal de contraseña estilo WhatsApp) → abrirlo de
  nuevo (rechazado, ya usado) → regenerar con 🔗 y repetir.

### 110. Wording: "Unite al canal de Telegram" → "Unite a la Comunidad de Telegram"
- Pedido del owner. Cambiado en el pill del header, el ítem del menú ☰ y el texto de
  ayuda del panel. Solo texto — misma config y mismos IDs. SW a **v69**.

### 109. FIX "Instalar App" roto en el menú + layout adaptable sin scroll ni recortes
- **Síntoma (captura del owner):** el ítem "Instalar App" del menú ☰ se veía diminuto
  y con otro estilo. **Causa:** conserva su clase histórica `.app-install-btn`, que
  tiene CSS propio en header.css (fondo verde con glow animado) y en responsive.css
  (`font-size: 7-9px !important` en mobile) → pisaba al estilo del menú.
  **Fix:** blindaje de `.main-menu .menu-item` con `!important` en todo (fondo,
  padding, font, animación) — cubre también .notification-btn/.settings-btn/
  .logout-btn que tienen overrides similares.
- **Scroll:** la página YA no scrollea nunca (body overflow:hidden de siempre). El
  riesgo real era el inverso: en pantallas bajas el contenido se RECORTABA invisible
  (homePanel no cedía espacio y chat-section corta con overflow:hidden). Ahora:
  - `#homePanel` con `flex:0 1 auto + min-height:0 + overflow-y:auto` → cede espacio
    y, si aun compactado no entra, scrollea ADENTRO (nunca se pierde contenido).
  - `.chat-container` con `min-height:170px` (140px en pantallas muy bajas) → el
    chat siempre queda visible aunque el dashboard esté desplegado.
- **Adaptación por tamaño:** media queries nuevas por ALTURA en responsive.css
  (`max-height:760px` y `max-height:640px`) que compactan dashboard, cabecera del
  chat y barra de escribir en celulares bajitos y notebooks. En monitores grandes
  no cambia nada (el dash ya estaba limitado a 680px centrado).
- **Validado:** SW del cliente a **v68**. PROBAR: el menú ☰ con "Instalar App" ahora
  uniforme; en un celular chico, desplegar todo el dashboard → el chat sigue visible
  y el panel scrollea internamente; en desktop todo igual.

### 108. PWA: tildes de leído estilo WhatsApp, oscuro por default, toggle a la vista, CBU con etiqueta, soporte Telegram y logo del chat configurables
- **Pedido del owner (6 puntos):**
  1. **"CBU" abajo de la tarjeta** de la barra del chat (`.wa-btn-label`, 8px) — para
     que se sepa que ese botón pide el CBU ACTIVO. `.wa-icon-btn` pasó a columna.
  2. **"Información de nuestro servicio" en el menú ☰** — dispara `infoBtn.click()`
     para no duplicar la lógica (diagnósticos + reseñas del handler real).
  3. **Soporte 24/7 con logo de TELEGRAM** (SVG del avioncito celeste). La URL sale
     de Comunidad → `supportUrl` (la misma del botón del dashboard); si no está
     configurada, el botón del menú aparece IGUAL con su href por defecto.
  4. **Logo del chat de soporte configurable**: campo nuevo "Logo del chat" en el
     panel (Comunidad) → `communityConfig.chatLogoUrl` → chat.js lo aplica a la
     cabecera (`#chatTopbarAvatar`). Vacío = ícono de VIPCARGAS. La CSP ya permite
     `img-src https:` → cualquier imagen HTTPS sirve.
  5. **Modo OSCURO por default** (el boot inline aplica `wa-dark` salvo
     `waDark==='0'` explícito) + **toggle a la vista**: botón 🌙/☀️ en la cabecera
     del chat (`#themeToggleBtn`), sincronizado con el switch de Configuración vía
     `applyWaDark` (app.js). El ícono muestra a qué modo se cambia.
  6. **Tildes estilo WhatsApp en los mensajes del cliente**: ✓✓ gris = enviado,
     ✓✓ CELESTE **#53bdeb** (el mismo tono del "leído" de WhatsApp) cuando un admin
     abre el chat. Estado inicial de `message.read` (los mensajes ya lo traían);
     el flip en vivo: `POST /api/messages/read/:userId` (lo llama el panel al abrir
     el chat) ahora TAMBIÉN emite `messages_read_by_admin` a `user_{id}` y
     socket.js pinta todos los `.msg-ticks`. Ticks en SVG (no emoji) para que se
     vean iguales en todos los OS.
- **Validado:** `node --check` OK (server.js, chat.js, socket.js, app.js, admin.js).
  SW del cliente a **v67**. Back necesita redeploy (evento nuevo + config extendida).
  PROBAR tras deploy: mandar un mensaje (✓✓ gris) y abrir el chat desde el panel
  (→ celeste en vivo); tocar 🌙/☀️; cargar un logo en el panel y ver la cabecera.

### 107. Canal de Telegram UNIFICADO con la Comunidad (una config, un botón)
- **Pedido del owner:** el canal de Telegram y la comunidad de Telegram son LO MISMO —
  dejar uno solo, sin botones duplicados.
- **Config única:** `communityConfig.channelUrl` (panel → "📣 Comunidad / Canal de
  Telegram"). El pill celeste del header y la opción del menú ☰ ahora leen
  `GET /api/config/community`. `GET /api/config/community` conserva fallback de
  lectura al `canalInformativoUrl` viejo (por si había quedado una URL cargada ahí).
- **ELIMINADO (con lápidas):** la sección "Canal de Telegram" del panel (creada en
  #106, duró un día), `loadCanalUrlConfig`/`saveCanalUrl` (admin.js), los endpoints
  `GET /api/config/canal-url` y `POST /api/admin/canal-url` (server.js), y el botón
  "Canal Exclusivo" del dashboard de la PWA (`communityChannelBtn`) que duplicaba el
  pill del header. El botón "Soporte Telegram" del dashboard QUEDA (es otra cosa).
- **Validado:** `node --check` OK (server.js, chat.js, admin.js). Grep: 0 referencias
  vivas a lo eliminado. SW del cliente a **v66**. Back necesita redeploy (endpoints
  eliminados). PROBAR tras deploy: cargar el canal en Comunidad → pill del header y
  opción del menú apuntan ahí; el dashboard muestra solo Soporte.

### 106. Botón "Unite al canal de Telegram" (header + menú ☰), configurable desde el panel
- **Pedido del owner** (con captura de referencia): botón celeste estilo Telegram para
  el canal, configurable desde el panel admin; achicar el recuadro de "Información de
  nuestro servicio" para hacerle lugar; y que también aparezca en el menú hamburguesa.
- **Se REUTILIZÓ la config existente** `canalInformativoUrl` (Config → sección del
  panel, endpoint `GET /api/config/canal-url` + `POST /api/admin/canal-url`): no se
  creó nada nuevo en el backend. La sección del panel se renombró a "📣 Canal de
  Telegram" con la explicación de dónde aparece el botón.
- **Header de la PWA:** ahora es [ℹ️ Info del servicio (compacto) | 📣 Unite al canal
  de Telegram (pill celeste con glow, flex:1) | ☰]. Sin URL configurada el pill no
  aparece y el ☰ queda pegado a la derecha (margin-left:auto).
- **Menú ☰:** la opción "Canal Informativo" pasó a "📣 Unite al canal de Telegram"
  (texto celeste). `chat.js loadCanalInformativoUrl` setea LOS DOS botones (header +
  menú) con la misma URL.
- **UPDATE (mismo día, pedido del owner):** el botón aparece **SIEMPRE**, aunque la
  URL esté vacía — en ese caso lleva a `https://vipcargas.com/canal-proximamente`
  (404 del dominio PROPIO a propósito: un t.me inventado lo podría registrar
  cualquiera y quedarse con los clicks de todos los clientes).
- **Validado:** `node --check` OK (chat.js). SW del cliente a **v65**. PROBAR tras
  deploy: sin URL en el panel el pill aparece igual (y da 404 al tocarlo); al cargar
  la URL real, los dos botones llevan al canal.

### 105. Descubribilidad del perfil: CTA en el recuadro USUARIO + "Mi Perfil" en el menú
- **Pedido del owner:** que se note que el recuadro del usuario (al lado de los
  reembolsos) se puede tocar para ver el nivel y los reembolsos, y que el perfil
  también esté en el menú hamburguesa.
- Recuadro USUARIO: pill dorado pulsante **"NIVEL Y REEMBOLSOS ▾"** debajo del nombre
  (`.dash-user-cta`, animación de opacidad suave). Sigue visible con "Ocultar menú"
  (el recuadro vive en `.dash-top`).
- Menú ☰: opción **"👤 Mi Perfil (nivel y reembolsos)"** como primera fila — abre el
  mismo `VIP.refunds.showProfileModal()` que el recuadro.
- SW del cliente a **v63**.

### 104. PWA: menú hamburguesa, barra de chat 100% WhatsApp, fueguito a la cabecera, info y referidos al día
- **Pedido del owner** (con foto de referencia de la barra de WhatsApp): (a) menú
  hamburguesa arriba a la derecha con todo adentro, (b) referidos más explicativo,
  (c) botón de soporte con logo de soporte, (d) "Información de nuestro servicio"
  estaba vieja, (e) barra de escribir idéntica a WhatsApp (claro y oscuro), con la
  cámara igual a la de WhatsApp y el CBU como ícono del mismo estilo, y (f) el
  fueguito FUERA de la barra.
- **Menú hamburguesa (☰):** el header queda [Información de nuestro servicio | ☰].
  Todo lo demás vive en el desplegable: Mis Referidos, Soporte 24/7 (con **auricular
  SVG**, el logo universal de soporte — antes era un 💬 anónimo), Notificaciones,
  Instalar App, Canal Informativo, Configuración y Cerrar sesión.
  ⚠️ **Los IDs de los botones NO cambiaron** (referralBtn, notificationBtn,
  appInstallBtn, settingsBtn, logoutBtn, canalInformativoBtn): el cableado de
  app.js/ui.js/el inline de FCM los busca por id y los encuentra igual dentro del
  menú. El inline de FCM REESCRIBE el innerHTML del botón de notificaciones
  ('🔔 NOTIS', '🔕', etc.) — la fila del menú lo tolera (muestra ese texto).
  El menú se ancla al header (va DENTRO del <header>, position:relative) y se
  cierra tocando afuera o al elegir una opción.
- **Barra de chat = réplica de la foto:** fondo beige (#f0ebe3), input pill blanco
  con placeholder "Mensaje", íconos SVG de **trazo fino sin fondo** (como WhatsApp,
  se ven iguales en todos los OS): tarjeta = pedir CBU (antes pill violeta "💳 CBU"),
  cámara idéntica a la de WhatsApp = enviar foto (antes 📸 en círculo blanco), send
  circular verde (ya estaba). Modo oscuro: íconos #aebac1 sobre la barra #1f2c33.
  Se quitó la clase `action-btn` de esos botones (nueva clase `wa-icon-btn`).
- **Fueguito:** salió de la barra → esquina DERECHA de la cabecera "Soporte
  VIPCARGAS" (`.fire-topbar-btn`, mismo id fireBtn + badge fireStreak). Se eligió la
  cabecera porque queda siempre visible sin ensuciar la barra estilo WhatsApp.
- **Referidos:** el modal ahora explica el sistema en 3 pasos numerados (compartir →
  amigo juega → cobrás el **8% mensual de la pérdida neta de tus referidos, de por
  vida**) con ejemplo concreto ($100.000 de pérdida → $8.000). El 8% verificado en
  `referralCalculationService`/`utils/referralRate` — es config
  (`GIROX_REFERRAL_COMMISSION_PCT`): si el owner lo cambia, actualizar el copy.
- **Información del servicio (infoModal + adServiceModal) actualizada:** afuera los
  20/10/5% viejos (eran de JUGAYGANA) → reembolsos por rango hasta 10%, niveles VIP
  + rakeback semanal, fueguito, ruleta, referidos 8%, bono de instalación = **100%
  en la próxima carga** (ya no "$5.000"), bonos hasta 30% y soporte 24/7. Los DOS
  modales dicen lo mismo (uno compacto) — mantenerlos a la par.
- **Validado:** tags balanceados, `node --check` N/A (HTML/CSS), sintaxis del script
  inline verificada aparte. SW del cliente a **v62**. PROBAR tras deploy: abrir/cerrar
  el menú (y que cada opción siga funcionando, en especial NOTIS e Instalar App),
  mandar foto y pedir CBU desde los íconos nuevos, fueguito desde la cabecera, y el
  modo oscuro de la barra.

### 103. On/off de los niveles VIP desde el panel (solo admin general) — reemplaza la env
- **Pedido del owner:** que los niveles se apaguen desde el administrador (solo admin
  general), en vez de la env `VIP_LEVELS_DISABLED` (que se eliminó).
- **Backend:** flag **`vip_levels_disabled` en Config** + `GET/POST /api/admin/vip-levels`
  (adminMiddleware + re-chequeo `role==='admin'` explícito, mismo patrón que
  refund-percents). Se guarda con `Config.set(..., req.user.username)` para que quede
  registrado QUIÉN lo cambió. `vipLevelService.isDisabled(Config)` ahora lee de la base
  **sin cache a propósito**: con multi-instancia en EB, un cache haría que el apagado
  tarde en llegar a las otras instancias (misma razón por la que getConfig no cachea,
  ver #91). Ante error de DB → se asume ENCENDIDO (mejor un tick de más que congelar
  los niveles por un hipo de conexión). Lo chequean el tick, el sweep,
  `/api/vip/status` y el claim de rakeback.
- **Panel:** card "👑 Niveles VIP" en la sección Config (junto a % de reembolso y
  fueguito), oculta para roles que no son admin general (mismo patrón: si el GET da
  403, se esconde). Muestra el estado (🟢 ACTIVADOS / 🔴 APAGADOS) y un botón con
  `confirm()` que explica las consecuencias antes de cambiar.
- **Qué pasa al apagar:** el motor no acumula ni paga, y la PWA oculta la sección
  (status responde `enabled:false`). **No se pierde nada**: al reactivar, el sweep
  recalcula los meses con $set y el acumulado se pone al día solo.
- **Validado:** `node --check` OK (server.js, vipLevelService.js, admin.js).
  PROBAR tras deploy: la card aparece SOLO al admin general, apagar → el perfil de la
  PWA deja de mostrar la sección VIP, encender → vuelve.

### 102. NIVELES VIP por apostado acumulado (réplica del programa de Stake) + rakeback semanal
- **Pedido del owner:** replicar el sistema de niveles de Stake ("fuera del cashback",
  o sea ADEMÁS de los reembolsos que ya existen). Decisiones tomadas por el owner:
  umbrales de Stake **convertidos a pesos a $1.500/USD** (configurable), bono de
  subida de nivel **automático**, **rakeback semanal desde la v1** y los reembolsos
  pasan a mostrar **solo el %** (los nombres Bronce/Plata/Oro quedan exclusivos del
  nivel VIP).
- **Cómo funciona (espejo de Stake):** se progresa por el **APOSTADO acumulado de por
  vida** (no pérdidas ni depósitos — cada apuesta suma, gane o pierda; el nivel NUNCA
  baja). Escalera en `src/utils/vipLevels.js` (14 niveles): Bronce $15M ARS, Plata
  $75M, Oro $150M, Platino I–VI $375M→$15.000M, Diamante I–V $37.500M→$750.000M.
  Cada nivel destraba: **bono one-time** al alcanzarlo (~0,07% del umbral, el ratio
  de Stake: Bronce $10.000 … Platino VI $10M) y **rakeback semanal** creciente
  (0,10% Bronce → 0,65% Diamante V, sobre el apostado de casino de la semana pasada).
  Todo editable en la tabla del archivo; la tasa USD→ARS con `VIP_USD_ARS_RATE`.
- **⚠️ Advertencia dada al owner (decisión suya igual):** con ×1500 el primer nivel
  pide $15M ARS apostados y 1girox arrancó hace días con todos en ~cero → va a pasar
  tiempo hasta la primera medalla. Si el enganche resulta lento, se bajan los números
  de la tabla y listo.
- **El acumulado (diseño anti-doble-conteo):** la Partner API no tiene "apostado
  histórico" (stats por rango, máx 92 días) → buckets mensuales **`VipWagerMonth`**
  (único por userId+monthKey) que el motor escribe SIEMPRE con `$set` (nunca `$inc`):
  recalcular es idempotente y multi-instancia-safe sin locks. `User.lifetimeWagered`
  es cache de la suma y sólo se actualiza con `$max` (un recálculo parcial no pisa un
  total mayor). `User.vipLevel` nunca baja (guard `$lt` al avanzar).
- **Motor (`src/services/vipLevelService.js` + cron en server.js):**
  - **tick cada 30 min**: refresca el mes corriente de los activos recientes
    (`VIP_ACTIVE_DAYS`=3) con el batch de stats (100 usuarios por request).
  - **sweep diario a las 05 ART**: TODOS los usuarios + cierra meses pasados
    faltantes desde `VIP_WAGER_EPOCH` (2026-07) → **el backfill es automático, no
    hay script aparte**. Instancia única por día vía claim atómico en Config
    (`vip_sweep_day`, el índice único de key es la barrera).
  - **Bono de nivel:** reference `vip-lvl-{userId}-{idx}` → idempotente PARA SIEMPRE.
    Orden: primero acreditar, después avanzar vipLevel — si el crédito falla se
    reintenta en el próximo sync con LA MISMA reference; `duplicate:true` = otra
    instancia ya pagó → no se re-notifica. Aviso al cliente por chat+push, editable
    en COMANDOS (**`/sys_vip_levelup`** nuevo, sembrado en initializeData).
  - Kill switch sin deploy: `VIP_LEVELS_DISABLED=1`. De paso el batch persiste
    `giroxUserId` gratis (mismo hábito que los reembolsos).
- **Rakeback semanal:** `GET /api/vip/status` + `POST /api/vip/rakeback/claim`.
  Mismo candado que los reembolsos (#96): reserva atómica con RefundClaim type
  **`rakeback`** (enum ampliado; periodKey `rake:{lunes}`) ANTES de acreditar,
  reference `vip-rake-{lunes}-{userId}`, si el crédito falla se borra la reserva.
  Semana = lunes-domingo pasado en hora ART (mismo `periodRanges` del reembolso
  semanal). Transaction types nuevos: `rakeback` y `vip_levelup` (NO son 'deposit'
  a propósito — la analítica de cargas reales no se contamina).
- **PWA (refunds.js + index.html, SW → v61):** el modal de perfil ahora muestra el
  nivel con barra de progreso, cuánto falta para el próximo (y su bono), el botón de
  reclamo del rakeback y la escalera completa (viene del backend, no se duplica).
  El recuadro USUARIO muestra la medalla del nivel. Las medallitas de los reembolsos
  pasaron de 🥉/🥈/🥇 a un pill con el % — pedido explícito para que las dos escalas
  no se confundan.
- **Panel:** medalla + nombre del nivel en la cabecera del chat y medalla en la tabla
  de Usuarios (`vipLevel lifetimeWagered` sumados a USERS_LIST_FIELDS; el backend
  manda `vipLevelInfo` resuelto para no duplicar la escalera en el front).
- **Docs:** ARCHITECTURE actualizado — además de lo nuevo, se corrigieron secciones
  que habían quedado STALE de la v1.9 (#101): §4.6 todavía describía el scraping del
  panel eliminado, §4.8 listaba las `GIROX_ADMIN_*` muertas y §5 decía que sin
  `giroxUserId` no había reembolso.
- **Validado:** `node --check` OK en los 10 archivos tocados. Cortes de la escalera
  verificados en frío ($14.999.999→sin nivel, $15.000.000→Bronce, tope Diamante V,
  override de tasa por env). **PROBAR tras deploy:** `GET /api/vip/status` con un
  usuario real, esperar un tick (30 min) y ver `lifetimeWagered` moverse, el sweep a
  las 05 ART en logs (`[vip] sweep`), y reclamar un rakeback el lunes.

## Sesión 2026-08-01 (sin entrada en su momento — reconstruida del git log)

- Commits `418cd88`/`ea8b942`/`bc5ee1f`/`fda8c0f`: look de WhatsApp en el chat del
  cliente (cabecera "Soporte en línea", botón enviar, modo oscuro, fondo con patrón
  de garabatos claro/oscuro + fix del fondo que se colaba entre el chat y la barra).
  SW del cliente quedó en **v60**. Commit `4fd0c49` ("test auth", 2026-08-03) es un
  commit VACÍO — prueba de autenticación de git, sin cambios.

## Sesión 2026-07-31

### 101. Partner API v1.9: se cae el scraping del panel — netwin, batch e ID por API
- **Contexto:** 1girox publicó las versiones **1.8 y 1.9** y dieron TODO lo que se les
  había pedido. Se eliminan de un saque los tres puntos frágiles que quedaban.
- **Lo que resolvieron:**
  | Novedad | Qué reemplaza |
  |---|---|
  | `GET /players/{username}/stats` | El netwin que sacábamos del PANEL con scraping |
  | `POST /players/stats/batch` (100 por request) | El batching artesanal de referidos |
  | `GET /players/{username}` ahora trae `id` | La búsqueda del ID en `/users/fetch` (body adivinado) |
  | `GET /config` | Adivinar qué feats/multiplicadores están habilitados |
  | `POST /players/{username}/bonus/claim` | Bonos que quedaban bloqueados sin reclamar |
- **🔥 `giroxReportsService.js` ELIMINADO.** Era el punto más frágil de toda la
  integración: pegaba contra `admin.1girox.com` con un Bearer de sesión auto-renovable,
  parseaba un payload base64+deflate, y resolvía el ID con un filtro que nunca pudimos
  confirmar. Todo eso desapareció. Con él se van `GIROX_ADMIN_USER`, `GIROX_ADMIN_PASS`,
  `GIROX_ADMIN_TOKEN`, `GIROX_ADMIN_BASE_URL` y `GIROX_AGENT_USER_ID`.
- **Reembolsos:** los 3 claims y el status pasan a `girox.getPlayerStats(username, ...)`.
  Se ELIMINÓ el gate "Tu cuenta no está vinculada a la plataforma" que abortaba si no
  había ID numérico: ya no aplica (el netwin va por username) y sólo servía para negarle
  el reembolso a alguien que sí podía cobrarlo. El ID igual se persiste **gratis**, con
  el que devuelve el propio `stats`.
- **Referidos:** `referralCalculationService` usa el batch. Para 59 referidos pasó de
  **59+ requests a 1**. Se eliminó `REVENUE_CONCURRENCY`.
  ⚠️ Efecto colateral a tener en cuenta: los referidos que antes quedaban en $0 por no
  tener `giroxUserId` ahora SÍ generan comisión. Si se recalcula un período viejo ya
  pagado, van a aparecer deltas a pagar.
- **FIX de huso horario en `getPeriodRange`** (`src/utils/periodKey.js`): armaba las
  fechas con `new Date(year, month-1, 1)`, o sea en la hora LOCAL DEL PROCESO. En
  producción el server corre en UTC → "1 de julio 00:00" era en realidad "30 de junio
  21:00" hora argentina: el período de comisiones arrancaba y terminaba 3 horas antes, y
  esas 3 horas se contaban en DOS meses. Ahora se anclan a -03:00 explícito. Verificado
  con el server en UTC, incluido febrero bisiesto.
- **`GET /api/admin/girox/health`** ya no reporta el panel; en su lugar muestra la
  configuración real de la plataforma (rollover, bonos, multiplicadores, límites).
- **Validado:** `node --check` OK en los 18 archivos. Grep: 0 consumidores del servicio
  eliminado.


### 100. El bono por instalar la app pasa a ser 100% en la próxima carga (lo aplica el agente)
- **Pedido del owner:** reemplazar los $5.000 que se acreditaban gratis por un **100% en
  la próxima carga**; que al reclamarlo le aparezca al agente que el cliente lo tiene
  pendiente, y que una vez marcado como usado no se pueda volver a reclamar. Una sola vez
  por usuario.
- **Cambio de fondo:** el reclamo **YA NO ACREDITA PLATA**. Antes `POST /api/install-bonus/claim`
  llamaba a la plataforma y depositaba $5.000. Ahora sólo deja el bono en estado `pending`;
  la plata se mueve recién cuando el cliente carga y el agente le duplica el monto a mano.
  Motivo del owner: el bono en efectivo se lo llevaban cuentas que no cargaban nunca.
- **Modelo (`User`):** `firstChargeBonusStatus` (`none`|`pending`|`used`, indexado),
  `firstChargeBonusUsedAt`, `firstChargeBonusUsedBy`. `installBonusClaimed` se conserva
  como el candado de "una vez por cuenta" (ya tenía las defensas anti-multicuenta:
  standalone + token FCM + teléfono verificado + dispositivo).
- **Aviso al agente:** al reclamar se emite una nota admin-only en el chat del cliente
  ("BONO 100% PENDIENTE"). Sin esto el agente sólo se enteraría si el cliente se acuerda
  de decírselo, y el bono quedaría colgado o se aplicaría dos veces.
- **`POST /api/admin/users/:userId/first-charge-bonus/use`** (adminMiddleware): marca
  `pending → used` de forma ATÓMICA (findOneAndUpdate con el estado en el filtro), así dos
  agentes tocando el botón a la vez no se pisan. Registra quién y cuándo, y deja otra nota
  admin-only para que cualquier agente posterior vea que ya se aplicó.
- **Panel:** banner verde en el chat cuando está pendiente, con botón "Marcar como usado"
  (con confirmación, porque es plata y no se deshace). Cuando ya se usó, banner gris con
  quién lo aplicó. Se limpia al cambiar de chat — si no, el agente vería el bono del
  cliente ANTERIOR y podría dárselo a quien no le corresponde.
- **PWA:** el cartel pasó de "Bono de $5.000" a "100% de bono en tu próxima carga";
  el botón, a "Reclamar mi 100%".
- **FIX del menú colapsable (#99):** el selector escondía los reembolsos. `.dash-top` NO
  es hijo directo de `#homePanel` — está dentro de `.home-dash`, así que
  `#homePanel.collapsed > *:not(.dash-top)` ocultaba `.home-dash` entera y se llevaba los
  reembolsos puestos. Ahora son dos reglas. El botón RETIRAR MI PREMIO ya estaba fuera del
  panel, así que sigue visible.
- **Validado:** `node --check` OK en los 6 archivos tocados. SW del cliente a **v56**.


### 99. Rangos de reembolso (Bronce/Plata/Oro) + perfil del jugador + menú colapsable
- **Pedido del owner:** sistema de niveles para los reembolsos, que al tocar el perfil se
  vea el detalle y cuánto falta para subir, y que "Ocultar menú" deje sólo los reembolsos.
- **RANGOS — `src/utils/refundTiers.js` (nuevo):**
  | Pérdida del período | Rango | Reembolso |
  |---|---|---|
  | hasta $30.000 | 🥉 Bronce | 3% |
  | $30.001 a $100.000 | 🥈 Plata | 6% |
  | más de $100.000 | 🥇 Oro | 10% |
- **⚠️ El rango se calcula sobre la pérdida DEL PERÍODO QUE SE RECLAMA**, no sobre un
  acumulado histórico (decisión del owner, se le ofrecieron las 3 opciones). Consecuencia:
  un mismo jugador puede ser Oro en el mensual y Bronce en el diario al mismo tiempo — son
  períodos distintos. La UI lo aclara para que nadie crea que "bajó de categoría".
- **Reemplaza a los porcentajes fijos** (eran 20/10/5 configurables desde el panel). El
  endpoint `/api/admin/refund-percents` se conserva para no romper el front pero ahora
  devuelve `enUso:false` + un aviso, así el admin no cree que cambiando eso cambia algo.
- **Aplicado en los 4 lugares**: `/api/refunds/status` (los 3 potenciales) y los 3
  `POST /api/refunds/claim/*` (que son los que pagan de verdad).
- **Front:** medallita del rango sobre cada botón de reembolso, y el recuadro USUARIO
  ahora es clickeable → modal de perfil con usuario, saldo, el rango de cada reembolso,
  cuánto falta para subir al siguiente, y la escala completa. La escala la manda el
  backend (`tiers`) para no duplicar los umbrales en el front.
- **"Ocultar menú"** ahora deja sólo la fila de reembolsos + perfil (`.dash-top`): oculta
  casino/saldo, comunidad, bono de instalación y —a pedido— el cartel de verificar
  teléfono, que vive FUERA del panel y lo esconde el JS recordando si estaba visible
  (si no, reaparecería en usuarios que ya verificaron).
- **Validado:** `node --check` OK. Cortes verificados: $30.000→Bronce, $30.001→Plata,
  $100.000→Plata, $100.001→Oro. SW del cliente a **v55**.


### 98. FIX post-migración: el alta del panel no creaba al jugador + red de seguridad en la carga
- **Síntoma reportado por el owner:** "creé un usuario en VIPCARGAS y no se creó en 1girox,
  y el botón CASINO no abre la sesión directo".
- **Causa raíz — hay DOS endpoints de alta y el panel usa el que nunca sincronizó:**
  `POST /api/users` (L5245) sí creaba el jugador en la plataforma, pero el panel llama a
  `POST /api/admin/users` (L13672), que **sólo creaba el usuario local**. Esto NO lo rompió
  la migración: venía de antes. No se notaba porque **JUGAYGANA creaba la cuenta sola
  dentro de `depositToUser`** (3 intentos de CREATEUSER + re-lookups), así que el jugador
  aparecía en la plataforma recién en la primera carga. **1girox no hace eso**: devuelve
  `player_not_found` y la carga falla → la cadena se cortó al migrar.
- **Fix en 3 capas:**
  1. `POST /api/admin/users` ahora **crea al jugador en la plataforma con await** y
     devuelve `platformWarning` si falla (antes, con el fire-and-forget de `/api/users`,
     un fallo no dejaba ni rastro: el agente veía "creado exitosamente", el estado quedaba
     en `pending` para siempre y el cliente terminaba sin cuenta sin que nadie se enterara).
     Ante error se persiste `giroxSyncStatus:'error'` + `giroxSyncError`.
  2. **Red de seguridad en `girox.depositToUser`:** si la plataforma responde
     `player_not_found`, se crea el jugador al vuelo y se reintenta UNA vez **con la misma
     reference** (sigue siendo idempotente). Replica lo que hacía JUGAYGANA y cubre a
     cualquier usuario que haya quedado sin cuenta (alta vieja, migración incompleta, caída
     momentánea de la API). Sin esto, un cliente que transfirió no se podía cargar.
  3. **Validación de username en los 3 puntos de alta** (`/api/users`, `/api/admin/users`,
     `check-username`): las reglas de VIPCARGAS son más permisivas (3-30 con punto y guion)
     que las de 1girox (3-18, sólo letras/números/_). Antes se podía crear `juan.perez`
     localmente y ese usuario **nunca** iba a poder existir en el casino.
- **Sync de contraseñas en el login: RE-ACTIVADO** (`GIROX_SYNC_PASSWORD_ON_LOGIN=0` lo
  apaga). Se había dejado apagado por el rate limit, pero ahora es necesario: los jugadores
  auto-creados (por la migración o por la red de seguridad de la carga) tienen contraseña
  random y sin este sync no podrían entrar nunca a 1girox.com por fuera del SSO. Corre una
  sola vez por usuario.
- **Nuevo `GET /api/admin/girox/health`** — diagnóstico en un solo lugar: qué env vars están
  presentes (nunca los valores), si la Partner API responde, si el panel de reportes
  autentica, y el estado de la base (cuántos usuarios sincronizados / pendientes / con error
  / con username inválido / sin ID de plataforma). Es lo primero a mirar ante cualquier
  "no funciona".
- **Auditados los 8 puntos de `User.create` del repo:** los 6 restantes están bien (registro
  sincroniza antes de crear; el auto-import del login viene DE la plataforma; los otros crean
  cuentas internas admin/publisher_admin, que no son jugadores).
- **⚠️ EL BLOQUEANTE SIGUE SIENDO `GIROX_API_URL`.** Mientras esa variable no esté cargada,
  `girox.isEnabled()` es false y NADA funciona: ni altas, ni cargas, ni retiros, ni el botón
  CASINO. Los síntomas reportados son exactamente eso. El endpoint de health lo dice explícito.

### 97. MIGRACIÓN COMPLETA de la plataforma externa: JUGAYGANA → 1girox
- **Pedido del owner:** reemplazar la plataforma de juego por **1girox** (nueva, hecha a
  medida para él), incluido el pedido explícito de que el botón **CASINO** entre a la
  plataforma **ya logueado** (antes el usuario copiaba y pegaba usuario y contraseña).
  Se trabaja contra un servidor aparte, así que se hizo un **reemplazo total** (sin flag
  de convivencia): cuando esté verificado, se activa para todos.
- **La API nueva es mucho mejor**: REST/JSON con `X-Api-Key` fija (adiós sesión
  renovable, mutex de login y manejo de HTML de Cloudflare), montos en **PESOS** (adiós
  ×100 de centavos) e **idempotencia por `reference`**. Un solo cliente reemplaza a los
  4 de JUGAYGANA.
- **Módulos nuevos:**
  - `src/services/giroxService.js` — Partner API v1.7 completa: altas, saldo, cargas,
    retiros, bonos, cambio de clave y **login único (SSO)**. Rate limit local (55/min,
    con margen sobre el tope de 60), reintentos 2s/5s/15s reusando SIEMPRE la misma
    reference, y traducción de los códigos de error de 1girox a mensajes en castellano.
  - `src/services/giroxReportsService.js` — netwin/GGR por jugador. ⚠️ **NO es la
    Partner API**: la Partner API NO expone reportes. Pega contra el panel
    `admin.1girox.com/api/config/reports/global` (capturado con F12 por el owner), con
    Bearer de sesión **auto-renovable** — el login devuelve un payload base64 +
    raw-deflate del que salen el token y el `user.id` del agente.
  - `src/services/giroxUserLinkService.js` — resuelve y cachea `User.giroxUserId`.
  - `src/services/giroxPublisherKeys.js` — alta con la API key del publicista.
  - `src/utils/periodRanges.js` — los rangos de fecha (puros) que vivían en jugaygana.js.
  - `scripts/migrate-users-to-girox.js` — migración masiva de usuarios.
- **IDEMPOTENCIA — lo más delicado de toda la migración.** Las firmas cambiaron de forma
  peligrosa: el 4º arg de `depositToUser` pasó de ser el `jugayganaUserId` a ser la
  **llave de idempotencia**, y el 3º de `creditUserBalance` lo mismo. Migrar a ciegas
  habría metido el ID del usuario como reference → **la segunda carga a ese usuario
  devolvería `duplicate:true` y no acreditaría nada** (el cliente transfiere y no recibe
  las fichas). Por eso cada flujo deriva su reference de una llave que ya es única Y
  estable entre reintentos:
  | Flujo | Reference | Por qué |
  |---|---|---|
  | Reembolsos | `vip-rf-{periodKey}-{userId}` | **NO** del id del RefundClaim: si el crédito falla el handler BORRA el claim y el reintento generaría un id nuevo → un fallo FALSO (timeout con la plata ya acreditada) pagaría dos veces. El período es estable para siempre. |
  | Auto-carga hgcash | `vip-hg-{coelsa/movementId}` | Identifica la transferencia bancaria; misma garantía que el candado local, ahora también del lado de la plataforma. |
  | Ruleta | `vip-roulette-{spinId}` | La MISMA que usa el reintento manual del panel → un premio ya acreditado no se paga de nuevo. |
  | Fueguito | `vip-fire-{userId}-d{día}-{fecha}` | Usuario+día solo no alcanza: el mismo hito se puede volver a alcanzar en una racha futura y sería un premio legítimo distinto. |
  | Bono instalación | `vip-install-{userId}` | Es uno por usuario para siempre. |
  | Retiros/devoluciones de payout | `vip-payout-{id}` / `vip-payoutref-{id}` | El payout es único por solicitud. |
  | Cargas/retiros/bonos manuales | `vip-dep-` / `vip-wd-` / `vip-bonus-{uuid}` | El uuid se genera ANTES de llamar y se guarda como `Transaction.id` → la fila local y la operación remota quedan atadas. |
  | Comisiones de referidos | `vip-refcom-{payoutId}` | Con reuso del payout `pending`/`failed` del mismo período para que el reintento mantenga la reference. |
- **Botón CASINO (SSO)** — lo que pidió el owner: `POST /api/platform/session` pide a
  1girox un link de acceso directo (código de UN SOLO USO que vence a los 60s) y el
  front redirige. Se reutilizó el endpoint huérfano `POST /api/auth/platform-login`, que
  existía sin que el front lo llamara nunca (un SSO que había quedado a medias).
  - ⚠️ **Pop-up blocker:** la pestaña se abre ANTES del fetch (dentro del gesto del
    usuario) y recién después se le cambia la URL. Si se abriera después, mobile la mata.
  - **Auto-reparación:** si el jugador no existe en 1girox, se crea al vuelo y se
    reintenta → nadie queda afuera aunque la migración masiva no lo haya alcanzado.
  - Cupo **por usuario, no por IP**: con el CGNAT de las telefónicas argentinas, limitar
    por IP dejaría barrios enteros compartiendo cupo.
  - El modal viejo (usuario + contraseña para copiar) queda sólo como **respaldo** si el
    SSO falla. Se eliminó el `jugayganaToken` del login: el front lo guardaba y no lo
    usaba en ningún lado.
- **Contraseñas:** las locales están en bcrypt y son **irrecuperables**, así que los
  usuarios migrados se crean en 1girox con clave random. No deja a nadie afuera (se entra
  por SSO) y la clave real se sincroniza **en el próximo login**, que es el único momento
  en que la tenemos en texto plano (`giroxPasswordSynced` evita repetirlo).
- **Decisiones del owner:** el reembolso se calcula **sólo sobre el netwin de CASINO**
  (sports queda afuera; `GIROX_NETWIN_SCOPE=total` lo incluiría) y la **comisión de
  referidos es 8%** — 1girox devuelve todos los `commission` en 0, así que la tasa dejó
  de venir del proveedor y ahora es nuestra (`GIROX_REFERRAL_COMMISSION_PCT`).
- **Publicistas:** el pool de sesiones por campaña se reemplazó por **una API key por
  publicista** (`Campaign.giroxApiKey`, select:false, + espejo booleano `hasGiroxKey`
  para el listado del panel). En 1girox la key define bajo qué cuenta caen los jugadores
  y de qué saldo salen las cargas.
- **Rollover:** el owner tiene el feat ACTIVO (verificado en su panel), así que los
  retiros ahora validan contra `wagering.available` y no contra `balance` — si no, la
  plataforma los rechazaría con `rollover_locked` y quedarían colgados.
- **Bonos "a reclamar" (v1.7, del mismo día):** un bono dado por `POST /players/{u}/bonus`
  ya NO se libera solo, queda esperando que el jugador lo reclame en el casino. Por eso
  reembolsos, ruleta, fueguito y bono de instalación se acreditan con **depósito libre**.
  Si se usara `/bonus`, el cliente vería "reembolso acreditado" y no la plata.
- **FIX de un bug latente:** `server.js` (ruleta) leía `credit.transactionId ||
  credit.transferId`, campos que el cliente nunca devolvió en la raíz → el `creditTxId`
  de **todos** los giros se guardó siempre en `null`. Ahora lee `credit.data.transfer_id`.
- **Front:** una sola URL hardcodeada en la PWA (`ui.js`), más los copys del backend
  (bienvenida, avisos de depósito/bono) y las plantillas `/sys_*`. ⚠️ **Las plantillas
  guardadas en la BASE todavía tienen la URL vieja** — hay que migrarlas por script o
  editarlas desde COMANDOS. Service workers: cliente **v51**, panel **v25**.
- **Validado:** `node --check` OK en los 15 archivos tocados. Grep: **0 consumidores**
  de los módulos viejos (sólo se referencian entre ellos). Los archivos de JUGAYGANA
  quedan en el repo para poder revertir; se borran cuando 1girox esté verificado.
- **PENDIENTE / BLOQUEANTE:** falta la **`GIROX_API_URL`** (Base URL de la Partner API).
  Se probaron 20 hosts y 8 rutas: `api-lbvip.com/api/v1` ES la Partner API (formato de
  error idéntico al del manual) pero **rechaza la key del owner con 401** → es la
  instalación de otra marca. Ningún `api-*.1girox.*` resuelve en DNS. Está pedido a
  1girox. Sin ese dato no se puede probar nada contra el servidor real.

## Sesión 2026-07-09

### 96. SEGURIDAD — 2 races de doble-cobro cerrados con reserva atómica ANTES de acreditar (fueguito + reembolsos)
- **Contexto:** auditoría de seguridad completa del repo (4 frentes: auth/roles, plata, inyección,
  secrets). De los hallazgos, el owner pidió corregir AHORA los 2 races de plata explotables; el
  resto queda anotado para tandas siguientes. **Los detalles del resto NO se documentan acá a
  propósito** (el repo es público en GitHub — no se publica el mapa de ataque de algo sin arreglar).
- **Fueguito `POST /api/fire/claim-reward` (server.js) — race de doble/N-cobro por el cliente:** el
  handler acreditaba el premio (`makeBonus`, con un `await` largo) y RECIÉN DESPUÉS ponía
  `pendingCashReward` en 0. N requests concurrentes del mismo cliente leían todos el flag >0 y
  cobraban el premio (hasta $200.000) N veces (TOCTOU). **Fix:** reserva atómica —
  `FireStreak.findOneAndUpdate({userId, pendingCashReward:{$gt:0}}, {$set:{...en 0}}, {new:false})`
  ANTES de acreditar. Solo un request "gana" el doc con el monto; los demás reciben null → abortan.
  Si `makeBonus` falla, se RESTAURA el premio (guard `pendingCashReward:0` para no pisar uno nuevo)
  y el cliente puede reintentar. `totalClaimed` pasó a `$inc` atómico. Mismo patrón que ya usaban
  la ruleta y el bono de instalación (que estaban bien).
- **Reembolsos `POST /api/refunds/claim/{daily|weekly|monthly}` (server.js) — doble pago si el lock
  Redis cae en multi-instancia:** el orden era acreditar (`creditUserBalance`) y DESPUÉS crear el
  `RefundClaim` con el `periodKey` único → el índice único solo evitaba la fila duplicada, no el
  doble pago (dos instancias con el lock Redis degradado acreditaban ambas y la segunda solo fallaba
  al escribir la fila, con la plata ya duplicada). **Fix:** invertido el orden en los 3 — se CREA el
  `RefundClaim` PRIMERO (el índice único `userId+type+periodKey` es ahora el candado atómico real);
  si choca (E11000) → se aborta SIN acreditar; recién si la reserva ganó se acredita; si el crédito
  falla se borra la reserva (`deleteOne`) para permitir reintentar; el `transactionId` se persiste
  con un update posterior. El `acquireRefundLock` (Redis+fallback memoria) queda como defensa en
  profundidad (evita el trabajo duplicado del cálculo), pero ya NO es la única barrera de plata.
- **Validado:** `node --check` OK (server.js). Sin migraciones (el índice único ya existía —
  `RefundClaim.js:88`). Back necesita redeploy. PROBAR tras deploy: reclamar un reembolso normal
  (debe seguir funcionando) y una recompensa de fueguito; el doble-reclamo concurrente ahora paga
  una sola vez.

### 95. Lectura integral del repo + docs vivos (ARCHITECTURE/CLAUDE/WORKLOG) + limpieza de código muerto
- **Pedido del owner:** leer TODO el repo de punta a punta para tener contexto completo, y que
  `docs/ARCHITECTURE.md` y `CLAUDE.md` se mantengan actualizados junto con `WORKLOG.md` a medida
  que se trabaja — así una sesión nueva en Tails arranca sabiendo todo sin re-analizar el repo.
- **Lectura integral hecha (2026-07-09):** server.js completo (15.7k líneas), los 4 clientes
  JUGAYGANA, config/database.js, los 28 modelos, models/refunds.js legacy, y (vía agentes
  lectores) la PWA completa, el panel admin completo y todo src/ (servicios/rutas/middlewares/
  utils/scripts). Todo lo aprendido quedó volcado en `docs/ARCHITECTURE.md`.
- **`docs/ARCHITECTURE.md` REESCRITO** (versión 2026-07-09): líneas corregidas (authMiddleware
  ~L2477, login ~L3341, Socket.IO ~L7325 — el doc viejo apuntaba a posiciones de hace meses),
  y secciones nuevas: tabla de los 4 clientes JUGAYGANA (con el gotcha de que
  jugaygana-movements.js NO multiplica ×100), flujo completo de auto-carga hgcash y de pagos
  deductAtPay, mapa del front (PWA VIP.* + panel), tabla de motores/crons con su estado
  (encuesta/inactividad/estrategia apagados) e idempotencia por índices únicos, y ~20 trampas.
- **`CLAUDE.md` actualizado:** la REGLA PERMANENTE ahora cubre los 3 docs vivos (WORKLOG +
  ARCHITECTURE + CLAUDE), datos corregidos (server.js ~15.7k líneas, líneas reales) y gotchas
  de primer nivel nuevos (4 clientes JUGAYGANA, bonos apagados por flags, multi-instancia,
  front frágil por onclick/USERS_LIST_FIELDS).
- **LIMPIEZA de código muerto (verificado por grep antes de borrar cada cosa):**
  - **Sección "Base de Datos" del panel ELIMINADA por completo**: era inalcanzable — no existía
    nav-item `data-section="database"` ni `<section id="databaseSection">` en el HTML (quedó
    huérfana desde #79). Borrado: branch en switchSection, `loadDatabaseUsers`,
    `renderDatabaseUsers`, `verifyDatabaseAccessFromModal`, `showDatabasePasswordModal`,
    `dbAccessGranted/dbStoredPassword` (admin.js), el modal `databasePasswordModal`
    (index.html) y en el BACKEND los endpoints `POST /api/admin/database/verify` y
    `POST /api/admin/database/users` (dumpeaba TODA la base sin paginar) + dbPasswordMiddleware
    + el chequeo fatal de `DB_PASSWORD` (la env queda sin uso; se puede sacar de SSM cuando se
    quiera). ⚠️ La nota de #93 que decía que la sección Base de Datos "usaba" ese endpoint era
    incorrecta: la sección ya era inalcanzable. `getRoleLabel` y `escapeCsvField` se CONSERVAN
    (los usan la tabla de usuarios y el export CSV vivo). Rollback: `git revert`.
  - **`_suspiciousOpenUser` (admin.js)**: eliminada la rama que llamaba a `openChatByUsername`,
    función que nunca existió (siempre caía al fallback). Comportamiento idéntico.
  - **FIX ruleta (roulette.js)**: tras ganar llamaba a `VIP.auth.refreshBalance`, que tampoco
    existió nunca → el saldo del header NO se refrescaba al ganar. Ahora llama a
    `VIP.ui.syncBalance()` (el mismo patrón que usan installbonus y withdraw).
  - **`window.setPasswordChangePending` fantasma**: eliminados los 2 llamados guardados
    (ui.js y auth.js) — la línea anterior ya seteaba `VIP.state.passwordChangePending` directo.
  - **NO borrado a propósito**: `_communityRecommendCard` (roulette.js) — es una feature pedida
    por el owner que nunca se conectó (lee `VIP.state.communityLink*` que nadie setea); quedó
    documentada en ARCHITECTURE §9 como mejora pendiente (reconectarla desde `loadCommunity()`),
    igual que `checkUsernameAvailability` en la PWA.
- **Validado:** `node --check` OK (server.js, admin.js, roulette.js, ui.js, auth.js). Grep: 0
  referencias vivas a lo eliminado (solo comentarios-lápida). Back necesita redeploy (endpoints
  eliminados); panel y PWA se actualizan al recargar (SW stale-while-revalidate para /js/).
  PROBAR tras deploy: panel Cuentas sospechosas → botón "Ver chat" (debe llevar a Usuarios con
  toast), y en la PWA ganar la ruleta debería refrescar el saldo del header.

## Sesión 2026-07-08

### 94. Fan-out del webhook hgcash → autoreembolsos.com (proyecto hermano, misma cuenta hgcash)
- **Pedido del owner:** hgcash permite UNA sola URL de webhook por cuenta; vipcargas la recibe.
  Reenviar cada webhook VÁLIDO a autoreembolsos.com (comparte la cuenta hgcash; cada proyecto
  matchea sus propios comprobantes → no hay doble carga). SIN tocar el procesamiento actual ni
  la URL configurada en hgcash.
- **Implementación (`_fanoutHgcashWebhook` en server.js, junto al webhook):**
  - Se dispara DESPUÉS de validar la firma (solo webhooks auténticos) y ANTES de los filtros
    locales → el destino recibe TODO (movimientos entrantes Y estados de pago TRANSACTION_REQUEST,
    que también necesita para sus propios cash-outs).
  - Reenvía el **body CRUDO** (`req.rawBody`, bytes exactos) + la firma original
    `X-HG-Webhook-Signature` → autoreembolsos valida el mismo HMAC con el secret compartido
    (⚠️ debe tener el MISMO `HGCASH_WEBHOOK_SECRET` configurado). Header `X-Forwarded-By: vipcargas`.
  - **Fire-and-forget** (sin await): jamás demora la respuesta 200 a hgcash ni afecta el
    procesamiento local. Timeout 8s + 1 reintento a los 15s; después desiste con log
    `[hgcash-fanout]`. `maxRedirects:0` a propósito (un redirect www↔apex rompería el POST y
    debe quedar visible en logs, no silenciado).
  - **URL configurable** por env/SSM `HGCASH_FANOUT_URL` (lectura lazy por el bootstrap SSM);
    default `https://www.autoreembolsos.com/api/hgcash/webhook` (confirmado por el owner).
    **Kill switch sin deploy:** setear `HGCASH_FANOUT_URL=off`.
- **OJO (lado autoreembolsos, no nuestro):** si autoreembolsos.com está detrás de Cloudflare,
  puede bloquear el POST server-to-server — mismo problema que tuvo vipcargas con su propio
  webhook (#66): necesitaría regla WAF "Skip" para su ruta /api/hgcash/webhook. Si en los logs
  aparece `[hgcash-fanout] ... 403` es eso.
- **Validado:** `node --check` OK (server.js). Back necesita redeploy. PROBAR: tras una carga real,
  buscar `[hgcash-fanout]` en los logs (ausencia de warns = entregas OK) y verificar que el
  movimiento apareció en autoreembolsos.

### 93. PERFORMANCE — Listados de usuarios: proyección campo por campo + 3 endpoints muertos eliminados
- **Hallazgo clave (mejor de lo esperado):** la sección Usuarios del panel YA estaba paginada
  (`GET /api/admin/users?page=…`, 20 por página, búsqueda server-side) — no hacía falta el
  refactor grande de paginación. Lo que quedaba: docs completos viajando al pedo y 3 endpoints
  muertos que dumpeaban la base entera.
- **Proyección verificada CAMPO POR CAMPO contra el panel:**
  - `GET /api/admin/users` (paginado, el que usa la sección Usuarios): `select('-password')`
    arrastraba fcmTokens/tagHistory/withdrawalAccount/acquisitionUtm/adminNotes de cada fila →
    ahora `USERS_LIST_FIELDS` (17 campos, enumerados leyendo `renderUsers` + `notifUsageCell` +
    los onclick de la tabla en admin.js). El detalle completo lo sigue trayendo
    `GET /api/users/:userId` (viewUser/loadUserInfo) — intacto. ⚠️ Columna nueva en la tabla del
    panel ⇒ sumar el campo al select.
  - `POST /api/admin/database/users` (sección Base de Datos): trae TODA la base (sin paginar) pero
    ahora solo las 8 columnas que `renderDatabaseUsers` muestra (username email phone role balance
    isActive lastLogin createdAt) — el payload baja ~20-50×.
- **ELIMINADOS 3 endpoints muertos** (0 callers, verificado en admin.js + ambos index.html con JS
  inline + public/js + scripts): `GET /api/users` (dump completo de la base con doc entero),
  `GET /api/admin/database` (ídem) y `POST /api/admin/database/export/csv` (botón borrado en #79).
  El export vivo (`GET /api/admin/users/export/csv`, ya proyectado) y los POST de database
  (verify/users) quedan. Rollback: `git revert`.
- **Validado:** `node --check` OK (server.js). Solo queda 1 `User.find()` sin filtro en el repo:
  el export CSV vivo (proyectado a 5 campos, es su función). PROBAR tras deploy: sección Usuarios
  (tabla completa con etiquetas, plan de notis, botones SMS/bloquear/clave), modal "Ver detalle",
  sección Base de Datos, export CSV de usuarios.

### 92. PERFORMANCE — Login/registro case-insensitive por índice (usernameLower) con red de seguridad
- **Problema:** TODAS las búsquedas de usuario case-insensitive usaban regex `^...$/i`, que NO puede
  usar el índice de `username` → COLLSCAN de la colección entera en cada login, cada chequeo de
  "usuario disponible" y cada verificación de unicidad al crear cuentas (10 lugares). Crece linealmente
  con la base; pega peor justo en ráfagas de registro por pauta.
- **Diseño (a prueba de dejar gente afuera):**
  - Nuevo campo **`usernameLower`** en User (copia en minúsculas, indexada). Lo mantiene un hook
    `pre('save')` (cubre TODAS las altas; verificado por grep que no hay renames de username por
    updateOne/findOneAndUpdate).
  - **Backfill en CADA arranque** (no one-shot): `updateMany({usernameLower:null},
    [{$set:{usernameLower:{$toLower:'$username'}}}])` — idempotente, barato cuando no hay nada que
    rellenar, y repara usuarios creados por instancias con código viejo durante un rolling deploy.
    Solo si terminó OK se habilita el modo rápido puro (`_usernameLowerReady`).
  - Helper único **`findUserByUsernameCI(username, {select,lean,critical})`**: busca por
    `usernameLower` (indexado); si no encuentra Y (`!_usernameLowerReady` O `critical`), cae al
    regex histórico (COLLSCAN) y si lo encuentra AUTO-REPARA el campo (fire-and-forget).
  - **El LOGIN usa `critical:true`** → fallback lento disponible SIEMPRE: es imposible que alguien
    quede afuera de su cuenta por este cambio (peor caso = comportamiento de hoy). El costo del
    fallback solo se paga con usernames inexistentes (tipeos), y el login está rate-limiteado.
- **Migrados los 10 call sites:** login (3316), check-username (2582), register (2913),
  register-quick (3150), verify-phone/registro con username (4184), admin create user (5103 y
  13242), influencer create (9820), asignar cuenta de campaña (10176), simulación ruleta (13804).
  Grep: 0 regex de username fuera del helper.
- **Validado:** `node --check` OK (server.js, User.js). Mongoose 8 (soporta pipeline updates).
  Back necesita redeploy (crea el índice + corre el backfill). PROBAR tras deploy: login con
  mayúsculas/minúsculas mezcladas, registro de usuario nuevo, "usuario ya existe" al intentar
  duplicado con otra capitalización.

### 91. PERFORMANCE — Batch B (subset seguro): endpoints muertos peligrosos + cache de campañas + render del panel
- **Contexto:** producción con gente activa (JUGAYGANA/backupviejo quedó como el repo vivo; Spingama
  NUNCA se deployó → cero problema de datos). Del Batch B se aplicó SOLO lo que no toca flujos de
  plata (nada de pagos, CBU, login ni depósitos). Cada cambio verificado a mano contra sus callers.
- **ELIMINADOS 3 endpoints muertos peligrosos** (server.js): `GET /api/admin/chats/:status`,
  `GET /api/admin/all-chats` y `GET /api/admin/chats/category/:category`. Verificado por grep:
  0 callers en panel/cliente/scripts (el panel usa `/api/admin/conversations`, aggregation con
  limit 100). Eran bombas de memoria: all-chats cargaba TODA la colección de mensajes + usuarios a
  RAM por request (con un token de admin bastaba para tumbar la instancia). Los POST de
  close/reopen/assign/category quedan intactos. Rollback: `git revert`.
- **Cache 30s de campañas activas para el vanity por slug** (`_getActiveCampaignsCached`): el
  branch de slug de `GET /:code` corre en CADA page-view SPA de un segmento (/register, /chat…) y
  traía TODAS las campañas activas de la DB por request. El matching por CODE exacto NO usa el
  cache (sigue directo a la DB, indexado) → una campaña nueva funciona por code al instante y por
  slug a los ≤30s.
- **Panel — render de la lista de chats:** (a) **delegación de eventos**: un solo listener en el
  contenedor (antes se re-adjuntaba un listener POR ITEM en cada render); (b) **coalescing por
  frame** (`requestAnimationFrame`): antes cada evento de socket (chat_updated/new_message/
  messages_read) disparaba un rebuild COMPLETO de la lista — en horas pico eran ~100 rebuilds/min.
  Ahora N eventos en el mismo frame = 1 render. El estado se actualiza igual al instante; con
  pestaña oculta el navegador pausa rAF y pinta al volver. Verificado: ningún caller lee el DOM
  inmediatamente después de renderConversations(); los otros forEach de `.conversation-item`
  (selectConversation/cerrar chat) solo togglean clases.
- **NO tocado a propósito (riesgo/plata):** `_pollPayingPayouts` sigue secuencial (toca PAGOS;
  con hgcash flaky, paralelizar es riesgo sin urgencia); cache de `getConfig` (multi-instancia:
  un cambio de CBU tardaría el TTL en verse en otras instancias — plata); login por regex
  (COLLSCAN pero tocarlo arriesga logins); paginación de /api/users (toca contrato con el front);
  mongoSanitize/xss por ruta; defer de scripts del panel (colisión de nombres); drop de índices
  redundantes (requiere explain() en Atlas).
- **Validado:** `node --check` OK (server.js, admin.js). Back necesita redeploy; panel, recargar.
  PROBAR tras deploy: links de pauta (por code y por slug), y en el panel: click en conversaciones,
  buscador, badge de no leídos, cambio de pestañas.

### 90. PERFORMANCE — Batch A: optimización general de riesgo bajo (auditoría con 3 agentes)
- **Pedido del owner:** optimización general de rendimiento/velocidad SIN romper nada. Se auditó
  todo (queries Mongo, runtime Node/Express, frontend PWA+panel) con 3 agentes de solo-lectura y
  se verificó cada hallazgo a mano. Se aplicó el batch de riesgo cero/bajo; lo de riesgo medio
  queda anotado abajo (Batch B).
- **Backend (server.js):**
  - **Cache en memoria de assets con handler propio** (`readFileCached` + `_indexHtmlBase` +
    `_adminHtmlRendered`): antes CADA page-view hacía `fs.readFileSync` de index.html (242KB, + 3
    regex-replace sobre todo el string) y cada apertura del panel leía admin.js (~600KB) — I/O
    síncrona que bloqueaba el event loop. Ahora se lee 1 vez por proceso (los archivos solo cambian
    con redeploy); del index se precomputa pixel/base-url y por request solo se reemplaza el
    campaignCode. No cachea errores (null) → reintenta.
  - **authMiddleware con `.select()`** (`AUTH_USER_FIELDS`): corría en cada request autenticado
    hidratando el doc User COMPLETO (fcmTokens/tagHistory/etc.) para leer 8 campos. Ahora trae solo
    esos. El self-heal de admins pasó de `user.save()` a `updateOne` puntual.
    ⚠️ Si un chequeo futuro necesita otro campo del user: agregarlo al select.
  - **`_maybeSendPushFallback` con select+lean** (por mensaje de chat con fallback push; verificado
    que `sendPushIfOffline` solo usa `_id/id/username/fcmToken/fcmTokens` y limpia por updateOne).
  - **FIX fuga `connectedAdmins`:** authenticate mete admin/depositor/withdrawer/comunidad al Map,
    pero disconnect solo limpiaba `role==='admin'` → sockets muertos de los otros roles quedaban
    para siempre (fuga + emits a sockets desconectados en broadcastStats) y encima se notificaba
    `user_disconnected` como si fueran clientes. Ahora disconnect usa la misma lista de roles.
  - **CSP precomputada** (`CSP_HEADER_VALUE`): antes se armaba el array + join en CADA request.
- **Índices nuevos en User** (src/models/User.js): `{'fcmTokens.token':1}` (multikey — reclamo del
  bono instalación, fraud-check multicuenta y logout hacían COLLSCAN) y `{role:1, lastLogin:1}`
  (audiencias de recuperación/inactividad + cron de reglas cada 5 min). Mongoose los crea al
  deployar (autoIndex).
- **Logs por-request apagados tras flag** (`_dlog`, prender con `FCM_DEBUG_LOGS=1`):
  `notificationRoutes.js` tenía ~5 `console.log` por CADA registro de token FCM (cada carga de la
  PWA) y 2-3 por CADA request del panel (requireAdmin). Los `console.error` quedan.
- **PWA cliente:**
  - **Poll de mensajes = solo respaldo** (`socket.js`): antes cada usuario online pegaba
    `GET /api/messages` cada 30s AUNQUE el socket entregara todo en tiempo real (~120 req/h por
    usuario). Ahora el tick se saltea si el socket está conectado+autenticado (flag
    `VIP.state.socketAuthed`); si el socket cae, el poll de 30s sigue igual. El catch-up al
    reconectar ya existía (`loadMessages(true)` en authenticated/reconnect).
  - **Service worker v50 — stale-while-revalidate para `/js/` y `/css/`**: antes cache-first PURO
    sin revalidación → un deploy no llegaba a usuarios recurrentes hasta bumpear CACHE_VERSION a
    mano (causa raíz de los bugs "fantasma" #88/#89). Ahora responde del caché (rápido) y revalida
    en background → el deploy llega en la SIGUIENTE carga. **Ya no hace falta bumpear versión por
    cambios en js/css** (sí para cambios de estrategia del SW o purga forzada). Logs por-fetch del
    SW tras flag `SW_DEBUG` (const en el archivo).
- **Panel admin:** reconciliación de conversaciones 60s → 180s + skip con pestaña oculta (fetch
  grande + re-render completo; el socket cubre el tiempo real, esto es solo red de seguridad).
- **NO tocado — Batch B pendiente (riesgo medio, consultar):** `/api/admin/all-chats` y chats por
  status/categoría traen TODOS los mensajes a memoria (reescribir con aggregation como
  `/api/conversations`); paginación de `GET /api/users` (trae toda la colección; toca el front);
  cache TTL en `getConfig` (⚠️ multi-instancia: un cambio de CBU tardaría el TTL en verse en las
  otras instancias — decidir con el owner); login por regex case-insensitive no usa el índice de
  username (COLLSCAN por login; requiere collation o usernameLower); ruta vanity `/:code` hace
  `Campaign.find` de todas las campañas activas por page-view SPA (cachear con TTL corto);
  `_pollPayingPayouts` hace hasta 25 llamadas hgcash SECUENCIALES por tick (paralelizar);
  acotar mongoSanitize/xss a `/api/` (coordinar con seguridad); `defer` en scripts del head del
  panel (colisión de nombres a resolver); event delegation + coalescing en `renderConversations`
  (re-render total + N listeners por evento de socket); índices single-field redundantes en
  Message/User/Transaction (requiere `explain()` + drop en Atlas).
- **Verificado como YA-BIEN por la auditoría (no tocar):** compression() activo, timeouts en TODAS
  las llamadas externas (axios), FCM en lotes de 500 con logging por-lote, broadcastStats cacheado
  60s, Socket.IO sin broadcasts globales (todo a rooms), rate-limit Maps con cleanup, admin-sw.js
  ya network-first para admin.js/css, roulette.js con guarda de visibilidad (patrón modelo).
- **Validado:** `node --check` OK (server.js, User.js, notificationRoutes.js, socket.js,
  firebase-messaging-sw.js, admin.js). Back necesita redeploy (activa caches + crea índices);
  cliente recibe el SW v50 en la próxima recarga.

### 89. FIX bonos-fantasma 50%/100%: eliminados TODOS los caminos que seguían dando/prometiendo 50-100%
- **Síntoma (owner):** pidió eliminar los bonos automáticos del 50%/100% (bajados a 15/20/30%), pero
  a usuarios les SEGUÍAN apareciendo ofertas de 50/100% (y al aparecerles hay que respetarlas).
  Mismo fix que en el repo nuevo (VIPCARGASANTINO #99), pero auditado y aplicado ACÁ desde cero
  (pedido explícito del owner: no asumir que los dos repos están iguales).
- **Causa raíz (barrido completo de ESTE repo con 3 agentes):** los kill switches de #71
  (BONUS_STRATEGY_DISABLED / INACTIVIDAD_DISABLED / CHARGE_BONUSES_DISABLED) apagan la CREACIÓN en
  esos 3 motores, pero quedaron 5 fugas:
  1. **`_getActivePromoBonus` devolvía el `percent` CRUDO de Mongo sin tope** → cualquier PromoBonus
     viejo activo con 50/100 (vigencia hasta 720h) se seguía mostrando al usuario (banner
     `promobonus.js`) y al agente (banner del chat), que lo aplicaba a mano en la carga.
  2. **Plantillas push `bono_50`/`bono_100`** hardcodeadas en `notificationRoutes.js` + worker
     `_runDueSchedules` cada 60s → un `ScheduledNotif` daily/weekly viejo re-mandaba "¡Bono del
     100%!" para siempre.
  3. **Motor de encuesta**: `ENCUESTA_PLAN_DEFAULTS.bonoPercents [50,100]`, validación hasta 500%,
     `insertMany` sin cap. Hoy semi-apagado por `bDays=[]` (encuestaService), pero latente: revertir
     UNA línea revivía el 50/100. El panel además pre-rellenaba `50,100` si la config venía vacía →
     guardar sin tocar el campo RE-SEMBRABA los 50/100.
  4. **Copy hardcodeado en la PWA** (`index.html`): "Bonos del 50% y 100% en tus cargas" (infoModal
     1386 + adServiceModal 1440) y "Día 15: 100% en próxima carga" (menú estático del fueguito 1333
     — hito que YA NI EXISTE, los defaults son 10/20/30 cash).
  5. **Panel**: opciones "Bono 50%/100%" en programadas + input % de estrategia hasta 1000.
- **Fix aplicado (misma decisión owner que el repo nuevo: tope 30% solo en lo AUTOMÁTICO; los
  botones manuales +50/+100 del modal de depósito QUEDAN — herramienta del agente):**
  - `_getActivePromoBonus` (server.js): **cap de lectura `percent>30 → 30`** — cubre
    `/api/promo-bonus/mine` y `/api/admin/promo-bonus`. Basura vieja en DB nunca más se ve >30%.
  - **Migración one-shot `migration_kill_bonus_50_100_done`** (server.js, tras las existentes):
    vence PromoBonus activos `percent>30` + desactiva ScheduledNotif tipo bono_50/bono_100. El flag
    solo se setea si TODO salió bien (si falla, reintenta al próximo arranque).
  - **Plantillas**: bono_50/bono_100 ELIMINADAS de `NOTIF_TEMPLATE_DEFAULTS`, `NOTIF_TYPE_CATEGORY`
    y de los enums de `NotifTemplate`/`ScheduledNotif`. **Guard en `_runStrategyLaunch`** (tipo
    desconocido → error, NUNCA envía; sin esto un tipo sin categoría caía en la rama "sin tope" del
    reembolso y se mandaba a todo el plan) + `_runDueSchedules` auto-desactiva schedules de tipos
    eliminados (doble cinturón además de la migración).
  - **Encuesta**: defaults `[50,100]→[15,30]` (server.js + encuestaService), validación
    `_encNum(p,15,1,30)` (antes 1..500), cap `Math.min(30,…)` en el slot y en el `insertMany`.
  - **Panel**: sin opciones bono 50/100 en programadas; `TYPE_LABELS` los conserva como
    "(ELIMINADO)" para schedules viejos; pre-relleno encuesta `50,100→15,30`; input % estrategia
    max 1000→30 (el modelo ya capeaba a 30); comentario stale "50%->100%" corregido.
  - **PWA**: copy → "Bonos de hasta el 30%…" (index.html 1386/1440), línea "Día 15: 100%" BORRADA
    (hito inexistente), `CACHE_VERSION` v48→v49 (purga cachés viejos, patrón #88).
- **NO tocado (a propósito):** botones +50%/+100% del modal de depósito (manual, decisión owner);
  `/sys_recover_100` ("recuperá el 100% de lo que perdiste") — es texto de RECUPERACIÓN/Comunidad
  editable por COMANDOS, no bono de carga (si molesta, se edita desde el panel); ruleta (premios
  cash fijos, sin %); fueguito (ya en 30%, defaults 10/20/30 cash); `autoEditBonusPercent`
  (config manual del admin, max 1000 — lo setea el admin a mano).
- **Validado:** `node --check` OK (server.js, encuestaService, notificationRoutes, NotifTemplate,
  ScheduledNotif, admin.js, firebase-messaging-sw.js). Grep: 0 referencias vivas a bono_50/100
  fuera de comentarios/migración/label legacy; 0 "[50, 100]" ni "50% y 100%". Las rutas de
  plantillas/lanzamiento rechazan los tipos eliminados (validan contra NOTIF_TEMPLATE_TYPES).
  **Back necesita redeploy** para que corra la migración y aplique el cap de lectura.

## Sesión 2026-07-02

### 88. FIX "bienvenida-fantasma": mensaje de bienvenida viejo apareciendo como enviado por el cliente
- **Síntoma (owner):** tras cambiar los % de reembolso y editar `/sys_welcome`, la bienvenida a veces sale bien (por "Sistema", con % nuevos) pero en OTROS casos aparece como enviada por el PROPIO CLIENTE y con el texto/porcentajes VIEJOS.
- **Causa raíz:** el server actual crea la bienvenida como Sistema (`/api/messages/welcome`, con `renderSystemCommand('/sys_welcome')`). Pero **versiones VIEJAS cacheadas de la PWA** (service worker) todavía corren el código anterior, que mandaba la bienvenida vía `/api/messages/send` con el token del cliente → se registraba con `senderRole:'user'` y con el TEXTO HARDCODEADO viejo (20/10/5). El código actual del cliente (`ui.js` → `/api/messages/welcome`) está limpio; el problema son los dispositivos con caché vieja.
- **Fix (2 capas):**
  - **Servidor (inmediato, cubre a TODOS incluidos los cacheados):** guard `_isStaleClientWelcome(content)` en `/api/messages/send` (HTTP) y `send_message` (socket): si un usuario (`role==='user'`) manda un mensaje que ES la bienvenida (matchea "Bienvenido a la Sala de Juegos" + "Beneficios exclusivos"/"Reembolso DIARIO/SEMANAL/MENSUAL"), se descarta silenciosamente (no se guarda ni emite; HTTP devuelve `{success:true, ignored:true}`). Marcadores muy específicos → no toca mensajes reales.
  - **Service worker:** `CACHE_VERSION` v47 → v48 para que los clientes viejos actualicen a `ui.js` limpio (que ya usa `/api/messages/welcome`).
- **NO tocado (latente, no era la causa):** los textos de bienvenida HARDCODEADOS con % viejos en `server.js:4930` (fallback de `/api/messages/welcome`) y en el seed `/sys_welcome` (`$setOnInsert`) — son dormidos porque `/sys_welcome` está editado; solo reaparecerían si se borra el comando. Se puede limpiar si se quiere.
- **Validado:** `node --check` OK (server.js). `socket.role` confirmado seteado (L7389). Sin migraciones. Back redeploy; el efecto del SW se ve cuando los clientes recargan la PWA.

## Sesión 2026-06-30

### 87. Auto-carga hgcash/Urbana: NO cargar transferencias menores al mínimo ($2000)
- **Pedido del owner:** el casino tiene mínimo de carga $2000, pero la auto-carga acreditaba transferencias menores. Quiere que si el monto es < $2000 NO se cargue automático; que el comprobante igual se verifique y, si está correcto, se avise que está OK pero NO se cargó por estar bajo el mínimo, para que el agente le pida la diferencia al cliente.
- **Fix:** en `hgcashAutoCarga` (server.js), después del modo sombra y ANTES de cargar, si `movement.amount < minChargeARS` → NO carga: deja el movimiento y el comprobante en `needs_review` (estados ya existentes, sin enums nuevos) y emite aviso admin-only: "✅ Comprobante CORRECTO (…) — PERO el monto es menor al mínimo ($2.000). NO se cargó automático. 👉 Pedile al cliente que envíe la diferencia y cargá la suma a mano". El movimiento en `needs_review` lo consume la carga manual posterior (`hgcashConsumeOnManualDeposit` ya maneja `needs_review`) → no se pierde plata ni queda colgado.
- **Mínimo configurable:** nuevo `minChargeARS: 2000` en `HGCASH_DEFAULTS` (lo lee `getHgcashConfig`, default 2000 aunque no esté en la config guardada). Editable por DB si algún día cambia el mínimo; no se expuso campo en el panel (se puede agregar si lo piden).
- **Alcance:** solo afecta la AUTO-CARGA (modo auto). En modo sombra/manual no cambia nada (el agente decide). La verificación del comprobante (OCR) sigue igual.
- **Validado:** `node --check` OK (server.js). Sin migraciones. Back necesita redeploy.

### 86. FIX comprobantes: falso "YA UTILIZADO" por leer el CUIT como N° de operación
- **Síntoma (reportado por el owner, varias veces):** comprobantes NUEVOS y verificados salían como "duplicado", y a veces decían "COMPROBANTE YA UTILIZADO POR: @VIPpocha7" atribuyéndolo a un usuario que NO lo había mandado. Captura: vipPaulo427 manda un comprobante de $4.000 y salta "ya utilizado por @VIPpocha7 op. N°30-71876498-6".
- **Causa raíz:** `30-71876498-6` es un **CUIT**, no un N° de operación. La IA (`comprobanteAiService`) lo leía y lo devolvía como `numero_operacion`. La defensa anti-falso-duplicado de `analyzeComprobanteFromMessage` (server.js) descartaba la huella solo si coincidía con el CBU (22 díg) o era de 18+ dígitos → **el CUIT de 11 dígitos se colaba** como `dedupeKey`. Como el CUIT del destino (o procesador) se REPITE en todas las transferencias, cada comprobante nuevo chocaba con el primero que tuviera ese CUIT → falso "ya utilizado", atribuido al primero que lo mandó.
- **Fix (2 capas):**
  - **Servidor (determinístico):** la defensa ahora también descarta el `opKey` si parece CUIT/CUIL — 11 dígitos con prefijo válido (20/23/24/27/30/33/34), con o sin guiones (`/^(20|23|24|27|30|33|34)-?\d{8}-?\d$/`). Al descartarlo, cae al combo `monto|titularOrigen|cbuOrigen|fecha` (que SÍ distingue transferencias de distintas personas) o a `no_key` (verificá a mano) — nunca a un falso duplicado. Probado: agarra CUITs, no toca N° de operación normales (9-10 díg, alfanuméricos).
  - **Prompt IA (fuente):** se le aclara explícitamente que NO use el CUIT/CUIL (formato XX-XXXXXXXX-X) como número de operación, porque identifica a una persona y se repite entre transferencias.
- **Por qué es seguro:** el peor caso de descartar el CUIT es usar el combo de dedup (más débil pero correcto) o pedir verificación manual — JAMÁS marca un falso duplicado. No empeora ningún caso. Sin migración: los comprobantes viejos con CUIT como huella quedan en la DB pero los NUEVOS ya no generan esa huella, así que no vuelven a chocar.
- **Validado:** `node --check` OK (server.js, comprobanteAiService.js). Back necesita redeploy.

## Sesión 2026-06-26

### 85. Alerta de MULTICUENTA en el chat (en el momento, no a posteriori)
- **Pedido del owner:** la sección "Cuentas sospechosas" detecta multicuentas (por IP / dispositivo / teléfono) pero hay que entrar a revisarla a mano, y para cuando lo hacen el usuario ya se llevó el bono y retiró. Quería una ALERTA en el chat, al abrirlo, que avise y explique por qué, para detectar y bloquear en el momento.
- **Backend:** nuevo endpoint `GET /api/admin/users/:userId/fraud-check` (adminMiddleware): para el usuario dado, cuenta cuántas OTRAS cuentas (`role:'user'`, distinto id) comparten su **dispositivo** (token FCM, singular + array `fcmTokens.token`), su **teléfono** (`phoneKey` si existe, si no `phone`) y su **IP de registro** (`registrationIp`). Devuelve `{ suspicious, reasons:[{type,label,strong,count,accounts:[{id,username,isBlocked}]}] }` (hasta 8 nombres por motivo, +N más). `suspicious` = dispositivo/teléfono con 1+ (señal fuerte) **o** IP con 2+ otras cuentas (3+ en total; la IP sola es señal débil por wifi/datos compartidos — decisión owner). Queries con `.limit(50)`, anti-inyección (`String(req.params.userId)`).
- **Panel (`adminprivado2026`):** al abrir un chat, `loadUserInfo` dispara `renderFraudBanner(userId)` (fire-and-forget, con guarda de race por `activeConversationId`, try/catch — NUNCA frena ni rompe el chat). Si es sospechoso → banner ámbar/rojo en el header "⚠️ POSIBLE MULTICUENTA — tocá para ver por qué"; al tocarlo despliega el detalle (📱 dispositivo / ☎️ teléfono / 🌐 IP con qué cuentas, marcando 🚫 las ya bloqueadas) + botón "Bloquear este usuario" que **reusa el flujo existente** `openBlockModal` (modal con motivo). Banner nuevo `#chatFraudBanner` en el header; se oculta al cambiar de chat.
- **Impacto:** el agente ve la alerta JUSTO cuando atiende al cliente (carga/pago), incluido el withdrawer antes de pagar un retiro. Aplica a todos los roles de agente (adminMiddleware). Additivo: no cambia nada de lo existente.
- **Validado:** `node --check` OK (server.js, admin.js). Sin migraciones. Back necesita redeploy; panel, recargar. PROBAR en el panel: abrir el chat de un usuario que aparezca en "Cuentas sospechosas" y verificar que salga el banner. (Posible mejora futura: índice en `fcmTokens.token` si el fraud-check se nota lento con muchos usuarios; y badge en la lista de chats.)

### 84. Seguridad — Batch C: tope de longitud de texto en chat + saneo de filename (anti-DoS/storage)
- **Tope de texto:** el envío de mensajes (HTTP `/api/messages/send` y socket `send_message`) no limitaba la longitud del texto → se podía guardar un blob de varios MB como `type:'text'` (el límite de 5MB solo aplicaba a imagen/video). Ahora rechaza `type:'text'` con `content.length > 8000` (un mensaje de chat real es muy corto; 8000 es holgado). Cero impacto en mensajes legítimos.
- **Saneo de `filename`:** en `/api/upload/presigned-url` el `filename` se concatenaba crudo a la key de S3. Ahora se sanea (`[^\w.\-]→_`, máx 120 chars) antes de armar la key. BAJO, higiene.
- **Validado:** `node --check` OK (server.js). Sin migraciones.
- **NOTA sobre el "10/10":** con esto se cierra prácticamente toda la deuda de seguridad a NIVEL CÓDIGO de bajo riesgo. Los saltos restantes hacia 8-9 son: 2FA para el admin general (mayor valor), acortar la vida de los tokens de usuario (30-90d → afecta UX), sacar `'unsafe-inline'` de la CSP (refactor grande), y endurecer la INFRA (SSM/Atlas/Firebase rules/Cloudflare WAF/monitoreo) — esto último ya NO es código. El "10/10" no es un estado real alcanzable.

### 83. Seguridad — Batch B: endurecimientos de riesgo cero (defensa en profundidad)
- **Pedido:** seguir con la deuda de seguridad sin romper nada. Se hicieron los hallazgos BAJOS de la auditoría que son arreglos chicos y 100% seguros (no cambian comportamiento para flujos legítimos):
  - **JWT con algoritmo fijado:** `verifyAccessToken`/`verifyRefreshToken` en `src/middlewares/auth.js` (usados por las rutas de referidos, que mueven plata) ahora pasan `{ algorithms: ['HS256'] }` — consistente con los `jwt.verify` de server.js, evita confusión de algoritmos. Los tokens ya eran HS256 → sin impacto en sesiones válidas.
  - **`tokenVersion` normalizado:** 2 guards que usaban `user.tokenVersion && ...` (frágil con tokenVersion 0) pasados a `(decoded.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)` — en `/api/admin/me` (L3640) y en la auth del socket (L7326), igual que el authMiddleware principal. Benigno hoy, pero saca la trampa.
  - **`X-XSS-Protection: 0`** (antes `1; mode=block`): recomendación moderna (el header viejo introdujo vulnerabilidades en navegadores antiguos; la CSP es la defensa real).
  - **`User.statics.findByUsername`** (código muerto): regex sin escapar → ahora escapa metacaracteres (anti-ReDoS / inyección de regex). Saca la trampa por si alguien lo usa a futuro.
- **NO hecho (las 3 "grandes" de la deuda, RIESGOSAS o de producto):**
  - **`'unsafe-inline'` en la CSP de scripts:** sacarlo requiere nonces/hashes + refactorizar TODOS los `onclick` inline del `index.html` (243 KB) a `addEventListener` → refactor enorme y riesgoso. Diferido.
  - **`xss-clean` (deprecado):** sacarlo reduciría defensa en profundidad sin ganar (la protección real es el escape en el output, que el front ya hace). No es vuln activa; es deuda para una eventual migración a Express 5. Se deja.
  - **Mínimo de contraseña (6):** subirlo es decisión de producto (fricción/soporte) más que seguridad pura; el brute-force ya está mitigado por rate-limit. A definir con el owner.
- **Validado:** `node --check` OK (server.js, auth.js, User.js). Sin migraciones. Back necesita redeploy.

### 82. Seguridad — rate-limit de login/sensibles (express-rate-limit) a Redis, con fallback a memoria
- **Continuación de #81:** ahora los limiters de `express-rate-limit` que protegen brute-force: `authLimiter` (10/min: login, register, check-username, change-password, login-otp…) y `sensitiveLimiter` (10/15min: reset password, verify-phone, OTP). También vivían en memoria por instancia → ~N× en multi-instancia.
- **Fix:** custom Store `RedisBackedRateStore` (server.js, sección rate limiting) que implementa la interfaz de express-rate-limit v7 (`init`/`increment`/`decrement`/`resetKey`) con backend Redis (`INCR`+`EXPIRE`, contador compartido entre instancias). Reusa `getRedisClient()` (node-redis v4) — sin dependencias nuevas. Se aplica vía `store: makeRateStore('auth'|'sensitive')`.
- **Diseño a prueba de roturas (clave, porque esto envuelve el LOGIN):**
  - El store DELEGA al `MemoryStore` de la propia librería como fallback. Ante NO-Redis o CUALQUIER error de Redis (`try/catch`), usa el MemoryStore → **comportamiento idéntico al de hoy** (memoria por instancia). Nunca crashea ni bloquea login por un problema de infra.
  - `makeRateStore` devuelve `undefined` si la lib no expusiera `MemoryStore` → el limiter usa su store por defecto (= comportamiento actual). Imposible romper el arranque.
  - `authLimiter` NO usa `skipSuccessfulRequests` (es contador simple) → no hay semántica especial que preservar.
- **Decisión de alcance (mínimo radio de impacto):** **`generalLimiter` (envuelve TODO `/api/`) NO se tocó** — no es un gate de brute-force (es DoS general, 300/min) y es el más riesgoso de tocar. Queda en memoria.
- **Limitación honesta:** en este entorno no se puede correr el server (sin node_modules) → `node --check` valida sintaxis pero NO el runtime. El diseño con fallback al MemoryStore de la lib hace que el peor caso sea = comportamiento actual, pero conviene mirar los logs tras el primer deploy (buscar `Redis rate-limit error` o 429 inesperados en login).
- **Validado:** `node --check` OK (server.js). Sin migraciones. Back necesita redeploy. Beneficio multi-instancia activo cuando `REDIS_URL`/`REDIS_HOST` esté seteado.

### 81. Seguridad — rate-limit de SMS/registro a Redis (anti-spam multi-instancia) con fallback a memoria
- **Problema (deuda de #80):** los limiters por IP de SMS/registro (`smsIpLimiter` 5/15min, `bulkSmsIpLimiter` 1/h, `registerIpLimiter` 3/h) vivían en un `Map` EN MEMORIA por instancia. En AWS EB multi-instancia, cada instancia contaba por su lado → el límite efectivo era ~N× → riesgo de **spam de SMS (cuesta plata real, AWS SNS)** y creación masiva de cuentas para abusar del bono.
- **Fix:** `createIpSmsLimiter` ahora usa un **contador compartido en Redis** (`INCR` + `EXPIRE`, ventana fija) cuando Redis está disponible → el límite se respeta entre TODAS las instancias. Reusa el mismo cliente node-redis v4 + `getRedisClient()` que ya usa `acquireRefundLock` (patrón probado).
- **Sin romper nada (clave):** si NO hay Redis (instancia única / Redis no configurado) o si Redis **falla en medio**, cae automáticamente a la lógica EN MEMORIA original (ventana deslizante) vía `try/catch` → comportamiento idéntico al de antes, nunca crashea ni bloquea a un usuario legítimo por un problema de infra. **Los 3 límites quedan idénticos** (5/15min, 1/h, 3/h), así que para el usuario legítimo no cambia nada.
- **Detalle:** clave Redis `rl:<prefijo>:<ip>` (prefijos `sms`/`bulksms`/`register`); `getRedisClient()` solo devuelve el cliente si está `isReady`; el `Map` de memoria se mantiene como fallback (y su cleanup interval sigue válido).
- **NO migrado (queda pendiente):** los limiters de `express-rate-limit` (`authLimiter` login, `generalLimiter`, `sensitiveLimiter`) siguen en memoria. Migrarlos necesita la dep `rate-limit-redis` + resolver el orden de arranque (Redis conecta en el bootstrap, después de crear los limiters) y `authLimiter` tiene `skipSuccessfulRequests` (semántica distinta) → se deja para una tanda dedicada con cuidado.
- **Validado:** `node --check` OK (server.js). Sin migraciones. Back necesita redeploy. (Si no hay Redis configurado en EB, el SMS sigue protegido como hoy por instancia; el beneficio multi-instancia aparece cuando `REDIS_URL`/`REDIS_HOST` esté seteado, que es lo que ya usa el adapter de Socket.IO.)

### 80. Seguridad — Batch A: cierre de escaladas de privilegio + huecos de plata (sin romper flujos legítimos)
- **Pedido del owner:** mejorar la seguridad en general sin romper nada. Se auditó todo (auth, inyección, endpoints públicos/webhooks, config/secrets) con agentes de solo-lectura y se verificó cada hallazgo a mano antes de tocar.
- **Patrón raíz detectado:** `adminMiddleware` deja pasar 4 roles (admin/depositor/withdrawer/comunidad); varios endpoints sensibles se olvidaron de re-chequear `role==='admin'`.
- **Arreglos aplicados (todos verificados como SEGUROS: el front legítimo no usa los 3 primeros, o el cambio solo restringe a quien no debería):**
  - **`/api/movements/deposit` (CRÍTICO):** solo tenía `authMiddleware` → cualquier usuario se autocargaba fichas reales (`jugaygana.depositToUser`) sin pago. El front NO lo usa (ruta legacy). Se gateó con `depositorMiddleware` + validación estricta de monto.
  - **`PUT /api/admin/config/cbu` (CRÍTICO):** sin recheck → un cajero podía cambiar el CBU adonde va la plata de los depósitos. El panel usa `/api/admin/cbu` (otro endpoint), no este. Se agregó guard `role==='admin'`.
  - **`/api/admin/users/:id/reset-password` (CRÍTICO):** sin recheck → un cajero podía resetear la clave del admin general (takeover total). El panel usa `/api/admin/change-password`. Se agregó guard `role==='admin'`.
  - **Degradación de rol no cortaba la sesión (ALTO):** `PUT /api/users/:id` cambia `role` (ya solo admin) pero NO subía `tokenVersion` → admin degradado seguía con poderes hasta vencer el token (30–90d). Ahora hace `$inc tokenVersion` cuando cambia el rol.
  - **`pendingAccessCode` (MEDIO):** código de acceso de 6 díg. generado con `Math.random()` (predecible) → cambiado a `crypto.randomInt`.
  - **Validación de monto débil (MEDIO):** `amount` string/NaN evadía el guard en `movements/deposit`, `admin/deposit`, `admin/withdrawal` → ahora `Number.isFinite(Number(amount))`.
  - **Webhook hgcash fail-open (CRÍTICO condicional):** si faltaba `HGCASH_WEBHOOK_SECRET` procesaba SIN validar firma. Ahora **fail-closed en producción** (rechaza con 503 + `logger.error`). ⚠️ **ACCIÓN OWNER ANTES DE DEPLOYAR:** confirmar que `HGCASH_WEBHOOK_SECRET` esté cargado en SSM, si no los webhooks de pago dejarían de procesarse.
  - **Endurecimiento CSP:** agregado `object-src 'none'`.
- **Decisión owner (NO restringido):** comandos `/sys_*`, `login-without-password`, `verify-phone` y `canal-url` siguen accesibles a cajeros (los usan en su laburo) — riesgo aceptado a cambio de no cambiarles el flujo.
- **NO aplicado (riesgo de romper):** `hpp` (aplastaría arrays legítimos en el body JSON: influencers, premios fueguito, acceptStatuses, pasos, usernames). Deuda pendiente RIESGOSA: reemplazar `xss-clean` (deprecado), quitar `'unsafe-inline'` de la CSP (requiere nonces, index.html con mucho JS inline), rate-limiters a Redis (multi-instancia → SMS spam), password mínimo >6.
- **Validado:** `node --check` OK en server.js. Sin migraciones. Back necesita redeploy (CONFIRMAR el secret de hgcash en SSM primero).

### 79. Optimización VISUAL + limpieza de código muerto (PWA cliente + panel admin) — SIN cambios de comportamiento
- **Pedido del owner:** optimizar vipcargas, arreglar bugs visuales y limpiar código de más, **garantizando que no se rompa ni se pierda ninguna funcionalidad**. Alcance: ambas superficies; profundidad: solo seguro (bugs visuales + limpieza). Se auditó todo el front con agentes de solo-lectura y se verificó cada hallazgo a mano antes de tocar.
- **Bugs visuales arreglados (cliente):**
  - **Ruleta:** los 3 selectores `#rouletteWinnersList .winner-row, ...` en `index.html` estaban mal agrupados (la coma dejaba el modificador `:last-child`/`.is-me` pegado solo al modal) → en el home TODAS las filas salían con fondo dorado de "ganaste vos" y sin separadores. Corregido (cada selector lleva su propio modificador).
  - **Botón notificaciones:** los estados `.active`/`.blocked`/`.compact` apuntaban a `.header-right` (estructura vieja); el botón vive en `.tb-right`. Se reanclaron en el `<style>` inline del toolbar (`.header-toolbar .notification-btn.active/.blocked`) → ahora cambia de color (verde activo / gris bloqueado) en la PWA instalada.
  - **Botón "Instalar app":** heredaba un glow verde pulsante de `.app-install-btn` sobre el botón violeta del toolbar → incoherente. Se neutralizó (`animation/box-shadow/text-shadow: none`) scopeado al toolbar; `.app-install-btn.show` (visibilidad) intacto.
  - **Toasts:** `z-index` 10000 → 26000 (`base.css`) para que no queden detrás de los modales de ruleta (25500)/plataforma (20000).
- **Bugs visuales arreglados (admin):**
  - **12 íconos en blanco** (`icon-edit/trash/gift/star/image/info/list/mobile/undo/balance/exclamation/spinner`): se usaban en el markup pero no tenían `content` en `admin.css`. Agregados los emoji.
  - **Sección Comandos** sin estilo de tarjeta: el JS renderiza `.command-card/.command-info/.command-response` pero el CSS solo tenía `.command-item` (viejo). Renombrado a `.command-card` + agregados `.command-info`/`.command-response`.
- **Limpieza de código muerto (verificada: 0 referencias en HTML/JS/onclick/window.\*):**
  - `header.css`: **−384 líneas**. Bloques de features muertas tras el rediseño del header: drawer móvil completo, promo-banner, fueguito viejo (`.fire-btn`/`fire-pulse`), `platform-section`/`jugaygana-btn`/`plataforma-btn`, `info-btn`/`support-btn`/`header-left`/`header-center`/`user-action-btns`. Se PRESERVÓ todo lo vivo: `.header` (el header actual es `class="header header-toolbar"`), `.header-right`, `#notificationBtn`/`#appInstallBtn` (media queries de visibilidad), `.app-install-btn`, `.refund-btn`, `golden-shimmer` y el `@media (max-width:768px)`.
  - `admin.js`: 6 funciones nunca llamadas (`verifyDatabaseAccess`, `exportDatabaseCSV`, `handleCommandKeydown`, `prefetchFrequentConversations`, `renderMessagesUltraFast`, `smsValidarTelefono`) + `escapeHtml` definido DOS veces (se borró la copia muerta de L4452; gana la de L8182 por hoisting) + bloque CSS de la sección database vieja + `@keyframes spin`/`icon-download` duplicados en `admin.css`.
  - Cliente: 2 stubs vacíos (`handleFindUserByPhone`, `handleResetPasswordByPhone` + exports) y 4 funciones huérfanas (`toggleDrawer` con DOM ya inexistente, `openWinners`, `renderAdSection`, `showPlatformPasswordInfo`/`copyPlatformPassword`) + limpieza de sus listas de export. Se PRESERVARON `copyText` y `showInstallInstructions` (vivas).
  - **94 `console.log` de debug** eliminados (cliente + admin). Se conservaron TODOS los `console.error`/`console.warn` (manejo de errores). Detección previa confirmó 0 casos de `console.log` como cuerpo de `if` sin llaves y 0 multilínea → borrado seguro de sentencias puras.
- **NO tocado a propósito (riesgo/valor):**
  - `responsive.css`: ~29 reglas muertas (mismos elementos inexistentes) PERO dispersas dentro de 20 media queries y una agrupada con una clase viva (`.user-name`). Son no-op (ajustan en breakpoints elementos que no existen) → se dejaron para no arriesgar romper la estructura de los `@media` por limpiar bytes muertos.
  - **A1 — sidebar del admin inaccesible en celular** (no hay botón ☰ que agregue `.sidebar.open`): bug funcional real en móvil, pero el owner pidió dejarlo por ahora.
  - `checkUsernameAvailability` (cliente): el chequeo de "usuario disponible" en el registro existe pero nunca se dispara → es una MEJORA pendiente (reconectarlo), no código muerto; se dejó intacto.
  - `syncPayout` (admin): función del botón "Sincronizar pago colgado" (banner revertido en #66); se dejó por ser útil e inofensiva.
- **Validado:** `node --check` OK en los 10 JS tocados; llaves balanceadas en `base.css`/`header.css`/`admin.css`. Net **−835 líneas** (46 ins / 881 del). Back NO necesita redeploy de lógica; es front → recargar la PWA y el panel (subir `CACHE_VERSION` del SW si se quiere forzar). Sin migraciones.

## Sesión 2026-06-25

### 78. JUGAYGANA lento → "Error de conexión": timeout corto + retry + mensaje claro
- **Causa (logs):** `ShowUsers timeout of 20000ms` 117× → al chequear saldo, JUGAYGANA tardaba 20s y colgaba al
  cliente → "Error de conexión" con el server arriba.
- **Fix:**
  - `lookupUserOrError` (ShowUsers) ahora usa **timeout 12s por-llamada** (antes el global de 20s). Es una LECTURA,
    debe fallar rápido. NO toca el global de login/createUser (que siguen en 20s).
  - El **retiro** (`/api/withdrawal/request`) ahora chequea saldo con `getUserBalanceWithRetry` (2 intentos) en vez
    de `getUserBalance` simple → el reintento entra la mayoría de las veces (JUGAYGANA es flaky).
  - Mensaje claro al cliente si falla: "La plataforma está demorada, esperá unos segundos" (HTTP 503), en vez de
    colgar y mostrar "Error de conexión".
- **No tocado:** los endpoints de DISPLAY de saldo (6436/6455/6919) — ya se benefician del timeout 12s; agregar
  retry ahí duplicaría la espera sin necesidad.
- **Validado:** `node --check` OK (server.js, jugaygana.js).

### 77. 2do bug igual al del retiro: install-bonus/claim `amountFmt is not defined` (376×) + análisis logs
- **Re-análisis de logs a fondo (a pedido del owner):** los 500 "Error del servidor" tenían DOS causas de código
  (mismo patrón: copiar la respuesta de un handler a otro y dejar una variable de otro scope):
  - `withdrawal/request: result is not defined` → **341×** (ya arreglado en #75).
  - `install-bonus/claim: amountFmt is not defined` → **376×** (ARREGLADO acá: usaba `amountFmt`, variable del
    handler de retiro; el correcto es `INSTALL_BONUS_AMOUNT`). El bono ES idempotente (reserva atómica antes de
    acreditar) → los 376 NO dieron bono doble; el usuario recibía el bono pero veía "error" → confusión, no pérdida.
- **"Error de conexión" random SIN deploy (lo aclaró el owner):** NO son reinicios (45 deploys ≈ 48 arranques, casi
  todos deploy). Es **JUGAYGANA lento**: `ShowUsers timeout of 20000ms` **117×** (~10/día) + `unable to verify the
  first certificate` (intermitente). Cuando una acción chequea saldo y JUGAYGANA tarda, el pedido se cuelga y el
  cliente corta → "Error de conexión" con el server arriba. PENDIENTE: bajar timeout + mensaje claro (a definir).
- **Validado:** `node --check` OK (server.js).

### 76. "Error de conexión" intermitente → diagnóstico por logs + graceful shutdown
- **Diagnóstico (logs EB Jun 14–25):** el server reinició **~48 veces en 11 días**. SIN crashes de código (0
  uncaughtException, sin stack traces), SIN errores de SMS/SNS. nginx: solo 6× 502 (durante reinicios). El
  `eb-engine.log` muestra muchísima actividad de deploy. Un deploy falló (Jun 23 19:48, `web.service exit-code 1`).
- **Causa:** los reinicios eran casi todos **deploys** (semana muy pesada de cambios). Como NO había **graceful
  shutdown**, EB mataba el proceso de golpe → los pedidos EN CURSO se cortaban → cliente veía "Error de conexión".
  No es bug de código ni de SMS.
- **Fix (código):** se agregó **apagado ordenado** en server.js (SIGTERM/SIGINT → `io.close()` + `server.close()`
  drena pedidos en curso, salida forzada a los 25s). Reduce muchísimo los "Error de conexión" en cada deploy.
- **Pendiente (config, lo hace el owner en consola EB):** activar **deploys rolling** (una instancia a la vez) para
  cero downtime. Y evitar deploys innecesarios. (Opción futura: reintento suave en el front para send-otp.)
- **Validado:** `node --check` OK (server.js).

### 75. FIX CRÍTICO retiro: 500 "Error del servidor" tras crear el pedido → solicitudes duplicadas + teléfono PY/AR
- **Incidente (moi1/moi2):** al solicitar retiro salía "Error del servidor" PERO la solicitud entraba (se creaba el
  PendingPayout + se mandaba "Recibimos tu solicitud"). El cliente reintentaba y se duplicaban las solicitudes
  (visto: el mismo $37.000 4 veces).
- **Causa (regresión #68):** la respuesta de `/api/withdrawal/request` todavía referenciaba `result.data` (el viejo
  `withdrawFromUser` que se eliminó al pasar a descontar-al-confirmar). `result` quedó undefined → ReferenceError →
  500, PERO DESPUÉS de crear el PendingPayout y mandar el mensaje. `node --check` no lo agarra (es runtime).
- **Fix:** se sacó la referencia a `result.data` de la respuesta. Además, **dedup**: si ya hay un retiro
  `pending_review` del MISMO monto creado hace <10 min, no se crea otro (devuelve éxito idempotente).
- **FIX teléfono PY/AR (mejora del #74):** `normalizePhoneKey` ahora saca el código de país + el "0" inicial
  (trunk PY/AR) + el "9" de móvil AR → el mismo número con 0 de Paraguay o 9 de Argentina cae en la MISMA clave
  (antes "últimos 10" no normalizaba el 0 → se colaba). Se actualizó también el chequeo de `verify-phone/send-otp`
  (faltaba, seguía por string exacto). Migración one-shot V2 (`migration_backfill_phonekey_v2_done`) que recalcula
  phoneKey de TODOS los verificados con la lógica nueva. Probado: PY con/sin 0 y AR con/sin 9 → misma clave.
- **PENDIENTE (#2 del owner):** "Error de conexión" intermitente al verificar teléfono / otras opciones → es un
  TIMEOUT (no un 500), probable lentitud de SMS (AWS SNS) o carga del server. Necesita logs para diagnosticar.
- **Validado:** `node --check` OK (server.js, security.js). Back necesita redeploy (corre la migración V2).

## Sesión 2026-06-24

### 74. Anti-multicuenta: email único + teléfono único robusto (clave normalizada)
- **Problema:** se creaban muchas cuentas con el MISMO email o el MISMO teléfono. Causa: (1) NUNCA se chequeaba
  email duplicado (ni en `register` ni en `register-quick`); (2) el SMS dejó de ser obligatorio al registrarse
  (commit "registro sin SMS") → el teléfono se verifica recién al retirar; y (3) el chequeo de teléfono era por
  STRING EXACTO → el mismo número en otro formato (+54.., 011.., con/sin 9) se colaba.
- **Decisión owner:** el registro queda SIN teléfono (se verifica al retirar, como ahora), PERO un número ya
  verificado por otro usuario NO se puede volver a verificar (números únicos por usuario) + bloquear emails duplicados.
- **Fix:**
  - **`phoneKey`** (nuevo campo en User): clave normalizada del teléfono = solo dígitos, últimos 10 (helper
    `normalizePhoneKey` en `security.js`). El MISMO número en distinto formato → misma clave.
  - Los 4 puntos que verifican teléfono (`register`, `change-password`, `change-password/pending`,
    `verify-phone/confirm`) ahora chequean unicidad por `phoneKey` (no por string exacto) y setean `phoneKey` al verificar.
  - **Email único:** `register` y `register-quick` ahora rechazan si el email (case-insensitive) ya está en otra
    cuenta. Solo valida si el cliente cargó email (es opcional). NO rompe las cuentas existentes que ya compartan email.
  - **Migración one-shot** `migration_backfill_phonekey_done`: rellena `phoneKey` en los usuarios con teléfono ya
    verificado, para que el chequeo funcione contra los existentes.
- **No tocado:** los lookups de login-por-teléfono / reset siguen por `phone` exacto (no son unicidad, y cambiarlos
  arriesgaba romper el login).
- **Validado:** `node --check` OK (server.js, User.js, security.js). Back necesita redeploy (corre la migración).

### 73. Reembolsos: ahora sobre el NETWIN/GGR REAL (no sobre cargas − retiros)
- **Hallazgo:** los reembolsos (diario/semanal/mensual) se calculaban sobre `cargas − retiros` (flujo de caja),
  NO sobre la pérdida real de juego. Pagaban de más (contaban como "pérdida" plata que el cliente tenía en saldo).
  Había un comentario "consultar NETWIN (misma fuente que referidos)" pero NUNCA se conectó: el `jugayganaUserId`
  se usaba solo para validar que la cuenta esté vinculada, y el cálculo seguía siendo depósitos − retiros locales.
- **Fix:** se conectó `referralRevenueService.getUserNetwinForDateRange(username, jgId, fromDate, toDate, label)`
  (ya existía, construida para reembolsos: consulta `royalty-statistics` de JUGAYGANA por rango de fechas y devuelve
  `totalGgr` = apostado − ganado). Ahora `netLoss = max(0, totalGgr)` = **pérdida REAL del juego** en el período.
  - **Status** (`/api/refunds/status`): 3 llamadas netwin en paralelo (daily/weekly/monthly). Si una falla → ese
    netLoss = 0 (no preview de más).
  - **Claims** (`/api/refunds/claim/{daily|weekly|monthly}`): usan netwin; si JUGAYGANA no responde → NO reembolsa
    (mensaje "no pudimos calcular tu pérdida, probá más tarde"), no paga a ciegas.
- **% sin cambios** (20/10/5 editables). El reembolso = % × netwin real.
- **Pendiente conocido (no pedido):** los períodos semanal y mensual se pueden SOLAPAR (semana pasada dentro del
  mes pasado) → doble reembolso (10%+5%) en esa franja. Se mencionó al owner; no se tocó.
- **Nota de carga:** el status ahora hace 3 consultas a JUGAYGANA (antes eran aggregates locales). El front NO
  pollea el status en loop (solo al abrir / tras reclamar / al vencer el contador), así que la carga es ocasional.
- **Validado:** `node --check` OK (server.js). Back necesita redeploy.

### 72. Premios del Fueguito EDITABLES desde el panel (Config['fireMilestones'])
- **Pedido:** poder armar/cambiar los premios del fueguito (días + montos + requisitos) sin tocar código.
- **Backend:** `FIRE_MILESTONES` pasó a ser editable: `getFireMilestones()` lee `Config['fireMilestones']`
  (normaliza/clampea/ordena/dedup por día; todos type:'cash'); si no hay config usa `FIRE_MILESTONES_DEFAULT`
  (10/20/30 días = $10k/$50k/$200k). Los 3 endpoints (status, claim, claim-reward) ahora hacen
  `await getFireMilestones()`. `nextReward` calculado del próximo hito (no hardcodeado).
  - Endpoints admin (solo admin general): `GET/POST /api/admin/fire-milestones`.
- **Panel:** card "🔥 Premios del Fueguito" en COMANDOS (al lado de reembolsos): tabla editable con día, premio $,
  requisito de carga $, en N días, descripción; botones agregar/quitar fila + guardar. `loadFireMilestones`/
  `addFireMilestoneRow`/`saveFireMilestones` en admin.js.
- **Nota:** todos los premios son EFECTIVO (se sacaron los bonos en #71). Requisito 0 = sin requisito de carga.
- **Validado:** `node --check` OK (server.js, admin.js). Back necesita redeploy; panel, recargar.

### 71. Se SACARON todos los bonos automáticos (queda el 100% recuperación Comunidad) + ruleta solo activos
- **Decisión owner:** sacar TODOS los bonos automáticos. Se mantiene SOLO la oferta `/sys_recover_100` (100% de
  recuperación de Comunidad, post-carga). Se mantienen también: premios en efectivo del fueguito (día 10/20/30),
  reembolsos, bono por instalar app.
- **Apagados (kill switches en código, reversibles poniendo el flag en false):**
  - **Estrategia por voto:** `BONUS_STRATEGY_DISABLED = true`.
  - **Inactividad** (bono % + regalo ticket alto): `INACTIVIDAD_DISABLED = true` (early-return en `_runInactividadTick`).
  - **Bonos % de reglas de notificación:** `CHARGE_BONUSES_DISABLED = true` en `notificationRulesService.activateChargeBonuses`
    (las notis de enganche siguen saliendo, pero ya NO crean PromoBonus). La estrategia por voto también lo usaba → doble apagado.
  - **Fueguito día 15** (bono en próxima carga): hito SACADO de `FIRE_MILESTONES` (quedan solo los de efectivo).
    La migración #70 (`migration_clear_fire_nextload_done`) ya limpia los `pendingNextLoadBonus` que quedaron.
  - (encuesta ya estaba apagada desde #57).
- **Ruleta diaria — solo CLIENTES ACTIVOS:** activo = MÁS DE 10 cargas reales (deposits, sin regalos/devoluciones)
  en los últimos 30 días (`_rouletteIsActiveClient`, const `ROULETTE_MIN_CARGAS_30D=10`). El status devuelve
  `eligible=appOk && active` (la card se oculta si no califica) + `needsActive`; el spin bloquea con 403 si no es activo.
  Fail-open ante error de DB (no castiga por un fallo de lectura).
- **Resultado:** ningún motor crea PromoBonus automático. Lo único que "regala" automático es la oferta de Comunidad.
- **Validado:** `node --check` OK (server.js, notificationRulesService.js). Back necesita redeploy.

### 70. El "bono 100% a clientes activos" era el FUEGUITO (hito día 15) → bajado a 30%
- **Diagnóstico:** el owner reportaba bonos del 100% a clientes ACTIVOS. Verificado que NINGÚN motor de bonos los
  crea (inactividad/notificaciones/estrategia/encuesta TODOS capean a ≤30%). El 100% salía del **FUEGUITO**: el hito
  `day:15` (`FIRE_MILESTONES`) era `type:'next_load_bonus'` = "100% en próxima carga", que ganan los clientes que
  mantienen la racha 15 días (activos). El sistema marca `pendingNextLoadBonus` y el agente aplica el 100% a mano.
- **Cambio (decisión owner):** el hito día 15 baja de **100% → 30%**. Es solo texto (el flag es booleano; el agente
  aplica el % manualmente): se cambió el `desc` del milestone, el mensaje de claim (server.js), el banner + confirm
  del agente (admin.js) y los textos del cliente (fire.js). El `/sys_recover_100` (oferta de "100% de recuperación"
  post-carga) es OTRA cosa, no se tocó (es editable desde COMANDOS).
- **Limpieza de pendientes:** migración one-shot `migration_clear_fire_nextload_done` que pone `pendingNextLoadBonus:
  false` a TODOS los que lo tenían pendiente → no se les aplica el 100% viejo. Corre una vez en el próximo deploy.
- **Validado:** `node --check` OK (server.js, admin.js, fire.js). Back necesita redeploy; panel/cliente, recargar.

### 69. FIX "Limpiar pagos viejos": ahora incluye pending_review y descarta TODOS
- **Problema:** el botón "🧹 Limpiar pagos viejos colgados" solo tocaba `paying`/`failed` y NO los `pending_review`,
  que son justo los que aparecen en el banner del chat → "no funciona". Además dejaba sin tocar los PENDING/sin-tx.
- **Fix:** `POST /api/admin/payouts/cleanup-old` ahora barre **pending_review + paying + failed** más viejos que
  `hours` (default 2, `0` = todos) y los **DESCARTA** (`cancelled`/dismissed) — salvo los que tienen transacción
  hgcash confirmada DONE, que quedan `paid` (silencioso). NO mueve plata ni devuelve fichas. El botón refresca el
  banner del chat abierto y avisa el resumen. Script `hgcash-cleanup-old-payouts.js` actualizado igual.
- **Validado:** `node --check` OK (server.js, admin.js, script). Back necesita redeploy; panel, recargar.

### 68. REDISEÑO retiros: descontar fichas al CONFIRMAR el pago (no al solicitar)
- **Problema:** el self-retiro descontaba las fichas al SOLICITAR; al rechazar había que DEVOLVERLAS con la lógica
  bonus/comunes, que fallaba seguido (devolvía mal / acuñaba saldo).
- **Nuevo flujo (decidido con el owner):**
  - **Solicitar (`/api/withdrawal/request`):** ya NO descuenta nada. Crea el `PendingPayout` con `deductAtPay:true`
    (chequea saldo solo como validación de UX). El saldo del cliente NO baja todavía.
  - **Confirmar (`/api/admin/payouts/:id/pay`):** helper nuevo `_deductChipsAtConfirm` descuenta las fichas AHORA
    (lee saldo → `withdrawFromUser` → verifica anti-fantasma que el saldo bajó). Solo si el descuento se CONFIRMA
    sigue el cash-out. Registra la `Transaction` de retiro recién acá.
    - **Saldo insuficiente (se jugó las fichas):** NO se paga; se marca `cancelled`, se manda mensaje EDITABLE al
      cliente (`/sys_withdrawal_insufficient`, vars `${amount}`/`${balance}`) y se CIERRA el chat (si el cliente
      escribe se reabre en "Abiertos"; si pide otro retiro va a Pagos). Helper `_notifyInsufficientAndCloseChat`.
    - **Pago hgcash falla DESPUÉS de descontar:** NO se devuelven fichas; nota interna "las fichas YA se descontaron
      ($X), pagá manual / reintentá". Igual en el webhook de error (`handlePayoutStatusWebhook`) si `deductAtPay+confirmado`.
  - **Rechazar (`/cancel`) con flujo nuevo:** si todavía no se descontó → NO devuelve nada (se acabó el bug). Si ya
    se había descontado (debitConfirmed===true, ej. cash-out falló) → devuelve el monto COMPLETO como fichas
    (devolución SIMPLE, sin split bonus/comunes).
  - **Pagar con otro banco (`/pay-other-bank`) con flujo nuevo:** también descuenta al confirmar antes de marcar pagado.
- **Compatibilidad:** los pagos VIEJOS (creados antes, con fichas ya descontadas) tienen `deductAtPay` falsy →
  mantienen el comportamiento previo (pagar = solo cash-out; rechazar = lógica vieja con split). No se re-descuentan.
- **Modelo:** `PendingPayout.deductAtPay` (Boolean, default false). Comando sembrado `/sys_withdrawal_insufficient`.
- **Panel:** `payPayout`/`payOtherBank` manejan la respuesta `{insufficient:true}` (toast claro + ocultan banner).
- **Validado:** `node --check` OK (server.js, PendingPayout.js, admin.js). Back necesita redeploy; panel, recargar.

## Sesión 2026-06-23

### 67. Botón "Limpiar pagos viejos colgados" en el panel (sin terminal) + script
- **Pedido:** el owner no maneja terminal → necesita limpiar los pagos viejos colgados con un clic.
- **Endpoint `POST /api/admin/payouts/cleanup-old`** (solo admin general): resuelve los PendingPayout viejos
  (paying/failed más viejos que `hours`, default 2h, máx 500): consulta hgcash y marca DONE→`paid` (SILENCIOSO,
  no re-avisa ni re-paga), ERROR/CANCELLED→`cancelled`. Los que siguen realmente pendientes (o sin token/tx) NO se
  tocan (se reportan en `pendingLeft`). NUNCA mueve plata.
- **Panel:** botón **"🧹 Limpiar pagos viejos colgados"** en el header de Movimientos hgcash (sección Comandos,
  admin general). Confirmación + toast con el resumen (pagados/descartados/pendientes). Función `cleanupOldPayouts()`.
- **Script equivalente** (para terminal): `scripts/hgcash-cleanup-old-payouts.js` (dry-run por defecto, `--apply`,
  `--no-verify`, `--hours=N`).
- **Validado:** `node --check` OK (server.js, admin.js). Back necesita redeploy; panel, recargar.

### 66. FIX URGENTE regresión de pagos: el banner resucitaba pagos viejos + pago no se confirmaba solo
- **Incidente:** tras #65, el banner de pago del chat pasó a mostrar pagos `paying`/`failed` (no solo
  `pending_review`). Resultado: aparecían pagos VIEJOS colgados (ej. "PAGO EN PROCESO $29.000") en el chat de un
  cliente, en cascada (al resolver uno aparecía otro viejo). Además el botón **"Reintentar pago"** en `failed`
  podía **RE-PAGAR un retiro viejo** (pérdida de plata). Y los pagos nuevos no se confirmaban solos: quedaban
  `paying` (el webhook de hgcash no llega — probable Cloudflare) y había que tocar "Sincronizar" a mano.
- **Fix:**
  - **Banner revertido a SOLO `pending_review`** (`loadPayoutBanner`): se quitó la rama paying/failed con los
    botones Sincronizar/Reintentar. El banner vuelve a mostrar únicamente el retiro actual a verificar, como antes.
    Elimina el riesgo de re-pago y la cascada de pagos viejos.
  - **Poller `_pollPayingPayouts` (server.js):** cada 45s (1er run a los 90s) consulta el estado real en hgcash
    (`getTransactionStatus`) de los pagos `paying` RECIENTES (últimas 2h) y, si están DONE, los confirma vía
    `handlePayoutStatusWebhook` (marca pagado + avisa + manda comprobante, TODO idempotente). Así los pagos se
    confirman SOLOS aunque no llegue el webhook, sin resucitar pagos viejos (>2h no se tocan).
  - **Re-chequeo rápido:** el endpoint `/payouts/:id/pay`, si el cash-out queda `paying`, dispara un poll a los 7s
    → el pago se confirma casi al instante sin esperar el poller.
- **OJO (acción del owner):** revisar si algún cliente recibió **doble pago** por el botón "Reintentar" (movimientos
  hgcash salientes duplicados al mismo CBU). "Sincronizar" NO movía plata (solo estado); "Reintentar" sí.
- **Causa de fondo (pendiente):** el webhook de estado de pago (`/api/hgcash/webhook` topic TRANSACTION_REQUEST) no
  llega → regla WAF "Skip" en Cloudflare para esa ruta. El poller es el respaldo mientras tanto.
- **Validado:** `node --check` OK (server.js, admin.js). Back necesita redeploy; panel, recargar.

### 65. Panel hgcash en TIEMPO REAL: saldo en vivo + actualización por socket + destrabe de pagos
- **Pedido (paso 3):** control de transacciones hgcash en tiempo real dentro de VipCargas, para que el agente no
  entre más a hg.cash.
- **Saldo en vivo:** endpoint `GET /api/admin/hgcash/balance` (solo admin general, cache 15s) que usa `GET /accounts`
  de hgcash (`balance`/`netBalance`/`status`). Widget "💰 Saldo hgcash" arriba de la tabla de movimientos +
  `loadHgcashBalance()`.
- **Tiempo real:** `_emitHgcashUpdate()` (server) emite `notifyAdmins('hgcash_movement')` cuando entra un movimiento
  nuevo (webhook) o se concreta una auto-carga. El panel escucha `socket.on('hgcash_movement')` → `hgcashLiveRefresh()`
  (throttle 2.5s, solo si el panel está visible; refresca movimientos página 1 + saldo). Además auto-refresco cada 25s
  mientras el panel está abierto (`startHgcashLive`), sin resetear la vista si el agente paginó (`window._hgcashPage`).
- **Destrabe de pagos colgados:** `GET /transaction/{id}/status` (hgcash) vía `hgcashPay.getTransactionStatus`.
  Endpoint `POST /api/admin/payouts/:id/sync` (withdrawer) que consulta el estado real y REUSA
  `handlePayoutStatusWebhook` para mapear (DONE→paid+aviso+comprobante; ERROR/CANCELLED→failed). En el panel, el banner
  de pago del chat ahora también muestra pagos `paying`/`failed` con botones **🔄 Sincronizar estado** (+ Reintentar/
  Otro banco/Rechazar/Descartar según estado). Función `syncPayout()`.
- **Sin romper nada:** el flujo `pending_review` del banner queda igual; solo se agrega la rama paying/failed. El saldo
  cachea 15s. Endpoints admin-only.
- **Validado:** `node --check` OK (server.js, hgcashService.js, admin.js). Back necesita redeploy; panel, recargar.
- **Limitación conocida (API hgcash):** NO hay listado de movimientos ENTRANTES por API (solo webhook) → la
  reconciliación de cargas depende de la confiabilidad del webhook (regla WAF "Skip" en Cloudflare para
  `/api/hgcash/webhook`). El saldo y los pagos salientes sí se consultan por API.

### 64. Comprobante de pago enviado COMO FOTO (rasterizado del PDF) + link al PDF oficial
- **Pedido:** que el comprobante (#63) le llegue al cliente como **foto** en el chat, no solo como link.
- **Cómo:** se baja el PDF (`hgcashPay.fetchReceiptPdf`), se **rasteriza la 1ª página a PNG** y se manda como
  mensaje `type:'image'` (data URL base64). Después se manda el **link al PDF oficial** (#63) como segundo mensaje.
  Si la foto no se puede generar, se manda solo el link (fallback).
- **Dependencia (OPCIONAL, sin riesgo de romper el deploy):** `mupdf@^1.27.0` — WebAssembly, **sin binarios nativos**.
  - Va en `optionalDependencies` → si fallara la instalación en EB, `npm ci` NO se cae (lo saltea).
  - `src/services/pdfImageService.js`: `pdfBufferToPng(buffer)` carga mupdf **lazy** con `import()` dinámico (mupdf es
    ESM) dentro de try/catch; ante cualquier error devuelve `null` → el caller manda el link. Nunca tira.
  - Probado localmente: PDF real → PNG válido; buffer inválido → null (fallback) sin romper. `npm ci --dry-run` OK
    (lockfile en sync). `node_modules` queda gitignoreado.
- **`server.js` `maybeSendPayoutReceipt`:** intenta foto (cap 4MB) y siempre manda el link; `data:image/png;base64`
  se renderiza en el chat del cliente (`public/js/chat.js` ya soporta imágenes data URL).
- **Validado:** `node --check` OK (server.js, pdfImageService.js, hgcashService.js). Back necesita redeploy
  (corre `npm ci` → instala mupdf).

### 63. Comprobante PDF automático al pagar un retiro (API hgcash)
- **Pedido:** cuando se confirma un pago (cash-out hgcash), mandarle al cliente el **comprobante PDF** automáticamente.
- **API:** `GET /transactions/{txId}/receipt` → `{ signedUrl }` (PDF, **vence en 1h**). El `{txId}` es el id de la
  TRANSACCIÓN real (≠ id del REQUEST que devuelve `POST /transactions`). Se resuelve con
  `GET /transaction-requests/{reqId}/transaction-id` → `{ transactionId }`, o viene en el webhook `transaction_associated`.
- **Implementación:**
  - `src/services/hgcashService.js`: nuevas `getTransactionIdForRequest(reqId)` y `getReceiptUrl(txId)`.
  - `PendingPayout`: nuevos `hgTxId` (id de transacción real) y `receiptSentAt` (idempotencia). Aclarado que
    `hgTransactionId` guarda el id del REQUEST.
  - `server.js`:
    - `handlePayoutStatusWebhook`: captura `p.transactionId` → `hgTxId`; en `DONE` dispara `maybeSendPayoutReceipt`.
    - `resolvePayoutTxId(payout)`: devuelve `hgTxId` o lo pide a la API con el reqId y lo cachea.
    - `maybeSendPayoutReceipt(payout)`: resuelve el txId (3 reintentos x4s por si tarda en asociarse), reclama
      atómico `receiptSentAt` (no duplica entre webhook DONE + pago inmediato) y manda al cliente un mensaje con un
      **link PERMANENTE nuestro** `/api/payout-receipt/:id`.
    - Endpoint PÚBLICO `GET /api/payout-receipt/:payoutId` (sin auth, clave = payout.id UUID): en cada visita resuelve
      un **signedUrl fresco** de hgcash y redirige (302). Así el link nunca queda vencido (la URL firmada dura 1h).
    - También se dispara en el camino DONE-inmediato del endpoint `POST /api/admin/payouts/:id/pay`.
  - El link se auto-linkea en el chat del cliente (`public/js/chat.js`). Pago por "otro banco" NO manda PDF (no hay
    transacción hgcash).
- **Validado:** `node --check` OK (server.js, hgcashService.js, PendingPayout.js). Back necesita redeploy.
- **PENDIENTE (paso 3):** panel hgcash en tiempo real (saldo en vivo `GET /accounts` + entrantes/salientes en vivo por
  socket + badge de estados + destrabe de pagos colgados `GET /transaction/{id}/status`).

### 62. FIX CRÍTICO doble/triple carga hgcash: 1 transferencia se acreditaba 2-3 veces
- **Incidente (VipAnto591):** un comprobante de $35.000 generó **3 cargas** (1 manual del agente + 2 automáticas).
  Confirmado en JUGAYGANA (depósitos 13:13:57 manual, 13:16:59 auto, 13:17:51 auto). **No es aislado:** el barrido
  de logs (6 días) mostró ~99 pares sospechosos y al menos otro caso DURO (VipBelen037, $30.000 cargado 3 veces).
- **Causa raíz (2 fallas que se combinan):**
  1. **El claim atómico protege documentos, no la plata real.** El movimiento se reclama por `movementId` y el
     comprobante por su `id`. Eso evita cargar 2 veces el MISMO documento, pero NO la misma TRANSFERENCIA cuando hay
     (a) **varios `BankMovement` de una sola transferencia** (hgcash reenvía con otro `id`, mismo `coelsaCode` — el
     webhook dedupea solo por `movementId`), y/o (b) **varios `Comprobante` matcheables** del mismo recibo (un
     comprobante duplicado igual se guardaba con `bankMatchStatus:'none'` → seguía siendo candidato). Cada movimiento
     agarra un comprobante distinto → ambos cargan, sin disparar el guard de ambigüedad.
  2. **La carga manual antes de que llegue el movimiento no protegía.** `hgcashConsumeOnManualDeposit` sólo mira
     movimientos que YA existen. Cuando el agente carga a mano y el aviso del banco llega después, se auto-carga igual.
- **Fix (idempotencia anclada en `coelsaCode` = el "DNI" único de cada transferencia + red de seguridad):**
  - **Modelo nuevo `HgcashCharge`** (`src/models/HgcashCharge.js`): índice ÚNICO en `chargeKey`. Candado atómico entre
    instancias (AWS EB multi-instancia).
  - **`hgcashAutoCarga` (server.js):** antes de acreditar reclama `chargeKey = coelsaCode || externalId`. Si ya existe
    (11000) → **NO recarga**, marca el movimiento `duplicate` y avisa. Una transferencia = una carga. Si la carga falla
    en JUGAYGANA, el candado se BORRA (deleteOne) para permitir reintento legítimo.
  - **Red de seguridad (mismo `hgcashAutoCarga`):** si ya hubo una carga del MISMO monto a ese usuario hace pocos
    minutos (config `duplicateGuardMinutes`, default 8), **no carga sola → `needs_review`** + aviso "verificá si son 2
    transferencias reales y cargá a mano". Cubre el caso manual-y-después-webhook (VipAnto591) y duplicados sin coelsa.
  - **Comprobantes `duplicate` excluidos de candidatos** en `hgcashMatchFromMovement` (`status: { $ne:'duplicate' }`).
  - **`hgcashConsumeOnManualDeposit`** ahora también consume movimientos `needs_review` (al cargar a mano se limpian).
  - **Estados nuevos** `duplicate` y `needs_review` en `BankMovement.matchStatus` y `Comprobante.bankMatchStatus`;
    badges + filtros en el panel (`admin.js`/`index.html`).
- **Para el agente:** en el 95% NADA cambia (carga automática igual). Sólo aparece un aviso nuevo "⚠️ POSIBLE
  DUPLICADO — revisá y cargá a mano" cuando hay monto repetido en ventana corta. La atribución del usuario sale del
  chat; un movimiento frenado se limpia solo si el agente carga a mano ese monto.
- **Reporte de afectados (one-shot, SOLO LECTURA):** `scripts/hgcash-duplicates-report.js` — agrupa `BankMovement`
  por `coelsaCode` y lista DEFINITIVOS (mismo coelsa cargado 2+ veces, con sobrante total a descontar) vs PROBABLES
  (mismo usuario+monto en ventana, a revisar). Correr: `node scripts/hgcash-duplicates-report.js`.
- **Mitigación inmediata recomendada:** poner hgcash en modo SOMBRA desde el panel hasta desplegar este fix.
- **Validado:** `node --check` OK (server.js, HgcashCharge.js, BankMovement.js, Comprobante.js, admin.js, script).
  Back necesita redeploy; panel, recargar.
- **PENDIENTE (próximos pasos pactados):** (2) comprobante PDF automático al pagar un retiro (API hgcash
  `GET /transactions/{id}/receipt`); (3) panel hgcash en tiempo real (saldo en vivo `GET /accounts` + entrantes/
  salientes en vivo por socket + destrabe de pagos colgados `GET /transaction/{id}/status`). NOTA: la API hgcash NO
  tiene listado de movimientos entrantes (sólo webhook) → la confiabilidad del webhook (regla WAF "Skip" en Cloudflare)
  es clave. Opción de fondo a evaluar: `checkouts` (links de cobro por cliente) eliminaría el matcheo de comprobantes.

### 61. FIX CRÍTICO retiro fantasma: el rechazo dejaba de acuñar saldo que el cliente nunca tuvo
- **Incidente:** un cliente pidió pago automático de $565.000 (lo tenía, se le pagó). Después solicitó
  $200.000 y $92.000 **sin tener fondos** (saldo real $991). Esos retiros igual generaron `PendingPayout`,
  y al darles **"Rechazar"** se le **devolvieron** $200.000 y $92.000 en fichas (DEPOSIT en JUGAYGANA) que
  hubo que sacar a mano. Capturas: JUGAYGANA mostraba DEPOSIT 200k/92k (la devolución) + WITHDRAW 200k/92k
  (la corrección manual), saldo siempre 991 → **no hubo descuento original**.
- **Causa raíz:** tras el pago grande, el saldo del listado **ShowUsers** de JUGAYGANA quedó **desactualizado
  (alto)**. Entonces (1) el chequeo de saldo de `/api/withdrawal/request` pasó con el saldo viejo, y (2)
  `jugaygana.withdrawFromUser` devolvió **falso éxito** (`WithdrawMoney` no chequea saldo; éxito = `success`
  o `transfer_id`) sin descontar nada. Se creó el `PendingPayout` **sin descuento real**. El **cancel
  re-acreditaba el monto completo a ciegas** (`depositToUser`), confiando en "el self-retiro ya descontó" →
  acuñaba fichas.
- **Fix (defensa en ambas puntas + flag de revisión; decisión owner: permitir pero marcar, no bloquear):**
  - **Al solicitar (`/api/withdrawal/request`):** tras `withdrawFromUser`, se relee el saldo
    (`getUserBalanceWithRetry`) y se exige que haya **bajado al menos el monto** (`debitConfirmed`). Se guardan
    `balanceBefore/balanceAfter/debitConfirmed` en el `PendingPayout`. Si no se confirma, **igual se crea** el
    pago pero queda marcado y se deja **nota interna** al agente ("verificá el saldo real antes de pagar; si
    rechazás, no se devuelven fichas solas").
  - **Al rechazar (`/api/admin/payouts/:id/cancel`):** si `debitConfirmed===false` → **NO devuelve fichas**;
    cancela y deja nota para devolver a mano si corresponde (`skippedRefund:true`). Pagos viejos
    (`debitConfirmed` null/undefined) **siguen con el comportamiento previo** (compatibilidad).
  - **Modelo `PendingPayout`:** nuevos campos `balanceBefore`, `balanceAfter`, `debitConfirmed` (default null).
  - **Panel (`adminprivado2026`):** el banner del retiro se pinta **rojo** + cartel "⚠️ Descuento NO confirmado"
    cuando `debitConfirmed===false`; el `confirm()` y el toast del rechazo aclaran que puede no devolver fichas.
- **Nota:** sólo cambia el camino de **rechazo** ante descuento no confirmado; **pagar** un retiro flageado no
  se bloquea (el agente verifica el saldo real). El riesgo de falso flag (lectura lenta) sólo cuesta que, si se
  rechaza ese retiro, la devolución se haga a mano.
- **Validado:** `node --check` OK (server.js, PendingPayout.js, admin.js). Back necesita redeploy; panel, recargar.

## Sesión 2026-06-22

### 60. Estrategia por voto reactivada (≤30%) + regalo ticket alto $3.000 + tablero de reactivación
- **Estrategia por voto (BonusStrategyConfig):** reactivada (estaba apagada en #57). Ahora **escalonada y
  capeada a 30%** (defaults 15% → 30%) y vigencia ≤2h. `BONUS_STRATEGY_DISABLED=false`; validación del POST
  `_step` capea percent ≤30 y duración ≤120min; el GET clampea para mostrar (por si quedó un singleton viejo
  50/100); modelo `BonusStrategyConfig` con `stepSchema` max 30 y defaults 15/30. El runtime ya estaba protegido
  por el cap de `activateChargeBonuses` (#58).
- **Regalo de reactivación TICKET ALTO ($3.000):** nuevo, dentro de `inactividadService`. Para clientes de
  ticket alto (ticket promedio ≥ `minTicketARS`, default $30.000) que dejaron de cargar ≥ `dias` (default 14):
  un **regalo de monto fijo ≤$3.000**, **máximo 1 vez por mes** (fireKey con mes ART), vigencia configurable
  (default 48h, máx 7d). Se entrega por **push** ("reclamá con soporte") y se registra como `PromoBonus`
  (`sourceRuleCode:'regalo_ticket_alto'`, `montoFijoARS`, percent 0). Si un cliente califica para el regalo,
  ese tick recibe el regalo en lugar del bono %. La agregación de inactividad ahora trae también total+cantidad
  de cargas (para el ticket promedio). Config en `inactividadConfig.regaloTicketAlto` (defaults + caps en
  `mergeInactividadConfig`, tope `REGALO_TA_MAX_ARS=3000`). Apagado por defecto.
- **Banner de bono:** `_getActivePromoBonus` ahora filtra `percent > 0` → los regalos (percent 0) no aparecen
  como "0%" en el banner de "% en la carga"; se entregan por push/soporte y se trackean aparte.
- **Tablero de seguimiento de reactivación:** nuevo `GET /api/admin/reactivacion/stats?days=` (solo admin
  general) que agrega TODOS los `PromoBonus` por `sourceRuleCode` y por día: **enviados** (creados),
  **reclamados** (status used), tasa de reclamo, activos, e **ingreso** (cargaMonto de los reclamados). En el
  panel, sección **Inactivos** → card "📊 Seguimiento de estrategias de reactivación" (tarjetas + tabla por
  estrategia + serie por día). Los regalos se reclaman con soporte (no se marcan used solos) → para esos se
  mira "Enviados". La sección Inactivos ahora también tiene la card "💎 Regalo para clientes de ticket alto"
  para activar/configurar; el input de % de la escalera y la vigencia se capean en la UI (30% / 2h).
- **Validado:** `node --check` OK (server.js, inactividadService.js, BonusStrategyConfig.js, admin.js).
  Back necesita redeploy.

### 59. Analítica de historias de influencer: conversión, retención y ranking por score combinado
- **Pedido:** análisis más detallado de historias por influencer — conversión por historia, retención por
  historia, y un **ranking de influencers** (mejor→peor) según retención de clientes fieles, ticket promedio,
  ROAS promedio y costo por click. Clave: una historia de un influencer puede ser rentable y otra del MISMO
  influencer no, así que se necesita ver historia por historia + el influencer agregado + el ranking.
- **Backend (`publisherAnalyticsService.js`):**
  - `getInfluencerStoryAnalysis` enriquecido: por historia (y en totales) ahora calcula **conversión**
    (registros→clientes), **clientes fieles** (≥5 cargas, count + %), **clientes activos** (cargaron ≤7d,
    count + %), **ticket promedio**, **clicks** y **CPC** (costo/clicks). Trackea la última carga por usuario.
  - Clicks: `CampaignClick` es por campaña (no por influencer) y TTL 90d → se atribuyen por ventana horaria
    igual que los usuarios; en historias de +90d puede no haber dato. Aclarado en la UI.
  - Nuevo `getInfluencerStoriesRanking(campaignCode)` + helper `_influencerScore(totals)`: score 0-100
    **combinado balanceado** (decisión owner): ROAS 35% + retención de fieles 30% + ticket 20% + CPC 15%.
    Normaliza cada métrica con topes fijos (`INF_ROAS_CAP=2`, `INF_TICKET_CAP=50000`, `INF_CPC_CAP=2000`);
    CPC sin clicks → neutro 0.5 (no castiga historias viejas). Ordena por score desc (desempate por neto).
- **Endpoint:** `GET /api/admin/influencer-stories/ranking?campaign=CODE` (adminMiddleware).
- **Panel (`adminprivado2026`):**
  - Tabla de historias (modal 📖 Historias) ampliada con columnas Conv. / Fieles / Activos / Ticket / CPC,
    en filas, "antes de la 1ª historia" y total.
  - Pestaña "🎬 Por influencer" → botón **"🏆 Ranking por historias"** que abre `influencerRankingModal`:
    tabla **ordenable** por cualquier columna (score, ROAS, fieles, activos, ticket, CPC, conversión, clientes,
    neto, #historias), con medallas 🥇🥈🥉 y el desglose del score. Funciones `openInfluencerRanking`/
    `rankSortBy`/`renderInfluencerRankingTable`/`closeInfluencerRankingModal`.
- **Validado:** `node --check` OK (server.js, publisherAnalyticsService.js, admin.js). Back necesita redeploy.

## Sesión 2026-06-21

### 58. Reembolsos vueltos a 20/10/5 (editables) + tope global 30% en TODO bono + limpieza de bonos viejos
- **Reembolsos:** el owner pidió **volver a 20% diario / 10% semanal / 5% mensual** (revierte el 8/3/3 de la #56),
  PERO manteniendo la edición desde el panel. Solo se cambió `REFUND_PCT_DEFAULTS` a `{20,10,5}` en server.js
  (+ fallback en refunds.js y placeholders del HTML). El mecanismo de Config `refundPercents` + card del panel
  (solo admin general) queda igual: si el owner nunca toca el panel, rige 20/10/5.
- **Tope global de bono 30%/2h:** `notificationRulesService.activateChargeBonuses` (el 3er punto que crea
  PromoBonus, usado por reglas de notificación con chargeBonus) ahora clampea `percent ≤30` y `durationMinutes ≤120`.
  Con esto, los TRES puntos que crean bonos quedan capeados: inactividad (≤30/2h), encuesta (bono apagado),
  activateChargeBonuses (≤30/2h). No queda ningún motor que pueda dar >30%.
- **Limpieza de bonos viejos (one-shot):** migración en `initializeData` (flag `migration_clear_old_promobonus_done`)
  que VENCE todos los `PromoBonus` activos al arrancar. Como todos los PromoBonus son automáticos (los bonos
  manuales del agente van directo a JUGAYGANA), esto deja la pizarra limpia: se sacan los 50%/100% viejos de
  encuesta/estrategia y el motor capeado de inactividad los repuebla. Corre UNA sola vez; los bonos nuevos no se tocan.
- **Reactivación de gente:** el motor de Inactividad ES la herramienta de reactivación (push + bono al que no
  carga hace ≥7d), ya capeado a 30%/2h. No se agregó otro motor: el tope 30% aplica a cualquier bono automático.
- **Validado:** `node --check` OK (server.js, notificationRulesService.js, refunds.js). Back necesita redeploy.

### 57. Estrategia de bonos reordenada: bono SOLO a inactivos (no carga ≥7d), ≤30% y ≤2h
- **Pedido del owner:** hoy se da mucho bono automático a gente ACTIVA y los bonos duran "miles de minutos"
  (caso visto: 50% · vence en 3774 min · "regla inactividad"). Querían: gente ACTIVA (cargó hace <7d) NO recibe
  bono automático, solo notificaciones de enganche según su plan; gente INACTIVA (no carga hace ≥7d) sí, pero
  bono **≤30%** y reclamable **≤2h** (después desaparece el botón solo).
- **Decisiones (vía preguntas):** escalera **7d → 30%** y **14d → 30%** (sin regalo); **apagar** los bonos de
  los motores que apuntan a gente activa (encuesta + estrategia por voto).
- **Motor de inactividad (`src/services/inactividadService.js`) — reescrito:**
  - Segmenta por **última CARGA real** (Transaction type:'deposit', excluye regalos/devoluciones), NO por último
    ingreso (`lastLogin`) como antes. Inactivo = su última carga fue hace ≥ `minDias`. Una sola agregación.
  - **Topes duros en código:** bono `MAX_BONUS_PERCENT=30`, vigencia `MAX_VIGENCIA_HORAS=2` (clampea aunque la
    config diga más). `fireKey` ahora usa el día de la última carga (si vuelve a cargar y se ausenta, reinicia).
  - Recibe el modelo `Transaction` (server.js `_runInactividadTick` lo pasa). Mensajes cambiados a "hace X días
    que no cargás… dura 2 horas".
- **Defaults/caps de config (`server.js`):** `INACTIVIDAD_DEFAULTS` ahora 7d/14d a 30% y `bonoVigenciaHoras:2`.
  `mergeInactividadConfig` clampea `percent ≤30` y `bonoVigenciaHoras ≤2` (constantes `REFUND_INACT_MAX_PCT=30`,
  `REFUND_INACT_MAX_VIG_HORAS=2`). La card de stats de Inactivos ahora cuenta por **última carga** (coherente).
- **Apagados (bonos a gente activa):**
  - **Encuesta (`encuestaService.cohortWeek`):** se quitaron los slots de BONO (`bDays = []`). La encuesta ahora
    manda SOLO incentivos de enganche ("jugá, divertite, estamos cargando"). Reversible: volver a `bonusDays(bonoN)`.
  - **Estrategia de bonos por voto (`_runBonusStrategy`):** neutralizada con `BONUS_STRATEGY_DISABLED=true`
    (early-return). El panel/endpoints quedan; no dispara bonos.
- **Las "notificaciones normales por plan"** (reglas PLAN-ACTIVO/NORMAL/SUAVE en notificationRulesService) ya eran
  `bonus:none` (puro enganche) → se mantienen como están. No hay otro motor automático de bono.
- **OJO (config existente):** los topes (30%/2h) se aplican solos al leer la config aunque en producción haya
  quedado la vieja (50%/72h). Pero los **pasos** guardados (ej. si había un 3er paso de regalo $5.000 a 30d) se
  conservan hasta que el owner entre a la sección **Inactivos** y guarde, o se fuerce. Los bonos YA creados
  (ej. el de 50%/63h) siguen vigentes hasta vencer/usarse — los NUEVOS ya salen capeados.
- **Validado:** `node --check` OK (server.js, inactividadService.js, encuestaService.js). Back necesita redeploy.

### 56. Reembolsos: bajados a 8/3/3 + porcentajes EDITABLES desde el panel (solo admin general)
- **Pedido:** bajar los reembolsos (eran 20% diario / 10% semanal / 5% mensual) a **8% diario, 3% semanal,
  3% mensual**, y poder cambiarlos fácil desde el panel sin tocar código (solo el admin general).
- **Backend (`server.js`):** los % dejan de estar hardcodeados. Nuevo `Config['refundPercents']` con helper
  `getRefundPercents()` (defaults `{daily:8, weekly:3, monthly:3}`, clamp 0-100). Lo usan `/api/refunds/status`
  y los 3 claims (`/api/refunds/claim/{daily|weekly|monthly}`) → el monto y el campo `percentage` salen del
  config. Nuevos endpoints **`GET/POST /api/admin/refund-percents`** (authMiddleware+adminMiddleware **+ check
  explícito `role==='admin'`** → SOLO admin general; depositor/withdrawer/comunidad reciben 403).
- **Cliente (`public/js/refunds.js` + `index.html`):** los % del modal salen ahora de `status.percentage`
  (no hardcodeados). Se sacaron los "20%/10%/5%" estáticos de los tooltips y los botones del modal unificado
  ahora tienen `<span id="unified*Pct">` que `updateRefundLabels()` actualiza con el valor real.
- **Panel (`adminprivado2026`):** nueva card "🎁 Porcentajes de reembolso" en COMANDOS (se oculta si no sos
  admin general, igual que la card de hgcash). Funciones `loadRefundPercents()`/`saveRefundPercents()`.
- **Nota:** al estar en Config, el valor sobrevive a redeploys. Si nunca se setea, usa los defaults 8/3/3.
- **Validado:** `node --check` OK (server.js, admin.js, refunds.js). Back necesita redeploy; front, recargar.

### 55. FIX Comunidad: re-aviso cuando un cliente derivado vuelve a escribir
- **Síntoma:** al derivar a alguien a Comunidad llega el aviso + badge, pero si el agente lo atiende una vez y
  pasa a "Abiertos", cuando ese cliente responde NO vuelve a avisar → el chat se pierde y se generan demoras
  en Comunidad porque el agente está respondiendo en "Abiertos".
- **Fix backend (`server.js`):** nuevo helper `maybeNotifyComunidadActivity(userId, username)` — cuando un
  cliente cuyo `ChatStatus.status==='comunidad'` manda un mensaje (rama HTTP `/api/messages/send` y socket
  `send_message`), emite `notifyAdmins('comunidad_activity', {userId, username})`. Fire-and-forget, no frena
  la entrega del mensaje.
- **Fix panel (`admin.js`):** nuevo handler `socket.on('comunidad_activity')` → si el agente (admin/comunidad)
  NO está en la pestaña Comunidad, re-avisa (badge + sonido + toast). `bumpComunidadAlert(userId, kind)` ahora
  cuenta **chats distintos** (Set `_comunidadSeenUsers`, no infla con un cliente que escribe mucho) y tiene
  **throttle de 3s** en el aviso sonoro. La derivación pasa `(userId,'derive')`; la re-actividad `(userId,'activity')`.
  Al entrar a la pestaña Comunidad se limpia el set.
- **Validado:** `node --check` OK (server.js, admin.js). Back necesita redeploy; front, recargar el panel.

## Sesión 2026-06-20

### 54. FIX rol comunidad: se deslogueaba al dar F5 / recargar la página
- **Síntoma:** el Admin Comunidad perdía la sesión al refrescar (F5) o reiniciar la página y tenía que
  loguearse de nuevo. Con admin/depositor/withdrawer/publisher_admin NO pasaba (quedaban logueados).
- **Causa raíz:** la persistencia de sesión del panel va por la cookie httpOnly `admin_api_session`. Había
  DOS listas de roles que omitían `comunidad`:
  1. **Login** (server.js L3128 normal y L3870 por OTP): la cookie solo se seteaba para
     `['admin','depositor','withdrawer','publisher_admin']` → comunidad nunca recibía la cookie.
  2. **`GET /api/admin/me`** (L3299, el endpoint que rehidrata la sesión al cargar la página): rechazaba a
     `comunidad` (403) aunque tuviera cookie → logout igual.
- **Fix:** se agregó `'comunidad'` a las 3 listas (login, login-OTP, /api/admin/me). Ahora recibe la cookie
  al loguearse y `/api/admin/me` la acepta → la sesión sobrevive al F5 como el resto de los roles admin.
- **Validado:** `node --check` OK (server.js). Back necesita redeploy.

### 53. FIX pago automático hgcash: 403 "No tienes acceso a esta cuenta" al cambiar de cuenta/token
- **Síntoma:** tras cambiar de cuenta hgcash (token nuevo en `HGCASH_API_TOKEN`), el pago directo
  automático (cash-out) fallaba con `HTTP 403 {"error":"No tienes acceso a esta cuenta"}`.
- **Causa raíz:** el cash-out manda el `accountId` de NUESTRA cuenta a debitar, que vivía cacheado en
  `Config['hgcash'].accountId`. Ese valor era de la cuenta VIEJA y el token nuevo no tiene acceso a ella.
  Trampa que dejaba clavado: (1) `ensureHgcashAccountIdSaved` solo guardaba `if (!cfg.accountId)` → NUNCA
  sobreescribía el viejo, aunque entraran movimientos de la cuenta nueva; (2) el panel NO tiene campo para
  editar/limpiar el `accountId` (solo accountName/cbu/mode/window/enabled) → no se podía corregir desde la UI;
  (3) `resolveHgcashAccountId` priorizaba `cfg.accountId` (viejo) sobre los movimientos recientes.
- **Fix (fuente de verdad = el token):** se usa el endpoint `GET /accounts` de hgcash (lista las cuentas a
  las que el TOKEN actual tiene acceso) para resolver el `accountId`. Así, al cambiar de cuenta/token, se
  actualiza solo y nunca más salta el 403.
  - `src/services/hgcashService.js`: nueva función `getAccounts()` (GET /accounts, Bearer del token).
  - `server.js` `resolveHgcashAccountId({force})`: 1) pregunta a la API y elige la cuenta por moneda
    (`cfg.currency`, default ARS) + estado "Operativa", y la cachea en config; 2) fallback al `accountId`
    cacheado; 3) fallback al último `BankMovement`. `force:true` ignora el cache (para reintentar tras 403).
  - `server.js` `POST /api/admin/payouts/:id/pay`: auto-recuperación — si el cash-out devuelve **403**,
    fuerza re-resolver el accountId desde la API y reintenta UNA vez con la cuenta correcta. El `externalID`
    es el mismo (= payout.id) → idempotente, no paga dos veces aunque el primer intento hubiera entrado.
- **Nota:** no requiere acción manual del owner — con el token nuevo en SSM, el accountId correcto se
  resuelve solo en el próximo pago. (Opcional pendiente: exponer el accountId en el panel para visibilidad.)
- **Validado:** `node --check` OK (server.js, hgcashService.js). Back necesita redeploy.

## Sesión 2026-06-19

### 52. FIX CRÍTICO rol comunidad: faltaba en enum Message.senderRole (rompía responder/cerrar/etc.)
- **Síntoma:** el Admin Comunidad no podía responder mensajes ni operar; error "Validación: `comunidad` is not a
  valid enum value for path `senderRole`" y toasts "[object Object]".
- **Causa raíz:** `Message.senderRole` tenía enum `['user','admin','depositor','withdrawer','system']` SIN `comunidad`.
  Los mensajes se guardan con `senderRole: req.user.role` / `socket.role` (server.js L5340, L7157, L11337), así que
  cualquier acción del comunidad que cree un mensaje (responder por socket/HTTP, cerrar chat) fallaba la validación.
- **Fix:** agregado `'comunidad'` al enum `Message.senderRole`.
- **Auditoría completa (pedida por el owner):** se revisaron TODOS los enums de TODOS los modelos. Los únicos campos
  de ROL son `User.role` (ya con comunidad), `Message.senderRole` (corregido) y `Message.receiverRole`
  (`['user','admin']`: comunidad nunca es receptor → ok). `Transaction.adminRole` no tiene enum. Los 3 únicos
  guardados dinámicos de rol (L5340/L7157/L11337) quedan cubiertos. Verificado a mano cada acción del comunidad
  (responder socket/HTTP, depósito, bonus, cargar saldo/info, cargar mensajes, CBU, cerrar chat, derivar) → todas OK.
- **Validado:** `node --check` OK (server.js, Message.js).

### 51. FIX devolución de bonus suelto + retiro mínimo $4.999
- **Bug (devolución como fichas en vez de bonus):** si el cliente tenía un BONUS SUELTO (botón Bonus / fueguito,
  `type:'bonus'`) y lo quiso retirar, al rechazar volvía como fichas normales. Causa: la detección solo miraba la
  última CARGA (`type:'deposit'` con campo `bonus>0`); un bonus suelto es `type:'bonus'` y además se guarda **sin
  `userId`** (solo `username`).
  - **Fix:** la detección del "último crédito" ahora considera `type` ∈ `['deposit','bonus']` y busca por
    `userId` **O** `username`. Si el último crédito es `type:'bonus'` → todo ese monto es bonus; si es carga con
    bonus → el campo `bonus`. Capeado al monto del retiro. (server.js, endpoint `payouts/:id/cancel`.)
- **Retiro mínimo $4.999:** no se puede solicitar un retiro menor a $4.999.
  - Backend: `/api/withdrawal/request` y `/api/movements/withdraw` ahora exigen `>= 4999`.
  - Frontend (`withdraw.js` + `index.html`): validación del form a $4.999, `min` del input, y el cartel de saldo
    bajo ahora dice "El retiro mínimo es de $4.999". (La carga manual del agente NO tiene este límite.)
- **Nota:** el cliente del caso reportado ya recibió la devolución vieja (como fichas); el fix aplica de acá en más.
- **Validado:** `node --check` OK (server.js, withdraw.js).

### 50. FIX rol comunidad: "Error cargando mensajes" / no veía chats
- **Síntoma:** el Admin Comunidad veía la LISTA de chats pero al abrir uno daba "Error cargando mensajes" (cruz roja)
  y el tiempo real no funcionaba.
- **Causa:** varios chequeos de rol en server.js usaban el array literal `['admin','depositor','withdrawer']` SIN
  `comunidad` → 403 en cargar mensajes y al traer info del usuario, y el socket no lo trataba como agente.
- **Fix:** se reemplazaron TODAS las ocurrencias de `['admin','depositor','withdrawer']` por
  `['admin','depositor','withdrawer','comunidad']` en server.js. Cubre: `GET /api/messages/:userId` (L5171),
  `POST /api/messages/send` (L5326), `GET /api/users/:userId` (info del chat), cookie de panel, protección de
  borrado de admins, conteo de admins, y los 4 handlers de Socket.IO (authenticate/join_admin_room/join_chat_room/
  send_message). Ninguno da acceso a Pagos (eso sigue gateado por withdrawerMiddleware / checks de 'payments').
- **Validado:** `node --check` OK (server.js).

### 49. Oferta "100% recuperación" post-carga + etiqueta "NO Comunidad" + fix SLA auto-carga + fix UI pestañas
- **Mensaje de recuperación tras carga:** después de una carga (manual `/api/admin/deposit` o automática
  `hgcashAutoCarga`) se envía un mensaje ofreciendo el 100% de recuperación para que entre a la Comunidad.
  Editable desde COMANDOS: **`/sys_recover_100`** (si se vacía, no se envía). Helper `maybeSendRecoveryMessage(user)`.
  - **Anti-spam:** NO se envía si el cliente tiene la etiqueta `comunidad` (ya está) o `no comunidad` (ya dijo que no).
    En ese caso solo recibe el mensaje normal de depósito.
- **Etiqueta predefinida "NO Comunidad":** botón rápido **"+ NO Comunidad"** al lado de "+ Comunidad" en el chat,
  para marcar a quien no quiere entrar y dejar de ofrecerle. Chip gris en la lista (vs verde de 'comunidad').
- **Fix SLA (Demoras):** cuando un comprobante se auto-cargaba, el chat quedaba como "sin respuesta" con demoras
  largas (la carga es automática, no la tomaba como respuesta). Ahora `hgcashAutoCarga` llama a `delayClockResolve`
  (responded:true, via:'auto_carga') al acreditar → frena el reloj. La carga manual ya lo hacía (L6205).
- **Fix UI pestañas de Chats:** con 4 pestañas (Abiertos/Comunidad/Cerrados/Pagos) la última quedaba tapada y no se
  podía scrollear. CSS `.tabs` ahora tiene `overflow-x:auto` y `.tab-btn` `flex:0 0 auto` + `white-space:nowrap`
  (cada pestaña a su ancho, la fila scrollea horizontalmente).
- **Validado:** `node --check` OK (server.js, admin.js).

### 48. Botón "Descartar" para limpiar pagos pendientes viejos (sin avisar ni devolver)
- **Caso:** quedaron `PendingPayout` viejos en `pending_review` (de cuando el pago automático no andaba y se
  dio la orden de NO marcarlos). Ya se pagaron en su momento y el cliente siguió jugando. No sirve "Pagar con
  otro banco" (avisaría al cliente) ni "Rechazar" (devolvería fichas que no corresponden).
- **Solución:** botón **🗑️ Descartar** en el banner del retiro, **solo visible para el admin general**. Endpoint
  `POST /api/admin/payouts/:id/dismiss` (withdrawerMiddleware + check `role==='admin'`): marca el payout
  `cancelled` con `paidVia:'dismissed'`, `chipsReturned:false` y nota de auditoría. **NO** devuelve fichas, **NO**
  llama a hgcash, **NO** envía ningún mensaje al cliente. Reclamo atómico desde `pending_review`/`failed`.
- **Uso:** abrir el chat de cada cliente afectado → el banner del retiro muestra "🗑️ Descartar" (solo admin) →
  confirma → el cartel desaparece sin avisar nada. Es para limpieza puntual de pagos viejos ya resueltos.
- **Validado:** `node --check` OK (server.js, admin.js).

### 47. Sección de chat "Comunidad" + rol "comunidad" + etiquetas en la lista de chats
- **Rol nuevo `comunidad`:** clon de `depositor` (mismas funciones: cargas, bonus, fire-bonus) + ve la sección
  Comunidad − NO ve Pagos. Agregado a: enum `User.role`, `ADMIN_ROLES`, `adminMiddleware`, `depositorMiddleware`
  (NO `withdrawerMiddleware`), `validRoles` (x3: crear/editar usuarios), `isAgent` (User.js), y al `<select>` de crear
  admin (index.html). Labels y detección de "rol admin" en el panel (`getMessageType`, `isAdminUser`, `getRoleLabel`).
- **Sección "Comunidad":** nuevo valor `status:'comunidad'` en `ChatStatus`. Pestaña al lado de Abiertos, visible solo
  para `admin` y `comunidad` (`setupRoleBasedUI`). Endpoint `POST /api/admin/send-to-community` (clon de send-to-payments):
  setea `status:'comunidad'`, manda mensaje editable `/sys_community` al cliente, emite `chat_moved → to:'comunidad'`.
  Botón "Derivar a Comunidad" (verde) en Abiertos para admin/depositor/comunidad; en la pestaña Comunidad el botón
  pasa a "Enviar a Abiertos" (sendToOpen).
- **Visibilidad backend** (`GET /api/admin/conversations`): depositor bloqueado de `payments` Y `comunidad`;
  comunidad bloqueado de `payments`; withdrawer solo `payments`. El pipeline ya soporta cualquier status.
- **Alerta visible:** al derivar a Comunidad, el agente comunidad (y admin) recibe sonido + toast + notificación del
  navegador + **badge rojo con contador en la pestaña Comunidad** (se limpia al entrar a la pestaña). Helpers
  `bumpComunidadAlert`/`renderComunidadBadge`/`clearComunidadAlert`. La alerta NO molesta a depositor/withdrawer.
- **Bloqueo de re-derivación:** si el cliente YA tiene la etiqueta `comunidad`, `send-to-community` devuelve 400 (decisión:
  la etiqueta se pone SOLO a mano con "+Comunidad"; derivar NO la agrega).
- **Etiquetas en la lista de chats (#6):** `GET /api/admin/conversations` ahora proyecta `tags`; `renderConversations`
  pinta los chips de etiqueta en cada tarjeta (verde si es 'comunidad', dorado el resto) — sin entrar al chat.
- **Mensaje editable `/sys_community`:** sembrado en `systemCmds` (si se vacía, no se envía, vía renderSystemCommand).
- **Sin romper nada:** un chat en Comunidad NO se reabre solo cuando el cliente escribe (el reopen solo aplica a `closed`);
  `send-to-open` lo devuelve bien a Abiertos. SLA: los chats de comunidad se tratan como cola 'cargas' y NO aparecen en
  "esperando ahora" (no se agregó al `$in`), sin romper el tracking existente.
- **Validado:** `node --check` OK (server.js, ChatStatus.js, User.js, admin.js).
- **Pendiente tuyo:** crear una cuenta con rol "Admin Comunidad" desde el panel; redeploy del back (siembra `/sys_community`
  y activa el endpoint); recargar el panel.



### 44. Movimientos hgcash: mostrar CBU origen + destino + usuario del pago
- **Pedido:** en la tabla de "Movimientos del banco" (sección Comandos/Config), al hacer un pago
  saliente sólo se veía el CBU de origen. Se quería ver origen Y destino, y a qué usuario se le pagó.
- **Back (`GET /api/admin/hgcash/movements`):** los `BankMovement` salientes (`direction:'Outbound'`)
  se enriquecen con el `PendingPayout` correspondiente (match por `externalId == payout.id` o por
  `hgTransactionId`) → se adjunta `payoutUsername` y, si faltan, `toCBU`/`toName` desde el payout.
- **Front (`loadHgcashMovements` + tabla en index.html):** nuevas columnas **Destino** y **CBU destino**;
  la columna **Usuario** ahora usa `matchedUsername` (cargas entrantes) o `payoutUsername` (pagos salientes).
  Tabla pasó de 8 a 10 columnas (colspans y min-width actualizados).

### 43. Comandos vacíos = NO enviar ese mensaje automático
- **Pedido:** hoy los comandos `/sys_*` (mensajes automáticos) sólo se podían editar; ahora, si se
  deja el comando VACÍO desde el panel, ese mensaje no debe enviarse.
- **Antes:** `renderSystemCommand` con respuesta vacía → caía al **fallback hardcodeado** (lo opuesto a lo pedido).
- **Ahora:** `renderSystemCommand(name, fallback, vars)` devuelve **`null`** si el comando EXISTE (activo)
  pero su `response` está vacío → el caller no crea ni emite el mensaje. Si el comando NO existe (instalación
  nueva pre-seed) sigue usando el fallback. Helper gemelo `resolveSysContent(cmd, fallback)` para los flujos
  que hacían `Command.findOne` directo.
- **Cubre:** `/sys_deposit`, `/sys_deposit_bonus`, `/sys_reminder`, `/sys_install_app`, `/sys_withdrawal`,
  `/sys_bonus`, `/sys_cbu` (omite el descriptivo, igual manda el CBU para copiar), `/sys_welcome`,
  `/sys_withdrawal_request` (igual mueve el chat a Pagos), `/sys_install_bonus`, `/sys_payout_paid`, y la
  carga automática hgcash (`/sys_deposit`). El CRUD ya guardaba `response: ''` sin problema.
- **Nota:** desactivar el toggle (isActive:false) sigue cayendo al fallback; lo que apaga el envío es DEJARLO VACÍO.

### 42. Mensaje "pago enviado" automático en el pago por API (hgcash) — editable /sys_payout_paid
- **Pedido:** que el pago automático por hgcash mande el mensaje de "pago enviado" (hoy se mandaba a mano con `/5`).
- **Cómo:** nuevo comando del sistema **`/sys_payout_paid`** (sembrado en `systemCmds`, editable desde Comandos).
  `notifyPayoutPaid` ahora renderiza ese comando (var `${amount}`); si se vacía, no envía nada.
- **Se dispara en:** webhook hgcash `DONE` (`handlePayoutStatusWebhook`), el caso en que el cash-out vuelve
  `DONE` en el acto desde `POST /payouts/:id/pay` (antes NO avisaba), y "Pagar con otro banco" (#41).
- **Migrá tu texto de `/5` a `/sys_payout_paid`** una vez (copiá el contenido en Comandos).

### 41. Rechazar pago = devolver fichas + botón "Pagar con otro banco"
- **Pedido:** al RECHAZAR un pago desde el panel, devolver al cliente las fichas que se le habían
  descontado (el self-retiro ya descuenta en JUGAYGANA). Y, como a veces se paga desde otro banco,
  agregar esa opción aparte (sin devolver fichas).
- **`POST /payouts/:id/cancel` (Rechazar):** reclamo atómico `pending_review|failed → cancelled` (anti doble
  devolución), luego re-acredita el monto en JUGAYGANA (`jugaygana.depositToUser` con `jugayganaUserId`),
  registra `Transaction` (`metadata.source:'payout_refund'`), emite `balance_updated` y nota admin-only. Si la
  devolución falla, deja nota "devolvé el saldo a mano" (no re-intenta para no duplicar). Devuelve `chipsReturned`.
- **`POST /payouts/:id/pay-other-bank` (NUEVO):** marca `paid` con `paidVia:'other_bank'`, SIN tocar hgcash y
  SIN devolver fichas; manda el aviso `/sys_payout_paid`. Botón "🏦 Pagar con otro banco" en el banner del chat.
- **Modelo `PendingPayout`:** nuevos campos `paidVia` ('hgcash'|'other_bank'), `chipsReturned` (bool), `refundTxId`.
- **Panel:** banner de pago ahora tiene 3 acciones: **💸 Pagar** (auto hgcash) · **🏦 Pagar con otro banco** ·
  **↩️ Rechazar (devolver fichas)**. Confirmaciones y toasts actualizados.

### 40. Etiqueta rápida "Comunidad" (1 clic) en el chat del panel
- Botón **"+ Comunidad"** al lado de "Agregar" en la barra de etiquetas del chat → `quickAddChatTag('Comunidad')`
  (carga el input y reusa `addChatTag`). Se normaliza a minúsculas en el back (queda `comunidad`), como el resto.

### 45. Devolución de fichas (#41) NO cuenta como ingreso/carga en reportes
- La devolución por retiro rechazado registra `Transaction type:'deposit'` con `metadata.source:'payout_refund'`
  (para auditoría). Para que esa plata —que nunca entró— no infle los reportes, se excluye `payout_refund` de:
  `publisherAnalyticsService` (agregado a `GIFT_SOURCES`), **Central → Ingresos** (`/api/admin/central/ingresos`)
  y **Estadísticas** (`/api/admin/datos`). El resto de queries de depósitos (reembolsos/fueguito) no se tocó.

### 46. Devolución de fichas dividida: bonus de la última carga vuelve como BONUS
- **Pedido:** al devolver las fichas (rechazo de pago), si la ÚLTIMA carga del cliente incluyó bonus,
  devolver esa porción como BONUS y el resto como fichas comunes.
- **Regla (acordada):** `bonusPart = min(bonus_de_la_última_carga, monto_retiro)` (capeado), `chipsPart = resto`.
  La parte fichas va por `jugaygana.depositToUser`; la parte bonus por `jugaygana.creditUserBalance`
  (mismo camino que un bonus normal → mantiene tratamiento de bonus en JUGAYGANA).
- **Seguridad del monto:** el TOTAL siempre = monto del retiro (no devuelve de más ni de menos).
  Dato del bonus: `Transaction.bonus` de la última `Transaction type:'deposit'` (refleja lo realmente acreditado).
- **Falla parcial (2 llamadas a JUGAYGANA):** cada parte con sus reintentos; si una falla, NO se reintenta a
  ciegas (no duplica) y queda **nota interna admin-only** detallando qué falta devolver a mano. `chipsReturned`
  sólo queda `true` si entraron AMBAS partes.
- **Reportes:** ambas partes se registran como `Transaction type:'deposit'` con `metadata.source:'payout_refund'`
  (+ `refundKind:'bonus'|'chips'`), así siguen excluidas de Ingresos/Estadísticas/analítica (#45).
- **Nota interna al agente:** en éxito detalla el split ("$X como BONUS + $Y en fichas"); en parcial, qué faltó.

- **Validado:** `node --check` OK (server.js, admin.js, PendingPayout.js, publisherAnalyticsService.js).
- **Para activar el pago automático real seguís necesitando `HGCASH_API_TOKEN` en SSM (sin cambios).**
- **Acordate de migrar el texto de tu comando `/5` a `/sys_payout_paid` desde Comandos.**

## Sesión 2026-06-17

### 38. Pago AUTOMÁTICO de retiros (cash-out hgcash), confirmado por el agente
- **Pedido:** que el retiro se pague automático al CBU del cliente, pero SIEMPRE verificado y
  confirmado antes por un agente. El agente confirma → se paga solo.
- **Flujo:** el self-retiro (ya descuenta JUGAYGANA) ahora crea un `PendingPayout` (status
  `pending_review`) con monto + titular + CBU/alias. En el chat del cliente aparece un banner
  "💸 RETIRO PENDIENTE: $X · titular · CBU/alias" con botones **Pagar** / **Rechazar**. Al confirmar:
  resuelve el CBU/CVU de 22 díg. (si vino alias, lo busca con `/alias-lookup`), llama a hgcash
  `POST /transactions` (cash-out) con `externalID = payout.id` (idempotencia) y `webhookUrl`. Estado:
  `paying` → webhook `DONE` → `paid` + aviso al cliente; `ERROR/CANCELLED` → `failed` + aviso admin.
- **Componentes:** `src/services/hgcashService.js` (createCashOut + lookupAlias, axios + Bearer
  `HGCASH_API_TOKEN`), `src/models/PendingPayout.js`, endpoints `GET /api/admin/payouts`,
  `POST /api/admin/payouts/:id/pay`, `/cancel` (withdrawerMiddleware), rama TRANSACTION_REQUEST en
  el webhook `/api/hgcash/webhook` (`handlePayoutStatusWebhook`), auto-captura del `accountId` desde
  los movimientos. Banner + funciones `payPayout`/`cancelPayout` en el panel.
- **Para activar:** cargar `HGCASH_API_TOKEN` (token `cash_...` del dashboard hgcash) en SSM. Sin él,
  el botón avisa "pago automático no configurado, pagá manual" (dormido, no rompe nada). El accountId
  se auto-captura del primer movimiento entrante (o se setea en config).
- **Seguridad:** el AGENTE es el filtro (verifica y confirma cada pago); reclamo atómico
  pending_review→paying (no doble pago); idempotencia por externalID. El saldo en JUGAYGANA ya se
  descontó en el self-retiro.
- **Validado:** `node --check` OK (server.js, hgcashService.js, PendingPayout.js, admin.js).

### 37. hgcash: match por N° de transacción == coelsa (funciona con CUALQUIER banco)
- **Problema:** comprobantes de otros bancos (ej. BNA) no auto-cargaban. Causa: muchos comprobantes
  muestran el DESTINATARIO pero NO el nombre del que ENVÍA → el match por "nombre de origen" fallaba.
  Además la cuenta destino real ("LA DELFI S.R.L." / alias URBANATRADE) no coincidía con la config vieja.
- **Hallazgo clave:** el comprobante trae "Número de transacción" y el movimiento del banco trae el
  MISMO valor en `coelsaCode` (ej. `3D5W612E6Z8WR04Q2GXYWR`). Es un match DEFINITIVO.
- **Fix:** nuevo `_comprobanteMatchesMovement(comprobante, movement, cfg)` con 2 criterios (además del
  monto): (1) **N° de transacción del comprobante == coelsaCode/externalID del movimiento** (definitivo,
  no necesita el nombre del remitente ni la config de cuenta → sirve para cualquier banco); (2) fallback
  por **nombre de origen + destino consistente** (el destino se valida contra el `toName`/`toCBU` REAL del
  movimiento, no contra la config → funciona con cualquier cuenta hgcash). Ambos matchers (desde
  comprobante y desde movimiento) usan este helper. Se quitó la dependencia de la config `accountName`.
- **Limitación:** si un comprobante NO muestra ni el N° de transacción ni el nombre del remitente, queda
  manual (no hay clave común confiable). Cubre la gran mayoría de transferencias por CBU/CVU (traen coelsa).
- **Validado:** `node --check` OK. Para probar: transferencia NUEVA + comprobante (la vieja $174.000 que
  quedó pendiente, cargala manual: reenviar el comprobante lo detecta como duplicado, correctamente).

### 36. Causa raíz de "auto-carga falla pero manual funciona": el lookup flaky
- **Diagnóstico:** el error "JUGAYGANA está respondiendo intermitente — el usuario existe pero no
  podemos confirmarlo" sale en `jugaygana.js:843-850`, en el **lookup** (ShowUsers) que `depositToUser`
  hace ANTES del DepositMoney. O sea: el depósito NUNCA se intentó → reintentar es seguro para ese caso.
  La carga manual usaba el mismo camino; funcionó por timing (JUGAYGANA es intermitente).
- **Fix de raíz:** `depositToUser(username, amount, description, jugayganaUserId=null)` ahora acepta el
  ID guardado y, si está, **saltea el lookup** y va derecho al DepositMoney (igual que ya hacía
  `creditUserBalance`). Auto-carga (hgcash) y carga manual (`/api/admin/deposit`) ahora pasan
  `user.jugayganaUserId` → muchísimas menos fallas por el lookup. Backward-compatible: si no hay ID,
  cae al lookup de siempre.
- **Sobre el re-envío del comprobante:** la dedup (hash de imagen) lo detecta como "ya usado" — eso es
  CORRECTO (anti-fraude). Por eso reenviar NO reintenta. La recuperación ante fallo es **carga manual**
  (que consume el movimiento, #35). Se ajustó el mensaje de fallo para indicar carga manual (sin sugerir
  reenviar el comprobante).
- **Validado:** `node --check` OK (server.js, jugaygana.js).

### 35. hgcash: carga manual consume el movimiento (anti doble-carga si JUGAYGANA falló)
- **Pedido:** si JUGAYGANA falla la auto-carga, el operador carga manual a ese usuario; al hacerlo,
  esa transferencia/foto debe quedar marcada como CARGADA, para que cuando JUGAYGANA se recupere NO
  se auto-cargue de nuevo (evitar doble carga).
- **Cómo:**
  - En `hgcashAutoCarga` ahora se registra en el movimiento `matchedUserId/Username/ComprobanteId`
    apenas matchea (antes solo en éxito/sombra) → el fallo recuerda a quién era.
  - Nuevo `hgcashConsumeOnManualDeposit(userId, username, amount)`: busca un movimiento matcheado a
    ese usuario, en `pending`/`error`, con el MISMO monto; lo marca atómicamente `manual_charged` +
    marca el comprobante `autoCharged`. Enganchado en `POST /api/admin/deposit` (carga manual del
    operador), fire-and-forget.
  - Estado nuevo `manual_charged` en BankMovement y Comprobante; badge en el panel ("Cargado manual ✓").
- **Resultado:** carga manual del mismo monto al mismo usuario → la transferencia hgcash queda
  consumida → la foto no vuelve a auto-cargar. (Requiere monto igual; si el operador carga otro monto,
  no consume — es a propósito, para no marcar mal.)
- **Validado:** `node --check` OK.

### 34. hgcash: fallo de auto-carga REINTENTABLE (no queda trabado en error)
- **Síntoma:** si JUGAYGANA falla al auto-cargar, el movimiento quedaba en `error` para siempre →
  reenviar el comprobante real no podía reintentar (el matcher solo mira `pending`).
- **Aclaración importante:** el matcheo NO usa la hora impresa en el comprobante (sólo monto + nombre
  de origen + cuándo llegó al sistema). El error fue 100% de JUGAYGANA, no del horario.
- **Fix:** helper `hgcashHandleChargeFailure` — ante un fallo de carga cuenta el intento
  (`BankMovement.chargeAttempts`) y, si no superó el tope (`HGCASH_MAX_CHARGE_ATTEMPTS=3`), devuelve el
  movimiento a `pending` (reintentable con el próximo comprobante) y el comprobante a `pending`. Pasado
  el tope → `error` (carga manual). Bandera `charged`: si la excepción ocurre DESPUÉS de acreditar
  (paso local posterior), NO se reintenta (evita doble carga).
- Movimientos viejos ya en `error` (pre-fix) no se auto-recuperan → cargar manual.
- **Validado:** `node --check` OK.

### 33. Dedup de comprobantes robusto: hash de imagen (re-envío detectado 100%)
- **Síntoma:** un comprobante reenviado al día siguiente NO se detectó como duplicado.
- **Causas:** (1) la huella de dedup dependía del N° de operación leído por la IA, y la lectura
  OCR puede VARIAR entre envíos (especialmente códigos largos tipo UUID) → huella distinta → no
  matchea; (2) posible base de datos distinta entre entornos (Render de prueba vs producción).
  **No hay TTL en `Comprobante`** — la verificación NO expira (es permanente).
- **Fix:** nuevo campo `Comprobante.imageHash` (SHA-256 de la imagen base64). El chequeo de
  duplicado ahora busca por **imageHash O dedupeKey** (`$or`), y se hace ANTES de la rama "sin N°
  de operación". Así, reenviar **la misma imagen** se detecta como duplicado al 100%, sin depender
  del OCR. (Sólo para imágenes `data:` base64 — capturas; para URLs https queda null.)
- Si no hay ni dedupeKey ni imageHash → status `no_key` + aviso "verificá a mano".
- **Nota auto-carga (confirmado):** el matcheo desde el comprobante usa `windowMinutes` (default 60):
  si la transferencia (movimiento del banco) tiene más de 60 min, NO matchea → no se auto-carga →
  queda para verificación manual del agente. Configurable.
- **Validado:** `node --check` OK.

## Sesión 2026-06-16

### 30. Fixes hgcash tras prueba real (matcheo por nombre + falso-duplicado + diagnóstico 403)
- **Contexto:** al probar, el comprobante se detectaba pero no cargaba. Los logs de webhook de
  hgcash + el payload real revelaron 3 cosas:
  1. **Webhook 403:** el webhook apuntaba a `vipcargas.com` (producción EB detrás de **Cloudflare**),
     que bloquea el POST del banco antes de llegar a Node. Además el código nuevo estaba en **Render**
     (otra URL). **Redis NO interviene.** → Para probar en Render: apuntar el webhook a la URL de Render
     + setear `HGCASH_WEBHOOK_SECRET`/`ANTHROPIC_API_KEY` en Environment de Render. En EB/producción:
     volver a vipcargas.com + cargar secrets en SSM + **regla WAF "Skip" en Cloudflare para
     `/api/hgcash/webhook`** (si no, 403).
  2. **El payload real de hgcash NO trae CBUs** (solo `fromName`/`toName`/`amount`/`status:"done"`/
     `externalID`/`id`/`direction`). El match por CBU jamás podía funcionar.
  3. **Falso "duplicado":** sin N° de operación, la IA usaba el CBU como N° → el CBU se repite → falsos
     duplicados.
- **Fixes (código):**
  - Dedup: el prompt de la IA aclara que `numero_operacion` NO es el CBU; la huella **ignora** un N° que
    sea un CBU (== CBU origen/destino o ≥18 díg.) y usa fallback `monto|nombre_origen|cbu|fecha`.
  - Matchers hgcash reescritos: match por **monto + NOMBRE de origen + ventana** con **guard de
    ambigüedad** (>1 candidato = no carga, manual) y sólo si el movimiento está **acreditado**
    (`status:"done"`, configurable). Destino confirmado por **nombre de cuenta** (o CBU si está).
    Helpers `_normName`/`_nameMatch`/`_statusAccredited`/`_comprobanteToOurBank`.
  - Config `hgcash`: nuevos `accountName` (toName de tu cuenta, para confirmar destino sin CBU) y
    `acceptStatuses` (default `['done']`). Panel: campo "Nombre de tu cuenta hgcash"; CBU pasa a opcional.
- **Validado:** `node --check` OK. Recomendado: probar en **modo sombra** hasta validar matches, después auto.

### 31. hgcash: match aunque el comprobante no muestre destino + logs de diagnóstico
- **Síntoma (prueba en Render):** webhook llega OK (HTTP 200), el movimiento se guarda pero queda
  "Pendiente" (sin match) → no carga. Causa probable: los comprobantes no traían datos de DESTINO
  (o fueron procesados por código viejo), y el match exigía confirmar el destino.
- **Fix:** nuevo helper `_destOkOrUnknown` — el match acepta cuando el destino confirma nuestra cuenta
  **o cuando el comprobante no muestra destino** (el webhook de hgcash ya prueba que la plata entró a
  NUESTRA cuenta; con monto + nombre de origen + ventana + guard de ambigüedad el riesgo es mínimo).
  Aplicado en ambos matchers. El comprobante-side ya no mal-etiqueta `toApiBank` cuando el destino es
  desconocido.
- **Logs nuevos** `[hgcash] movimiento SIN match...` / `comprobante SIN movimiento aún...` con resumen
  de candidatos (montos/nombres) para diagnosticar en los logs de Render.
- **Nota de entorno:** se prueba en Render (`vipcargasantino.onrender.com`), HTTPS válido y sin
  Cloudflare. La URL cruda de EB daba "fetch failed" (sin HTTPS en el 443). Producción seguirá en
  vipcargas.com + regla WAF "Skip" en Cloudflare.
- **Validado:** `node --check` OK.

### 32. hgcash: el COMPROBANTE es el disparador (no la transferencia sola)
- **Problema reportado:** tras una carga automática, una transferencia nueva cargaba **sin que el
  cliente mande comprobante** — el webhook agarraba un comprobante **viejo/sobrante** (mismo monto+
  nombre, dentro de los 60 min) y cargaba. Riesgo: cargar contra el comprobante de otro momento/usuario.
- **Fix:** el matcheo DESDE el comprobante (`hgcashMatchFromComprobante`) sigue con ventana completa
  (`windowMinutes`, default 60) y es el **disparador principal**. El matcheo DESDE la transferencia
  (`hgcashMatchFromMovement`) pasa a ser solo **red de seguridad** para el caso raro en que el
  comprobante llega segundos ANTES que el webhook: usa una ventana CORTA `raceWindowMinutes`
  (default 10, configurable, máx 120). Así una transferencia nueva NO carga contra comprobantes viejos.
- En la práctica el webhook llega antes que el comprobante (el cliente transfiere → saca captura →
  manda), así que el camino normal es el del comprobante. La carga ocurre cuando el cliente manda el
  comprobante y hay una transferencia pendiente que coincide.
- **Validado:** `node --check` OK.


### 29. Carga AUTOMÁTICA por banco con API (hgcash / Urbana) — NUEVO
- **Caso:** un banco (hgcash) tiene API; cuando un cliente transfiere a ese CBU y manda
  el comprobante, que la carga se haga sola. El otro banco (sin API) sigue manual.
- **API hgcash** (https://docs.hg.cash): webhook `account-movement` (push) firmado con
  HMAC-SHA256 en header `X-HG-Webhook-Signature: sha256=<hex>` sobre el body crudo, secreto
  configurable en el dashboard. Base URL `https://hg.cash/api/v1`, auth `Bearer cash_...`
  (sólo para consultas; el webhook no necesita token). Campos del movimiento: direction
  (Inbound/Outbound), amount, currency, fromCBU/fromCUIT/fromName, toCBU, coelsaCode, date, id.
- **Decisiones (owner):** matcheo por **monto + CBU origen + ventana 60 min**; arranca
  **apagado** y en **modo sombra** (detecta y avisa al admin SIN cargar) hasta habilitar auto.
- **Cómo funciona:**
  - Webhook `POST /api/hgcash/webhook` (sin authMiddleware): valida firma HMAC sobre el body
    crudo (se agregó `verify` en express.json → `req.rawBody`), guarda el movimiento en la
    colección nueva **`BankMovement`** (dedupe por `movementId`), responde 2xx rápido y matchea
    en segundo plano.
  - **Matcheo en cualquier orden:** desde el movimiento (`hgcashMatchFromMovement`) busca el
    comprobante; desde el comprobante (`hgcashMatchFromComprobante`, enganchado en
    `analyzeComprobanteFromMessage`) busca el movimiento. Match exacto = monto en centavos
    igual + `fromCBU`==`cbu_origen` (normalizado a dígitos, ≥18) + dentro de la ventana.
  - **Anti-doble-carga:** se reclama atómicamente el movimiento (pending→claiming) Y el
    comprobante antes de cargar.
  - **Carga (`hgcashAutoCarga`):** modo sombra → mensaje adminOnly "MATCH listo para cargar".
    Modo auto → `jugaygana.depositToUser` + Transaction (metadata.source 'auto_hgcash') +
    mensaje al cliente (/sys_deposit) + emit balance + aviso admin. Si falla, queda manual.
- **Config** en `Config['hgcash']` `{ enabled, cbu, accountId, mode, windowMinutes, currency }`.
  Endpoints admin (solo admin general): `GET/POST /api/admin/hgcash/config`,
  `GET /api/admin/hgcash/movements`. Panel: card "🏦 Banco automático (hgcash)" en la sección
  "Comandos y Configuración CBU" (CBU + modo sombra/auto + ventana + activar; muestra estado de
  firma/IA y la URL del webhook) + **tabla de movimientos del banco** (filtro por estado +
  paginación + badge de estado de match: pendiente/match-sombra/cargado/error) — solo admin general.
- **Para activarlo:** (1) en el dashboard de hgcash: setear webhook URL
  `https://vipcargas.com/api/hgcash/webhook` + generar secreto de firma; (2) cargar
  `HGCASH_WEBHOOK_SECRET` en SSM; (3) en el panel: cargar el CBU de hgcash + activar (arranca
  en sombra) → pasar a auto cuando confíe. Requiere también la IA de comprobantes activa
  (`ANTHROPIC_API_KEY`) porque el matcheo usa el comprobante. **Apagado por defecto: no carga
  nada hasta habilitarlo.**
- **Limitación:** sólo auto-carga si el comprobante muestra un CBU de origen legible (22 díg.).
  Si sólo muestra alias → queda manual (aviso al operador). Movimientos sin comprobante que
  matchee quedan `pending` para reconciliación manual.
- **Validado:** `node --check` OK (server.js, admin.js, modelos). Back necesita redeploy.

### 28. Lectura del CBU/titular de DESTINO en el comprobante (IA)
- La IA del comprobante ahora también extrae `cbu_destino`/`titular_destino` (campos
  `destCbu`/`destHolder` en Comprobante). Necesario para distinguir banco con API vs sin API
  en la carga automática (#28). Cambio aditivo, sin romper lo existente.

### 27. Registro de comprobantes con IA (anti-reutilización/estafa) — NUEVO
- **Caso:** clientes que reusan un comprobante ya usado por otro usuario (el user1
  pasa comprobante y carga; user2 —sin relación aparente— pide cargar con el MISMO
  comprobante). Se quería detectarlo automáticamente.
- **Cómo funciona:** cuando un cliente manda una IMAGEN por el chat, en segundo plano
  (fire-and-forget, cero impacto en la velocidad del chat) se manda a **Claude vision**
  que decide si es comprobante y extrae datos (N° operación, monto, CBU/alias origen,
  banco, fecha). Se guarda en la colección nueva **`Comprobante`** (permanente, sin TTL)
  y se busca duplicado por **huella** (`dedupeKey` = N° operación normalizado; si no hay,
  combo monto|cbu|fecha).
  - Duplicado de OTRO usuario → mensaje **adminOnly** en el chat: `🚨 COMPROBANTE YA
    UTILIZADO POR: @usuario …`. Duplicado del mismo cliente → aviso más suave.
  - No duplicado → aviso adminOnly `✅ Comprobante verificado — no es duplicado`.
  - No es comprobante (captura de error, foto cualquiera) → se registra liviano, SIN avisar.
  - Sin N° de operación legible → aviso "verificá a mano".
- **Modelo de IA:** `claude-haiku-4-5` (default, ~US$0,003 por comprobante). Configurable
  con env `COMPROBANTE_AI_MODEL`. Cliente vía **axios** (mismo patrón que JUGAYGANA, sin
  sumar dependencias nuevas).
- **Activación:** lee `ANTHROPIC_API_KEY` desde `process.env` (cargada por SSM en el
  bootstrap, igual que JWT_SECRET). **Si la key NO está, queda DORMIDO** (no analiza, no
  crea registros, no rompe nada). → Para activarlo: cargar `ANTHROPIC_API_KEY` en el
  SSM_PATH (AWS Parameter Store) y redeploy/restart.
- **Archivos:** `src/models/Comprobante.js` (nuevo), `src/services/comprobanteAiService.js`
  (nuevo), enganches en server.js (helper `analyzeComprobanteFromMessage` + 2 hooks: socket
  `send_message` y HTTP `/api/messages/send`, sólo `senderRole==='user'` && `type==='image'`).
- **Alcance:** sólo cubre imágenes que pasan por el chat de la app. Si el comprobante llega
  por otro canal (WhatsApp directo) no se ve. Pendiente ofrecido: verificación del lado del
  operador en el panel (subir imagen antes de cargar) — NO hecho aún (el owner eligió "solo chat").
- **Validado:** `node --check` OK. Back necesita redeploy + cargar la API key en SSM.

### 26. Etiquetas + notas internas en usuarios (panel admin)
- **Pedido:** poder etiquetar/anotar clientes (ej: `comprobante-duplicado`, `sospechoso`,
  `confiable`, `VIP`), filtrar usuarios por etiqueta y mandar difusiones push por etiqueta.
- **Modelo (`User`):** `tags: [String]` (indexado), `adminNotes` (texto), `tagHistory`
  (auditoría liviana: quién agregó/quitó qué y cuándo). Las etiquetas se normalizan en el
  backend (minúsculas, trim, espacios colapsados, máx 40 chars) para que guardado y filtro coincidan.
- **Backend (server.js):** filtro `?tag=` en `GET /api/admin/users`; `GET /api/admin/tags`
  (lista de etiquetas en uso); `POST /api/admin/users/:userId/tags` (action add|remove,
  atómico con `$addToSet`/`$pull`); `POST /api/admin/users/:userId/notes`. Helper `normalizeTag`.
  `GET /api/users/:userId` ya devuelve tags+adminNotes (full user). Todos con `adminMiddleware`.
- **Difusión por etiqueta (`notificationRoutes.js`):** `POST /api/notifications/send-to-tag`
  → resuelve usernames por etiqueta y reusa `sendNotificationToUsernames`. **Solo admin
  general** (chequeo `req.user.role==='admin'`, no cajeros).
- **Panel (`adminprivado2026`):** barra de etiquetas + nota en el chat del usuario (chips
  con quitar, input con autocompletado, textarea de nota); chips de etiqueta bajo el nombre
  en la tabla de Usuarios; filtro por etiqueta en la sección Usuarios; card "📣 Difusión por
  etiqueta" en Notificaciones. Reusa `authFetch`/`escapeHtml`.
- **Validado:** `node --check` OK (server.js, admin.js, notificationRoutes.js, User.js).
  Back necesita redeploy; front, recargar el panel.

### 25. Fix bug Fueguito: el "100% próxima carga" (día 15) nunca se limpiaba
- **Bug:** el flag `pendingNextLoadBonus` se ponía en `true` al llegar al día 15 pero NUNCA
  se volvía a poner en `false` en ningún lado → el cartel "🎁 Tenés un 100% en tu próxima
  carga" quedaba visible para siempre y era un **bono 100% infinito** explotable (el cliente
  podía pedirlo a un operador en cada carga). (Reportado como "aparece para reclamar el bono"
  estando en día 26; por la captura era el premio del día 15, no el de día 20.)
- **Fix (ambas cosas, como pidió el owner):**
  - **Auto-limpieza:** en `POST /api/admin/deposit`, si la carga incluyó un bonus que se
    acreditó OK, se limpia el flag de forma atómica (`FireStreak.updateOne({userId, pendingNextLoadBonus:true},{false})`).
  - **Botón manual:** `GET /api/users/:userId` ahora expone `fireNextLoadBonus` para el panel;
    nuevo `POST /api/admin/users/:userId/fire-next-load-bonus/apply` (depositorMiddleware) lo
    marca como aplicado. En el chat del panel aparece un cartel "🔥 FUEGUITO: 100% próxima carga"
    con botón "✓ Marcar aplicado".
  - **Front cliente:** `showFireModal` ahora SIEMPRE refresca el estado al abrir (antes usaba
    estado cacheado → podía mostrar un botón de reclamo viejo de un premio ya expirado/consumido).
- **Nota:** el premio en efectivo (días 10/20/30) ya auto-expira el mismo día (sin cambios).
- **Validado:** `node --check` OK (server.js, admin.js, fire.js). Back redeploy; front recargar.

## Sesión 2026-06-10

### 24. Segundos en mensajes del chat + separar Demoras por cola (cargas/pagos)
- **Segundos en el chat:** los timestamps de los mensajes (enviados/recibidos/
  sistema) ahora muestran HH:mm:ss. Se creó `formatChatTime` (con segundos) y se usa
  SOLO en los 3 puntos de render de mensajes (`addMessageToChat`,
  `createMessageElement` regular + sistema). `formatDateTime` (sin segundos) se
  mantiene en la tabla de Transacciones.
- **Demoras separadas por cola cargas/pagos:** pagos tolera demoras largas
  esperadas (~30 min para pagar), cargas no debería pasar de 2 min. Ahora:
  - `ChatDelay.category` ('cargas'|'pagos'). La cola se deriva al resolver el reloj:
    `status==='payments' || category==='pagos'` → pagos. Los cierres resuelven la
    demora ANTES de poner status:'closed' (sino se perdía la cola real).
  - **Umbrales separados y configurables:** `chatDelayThresholdSeconds` (cargas,
    default 2 min) y `chatDelayThresholdPagosSeconds` (pagos, default 30 min). Cada
    demora se registra solo si supera el umbral de SU cola.
  - **Endpoint:** GET acepta `?category=`; "esperando ahora" ahora incluye chats
    open Y payments y compara cada uno contra su umbral; devuelve ambos umbrales.
    POST config acepta ambos.
  - **Panel:** dos inputs de umbral (Cargas/Pagos), filtro de Cola (Todas/Cargas/
    Pagos), columna "Cola" con badge en ambas tablas. Hint muestra los dos umbrales.
  - Nota: registros viejos de ChatDelay (pre-cambio) no tienen `category`.
- **Validado:** `node --check` OK. Back necesita redeploy; front, recargar el panel.

### 24c. Tracking de demoras fire-and-forget (cero impacto en velocidad del chat)
- Las llamadas al tracking en los caminos de mensaje en TIEMPO REAL (socket
  `send_message` normal + comando, HTTP `/api/messages/send` + comando) pasaron de
  `await` a **fire-and-forget** (`.catch(()=>{})`): corren en segundo plano y NO
  frenan la entrega del mensaje. La latencia de enviar/recibir vuelve a ser idéntica
  a antes de la feature (el único `await` pre-emit que queda es el `lastMessageAt` de
  ChatStatus, que ya existía).
- Siguen `await` solo donde NO importa la latencia de chat: CBU/cerrar chat (botón)
  y carga/retiro/bonus (que ya esperan a JUGAYGANA segundos).
- Los helpers ya capturan sus errores internamente; el `.catch` es defensa extra.

### 24b. Ajuste de la cola: señales más fuertes + registros viejos no mienten
- **Problema reportado:** un chat que estaba en pagos aparecía como "Cargas". Causa:
  esos registros eran ANTERIORES al deploy del cambio (sin campo `category`), y el
  badge los mostraba como "Cargas" por default.
- **Fix UI:** registros sin `category` ahora muestran "—" (no "Cargas").
- **Mejora de precisión (back):** `delayClockResolve` acepta `queueHint`. Lógica final
  (confirmada con el flujo del owner): **gana "pagos" si hay CUALQUIER señal de pagos** →
  `queue = (queueHint==='pagos' || deriveChatQueue(cs)==='pagos') ? 'pagos' : 'cargas'`.
  Señales de pagos: chat en `status:'payments'` (pestaña Pagos), operación de retiro,
  o agente `withdrawer`. Señales de cargas (depositor / carga / bonus / CBU) caen a
  cargas por defecto. Helper `roleQueueHint(role)`.
- **Flujo real del owner:** cargas las contesta un admin `depositor` en chat abierto;
  el chat pasa a Pagos cuando el cliente toca "Retirar" (auto) o el depositor toca
  "Enviar a pagos" → `status:'payments'`; ahí se manda el comprobante y se cierra.
  Con la regla "pagos gana", todo lo que pasa en la sección Pagos queda etiquetado pagos.

### 23. Renombrar influencer (con migración de usuarios) + borrar campaña definitivamente
- **Pedido:** poder corregir el nombre de un influencer cargado mal, y poder
  borrar campañas/publicistas definitivamente (además de desactivar, que ya existía).
- **Renombrar influencer:**
  - La analítica por influencer se calcula EN VIVO desde `User.acquisitionInfluencer`,
    así que renombrar SIN migrar los usuarios partiría las stats. Por eso el rename
    arrastra los usuarios del nombre viejo al nuevo.
  - **Front (editor de campaña):** botón ✏️ por influencer → `prompt` de nuevo nombre;
    queda pendiente con indicador "✎ antes: X" y se aplica al **Guardar**. Al cargar
    la campaña se taguea `orig` (nombre original) para detectar renombrados.
  - **Back (`PUT /api/admin/campaigns/:code`):** acepta `renames: [{from,to}]` y hace
    `User.updateMany({acquisitionCampaign, acquisitionInfluencer: /^from$/i}, {to})`
    antes de reemplazar la lista. Devuelve `renamedUsers` (se muestra en el toast).
- **Borrar campaña definitivamente** (lo que faltaba; el "DELETE" viejo era soft =
  isActive:false, igual que "Desactivar"):
  - **Back:** nuevo `DELETE /api/admin/campaigns/:code/permanent` (solo admin general):
    `Campaign.deleteOne` + `InfluencerStory.deleteMany` de esa campaña + invalida la
    sesión del pool. Los usuarios captados se CONSERVAN (quedan sin ref al publicista).
    Devuelve `attributedUsers`/`storiesDeleted`.
  - **Front:** botón "🗑️ Borrar definitivamente" en cada card de campaña, con doble
    confirmación. "Desactivar" (soft) se mantiene como estaba.
- **Pendiente/ofrecido:** las "Cuentas Publicistas" (publisher_admin) ya tienen
  activar/desactivar; si se quiere borrado definitivo de esas cuentas, se agrega aparte.
- **Validado:** `node --check` OK. El back necesita redeploy; el front, recargar el panel.

### 22. Fix 429 con MUCHOS admins a la vez (cupo por admin + no recargar fuera de Chats)
- **Síntoma:** con varios agentes trabajando en simultáneo, aparecía de nuevo
  "Demasiadas solicitudes" (429); ej: un admin en la sección Demoras veía
  "Error cargando closed" mientras otro agente contestaba en Chats.
- **Causa 1 (de fondo):** `generalLimiter` (300 req/min) estaba keyeado por **IP**.
  Varios agentes detrás de la misma IP (oficina/NAT) **comparten el cupo** → se
  429-ean entre todos. El fix anterior (#19) bajó el volumen por-admin pero no
  resuelve el pool compartido por IP con N admins.
- **Causa 2 (desperdicio):** estando en otra sección (Demoras, etc.), el panel
  igual recargaba la lista de conversaciones en background por cada mensaje de
  otros agentes (vía `scheduleConversationsRefresh` disparado por sockets).
- **Fix server (`server.js`):** `generalLimiter` ahora usa `keyGenerator` por
  **cookie de sesión** (`admin_api_session`) → cada admin logueado tiene su PROPIO
  cupo de 300/min, sin importar la IP compartida. Los clientes de la PWA (auth por
  header Bearer, sin esa cookie) siguen limitados por IP. `validate:
  { keyGeneratorIpFallback:false }` para no chocar con la validación IPv6 de la lib.
- **Fix cliente (`admin.js`):** `scheduleConversationsRefresh` corta temprano si la
  sección Chats no está activa (no recarga conversaciones cuando no las estás
  viendo). Al volver a Chats, `switchSection('chats')` recarga la lista una vez.
- **Validado:** `node --check` OK. El fix del cupo por admin requiere redeploy del
  server; el del cliente, recargar el panel.

### 21. Hora de envío visible en los mensajes automáticos (naranja) del chat admin
- **Pedido:** los mensajes automáticos del sistema (naranjas) no mostraban la hora;
  el owner quiere verla para corroborar demoras / horario de envío.
- **Causa:** `createMessageElement` (panel) renderizaba `type==='system'` sin la
  línea `.message-time` (a diferencia de los mensajes normales). En tiempo real,
  `addMessageToChat` los pintaba como burbuja normal (inconsistente).
- **Fix (solo `adminprivado2026/`):** la rama de sistema de `createMessageElement`
  ahora incluye `formatDateTime(timestamp)` (mismo formato "Hoy HH:mm" que el resto);
  `addMessageToChat` delega en `createMessageElement` para `type==='system'` →
  historial y tiempo real quedan idénticos (naranja + hora). CSS menor en `admin.css`.

### 20. Control de demoras de respuesta en chats (SLA de atención)
- **Pedido:** poder controlar cuánto tarda la atención. Si un cliente manda un
  mensaje y se tarda > umbral (default 2 min) en responderle, que quede registrado
  en algún lado con los minutos de demora y el mensaje que esperó.
- **Decisión clave por el TTL:** `Message` se borra a los 3 días, así que el reporte
  NO puede apoyarse en el historial de mensajes. Se creó una colección PERMANENTE
  nueva `ChatDelay` (sin TTL, como Transaction) que guarda un SNAPSHOT del texto.
- **Decisiones de negocio (confirmadas con el owner):** umbral CONFIGURABLE desde el
  panel (default 2 min, en Config `chatDelayThresholdSeconds`) · registrar demoras
  respondidas Y mostrar las "sin responder" · los comandos (/cbu, etc.) cuentan como
  respuesta. Ampliación de exactitud: cargas/retiros/bonus/CBU también cuentan como
  respuesta (atender al cliente sin escribir igual frena el reloj).
- **Modelo del "reloj":** vive en `ChatStatus` (`pendingSince`/`pendingPreview`/
  `pendingType`), en MongoDB → multi-instancia sin estado en memoria.
  - Cliente escribe → si no hay reloj corriendo, se setea `pendingSince` (se mide
    desde el PRIMER mensaje sin responder, no el último).
  - Agente responde (mensaje/comando/carga/retiro/bonus/CBU) → `delayClockResolve`
    limpia el reloj de forma ATÓMICA (findOneAndUpdate con doc previo, sin doble
    conteo si responden dos agentes a la vez) y registra `ChatDelay` si superó el umbral.
  - Chat cerrado con espera en curso → se registra como `unanswered`.
  - Helpers `delayClockOnUserMessage`/`delayClockResolve`/`delayClockClear` van todos
    envueltos en try/catch: una falla acá NUNCA rompe la entrega del mensaje.
- **Enganches:** socket `send_message` (user/agent/comando), HTTP `/api/messages/send`
  (idem), `chats/:userId/close` y `close-chat`, y los endpoints `deposit`/`withdrawal`/
  `bonus`/`send-cbu`. Los mensajes automáticos del sistema (bienvenida, etc.) NO cuentan
  (se crean por otro camino).
- **Endpoints (solo admin general, role==='admin'):**
  - `GET /api/admin/chat-delays?from&to&agent&status&minDelay&page` → `{ thresholdSeconds,
    waiting[] (esperando ahora, en vivo desde ChatStatus, solo status:open), delays[]
    (historial paginado), summary, pagination }`.
  - `POST /api/admin/chat-delays/config` `{ thresholdSeconds }` (10s–24h).
- **Panel:** sección nueva "⏱️ Demoras" (sidebar, oculta salvo admin general). Tarjetas
  de resumen (esperando ahora / cantidad / promedio / peor / sin responder), tabla
  "Esperando ahora", historial con filtros (fecha/estado/agente/demora mín.) + paginación,
  input de umbral en minutos, badge en el nav. Click en una fila abre el chat del cliente.
  Reusa clases existentes (sin CSS nuevo).
- **Sin migración:** colección nueva + campos opcionales nuevos en ChatStatus. Los chats
  abiertos viejos no tienen `pendingSince` hasta el próximo mensaje del cliente (correcto).
- **Validado:** `node --check` OK en server.js, admin.js y los modelos. (No se puede
  correr el server en Tails; sólo syntax check.)

## Sesión 2026-06-08

### 19. Fix 429 "Demasiadas solicitudes" en chats del admin con muchos chats activos
- **Síntoma:** con muchos chats activos, el panel admin tiraba "Demasiadas
  solicitudes. Intenta más tarde." (429) al cargar la lista de chats y al
  enviar mensajes; partes del panel dejaban de funcionar.
- **Causa raíz (confirmada, no corazonada):** el admin está en la sala `admins`
  y el backend hace `notifyAdmins('new_message', …)` por CADA mensaje del
  sistema entero (todos los usuarios, incl. automáticos de Fueguito/reembolso/
  depósito/bono). En el cliente, cada evento de socket disparaba requests SIN
  throttle:
  - mensaje de chat fuera del tab actual → `updateConversationInList` →
    `loadConversations(true)` = **4 requests** (reload forzado que saltea cache
    + 3 prefetch).
  - mensaje del chat seleccionado → `markMessagesAsRead` → `loadStats()` = 2 req.
  Con más chats activos = más throughput de mensajes en TODO el sistema = el
  panel se autobombardeaba hasta agotar el límite global de **300 req/min por
  IP** (`server.js:84`, `app.use('/api/', generalLimiter)`) → 429 en todo.
- **Fix (100% cliente, `public/adminprivado2026/admin.js`):** se eliminó la
  amplificación sin tocar el límite del server (subirlo habría enmascarado el bug):
  - `scheduleConversationsRefresh()`: throttle con **leading edge** — si hace
    >=4s que no hubo recarga refresca al instante (cero lag en uso normal);
    solo bajo ráfaga se limita a 1 cada 4s con recarga trailing (sin starvation).
    Ruteados a él: `updateConversationInList`, handler `chat_updated` (path no
    listado) y `conversation_updated`. Los chats que YA están en la lista se
    actualizan instantáneo en memoria (sin pasar por acá).
  - `loadConversations(force, {prefetch})`: en refrescos de fondo se omite el
    prefetch de mensajes (los 3 fetch extra).
  - `loadStatsThrottled()`: `loadStats()` a **máx 1 cada 5s** en los paths
    disparados por mensajes (`markMessagesAsRead`, handler `messages_read`).
    La insignia de no leídos ya se actualiza optimista + por evento `stats` del
    socket, así que no se pierde exactitud visible.
- **Qué NO cambió:** los updates en vivo de chats que YA están en la lista
  siguen instantáneos (path en memoria, sin HTTP). Solo chats nuevos/no listados
  esperan el refresh coalescido (≤4s). Recargas de baja frecuencia
  (`chat_closed`, `chat_moved`, `reconnect`) quedaron inmediatas.
- **Validado:** `node --check` OK. Sin cambios de backend ni de modelo.

## Sesión 2026-06-06

### 18. Ver usuarios por influencer + reasignar influencer (corregir errores del agente)
- **Caso:** a veces el agente crea un usuario y le asigna el influencer equivocado;
  se dan cuenta después al hacer el conteo (no en el momento, por eso no borran el
  usuario). Querían poder ver los usuarios de cada influencer y reasignarlos.
- **Clave de diseño:** la analítica por influencer/historia se calcula EN VIVO desde
  `User.acquisitionInfluencer`. Con sólo cambiar ese campo, las cargas/retiros/
  conteos del usuario se mueven solos al influencer correcto (no hay contadores
  denormalizados que arreglar).
- **Backend:**
  - `publisherAnalyticsService.getInfluencerUsers(campaign, influencer, page)`:
    lista paginada (20/pág) de los usuarios de ese influencer con sus stats
    (cargas/retiros/neto) + la lista de influencers de la campaña (para el desplegable).
  - `GET /api/admin/influencer-users?campaign=&influencer=&page=`.
  - `POST /api/admin/users/:userId/change-influencer` body `{influencer}`: valida
    que el nuevo influencer exista en la campaña del usuario (vacío = quitar),
    setea `acquisitionInfluencer`. **Sólo admin general** (role==='admin').
- **Frontend (pestaña "Por influencer"):** botón **👥 Usuarios** por fila → modal con
  la lista (username, registrado, cargas, retiros, neto) + **✏️ Cambiar** por fila →
  modal con desplegable de influencers de la campaña (+ "Sin influencer"). Al guardar,
  recarga la lista y refresca el breakdown. Botones de la tabla pasados a índice
  (`openInfluencerStoriesIdx`/`openInfluencerUsersIdx`) para no romper con nombres
  que tengan comillas.

### 17. Formato de fecha unificado a DD/MM/YYYY en todo el panel admin
- Helpers canónicos nuevos en `admin.js`: `fmtFechaAR(d)` → **DD/MM/YYYY** y
  `fmtFechaHoraAR(d)` → **DD/MM/YYYY HH:mm** (ambos en hora ART, día/mes con 2
  dígitos, año con 4). Expuestos en `window`.
- `formatDate`/`formatTime`/`formatDateTime` y los helpers locales `fmtDate` y
  `_centDate` ahora enrutan a los canónicos. Se reemplazaron ~15 usos sueltos que
  mostraban año de 2 dígitos (DD/MM/YY) o sin padding (6/6/2026).
- Las etiquetas relativas "Hoy/Ayer" del chat y los separadores por día de semana
  se mantienen (no son formato de fecha numérica).
- Sólo afecta el panel `adminprivado2026`. La PWA del cliente (`public/js`) no se tocó.

### 16. Performance: paginación server-side en Transacciones y Usuarios
- **Problema:** el panel se trababa al entrar a Transacciones (traía TODO desde el
  inicio de los tiempos, sin límite, y renderizaba todas las filas) y a Usuarios
  (traía TODOS los usuarios y filtraba/renderizaba en el navegador).
- **Transacciones** (`GET /api/admin/transactions`):
  - Ahora pagina (`page`, `limit` default 50). El **resumen de tarjetas** se calcula
    por AGGREGATION sobre el rango (fecha+usuario, TODOS los tipos) → sigue mostrando
    el desglose completo aunque haya un filtro de tipo activo. La **tabla** se filtra
    por tipo+fecha+usuario en el BACKEND (antes el tipo se filtraba en el cliente).
  - Se agregó `referrals` al resumen (antes la tarjeta "Referidos" quedaba en $0).
  - Front: default **HOY** la primera vez que se entra (flag `window._txDefaultsSet`);
    el filtro de tipo recarga server-side; controles de paginación bajo la tabla.
- **Usuarios** (`GET /api/admin/users`):
  - Ahora pagina (`page`, `limit` default 20) + **búsqueda server-side** (`search`)
    sobre username/email/phone/id/accountNumber (mismo criterio que el filtro
    client-side viejo). `allUsersCache` ahora guarda sólo la página actual.
  - Front: el buscador (debounced 300ms) recarga desde el backend; controles de
    paginación bajo la tabla. Columna "ID Cuenta" ahora usa `accountNumber`.
- **Sin cambios de modelo** (los índices de Transaction/User ya cubrían timestamp/
  type/username/role). **No rompe nada**: todas las acciones que recargaban listas
  siguen llamando `loadUsers()`/`loadTransactions()` (vuelven a página 1).
- **Pendiente (otros puntos pesados detectados, NO tocados):** `GET /api/admin/all-chats`
  trae TODOS los mensajes+usuarios+chatStatus; `/api/admin/campaigns` sin límite.
  Optimizar si el owner lo pide.

## Sesión 2026-06-05

### 15. Seguimiento de HISTORIAS por influencer (costo / ROAS por publicación)
- **Caso:** el influencer cobra POR HISTORIA (arranca ~20hs). El owner quiere
  cargar el precio de cada historia y ver cuántos registros/cargas trajo, CPA,
  ROAS, y si conviene repetir; comparar historia 1 vs 2, etc. Solo admin general.
- **Modelo nuevo `InfluencerStory`** (`src/models/InfluencerStory.js`): `{ campaignCode,
  influencer, postedAt (fecha+hora), cost, label }`. Registrado en `src/models/index.js`
  y requerido en server.js. Colección nueva, sin migración.
- **Atribución por VENTANA HORARIA** (no se persiste el vínculo, se calcula a
  demanda): las historias se ordenan por `postedAt` asc y cada una se queda con
  los usuarios (acquisitionCampaign+acquisitionInfluencer) cuyo `createdAt` cae en
  [postedAt_i, postedAt_{i+1}). La última agarra todo hasta ahora. Los usuarios
  creados ANTES de la 1ra historia van a un bucket `before` aparte.
- **Métricas por historia** (`publisherAnalyticsService.getInfluencerStoryAnalysis`):
  registros, clientes (cargaron ≥1), cargas (BRUTO lifetime de la cohorte, sin
  regalos), retiros, neto, FTD; CPA = costo/registros (y costo/cliente), ROAS =
  neto/costo (y bruto/costo). Devuelve filas por historia numeradas + `before` + totales.
- **Umbrales de "rentable" en el FRONT** (ajustables en vivo, no recalcula): ROAS
  objetivo (default 1) Ó CPA objetivo (default $10.000). Verdict 🟢/🔴 por historia.
  - Nota: la cohorte usa cargas LIFETIME, así que el ROAS de una historia sube con
    el tiempo (una historia puede volverse rentable más adelante).
- **Endpoints** (admin): `GET /api/admin/influencer-stories?campaign=&influencer=`
  (lista + métricas), `POST` (crear), `PUT /:id`, `DELETE /:id`.
  `getInfluencerBreakdown` ahora devuelve `campaignCode` por fila (la UI lo necesita).
- **UI:** en la pestaña "Por influencer" del análisis, botón **📖 Historias** por
  fila → modal `influencerStoriesModal`: form de carga (fecha + hora default 20:00 +
  costo + nota), inputs de umbral ROAS/CPA en vivo, tabla de historias (#1, #2…)
  con CPA/ROAS/veredicto + editar/borrar, fila TOTAL y "Antes de la 1ª historia".
  La hora se manda como instante absoluto (ISO) construido en la TZ del navegador.

### 14. Sub-atribución por INFLUENCER dentro de un publicista
- **Caso:** un publicista trabaja con varios influencers y quiere medir cuál
  rinde, sin crear una cuenta/campaña por cada uno. Solución: el influencer es una
  **sub-etiqueta** del publicista (lista fija gestionada), sólo para analítica.
  NO tiene link propio ni creds JUGAYGANA (decisión acordada con el owner).
- **Modelo:**
  - `Campaign.influencers: [{ name, isActive }]` — lista fija por campaña,
    gestionada por el admin general. `name` único case-insensitive (se dedup al
    normalizar en el backend).
  - `User.acquisitionInfluencer` (string, indexado) — guarda el NOMBRE del
    influencer elegido al crear el usuario (lista gestionada → sin typos).
- **Flujo:** el publisher_admin, al crear un usuario, elige un influencer de un
  desplegable. Si la campaña tiene influencers activos → **obligatorio**; si no
  tiene ninguno → el selector se oculta y crea sin influencer (idéntico a antes).
- **Backend:**
  - Helper `normalizeInfluencers(raw)` (server.js) — valida/dedup el array;
    usado por POST y PUT `/api/admin/campaigns` (PUT reemplaza la lista entera).
  - `create-user` valida el influencer contra la lista activa (match
    case-insensitive, guarda el nombre canónico) y lo setea en `acquisitionInfluencer`.
  - `GET /api/admin/publisher-admin/influencers` — lista activa para el desplegable.
  - `GET /api/admin/publisher-admin/users` ahora devuelve `acquisitionInfluencer`
    + acepta `?influencer=` para filtrar.
  - `publisherAnalyticsService.getInfluencerBreakdown(publisher)` — agrupa los
    usuarios del publicista por `acquisitionInfluencer` (bucket "Sin influencer"
    para los no asignados) y calcula las mismas métricas que el análisis general.
    Endpoint `GET /api/admin/publishers/:publisher/influencers`.
- **Frontend (adminprivado2026):**
  - Modal de campaña ("Publicidad"): editor de influencers (input + Agregar →
    chips con toggle activo y borrar). Se manda el array completo al guardar.
  - Panel publisher_admin: desplegable de influencer en crear-usuario + badge
    🎬 en "Mis usuarios".
  - Modal "Dashboard Publicistas": nueva pestaña **🎬 Por influencer** (tabla con
    clientes/cargas/neto/ticket/retención por influencer; se trae a demanda).
- **Nota / pendiente:** si renombrás un influencer, los usuarios viejos quedan con
  el nombre anterior (no hay migración de rename). Agregar si el owner lo pide.

## Features grandes construidas (sesión 2026-05-27 / 28)

### 1. Rol `publisher_admin` + atribución por publicista
- Cuenta dedicada por publicista, atada a una Campaign (`User.publisherCampaignCode`).
  Panel limitado: sólo crea usuarios + ve sus stats. No carga/retira/chatea.
- Usuarios creados quedan atribuidos: `acquisitionCampaign`, `acquisitionSource:'manual'`,
  `createdByEmployeeId/Username`.
- Lockdown en authMiddleware via `PUBLISHER_ADMIN_ALLOWED_PATHS`.
- Panel: sección "Cuentas Publicistas" (CRUD) + "Dashboard Publicistas" (totales).

### 2. Credenciales JUGAYGANA por publicista
- Campaign puede tener `jugayganaUsername` + `jugayganaPassword` (sub-agente). Si están,
  los usuarios que crea su publisher_admin se crean bajo esa cuenta JUGAYGANA (separa la
  venta/comisión). Pool: `src/services/jugayganaPublisherSessions.js`.
- **DECISIÓN:** password en TEXTO PLANO (campo `select:false`), SIN encriptación. Se
  quitó la master key `JUGAYGANA_CREDS_KEY` porque complicaba al owner. Trade-off aceptado.
- Cargas/retiros siguen por la cuenta master (tiene permiso sobre todos los subs).

### 3. Welcome de bienvenida por link de publicista
- Modal pre-auth de 2 pasos (explicación + beneficios + checkbox obligatorio → "Iniciar
  sesión"). Sólo si el visitante llegó por vanity URL (`/CODE` o `/publisher-slug`) o
  `?p=CODE`. localStorage evita repetir. `public/js/publisherwelcome.js`.
- Vanity URL matchea por código O por slug del publisher name.
- **Link genérico `/BIENVENIDO`**: el owner creó una Campaign "BIENVENIDO" y comparte ese
  link a todos los publicistas. Funciona porque la atribución la fija el publisher_admin
  al crear la cuenta (el login NO cambia atribución).
- Login customizado para visitantes de publicista: botón "⚡ Entrá YA y enviá tu
  comprobante", oculta "Registrarse", error pide credenciales de WhatsApp si faltan.
- Referido (`?ref=`) tiene PRIORIDAD: si viene por referido, no se aplica welcome/lockdown
  del publicista (sino no podría registrarse).

### 4. Fixes JUGAYGANA / depósitos
- `lookupUserOrError`: cualquier no-2xx (incl. 4xx) = error, no "not_found" → evita
  CREATEUSER sobre usuarios existentes ("user already existing").
- deposit/withdraw: si CREATEUSER dice "already existing", re-busca en vez de fallar.
- Mensajes "IP bloqueada" → "JUGAYGANA temporalmente no disponible (HTML/Cloudflare)".
- **Bug bonus**: `creditUserBalance` no reintentaba → a veces el bonus no entraba (la carga
  sí). Fix: 3 reintentos + pausa 700ms entre carga y bonus + usar `jugayganaUserId` guardado
  (evita el lookup que fallaba por paginación/sub-agente). Mensaje al cliente refleja
  outcome real; si falla, alerta admin-only en chat + toast al agente.

### 5. mustChangePassword por "asd123": REMOVIDO
- Usuarios con la contraseña default de JUGAYGANA ya NO son forzados a cambiarla.
  Migración one-shot limpió el backlog. Se mantiene el force SÓLO en reset manual de admin.

### 6. Mensajes automáticos como mensajes de ADMIN + editables
- Bienvenida server-side (`POST /api/messages/welcome`) como mensaje de sistema (antes
  salía del lado del usuario). Throttle 24h server-side.
- ChatStatus se crea recién cuando el usuario INGRESA o manda mensaje (no al crear la
  cuenta) → no más chats vacíos. Migración one-shot purgó los vacíos.
- Helper `renderSystemCommand(name, fallback, vars)`. Comandos `/sys_*` editables sembrados:
  deposit, deposit_bonus, bonus, withdrawal, reminder, install_app, welcome, cbu,
  withdrawal_request, install_bonus.

### 7. Fix referidos preview/calcular
- Daba "JSON.parse: unexpected character" = timeout (N llamadas secuenciales a JUGAYGANA,
  1 por referido). Fix: pre-fetch en paralelo (concurrencia 5). Frontend muestra mensaje
  claro si hay timeout.

### 8. Analítica de clientes por publicista (`src/services/publisherAnalyticsService.js`)
- Segmenta por última carga (Transaction): Activo ≤7d · En riesgo 8-21d · Perdido +21d ·
  Nunca cargó · Nuevo ≤7d.
- **UMBRALES ACORDADOS:** ticket alto = promedio ≥ $30.000; fiel = ≥5 cargas.
- Score 0-100 = 40% retención + 30% conversión a carga + 30% fuerza de ticket.
- Endpoints: `GET /api/admin/publishers/ranking`, `/:publisher/analysis`,
  `POST /:publisher/recover` (push a un segmento, solo admin general).
- Panel "Dashboard Publicistas": ranking con score + modal de análisis con segmentos +
  botón "Recuperar" (push FCM a en-riesgo/perdidos).

### 9. Análisis DIARIO por publicista (FTD / ROAS / recargas mismo día)
- `getDailyBreakdown(publisher, from, to)` en publisherAnalyticsService. Por día ART:
  - **FTD** (primera carga histórica de cada cliente): count + monto → para ROAS diario.
  - Total de cargas: count + monto.
  - **Clientes nuevos que recargaron el MISMO día** (ej: cargó 15hs y volvió 20hs):
    count de clientes + count de recargas (2da en adelante) + monto de recargas.
- Endpoint `GET /api/admin/publishers/:publisher/daily?from=&to=` (default últimos 30 días).

### 13. Fix lookup demasiado estricto ("API respondió sin formato esperado")
- En commit 596bf0f endurecí lookupUserOrError: si la respuesta era 2xx + JSON
  pero SIN array `users`/`data` → devolvía error directo. Eso rompía el caso
  legítimo donde JUGAYGANA responde algo tipo `{success:true}` SIN el campo
  `users` cuando la búsqueda no encuentra match.
- Fix: si 2xx + JSON sin array → asumir lista VACÍA → not_found. El caller
  (deposit/withdraw) tiene su propio recovery (CREATEUSER + manejo de
  "already existing"). Mantengo el rechazo a 4xx/5xx y a HTML — esos sí eran
  el bug original que quería evitar. Agregado log con preview de la respuesta
  cuando se cae a este caso, para investigar si pasa seguido.
- También se acepta ahora `data.result[]` además de `users[]`/`data[]`.

### 12. Fix bug "cambié creds JUGAYGANA pero los usuarios siguen yendo al sub-agente viejo"
- Causa: el pool de sesiones JUGAYGANA por publicista (`jugayganaPublisherSessions.js`)
  cachea las sesiones en memoria por 20 min. En deploys multi-instancia (AWS EB
  con auto-scaling), la invalidación tras editar la campaña corría solo en la
  instancia que recibió el PUT — las otras instancias seguían reusando la sesión
  vieja (token del sub-agente anterior) hasta que expirara.
- Fix: en `_ensureSession`, antes de reutilizar la sesión cacheada, cargamos las
  creds actuales de la DB y comparamos `credsSignature` (sha1 sobre user|pass)
  contra la firma que se guardó al loguear. Si cambiaron → descartar la sesión
  y re-loguear con las nuevas. MongoDB es la fuente de verdad compartida entre
  todas las instancias. Costo: 1 query chica por createUser.

### 11. Publisher_admin: buscador + paginación + cambiar contraseña
- Reemplazada la sección "Últimos usuarios creados" por "📋 Mis usuarios" con:
  - Buscador (substring case-insensitive sobre username, Enter o botón Buscar).
  - Tabla paginada: **10 usuarios por página**, orden por createdAt desc (más
    recientes primero), controles Anterior / Página X de N / Siguiente.
  - Botón 🔑 Cambiar contraseña por fila (sólo de usuarios que ÉL creó).
- Endpoints nuevos:
  - `GET /api/admin/publisher-admin/users?page=&search=` (10 por página, sort
    desc, filtra por createdByEmployeeId=mi.id + acquisitionSource=manual).
  - `POST /api/admin/publisher-admin/users/:userId/change-password` con doble
    check de seguridad (target.createdByEmployeeId === mi.id Y role==='user'),
    bumpea tokenVersion (invalida sesiones del cliente), sincroniza la nueva
    contraseña a JUGAYGANA en background vía syncPasswordToJugaygana.
- Refresh automático de la lista tras crear un usuario.

### 10. "Cliente" = sólo los que cargaron + modal de análisis en 3 pestañas
- **DECISIÓN:** un "cliente" ahora es SÓLO quien cargó al menos 1 vez. Los que nunca
  cargaron NO cuentan como clientes (antes "CLIENTES 11" con 5 sin cargar; ahora "6").
  El métrico expone `clients` (depositores), `registered` (todos), `neverDeposited`.
  conversionRate = clients/registered (registrado→cliente).
- Modal de análisis reorganizado en 3 pestañas (más claro/elegante):
  - **✨ Usuarios nuevos**: FTD diario (count+monto para ROAS) + nuevos que recargaron mismo día.
  - **💰 Cargas totales**: total cargado/retirado/neto + tabla diaria de cargas + 💎 ticket alto + 👑 fieles.
  - **🔄 Retención**: activos/en riesgo/perdidos + botón Recuperar (push). Los "nunca cargaron"
    aparecen sólo como nota ("X registrados sin cargar"), no como clientes.
- Ranking: columna Clientes = depositores (muestra "+N sin cargar" en gris).

## Pendientes / ideas mencionadas (NO hechas)
- Mensaje de fueguito editable: hoy se arma del lado del cliente (fire.js →
  sendSystemMessage). Requiere mover la generación al backend.
- Push de recuperación AUTOMÁTICO (cron que detecte clientes que pasan a "en riesgo").
- Gráfico de evolución mes a mes por publicista.
- Bases de referidos MUY grandes: el preview podría seguir acercándose al timeout → subir
  idle timeout del ALB (config AWS) o calcular por referidor específico (ya soportado via
  `referrerUserId`).
- Mensajes operativos NO editables a propósito (alerta bonus fallido, error sync password,
  "comando no encontrado", "chat movido a pagos", "chat cerrado", "contraseña cambiada por
  admin"). Pasar a editables si el owner lo pide.

## Notas operativas
- Reiniciar el server tras deploy → corren las migraciones de startup y se siembran los
  comandos `/sys_*`.
- No hay `node_modules` en el entorno local del owner (Tails) → sólo se puede validar con
  `node --check` (syntax), no correr el server.
