# ARCHITECTURE — Cómo funciona VIPCARGASANTINO

> Mapa arquitectónico para entender el repo y modificarlo sin romper nada.
> **No reemplaza leer el código** del área puntual que vayas a tocar — el código es la
> verdad y este doc puede quedar viejo. Si encontrás algo desactualizado acá, corregilo
> (regla permanente en CLAUDE.md: este doc se actualiza junto con WORKLOG.md).
>
> Última actualización: **2026-11-25** — **regalo a un jugador con bono activo = UNIFICAR, marcas para el cierre y descripción detallada hacia 1girox (#258–#261, réplica #236–#239 de CARGASGIROXactivo; solo `PLATFORM_MODE=girox`, ver §4.5)**. Antes: **2026-11-20** — **Finpro como segundo banco con API (hasta 3 cuentas), "🏦 Bancos automáticos", rotación automática de cuentas, barra única en 🏦 Banco y pago de un retiro por el otro banco (#251, réplica #202–#216 de AUTOREEMBOLSOSjygactivo; ver §11)**. Antes: **2026-11-04** — **sección propia "🏛️ Bancos — Configuración" en el panel (#250, réplica #224 de CARGASGIROXactivo: todo lo de bancos salió de COMANDOS; mismos ids/endpoints)** y **hasta 3 CUENTAS hgcash con cuenta ACTIVA rotable (#249, réplica #223/#223b de
> CARGASGIROXactivo; ver "Cuentas hgcash múltiples" en la auto-carga del banco)**. Antes: **2026-10-30** — #248: el webhook saliente manda `user.source` = `User.originUrl` (origen fijo del registro; §4.10.2). Antes: **2026-10-27** — #241: la auto-carga hgcash manda `Purchase` a Meta (§5); #240: alertas de
> estafa con tope de 15 s para las stats de 1girox (§10.1). Antes: **2026-10-26** — #239: trampa de globales del panel (`window.X` que pisa una función
> global `X`; test `scripts/test-admin-panel-login.js`; §9). Antes: **2026-10-19** — reembolso semanal: programar el primer aviso y repartir a los
> clientes en TANDAS con plazo propio (`WeeklyRefund.availableAt`, `RefundBatch.partsPlan`,
> `release-next`, #230; §0.1, §7, §9). Antes: **2026-10-11** — banco: Depositar/Asignar toman también un movimiento en
> `shadow_matched` y un `claiming` viejo (`BANK_AGENT_CLAIMABLE_STATES`, `_bankAgentClaimFilter`,
> #225; §5 bandeja, §9). Antes: **2026-10-09** — equipos: comparación CANÓNICA del inicio del usuario
> (`_teamNorm`), `_communityChannelResolved` con fuente del link, probador
> `/api/admin/teams/resolve`, username de la sesión desde la base (#224; §5 Equipos, §9). Antes:
> **2026-10-07** — hgcash desde el PANEL (#223: credenciales cifradas +
> reenvío de avisos a otras páginas; §0, §0.2). Antes: **2026-10-02** — variables de entorno del deploy GANAMOS (§0.2) y
> REEMBOLSO SEMANAL POR PLANILLA (#215): §0.1
> (modelos RefundBatch/WeeklyRefund, endpoints, flujo, front, trampas), §4.4 reference
> `vip-wrf`, §7 motor de avisos. Antes: **2026-10-01** — equipos: comunidad por equipo desde una única
> fuente (`_communityChannelUrl`, `/go/comunidad?u=`), búsqueda tolerante en el login (§5,
> #213). Antes: **2026-09-29 (5ª)** — se ELIMINÓ el modo `ganamos_api`
> (#194; ver nota al final de §0). Quedan dos modos: **MODO MANUAL sin API** (§0:
> adaptador `ganamosPlatformService`, `PlatformTask`, bandeja "Pendientes GANAMOS",
> PWA sin saldo/SSO/reembolsos, registro por agente; §4.8 envs; §9 trampas) y `girox`.
> Antes: 2026-09-18 — RULETA DIARIA con premios editables (dinero
> con rollover / bonificación % en la próxima carga / peso) y elegibilidad editable;
> BONO por instalar la app con tope y excedente; sugerencia automática del bono en
> Depositar (§2 DailyRouletteSpin/User, §5 ruleta y bono instalación, §6 panel, §7).
> Antes: 2026-09-16 — ROLLOVER GLOBAL de bonos (§4.5, §4.1 `creditGift`,
> §6 card, §9) + MULTICUENTA por TITULAR del comprobante (§2 Comprobante.originHolderKey,
> §5 comprobantes/auto-carga, §6 fraud-check, §9). Espec en
> `docs/ESPEC-ROLLOVER-GLOBAL-Y-MULTICUENTA-TITULAR.md`.
> Antes: 2026-09-11 (2ª tanda) — 🏦 BANDEJA DEL BANCO en tiempo real,
> carga manual anclada, bajadas y cierre diario (réplica del #155 del gemelo; §2 modelos
> BankSweep/DailyClose/CashierSnapshot + campos de BankMovement, §4.8 envs TELEGRAM_*,
> §5 auto-carga/bajadas/cierre, §6 panel, §7 cron, §9 trampas).
> Antes (misma sesión): REEMBOLSO EN VIVO acumulativo de por vida
> sobre plata real + reembolsos por período que descuentan `bonus.granted` y lo ya
> cobrado (espec en `docs/ESPEC-REEMBOLSO-1GIROX.md`; §2 CashbackClaim + campos
> User, §4.4 reference `vip-cbk`, §4.6 bloque `bonus` del /stats, §5 flujo, §6
> panel/PWA, §9 trampas).
> Antes: 2026-09-07 — regalos (reembolsos, ruleta, rakeback, bono
> VIP, referidos) pasan a acreditarse como BONO 0 "regalo directo" en vez de depósito
> (§4.5, §4.4 nota, §4.8 env `GIROX_GIFT_AS_BONUS`, §4.11, §9). Manual Partner API
> v1.15 guardado en `docs/PARTNER-APIv1.15.pdf`.
> Antes: 2026-08-14 — lote de features portadas del proyecto
> hermano (#153-#158): §2 (NotifBatch + PromoBonus con exención 'lote'), §4.4
> (reference vip-nbatch), §5 (mínimos de reembolso + flujo completo de lotes con
> regalo), §6 (Cerrados 48hs paginados, cards de lotes, Datos 2.0, admin-sw v31),
> §7 (motor _processNotifBatchQueue).
> Antes: 2026-08-03 — niveles VIP por apostado acumulado (réplica de
> Stake): §2 (VipWagerMonth + campos User), §4.4 (references vip-lvl/vip-rake), §4.6
> reescrita (el scraping del panel se ELIMINÓ en la v1.9 — ahora stats por username con
> la Partner API), §4.8 (envs VIP_*, se fueron las GIROX_ADMIN_*), §5 (flujo VIP +
> reembolsos corregido), §7 (crons VIP).
> Antes: 2026-07-31 — migración JUGAYGANA → 1girox (§4, flujos de plata de §5, trampas).
> Lectura integral previa: 2026-07-09 (server.js completo, 28 modelos, servicios, PWA y
> panel). Los números de línea derivan con cada cambio — usalos como referencia
> aproximada y confirmá con grep.

Índice:
1. Visión general del negocio
2. Modelos de datos y relaciones
3. Ciclo de request / autenticación / roles
4. Integración 1girox (Partner API + panel de reportes)
5. Flujos principales (paso a paso)
6. Front-end: PWA cliente y panel admin
7. Motores automáticos / crons
8. Convenciones importantes
9. Trampas / "no rompas esto"

---

## 0. ⚠️ MODO MANUAL — GANAMOS SIN API (#190, 2026-09-29) — LEER PRIMERO

Este repo es el clon de VIPCARGASANTINO para la sala **GANAMOS**, que **no expone
ninguna API**. Todo lo que abajo dice "1girox / Partner API" sigue siendo cierto
como DISEÑO (los flujos, referencias, idempotencia, mensajes) pero en este repo la
"plataforma" es **una persona con el panel de GANAMOS abierto**. Cómo se resuelve:

- **Selector `src/services/platformService.js`** (`PLATFORM_MODE`, default `manual`):
  `server.js` y los servicios hacen `require('./platformService')` y reciben o bien
  `giroxService` (modo `girox`, intacto) o bien **`ganamosPlatformService`**, que
  implementa EXACTAMENTE el mismo contrato (`scripts/test-ganamos-adapter.js` lo
  verifica export por export). `girox.MANUAL_MODE` / `PLATFORM_MANUAL` (server.js)
  es la bandera que usan los pocos flujos que necesitan saber si hablan con una API.
- **`PlatformTask`** (`src/models/PlatformTask.js`): cada operación de plata que el
  código "mandaba a la API" queda registrada con la MISMA `reference` (índice único
  → idempotencia idéntica: reintento = `duplicate:true`). `kind` deposit|withdraw|gift,
  `status` pending|done|rejected, `source` agent|server, `flow` (hgcash, roulette,
  fire, vip, batch, admin_deposit… deducido del prefijo `vip-*` si el caller no lo
  pasa), `bonus{amount,percent,multiplier}`, `rolloverX`, `meta`.
  - **`agentExecuted:true`** (lo pasan `/api/admin/deposit`, `/api/admin/withdrawal`,
    `/api/admin/bonus`, `_deductChipsAtConfirm`) → nace `done`: el clic del agente ES
    la confirmación de que ya lo hizo en GANAMOS. No va a la bandeja.
  - Sin esa opción (hgcash, ruleta, fueguito, VIP, lotes, welcome code, devolución,
    referidos) → nace **`pending`** y se ve en el panel **"⏳ Pendientes GANAMOS"**.
- **hgcash desde el PANEL (#223 = #320/#326 del gemelo, espec
  `AUTOGIROXcompartido/docs/ESPEC-HGCASH-PANEL.md`):** el token de API y el secreto del
  webhook se cargan en Comandos → Banco automático → "🔐 Cuenta hgcash conectada" y se
  guardan CIFRADOS (AES-256-GCM con clave derivada de `JWT_SECRET`) en
  `Config['hgcashCredentials']`; `_loadHgcashCredentials` (8 s tras el boot y cada 60 s)
  los pone en memoria (`hgcashPay.setTokenOverride`, `_hgcashPanelSecret`). Prioridad
  panel > SSM; el webhook acepta SOLO el secreto del panel si hay uno (#226; si no, el de SSM)
  (`_hgcashWebhookSecrets()`). El POST prueba el token con `GET /accounts` antes de guardar
  y limpia `Config['hgcash'].accountId`. **Siempre `hgcashPay.getToken()` /
  `_hgcashWebhookSecrets()`, nunca `process.env.HGCASH_*` directo.** Si cambia
  `JWT_SECRET` lo guardado no se descifra → cae a SSM y la card avisa. El reenvío (fan-out)
  de avisos a otras páginas que comparten la cuenta hgcash sale de `Config['hgcashFanout']
  .urls` (card "🔁 Reenviar…", hasta 5, sólo https; con ese Config manda el panel, sin él
  vale `HGCASH_FANOUT_URL`); anti-círculo por `X-Forwarded-By` y nunca a la URL propia;
  `_hgcashFanoutStats` muestra el último resultado por destino. Endpoints
  `GET/POST/DELETE /api/admin/hgcash/credentials` y `…/fanout` (admin general).
- **Webhook hgcash — secreto exclusivo (#226, 2026-10-13):** si hay secreto cargado en el panel,
  `_hgcashWebhookSecrets()` devuelve SOLO ese: el `HGCASH_WEBHOOK_SECRET` de SSM deja de valer y
  los avisos de la cuenta hgcash vieja se rechazan. Sin secreto en el panel vale el de SSM. ⚠️ Si
  las dos cuentas comparten usuario/secreto de hgcash esto no alcanza (no hay filtro por CBU destino).
- **Comprobante verificado con el banco (#216):** cuando un comprobante leído por la IA
  coincide con una transferencia confirmada por hgcash (`hgcashAutoCarga`), el cliente
  recibe **`/sys_comprobante_ok`** ("en 1 minuto tenés tu carga"; `_hgComprobanteOkMessage`)
  y el agente la nota interna "✅ COMPROBANTE OK — VERIFICADO CON EL BANCO". Vale en modo
  sombra y en modo auto (ahí reemplaza a `/sys_ganamos_carga_pendiente`, que queda para la
  transferencia asignada desde la bandeja sin comprobante). No se manda con la sola
  lectura de la IA, ni bajo el mínimo, ni en duplicados/ambiguos.
- **Eventos** (`girox.setTaskListener((event, task))`, cableado en server.js justo
  después del `setKeyResolver`): `created` → nota admin-only "⏳ PENDIENTE EN GANAMOS"
  en el chat del cliente (hgcash deja la suya) + socket `platform_task`; `done` →
  mensaje al cliente `/sys_ganamos_acreditado` (sólo tareas `source:'server'` que no
  sean retiro) + nota + `Transaction.metadata.platformTaskStatus`; `rejected` → nota
  con el motivo (obligatorio), nada se acredita.
- **Endpoints:** `GET /api/public/config` (sin auth: `platformMode`, `playUrl`,
  `publicRegister`, `brand`); `GET /api/admin/platform-tasks?status=&username=&limit=`
  (`count=1` → sólo `pendingCount`); `POST /api/admin/platform-tasks/:id/done|reject`
  (`_canSettlePlatformTask`: admin todo, depositor/comunidad cargas y bonos,
  withdrawer retiros). `/api/auth/verify` y `/api/admin/me` exponen `platformMode`.
- **Lo que devuelve el adaptador y cómo lo toleran los flujos:** saldo y netwin →
  `{success:false, code:'manual_mode'}` (`/api/balance(/live)` responde
  `{manual:true}`; reembolsos/VIP/cashback `{enabled:false}`; el retiro autogestionado
  no valida saldo y `_deductChipsAtConfirm` no lee ni verifica: registra `done`);
  `getUserInfoByName` → jugador "vacío" `manual:true` (saldo null, bonusLocked 0) para
  no bloquear guards ni lotes; **`validateCredentials` → `valid:false` SIEMPRE**
  (seguridad: el login no puede crear cuentas locales sin validar);
  `syncUserToPlatform` → `alreadyExists:true` (el jugador ya existe en GANAMOS);
  `createSession` → `GANAMOS_PLAY_URL` (la PWA abre una pestaña, sin iframe); **#247:** si el comando `/sys_casino_url` (COMANDOS) tiene una dirección, MANDA sobre esta variable (`setPlayUrlOverride`, relectura cada 60 s).
  `changeUserPassword` → ok sin hacer nada (la clave de GANAMOS la maneja el agente);
  `getPlatformConfig` → bonos habilitados, **único multiplicador 0, rollover
  apagado** (#196: GANAMOS NO tiene rollover; el adaptador fuerza x0 en cargas con
  bono y regalos aunque el caller pida otro, y el resolver global se ignora).
- **#196 GANAMOS SIN ROLLOVER NI REEMBOLSOS (2026-09-29):** en `server.js`
  `PLATFORM_NO_ROLLOVER = MANUAL_MODE` → `getGlobalBonusRollover()` devuelve apagado
  x0 (ignora `Config['bonusRolloverGlobal']`), `applyGlobalRollover()` = 0,
  `_rolloverNoteText()` = '' (la variable `{rollover}` queda vacía en cualquier
  comando), y los POST admin de bienvenida/fueguito/lotes/ruleta fuerzan rollover 0.
  `buildEscaleraText()` = '' (`{escalera}` vacía). Endpoints cerrados en manual (404):
  `/api/refunds/claim/*`, `/api/cashback/claim`, `/api/vip/rakeback/claim`, y los GET
  admin `bonus-rollover` / `instant-cashback` / `refund-tiers` / `vip-levels`
  (el panel no los carga). Crons VIP (`_runVipTick/_runVipSweepCheck`) salen al
  toque. `/api/claims-feed` no inventa ni lista reembolsos; `solo_reembolsos` no es
  un plan válido; las reglas push de categoría `refund` no se siembran y se
  desactivan; la plantilla push `reembolso` no existe (`notificationRoutes`).
  **Migración de textos al boot (manual):** todo `/sys_*` sembrado cuya respuesta
  aún contenga `1girox|reembolso|{escalera}|{rollover}|rakeback|nivel VIP` se pisa
  con la seed vigente (idempotente); a cualquier otro comando se le quitan
  `{rollover}`/`{escalera}`. Las seeds ya no traen link a 1girox.com ni "mañana
  revisá tu reembolso". **PWA:** se eliminaron `refunds.js`, los modales de
  reembolso/perfil VIP/"¿Qué es el rollover?", las cards de reembolsos/VIP/rakeback
  de Información del Servicio y de la bienvenida por pauta, la fila de reembolsos
  y el recuadro USUARIO del dashboard, el plan "SOLO REEMBOLSOS" de la encuesta y
  las notas de rollover de fueguito/ruleta. **Panel:** `body.platform-manual`
  (CSS en `adminprivado2026/index.html`) oculta nav Reembolsos, filtros/stats de
  reembolso/cashback/rakeback/VIP, cards rollover global / reembolso en vivo /
  rangos / niveles VIP, campos de rollover (bienvenida, fueguito, lotes, ruleta),
  opciones "reembolso"/"solo reembolsos"/"con saldo", columnas Balance y el tile
  "Cajero 1girox" del cierre. **Imágenes GANAMOS:** `public/icons/icon-*.png`,
  `public/images/soporte-ganamos.png` (avatar del chat) y 3 banners
  `banner-inicio|jackpots|futbol-ganamos.jpg` (rotan en el login, `app.js`).
- **Registro público apagado** (`/api/auth/register` y `/api/landing/signup` → 410)
  salvo `PUBLIC_REGISTER_ENABLED=1`: el agente crea la cuenta desde el panel (mismo
  username que en GANAMOS) y manda el link de acceso. `check-username` sólo mira la
  base local. **Excepción (#242, 2026-10-27): alta por LANDING sin API** con el flag
  `features.landingSignup` prendido: la landing crea la cuenta LOCAL (usuario + PIN) con
  `User.platformAccount.status:'pending_agent'` y una `PlatformTask kind:'signup'`
  (`girox.requestAccountCreation`, reference `vip-signup-<userId>`) para que un agente
  cree ESE usuario con ESA clave en GANAMOS; lo marca con el botón de 2 toques del
  cartel del chat (`#chatPlatformAccountBanner`) o de Pendientes GANAMOS →
  `_signupTaskSettled` pone `created`, borra el PIN y manda `/sys_ganamos_cuenta_creada` SÓLO si el
  owner le escribió un texto (arranca vacío: el cliente no se entera).
  Si GANAMOS rechaza el nombre: `POST /api/admin/users/:id/rename` (sólo mientras está
  pendiente; actualiza User/ChatStatus/Transaction/tarea y avisa `/sys_username_changed`).
  Mientras está pendiente, `/api/auth/verify` manda `platformAccountPending:true` y la
  PWA no abre GANAMOS (toast). Detalle en §4.10.
- **PWA:** `public/js/platformmode.js` aplica el modo (oculta `.dash-balance`,
  `.dash-refunds`, `.dash-user`, menú Mi Perfil, botón Registrarse; CASINO →
  `window.open(playUrl)`); `syncBalance` corta el polling; `withdraw.js` sin tope de
  saldo; `refunds.js` oculta con `enabled:false`.
- **Para volver a 1girox:** `PLATFORM_MODE=girox` + `GIROX_API_URL/KEY`. Nada del
  cliente original se tocó.

  **Cuentas hgcash múltiples (#249, réplica #223/#223b de CARGASGIROXactivo):** `Config['hgcashAccounts'] = { accounts: [{ key, label,
  tokenEnc, secretEnc, …Last4, accountId, accountName, cbu, alias, bank, titular, incomingEnabled }], activeKey, switchedBy/At, incomingMode }`,
  cifrado igual que antes; cada instancia lo descifra en memoria a los 8 s y cada **15 s** (`_hgAccounts`, `_hgActiveKey`, `_hgIncomingMode`).
  `Config['hgcashCredentials']` (una sola cuenta) se migra solo a `a1` la primera vez; panel > SSM (`HGCASH_API_TOKEN` / `HGCASH_WEBHOOK_SECRET`
  valen solo sin cuentas en el panel). La **ACTIVA** paga (`hgcashPay.setTokenOverride`), responde el saldo y define lo que ve el cliente
  (`_hgApplyActiveToConfigs` → `hgcash.accountName/cbu/accountId` y `Config['cbu']`). **TODAS reciben:** `_hgcashWebhookSecretEntries()` → el
  webhook acepta la firma de cualquiera y guarda por cuál entró en `BankMovement.accountKey`; `_comprobanteToOurBank` reconoce el CBU/titular
  de cualquiera que RECIBA. **Qué cuentas cargan solas:** `incomingMode 'all'|'active'` + `accounts[].incomingEnabled` → `_hgAccountReceives(a)`;
  `_hgMovementAutoOff(m)` da el motivo y el movimiento queda `pending` con `chargeError` (`hgcashMatchFromMovement` lo saltea,
  `hgcashMatchFromComprobante` no lo toma de candidato). **Cada pago recuerda su cuenta** (`PendingPayout.hgAccountKey`, `BankSweep.hgAccountKey`):
  `hgcashService` acepta `token` opcional en todas las llamadas y las consultas de estado/recibo pasan `_hgTokenFor(key)`; el pago recarga las
  cuentas antes de resolver (`_loadHgcashCredentials()`). Endpoints: `GET/POST /api/admin/hgcash/accounts`, `DELETE /:key`, `POST /:key/activate`,
  `POST /accounts/incoming-mode`, `POST /:key/incoming` (ver/rotar/modo/pausa: admin, depositor, withdrawer; credenciales: solo admin); legacy
  `POST/DELETE /api/admin/hgcash/credentials` siguen (escriben sobre la activa / borran todas). Panel: card "🏦 Cuentas hgcash (hasta 3)" en
  sección **🏛️ Bancos — Configuración** del panel (#250, debajo de Comandos, solo admin general; antes en Comandos → Banco automático) + barra "Cuenta hgcash en uso" en 🏦 Banco; movimientos y bandeja llevan `hgAccount {key,label,active}`.
  **Desde #251** hay un segundo banco con API (Finpro) y `_hgApplyActiveToConfigs` solo reescribe `Config['cbu']` si `getBankShown()` es `hgcash` (y sin heredar datos de la cuenta anterior): ver **§11**.

### 0.1 REEMBOLSO SEMANAL POR PLANILLA (#215, 2026-10-02) — el único reembolso de GANAMOS

Sin API no hay netwin, así que los reembolsos de 1girox (`/api/refunds/*`, cashback,
rakeback) siguen CERRADOS en manual. Lo que sí hay es el reembolso que el owner ya daba a
mano por WhatsApp, calculado con una planilla semanal y un Apps Script: ahora vive acá.

- **Entrada:** la hoja de la semana del Drive del owner (`Type | User | Amount | fecha`;
  Type = `deposit` / `withdraw` / `withdrawal`). Se sube en el panel → **💸 Reembolsos
  semanales** como archivo `.csv` (Archivo → Descargar → CSV) o pegando las celdas. El
  navegador manda el TEXTO; lo parsea el server (no hay librería de xlsx).
- **Cálculo (PURO, `src/utils/weeklyRefund.js`, test `scripts/test-weekly-refund.js`):**
  por usuario (sin distinguir mayúsculas) `neto = Σ cargas − Σ retiros`; rango = el de
  mayor `min` con `neto >= min`; `reembolso = round(neto × pct / 100)`. Sin rango → sin
  reembolso. Rangos en `Config['weeklyRefund'].tiers` `[{name,min,pct}]` (editables por el
  admin general; default = los del script: BRONCE 50.000 → 3% · PLATA 100.001 → 5% · ORO
  300.001 → 10%). El parser acepta tab / `;` / `,`, encabezado opcional (Type/User/Amount
  o Tipo/Usuario/Monto; sin encabezado = columnas A,B,C) y montos `50000`, `50.000`,
  `50.000,50`, `$ 5.384`.
- **Modelos:** `RefundBatch` (una semana: `periodKey` = fecha "desde", `activeKey` ÚNICO =
  periodKey mientras está activa → no se sube dos veces; `claimHours` congelado al subir,
  `expiresAt` = vence la ÚLTIMA tanda, `tiers` usados, `totals`, `notify`/`notifyDone`; **#230:**
  `publishAt` (null = al publicar), `parts` (1–20), `partGapMinutes` (5 min–7 días), `partsPlan[]`
  {index, count, total, availableAt, expiresAt, releasedBy}) y `WeeklyRefund`
  (un cliente en un lote: cargado/retirado/neto/rango/%/monto, `status` claim_pending →
  claimed → delivered | expired | rejected | cancelled, `reference`, `platformTaskId`,
  `notifyState`; **#230:** `part` y **`availableAt`** = desde cuándo se le avisa / lo ve / lo puede
  reclamar; su `expiresAt` = `availableAt` + horas → cada tanda tiene el plazo completo; `null` =
  disponible desde siempre, filas anteriores al #230). Índice único `(batchId, usernameLower)`. Se identifica al cliente por
  `usernameLower` (planilla = GANAMOS = web): si la cuenta todavía no existe, el reembolso
  le aparece cuando el agente se la crea con ese usuario.
- **Flujo (bloque "#215 REEMBOLSO SEMANAL POR ARCHIVO" de server.js, antes de
  COMUNIDAD; test en frío `scripts/test-weekly-refund-flow.js`):**
  1. `POST /api/admin/weekly-refund/preview {text, publishAt?, parts?, partGapMinutes?}` (admin
     general) calcula sin guardar: totales, resumen por equipo (`resolveTeamForUsername`), usuarios
     sin cuenta, filas descartadas y el `schedule` (plan por tanda). `POST …/batches {text, fromDate,
     toDate, notify, publishAt?, parts?, partGapMinutes?}` publica: crea el lote + los WeeklyRefund
     `claim_pending`, cada uno en su tanda (reparto round-robin, `_wrfPlanParts`) con
     `availableAt` = `publishAt` (o ahora; fecha pasada = ahora; hora AR, `_wrfParseAt`) + (tanda−1)
     × separación, y `expiresAt = availableAt + /sys_refund_claim_hours` (default 48). Quien ya
     reclamó/cobró esa semana en una carga anulada no vuelve a entrar.
  2. `_processWeeklyRefundNotifyQueue` (cada 60 s + `setImmediate` al publicar o soltar una tanda)
     avisa a cada cliente con cuenta **cuya tanda ya está disponible** (`_wrfAvailable(now)`):
     `/sys_refund_available` por chat + push. Claim atómico por destinatario (`notifyState` null →
     sending → sent | no_account | error). `notifyDone` recién cuando no queda fila en tanda futura.
  2b. **#230 `POST …/batches/:id/release-next`** (admin general): la tanda que sigue sale YA
     (`availableAt` = ahora, `expiresAt` = ahora + horas, `partsPlan[].releasedBy`). `GET …/batches`
     devuelve además `publishAt/parts/partGapMinutes/partsPlan`, `programados` y `nextPartAt`.
  3. Cliente: `GET /api/weekly-refund/status` (sólo lo ya disponible) y
     `POST /api/weekly-refund/claim {id}` (tanda futura → 409 `notYet`).
     Reclamar = reserva atómica `claim_pending → claimed` + `girox.creditGift` con
     reference **`vip-wrf-<periodKey>-<usernameLower>`** y `flow:'weekly_refund'` → en
     manual, PlatformTask pendiente. Mensaje `/sys_refund_claimed`, nota admin-only
     "💸 REEMBOLSO SEMANAL RECLAMADO — $X ✅ VERIFICADO POR EL SISTEMA…" (el listener NO
     pone su nota genérica para este flow) y el chat vuelve a Abiertos. Si creditGift
     falla, vuelve a `claim_pending`.
  4. Agente: lo carga en GANAMOS y toca **Marcar como entregado**
     (`POST /api/admin/weekly-refund/items/:id/delivered` → `girox.settleTask(done)`) —
     o ✅ en Pendientes GANAMOS: es la MISMA tarea. El listener de tareas llama
     `_wrfOnTaskSettled`: `claimed → delivered` (atómico = un solo aviso), Transaction
     `type:'refund'` con `metadata.source:'weekly_refund'`, mensaje
     `/sys_refund_delivered` (NO el genérico `/sys_ganamos_acreditado`). Tarea rechazada
     → `rejected`.
  5. Vencimiento: barrido perezoso `_wrfExpireStale` (sin cron). Anular una semana
     (`POST …/batches/:id/cancel`, admin general): lo no reclamado → `cancelled`,
     `activeKey` → `cancelled:<id>` (se puede resubir).
  - Otros: `GET/POST /api/admin/weekly-refund/config` (rangos), `GET …/batches` (con
    conteos por estado), `GET …/items?batchId=&status=&search=`, `GET …/user/:userId`
    (cartel del chat). Roles: subir/rangos/anular = admin general; ver y entregar =
    admin, depositor, comunidad (`_canSettlePlatformTask(role,'gift')`).
- **PWA:** `public/js/weeklyrefund.js` (`VIP.weeklyRefund`): barra `#weeklyRefundBanner`
  SIEMPRE visible arriba del chat, FUERA de `#homePanel` (#217: "$0 para reclamar" hasta
  que haya un reembolso; por eso se ve en los 3 modos del menú del inicio, #244; después verde con el monto + RECLAMAR; "reclamado" mientras el
  agente lo carga), ítem "Reembolso semanal" del menú ☰ (con el monto), pantalla con
  "disponible para reclamar", el detalle de cada semana + RECLAMAR + "cómo funciona"
  (rangos y plazo). Se autoarranca (espera la
  sesión), refresca cada 5 min y por el evento de socket `weekly_refund`.
- **Panel:** sección `weeklyRefundSection` (nav `nav-item-weekly-refund`, badge = por
  entregar), JS al final de admin.js (`loadWeeklyRefundAdmin`, `wrfPreview`,
  `wrfPublish` —sólo publica lo previsualizado—, `wrfMarkDelivered`, `wrfOpenBatch`,
  `wrfCancelBatch`, `wrfSaveTiers`), cartel `#chatWeeklyRefundBanner` en el chat
  (`loadWeeklyRefundBanner`), socket `weekly_refund`. En Transacciones vuelven a verse el
  filtro y la tarjeta "Reembolsos" (se quitaron de `body.platform-manual`).
- **Comandos (seed):** `/sys_refund_claim_hours` (número, default 48),
  `/sys_refund_available`, `/sys_refund_claimed`, `/sys_refund_delivered`. La migración
  GANAMOS del boot (que pisa los `/sys_*` que digan "reembolso") SALTEA `/sys_refund_*`.

### 0.2 Variables de entorno del deploy GANAMOS (auditoría del código, 2026-10-02)

Sale de un grep de TODOS los `process.env.*` vivos. `loadSecretsFromSSM`
(`src/config/loadSecrets.js`) copia a `process.env` todo lo que haya bajo `SSM_PATH`,
pero corre en el bootstrap ASYNC: lo que el código lee al `require` (antes) tiene que ir
como **propiedad del entorno de Elastic Beanstalk**, no en SSM.

- **Propiedades del entorno EB (NO SSM):** `SSM_PATH` (sin ella no carga nada),
  `AWS_REGION` (región del Parameter Store y de SNS; default `sa-east-1`),
  `NODE_ENV=production`. Opcionales que también se leen al require: `LOG_LEVEL`,
  `PUBLIC_REGISTER_ENABLED` (reabrir el registro público), `PLATFORM_MODE` (no ponerla:
  default `manual`; `mijoker` para la copia con API, §0.3), `MIJOKER_PUBLIC_REGISTER`
  (`0` cierra el registro público en modo mijoker), `SSM_SKIP_KEYS` (sólo clones),
  `FCM_DEBUG_LOGS`. `PORT` lo pone EB.
- **SSM sólo con `PLATFORM_MODE=mijoker` (#231):** `MIJOKER_API_URL` (base real de la
  Operator API, sin barra final — el Swagger sólo muestra localhost), `MIJOKER_API_TOKEN`
  (Bearer), `MIJOKER_AGENT_NAME` (`agentName` del alta de jugadores; sin él el alta falla con
  `not_configured`), `MIJOKER_PLAY_URL` (botón CASINO; default `https://mijoker.com`);
  opcionales `MIJOKER_MAX_RPM` (55), `MIJOKER_TIMEOUT_MS` (20000), `MIJOKER_PLAYER_CACHE_MS`
  (8000), `MIJOKER_IN_FLIGHT_MS` (120000). En modo manual nadie las lee.
- **SSM obligatorias:** `JWT_SECRET` (sin ella el server no arranca; 32+ caracteres),
  `MONGODB_URI` (base PROPIA de GANAMOS; default localhost), `PUBLIC_BASE_URL` (⚠️ default
  `https://cargas1girox.com`: links de acceso y de comprobantes), `ALLOWED_ORIGINS` (orígenes DISTINTOS del propio host que
  pueden llamar a la API, separados por coma — ej. `https://www.dominio.com` si se entra
  sin `www`; desde #219 el MISMO origen siempre pasa (`corsOriginAllowed`), así que ya no
  bloquea el login cuando falta), `ADMIN_USERNAME` + `ADMIN_PASSWORD` (crean el admin en el
  primer arranque y son el login de emergencia si Mongo no responde), y la cuenta de
  servicio de Firebase en UNA de tres formas: `FIREBASE_SERVICE_ACCOUNT_JSON_BASE64` |
  `FIREBASE_SERVICE_ACCOUNT_JSON` | `FIREBASE_PROJECT_ID` + `FIREBASE_CLIENT_EMAIL` +
  `FIREBASE_PRIVATE_KEY` (⚠️ tiene que ser del proyecto `saladejuegos-673fa`, que está
  hardcodeado en el front junto con la VAPID key).
- **SSM según lo que se use:** `GANAMOS_PLAY_URL` (default `https://ganamos.net`);
  hgcash: desde #223 el token, el secreto del webhook y los destinos del reenvío se pueden
  cargar desde el PANEL (Banco automático) y mandan sobre SSM; `HGCASH_WEBHOOK_SECRET`
  (sin secreto en panel ni SSM el webhook se rechaza en producción), `HGCASH_API_TOKEN`
  (pagos/saldo/comprobantes), `HGCASH_FANOUT_URL` (⚠️ sin config del panel, el default
  reenvía cada webhook a autoreembolsos.com: guardar la lista vacía en el panel o poner
  `off` si GANAMOS no comparte la cuenta hgcash), `HGCASH_API_URL` (default ok, y se lee al
  require); `ANTHROPIC_API_KEY` (IA de
  comprobantes; sin ella queda dormida) + `COMPROBANTE_AI_MODEL`; `TELEGRAM_ALERT_BOT_TOKEN`
  + `TELEGRAM_ALERT_CHAT_ID` (cierre diario/bajadas); `REDIS_URL` (o `REDIS_HOST` /
  `REDIS_PORT` / `REDIS_USERNAME` / `REDIS_PASSWORD`) — obligatorio con 2+ instancias. El
  adapter de Socket.IO usa el canal `socket.io:<dominio>` (#219; el pub/sub de Redis NO se
  separa por número de base), así que se puede compartir el servidor con otro proyecto;
  igual conviene otra base lógica para las claves de rate-limit y locks; `ADMIN_HOST` (panel servido sólo en ese host); `SMS_MASIVO_PASSWORD`
  (sección SMS masivo); `BANK_SHARED_URI` (base común del registro compartido entre apps, #272; `BANK_SHARED_APP` opcional = nombre de la app, por default el
  dominio de `PUBLIC_BASE_URL`, distinto en cada app); `META_PIXEL_ID` + `META_CAPI_ACCESS_TOKEN` (+ `META_TEST_EVENT_CODE`
  y las `_2`); `FBADS_WEBHOOK_URL` + `FBADS_WEBHOOK_TOKEN`; `BRAND_NAME`;
  `LANDING_SIGNUP_DISABLED`. SMS (OTP por SNS): en EB usa el rol de la instancia —
  `AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY` sólo fuera de AWS; `AWS_SNS_REGION` opcional.
- **NO cargar (nadie las lee en modo manual):** todas las `GIROX_*`, las `VIP_*`, las
  `JUGAYGANA_*` + `PLATFORM_USER`/`PLATFORM_PASS`/`PROXY_URL`/`TOKEN_TTL_MINUTES` (código
  muerto), las `GANAMOS_AGENT_*`/`GANAMOS_OP_*`/`GANAMOS_PROXY_URL`/`GANAMOS_DEBUG_SHAPES`
  (modo eliminado), `JWT_REFRESH_SECRET`/`ACCESS_TOKEN_EXPIRY`/`REFRESH_TOKEN_EXPIRY` (sólo
  rutas de referidos, cerradas), `S3_BUCKET` (endpoint sin callers), `DB_PASSWORD`,
  `JUGAYGANA_CREDS_KEY`, `GIROX_ADMIN_*`, `VIP_LEVELS_DISABLED` (eliminadas), `BACKFILL_*`
  y `GIROX_MIGRATION_*` (scripts), `VERCEL`.
- **Rol IAM de la instancia:** `ssm:GetParametersByPath` sobre el path (+ `kms:Decrypt` si
  son SecureString) y `sns:Publish` para los SMS.

### Nota: el modo `ganamos_api` se ELIMINÓ (#194, 2026-09-29)

Entre #191 y #193 existió un tercer `PLATFORM_MODE=ganamos_api`
(`src/services/ganamosApiService.js` + `scripts/test-ganamos-api.js`, borrados):
cliente automático contra la API JSON del panel de agente `agents.ganamos.co`
(login por credenciales del agente, `POST .../user/{id}/payment/` sin `reference`,
o sea sin idempotencia). La prueba real lo descartó: desde datacenter Cloudflare
devuelve 403 directo, y con IP residencial argentina aparece un desafío JS de
**Servicepipe** que exige navegador. Decisión del owner: no saltear la protección
de GANAMOS y sacar el modo entero. Si algún día GANAMOS da acceso oficial, el
código está en el historial de git (commits `0093e11`…`eae9431`). Las envs
`GANAMOS_AGENT_*`, `GANAMOS_OP_*`, `GANAMOS_PROXY_URL`/`PROXY_URL`,
`GANAMOS_DEBUG_SHAPES` ya no hacen nada. En `server.js` las banderas
`PLATFORM_NO_STATS/NO_SSO/NO_SELFSIGNUP` salen desde #231 de `girox.FEATURES` (§0.3).

### 0.3 MODO `mijoker` — copia de GANAMOS CON API (Operator API v0.1, #231, 2026-10-21)

**Qué es.** Una sala "copia de GANAMOS" (mijoker.com) que expone una **Operator API**
REST con Bearer token fijo. La doc (Swagger) está detrás de Cloudflare y se transcribió
desde capturas a **`docs/API-MIJOKER-OPERATOR-v0.1.md`** (leerla antes de tocar el
cliente). Se activa con `PLATFORM_MODE=mijoker` (propiedad EB); `manual` y `girox`
quedan intactos.

**Capacidades (`girox.FEATURES`, `src/services/platformService.js`).** El selector
expone por modo `{api, tasks, balance, stats, sso, signup, rollover, bonus, cashier}`:

| | girox | manual | mijoker |
|---|---|---|---|
| api / tasks | ✓ / – | – / ✓ | ✓ / – |
| balance (saldo del jugador) | ✓ | – | ✓ |
| stats (netwin → reembolsos por netwin, VIP, cashback, referidos) | ✓ | – | – |
| sso (CASINO embebido) | ✓ | – (pestaña) | – (pestaña `MIJOKER_PLAY_URL`) |
| signup (registro público crea al jugador) | ✓ | – | ✓ (`MIJOKER_PUBLIC_REGISTER=0` lo cierra) |
| rollover / bonus | ✓ | – | – (todo x0, INCOME liso) |
| cashier (saldo del agente, cierre diario) | ✓ | – | – (`sin_datos`) |

`server.js` deriva `PLATFORM_NO_ROLLOVER = !rollover`, `PLATFORM_NO_STATS = !stats`,
`PLATFORM_NO_SSO = !sso`, `PLATFORM_NO_SELFSIGNUP = !signup`; `PLATFORM_MANUAL` sigue
siendo SOLO manual (bandeja PlatformTask, hgcash "pendiente", `/api/balance` manual…).
Así mijoker hereda todo lo apagado de #196/#207 (reembolsos/VIP/cashback/referidos 404,
crons cortados, migración de textos `/sys_*`, plantilla de reembolso fuera) sin tocar
flujos, pero con saldo visible y acreditación inmediata (`pending:false`). Las
capacidades viajan al front en `/api/public/config` (`features`, `noSso`),
`/api/auth/verify` y `/api/admin/me` (`platformFeatures`): la PWA abre CASINO en pestaña
si `isManual() || noSso()` y oculta el saldo sólo si `features.balance === false`; el
panel pone en `<body>` `platform-manual` (sólo manual), `platform-noextras` (sin stats),
`platform-norollover`, `platform-nobalance` (sólo manual) y usa `_platformFeatures()`.

**Cliente `src/services/mijokerService.js`** (mismo contrato que `giroxService`,
`scripts/test-mijoker-adapter.js` lo verifica export por export). Mapeo:

| contrato | Operator API |
|---|---|
| `createPlatformUser({username,password})` | `POST /users {agentName: MIJOKER_AGENT_NAME, playerName, password}`; clave validada ANTES contra el patrón de la API (3–32 ASCII); 400 "exists" o timeout+GET que lo encuentra → `username_taken`/`alreadyExists` |
| `syncUserToPlatform({username,password,selfSignup})` | GET user → existe: `selfSignup` ⇒ `username_taken` (NO vincula), si no `alreadyExists:true`; no existe ⇒ crea |
| `validateCredentials` | **siempre `valid:false`** (la API no valida la clave; ver seguridad) |
| `getUserInfoByName` / `getUserBalance` | `GET /users?username=` + `GET /users/balance?username=` (cache 8 s + coalescing, invalidado tras plata); `available = balance`, `locked 0`, `active = status==='ACTIVE'` |
| `changeUserPassword` | `PATCH /users/{u}/reset-password` |
| `setUserStatus(u, ACTIVE\|BANNED)` (propio) | `PATCH /users/{u}/status` |
| `createSession` | `{redirectUrl: MIJOKER_PLAY_URL, token:null, openInTab:true}` |
| `ping` | GET de un jugador inexistente: 404 = OK; 401/403 = token rechazado |
| `depositToUser` / `creditGift` / `creditUserBalance` | `POST /account-transfers` INCOME (carga con `wagering.bonusAmount` ⇒ segundo INCOME `<ref>-bonus`) |
| `withdrawFromUser` | `POST /account-transfers` OUTCOME (400 con "insufficient/balance" ⇒ `insufficient_funds`) |
| `getUserMovements` / `getBalanceHistory` | `GET /users/{id}/balance-history` (id numérico cacheado por username; `operations=` con fallback sin el parámetro ante 400) |
| `getPlayerStats(Batch)` | `code:'not_supported'` · `claimPendingBonus` → vacío · `getPlatformConfig` → multiplicadores `[0]`, rollover off |

Rate limit local `MIJOKER_MAX_RPM` (55/min por proceso); reintentos 2/5/15 s sólo en
lecturas y escrituras que no mueven plata.

**⚠️ Seguridad del login.** `server.js` crea la cuenta local cuando `validateCredentials`
dice `valid:true`. La Operator API no puede validar la clave de un jugador ⇒ el cliente
devuelve siempre `valid:false`, y el registro público / landing pasan `selfSignup:true`
para que un username ya existente en la plataforma REBOTE ("ya está en uso") en vez de
vincularse. Vincular un jugador existente sólo lo hace el agente desde el panel.

**IDEMPOTENCIA SIN IDEMPOTENCIA — `src/models/PlatformOp.js`.** `POST /account-transfers`
no acepta `reference`: un reintento a ciegas acredita dos veces. El cliente lleva un
libro mayor local (índice único por `reference`; `kind`, `operation`, `username`,
`amount`, `flow`, `status pending|done|failed|unknown`, `attempts`, `startedAt`,
`finishedAt`, `balanceAfter`, `platformTxId`, `reconciled`, `ambiguous`, `error`). `_moneyOp`:

1. `done` ⇒ `duplicate:true` sin llamar. `pending` menor a `MIJOKER_IN_FLIGHT_MS` (120 s)
   ⇒ `code:'in_progress'` (otra instancia la tiene). `pending` más vieja ⇒ el proceso murió
   ⇒ `unknown`.
2. `unknown` ⇒ RECONCILIAR antes de nada (abajo). Figura ⇒ `done` + `duplicate:true`.
   Historial caído ⇒ `code:'unknown_outcome'` y NO se manda. No figura ⇒ sigue en 3.
3. `failed` / `unknown` no encontrada ⇒ re-claim atómico (`findOneAndUpdate` status∈
   {failed,unknown} → pending, `attempts+1`) y se manda `POST /account-transfers`
   con `retryable:false` (NUNCA se reintenta sola). **#263b: una reference = un monto.** Si
   el reintento llega con OTRO monto que el anotado (p. ej. el `-bonus` de una carga cuyo
   bono se recalculó) NO se manda: `code:'amount_mismatch'` (un `unknown` que no figura
   queda `failed`). Pisar el monto no sirve: la conciliación busca por monto y con
   `idempotency-key` el proveedor puede devolver lo del primer intento.
4. 2xx ⇒ `done` (`balanceAfter = newBalance`). 4xx o rate limit local (`sent:false`) ⇒
   `failed` (la API no movió plata; reintentable con la misma reference). Timeout / red /
   5xx ⇒ `unknown` + reconciliación inmediata.

**Reconciliación (`_reconcile`)**: `GET balance-history` del jugador desde
`startedAt − 60 s` hasta ahora + 60 s, `operations = INCOME|OUTCOME`, hasta 3 páginas de
30; candidato = misma operación + mismo monto (±0.005) + `createdAt ≥ startedAt − 60 s`,
EXCLUYENDO ítems ya atribuidos a otras operaciones `done` del mismo usuario (por
`transactionId` o por el par monto/`balanceAfter`). Encontrada ⇒ `done` con `reconciled`
(`ambiguous:true` si había más de un candidato: se avisa, se marca igual con el más
nuevo). No encontrada ⇒ `failed`. Historial caído ⇒ queda `unknown`, el flujo recibe
`code:'unknown_outcome'` y el listener (`setOpListener`, cableado en server.js) deja una
nota SOLO-AGENTES en el chat del cliente y emite `platform_op` al panel. Dos operaciones
DISTINTAS con el mismo monto en el mismo minuto es el caso ambiguo real: por eso se
excluyen las hermanas ya hechas y se marca `ambiguous`.

**Panel "🔁 Operaciones plataforma"** (sólo admin general, visible cuando `FEATURES.api
&& !tasks`): `GET /api/admin/platform-ops?status=unknown|failed|pending|done|all&username=`
(`count=1` ⇒ sólo `unknownCount`, badge cada 60 s) y **Conciliar** =
`POST /api/admin/platform-ops/:reference/reconcile` (`girox.reconcileOp`): figura ⇒
hecha; no figura ⇒ fallida (se puede rehacer la operación con la misma reference desde
el flujo que corresponda, o a mano). `rejectOp` no existe: una `failed` no mueve plata.

**Qué NO cambia respecto de manual/girox.** Referencias `vip-*` iguales (tabla §4.4);
`_pendingBonusFor`/`_settlePendingBonuses` siguen calculando el bono (sale como segundo
INCOME); hgcash acredita en el acto (`_hgPending` false porque `PLATFORM_MANUAL` es
false); reembolso semanal por planilla (#215) funciona y se acredita al reclamar
(`creditGift` ⇒ `pending:false` ⇒ `_wrfOnTaskSettled('done')` inmediato); ruleta igual.

**Respuestas del proveedor (#232, 2026-10-21)** — tabla completa en
`docs/API-MIJOKER-OPERATOR-v0.1.md`. Lo que cambia el diseño: (a) el cliente ya manda
`idempotency-key: <reference>` en `POST /account-transfers` (lo van a soportar; hasta
entonces lo ignoran y `PlatformOp` sigue mandando); (b) el token vence al año →
`MIJOKER_TOKEN_EXPIRES_AT` (opcional) hace que el boot, "Probar conexión" y un
recordatorio diario (log + Telegram) avisen desde 30 días antes; (c) hoy NO hay rate
limit (429 + `Retry-After` si lo activan) → `MIJOKER_MAX_RPM` default 120; (d) pueden
desarrollar link de sesión (SSO), iframe (hay que darles el dominio) y un endpoint de
stats por rango: cuando existan se implementan `createSession` / `getPlayerStats` en el
cliente y se ponen `sso:true` / `stats:true` en `FEATURES.mijoker` — todo lo demás ya
está condicionado por esas banderas; (e) un agente por publicista es posible
(`agentName` en el alta): hoy se usa uno solo, un alta por publicista sería un
`agentName` por `Campaign` (como `giroxPublisherKeys`) y NO está hecho.

**Lo que la API no dice y hay que mirar en la primera prueba real:** formato de
`operations` (¿uno o varios?), orden de los ítems del historial (el cliente ordena por
`createdAt`), formato de los errores (se lee `message`/`error`/`detail`), rate limit real.

## 1. Visión general del negocio

Sala de juegos para Argentina que es un **wrapper sobre 1girox** (plataforma de juego
externa; Partner API REST/JSON, panel de administración `admin.1girox.com`, web del
jugador `1girox.com`). Hasta el 2026-07-31 la plataforma era **JUGAYGANA**
(`admin.agentesadmin.bet` / `jugaygana44.bet`) — ver §4 para la migración.
El sistema VIPCARGAS:
- Capta jugadores (pauta/publicistas/referidos/orgánico) y los crea en 1girox por API.
- Gestiona **cargas** (manuales por agente, o AUTOMÁTICAS vía banco hgcash + IA de
  comprobantes) y **retiros** (self-service con confirmación de agente y pago
  automático por hgcash).
- Da **reembolsos** sobre la pérdida real/NETWIN (diario/semanal/mensual), **ruleta
  diaria**, **fueguito** (racha), **bono instalación $5.000**, **referidos** (el referidor
  cobra un % del netwin de sus referidos: comando `/sys_referral_pct`, 3% por defecto, #195) y **campañas/publicistas** con
  sub-atribución por influencer.
- El "saldo real" del jugador vive en 1girox; VIPCARGAS guarda atribución, bonos,
  reclamos y el registro permanente de transacciones.
- Al casino se entra por **login único (SSO)**: el botón CASINO pide un link de acceso
  de un solo uso — el cliente ya no tipea usuario ni contraseña de la plataforma.

UX del cliente: PWA (`public/`) con chat en vivo (Socket.IO) + push (FCM). Los
agentes operan desde `public/adminprivado2026/`. Deploy: AWS Elastic Beanstalk
(posible multi-instancia → Redis para socket.io adapter, rate-limits y locks).
Secrets desde AWS SSM cargados async en el bootstrap (final de server.js).

## 2. Modelos de datos y relaciones (`src/models/`)

Todos los modelos canónicos viven en `src/models/`. `config/database.js` los
re-exporta (NO los redefine, salvo **ExternalUser** y **UserActivity** que son
exclusivos suyos) y es el `connectDB` REAL que usa server.js (TTL de mensajes con
autorreparación de índice). `src/models/index.js` tiene OTRO connectDB con las
migraciones de índices de referidos — **NO se usa desde server.js** (solo exporta
modelos); sus migraciones corren únicamente si algo llamara a ese connectDB.

### Núcleo
- **User** — jugadores y staff. Claves: `id` (uuid string — casi todo el código usa
  `id`, NO `_id`), `username` + **`usernameLower`** (copia indexada para búsquedas
  case-insensitive; la mantiene un pre-save + backfill en cada arranque — ver
  `findUserByUsernameCI`), `password` (bcrypt vía pre-save), `role`, `phone` +
  **`phoneKey`** (clave normalizada para unicidad — quita país/0/9 AR), `phoneVerified`,
  `phoneVerificationPending` (bloquea SOLO retiros), `mustChangePassword` (bloquea casi
  todo vía authMiddleware), `tokenVersion` (revocación de sesiones), `isBlocked`/
  `blockReason`. **1girox:** `giroxUserId` (ID numérico del jugador — desde la v1.9 lo
  devuelve el propio `stats` y se persiste "gratis"; ya no bloquea nada, todo va por
  username), `giroxSyncStatus`
  (`pending|synced|linked|error|invalid_username|not_applicable`), `giroxSyncError`,
  `giroxPasswordSynced` (la clave local es bcrypt irrecuperable: los migrados se crearon
  con clave random y la real se replica en el próximo login). Campos `jugaygana*`
  (`jugayganaUserId/Username/SyncStatus/SyncError`) y `source:'jugaygana'` **se conservan
  intactos para poder revertir** — ya no se usan para operar. FCM: `fcmToken` legacy + `fcmTokens[]`
  (multi-dispositivo, `context:'standalone'` = PWA instalada). Atribución:
  `acquisitionCampaign/Source/Influencer/Utm`, `createdByEmployeeId`. Referidos:
  `referralCode`, `referredByUserId`. Meta: `metaFbc/metaFbp/landingUrl`.
  Anti-multicuenta: `registrationIp/UserAgent`. Panel: `tags[]`, `adminNotes`,
  `tagHistory`. **VIP:** `lifetimeWagered` (cache de la suma de VipWagerMonth, sólo se
  actualiza con `$max`), `vipLevel` (0 = sin nivel; NUNCA baja; se avanza recién
  DESPUÉS de acreditar el bono del nivel), `vipLevelUpdatedAt`. Otros:
  `installBonusClaimed`, `notificationPlan`, `notifMonthlyCounts`,
  `loginWithoutPassword`, `withdrawalAccount`, `pendingAccessCode`.
- **Transaction** — registro PERMANENTE (sin TTL). `type`: deposit|withdrawal|bonus|
  refund|transfer|referral_commission|fire_reward|rakeback|vip_levelup|roulette
  (`roulette` desde 2026-09-07: antes la ruleta no escribía Transaction).
  `metadata.creditedAs` ('bonus'|'deposit') en ruleta y fueguito = cómo salió de
  verdad hacia 1girox (fallback a depósito queda registrado).
  `metadata.source` distingue regalos ('install_bonus','welcome_gift') y devoluciones
  ('payout_refund') que se EXCLUYEN de los reportes de carga real. **Fuente de toda la
  analítica.**
- **VipWagerMonth** — apostado de casino de un usuario en un mes calendario (ART).
  Base del acumulado VIP (`User.lifetimeWagered` = suma de estos buckets). Único por
  `userId+monthKey`; el motor SIEMPRE escribe con `$set` (nunca `$inc`) → recalcular
  es idempotente y multi-instancia-safe. `closed:true` = mes terminado y recalculado
  completo (no se vuelve a consultar a la plataforma).
- **Message** — chat. **TTL 3 días** (índice sobre `timestamp`, autorreparado en
  connectDB). `senderRole` define el lado; `adminOnly:true` = solo lo ven admins;
  `metadata.kind:'welcome'` = throttle de bienvenida.
- **ChatStatus** — estado de conversación (open/closed/payments/comunidad + category
  cargas/pagos). Se crea recién con ACTIVIDAD del usuario (welcome o primer mensaje),
  no al crear la cuenta. Lleva el reloj SLA (`pendingSince/Preview/Type`).
- **ChatDelay** — snapshot permanente de demoras de atención que superaron el umbral
  (sobrevive al TTL de Message). Umbrales: cargas 2min / pagos 30min (configurables).

### Plata / banco automático (hgcash)
- **BankMovement** — cada movimiento que hgcash notifica por webhook. `matchStatus`:
  pending→claiming→shadow_matched|auto_charged|manual_charged|needs_review|duplicate|
  error|ignored. Dedupe por `movementId` único.
- **Comprobante** — cada imagen que la IA (Claude vision) clasificó como comprobante.
  `originHolderKey` (#184) = titular de origen normalizado (`src/utils/holderKey.js`,
  ≥2 palabras y ≥8 letras) para cruzar multicuenta entre usuarios aunque el banco no
  tenga API.
  `dedupeKey` (N° operación normalizado, descartando CBU/CUIT) + `imageHash` (SHA-256)
  para detectar reutilización. `bankMatchStatus` para la auto-carga.
- **BankMovement** — cada movimiento que hgcash notifica por webhook (ver arriba).
  **Desde 2026-09-11 (#183):** `fromKey` (identidad bancaria normalizada del titular),
  `chargeSource` (auto | assigned | manual_link | legacy_amount | legacy_name |
  close_link), `transactionId` (Transaction.id de la acreditación vinculada),
  `assignedBy/At`, `resolution/resolutionNote/resolvedBy/At` ("no corresponde"),
  `outKind` (payout | sweep | unknown), `payoutId`, `sweepId`.
- **BankSweep** (#183) — BAJADAS: salidas de hgcash a un CBU externo (financiera) para no
  acumular capital; solo admin general / pagos; externalID `sweep-<id>`; registro permanente.
- **DailyClose** (#183) — cierre diario por `dateKey` ART: `summary`, `cashier` (cruce con
  el cajero 1girox — hoy `sin_datos`), `bank` (saldo hgcash), `diffs[]` con `key` estable y
  `resolved`.
- **CashierSnapshot** (#183) — saldo del cajero (cuenta agente 1girox) tras cada operación
  de plata + `opAmount` con signo; TTL 120 d. ⚠️ La Partner API v1.15 NO informa el saldo
  del agente → colección vacía hasta que 1girox lo agregue (`giroxService.
  setCashierBalanceHook` ya está cableado para `agent_balance`).
- **HgcashCharge** — candado de idempotencia de la carga automática: índice único por
  `chargeKey` (coelsaCode) — la MISMA transferencia se acredita UNA sola vez entre
  instancias. Si la carga falla en 1girox, el registro se BORRA para permitir retry
  (el retry manda la misma `reference`, así que no puede duplicar del otro lado).
- **PendingPayout** — retiro self-service pendiente de que un agente confirme.
  `deductAtPay:true` (flujo actual) = las fichas se descuentan AL CONFIRMAR, no al
  solicitar. `debitConfirmed` = verificación anti-retiro-fantasma (el saldo tiene que
  haber bajado de verdad). `status`: pending_review→paying→paid|failed|cancelled.

### Captación / marketing
- **Campaign** — publicista/pauta. `code` inmutable (va en la URL). **`giroxApiKey`**
  (`select:false`, texto plano, formato `pk_...`) = la cuenta del publicista en 1girox:
  una key sola reemplaza al par usuario+contraseña de sub-agente que había en JUGAYGANA
  (la jerarquía la define la key). **`hasGiroxKey`** es el espejo booleano SIN
  select:false para que el listado del panel muestre el badge sin traer el secreto —
  mantenerlo en sincronía en TODOS los caminos que escriben o limpian la key.
  **`giroxApiKeysExtra`** (2026-08-19, `[String]` select:false) = POOL de keys
  adicionales del MISMO publicista (ver §4.3: N keys = N×60/min). Los campos
  `jugayganaUsername/jugayganaPassword` quedan para revertir. También `influencers[]`
  (lista fija para sub-atribución analítica).
  **⚠️ RUTEO POR DUEÑO (2026-08-05):** la key MASTER NO ve por Partner API a los
  jugadores creados bajo un sub-agente. `User.giroxOwnerCampaign` marca la campaña
  dueña (se setea en el alta del publisher_admin con key OK) y `giroxService` firma
  TODAS las operaciones de ese jugador con la key de esa campaña (keyResolver
  inyectado desde server.js, cache 60s; el batch de stats se agrupa por key).
  Consecuencia: las cargas a esos jugadores salen del SALDO del sub-agente en
  1girox — mantenerlos fondeados.
- **CampaignClick** (TTL 90 días), **InfluencerStory** (placement con costo; la
  atribución de registros es por VENTANA HORARIA calculada a demanda en
  publisherAnalyticsService).
- **Referral**: ReferralEvent (atribución, 1 por referido), ReferralCommission
  (cálculo por período `YYYY-MM`, con liquidación INCREMENTAL/delta —
  `settledOwnerRevenue`), ReferralPayout (pagos, soporta múltiples por período).

### Notificaciones / retención
- **NotificationRule** (+ Suggestion con approval-gate 48h, + NotificationHistory con
  tracking de ROI), **NotifTemplate** (tipos: invitacion|regalo|reembolso — bono_50/100
  ELIMINADOS), **ScheduledNotif** (once/daily/weekly, worker cada 60s), **PromoBonus**
  (bono de carga vigente, 1 sola carga; cap de LECTURA a 30% en
  `_getActivePromoBonus` SOLO para bonos automáticos — los de LOTE,
  `sourceRuleCode:'lote'`, están EXENTOS porque los configura un agente a mano,
  hasta 200%; con `opts.includeFixed` el endpoint admin también ve regalos de
  $ fijo → cartel "REGALO PENDIENTE"), **NotifBatch** (lote de notificaciones
  con regalo, 2026-08-14: recipients embebidos con channel/delivery/claimedAt/
  promoBonusId/credited*, modos code/window, giftType percent/fixed, código
  público con maxClaims, `sendDone` para el motor reanudable — ver §7),
  **BonusStrategyConfig** + **StrategyEnrollment** (estrategia
  por voto de encuesta — APAGADA), **EncuestaVote/EncuestaFire** (motor encuesta —
  bonos apagados), **InactividadFire** (motor inactivos — APAGADO).
- **CashbackClaim** (2026-09-11) — reclamo del REEMBOLSO EN VIVO acumulativo
  (`docs/ESPEC-REEMBOLSO-1GIROX.md`). Índice único `userId+dateKey+seq` = candado
  del reclamo y fuente de la reference `vip-cbk-*`; `status` pending|credited (los
  pending cuentan como cobrado → cierran la carrera de doble click); `creditedAs`
  bonus|deposit. En `User`: `cashbackAnchorAt` / `cashbackCarryNet` (puede ser
  NEGATIVO) / `cashbackCarryGranted` = acumulador PLEGADO del neto de por vida
  (la API de stats admite 92 días por consulta). Ver §5.
- **DailyRouletteSpin** — 1 giro/día (índices únicos userId+dateKey y
  username+dateKey). Auto-crédito en 1girox; `credit_failed` → retry desde panel.
  **#188:** `prizeType` (cash | percent | none), `prizePct`, `rolloverX`; estados
  `percent_pending` / `percent_used` para los premios "% en la próxima carga", que
  quedan pendientes en `User.dailyRoulettePendingPct/Label/SpinId/At`.
- **Review** (1 por user, moderada), **OtpCode** (TTL 5 min, hash bcrypt, 3 intentos),
  **FbAdsWebhookQueue** (cola de reintentos al sistema externo fb-ads),
  **RefundClaim** (índice único userId+type+periodKey contra doble cobro),
  **FireStreak** (racha fueguito + premios pendientes), **Config** (key/value: cbu,
  hgcash, refundPercents, fireMilestones, flags de migración one-shot, etc.),
  **Command** (comandos `/...` y mensajes automáticos `/sys_*`, `isSystem:true`).

## 3. Ciclo de request / autenticación / roles

- `authMiddleware` (server.js ~L2497): JWT del header `Authorization: Bearer` o de la
  cookie httpOnly `admin_api_session` (el panel usa cookie). Valida firma HS256, busca
  el User por `id` con select mínimo (`AUTH_USER_FIELDS` — ⚠️ si un chequeo nuevo
  necesita otro campo, sumarlo ahí), chequea isActive/isBlocked/`tokenVersion`.
  publisher_admin: lockdown contra `PUBLISHER_ADMIN_ALLOWED_PATHS`. mustChangePassword:
  solo deja pasar `MUST_CHANGE_PASSWORD_ALLOWED_PATHS` (admins se auto-limpian).
- Middlewares de rol: `adminMiddleware` (admin/depositor/withdrawer/comunidad),
  `depositorMiddleware` (admin/depositor/comunidad), `withdrawerMiddleware`
  (admin/withdrawer), `publisherAdminMiddleware`. Acciones sensibles re-chequean
  `req.user.role === 'admin'` explícito (patrón obligatorio — ver #80).
- **`src/middlewares/auth.js` es OTRO sistema de auth** (access 15m + refresh 7d,
  blacklist EN MEMORIA no compartida entre instancias) usado SOLO por las rutas de
  referidos. Lazy getters de JWT_SECRET (SSM carga después del require).
- Secrets: `loadSecretsFromSSM()` en el bootstrap async → NUNCA leer secrets al
  require; leerlos en runtime.
- Cookies admin: `admin_session` (Path=/adminprivado2026) + `admin_api_session`
  (Path=/api), 8h, SameSite=Strict. `GET /api/admin/me` revalida la cookie contra DB
  y devuelve un token fresco para Socket.IO.
- Rate limiting: `generalLimiter` 300/min (keyed por cookie de sesión admin o IP; en
  memoria), `authLimiter` 10/min y `sensitiveLimiter` 10/15min (Redis compartido con
  fallback a memoria — `RedisBackedRateStore`), `smsIpLimiter`/`bulkSmsIpLimiter`/
  `registerIpLimiter` (Redis INCR+EXPIRE con fallback), `platformSessionLimiter`
  (SSO al casino: 20 cada 5 min **por userId, no por IP** — con el CGNAT de las
  telefónicas argentinas limitar por IP dejaría barrios enteros compartiendo cupo;
  además protege el presupuesto de 60 req/min de la Partner API).
- Socket.IO (~L7488): `authenticate` revalida contra DB (isActive/isBlocked/
  tokenVersion). Rooms: `admins`, `user_<id>`, `chat_<id>`. Maps `connectedUsers`/
  `connectedAdmins`. Entrega con ack-timeout 3s → fallback push FCM (socket fantasma).

## 4. Integración 1girox (Partner API + panel de reportes)

Migración hecha el **2026-07-31**. Los archivos de JUGAYGANA (`jugaygana.js`,
`jugaygana-movements.js`, `src/services/jugayganaService.js`,
`jugayganaPublisherSessions.js`, `referralRevenueService.js`,
`jugayganaUserLinkService.js`) **siguen en el repo pero NINGÚN código los importa** —
server.js los sacó de sus requires (~L428 hay una lápida explicando dónde vivían).
Quedan sólo para poder revertir; se borran más adelante. **No los uses para nada nuevo.**

### 4.1 Los módulos vivos

| Módulo | Usa | Para qué |
|---|---|---|
| `src/services/giroxService.js` | server.js (`girox.*`), migración | **Cliente ÚNICO de la Partner API.** Altas (`createPlatformUser`, `syncUserToPlatform`), consulta (`getUserInfoByName`, `getUserBalance(WithRetry)`), credenciales (`validateCredentials`, `changeUserPassword`), SSO (`createSession`) y plata (`depositToUser`, `withdrawFromUser`, `creditUserBalance`, `creditGift`). Auth por header `X-Api-Key`. Rate limit + reintentos propios. **Rollover GLOBAL (#184):** `setRolloverResolver(fn)` inyectado desde server.js; se aplica en los 3 puntos por donde pasa todo bono (`creditGift`, `creditUserBalance` con multiplier, `bonus_multiplier` de `depositToUser`) salvo `ignoreGlobalRollover:true`. |
| `src/services/giroxReportsService.js` | reembolsos, referidos (`giroxReports.*`) | **Netwin (GGR) por jugador y rango.** ⚠️ NO es la Partner API: habla con el PANEL `admin.1girox.com`. `getPlayerNetwinForDateRange`, `findPlayerIdByUsername`, `getPlayerInfoById`. |
| `src/services/giroxUserLinkService.js` | reembolsos, referidos | `resolveGiroxUserId(userId, username)` — lee `User.giroxUserId` y, si falta, lo backfillea al vuelo contra el panel (match EXACTO del nombre, doble verificación). |
| `src/services/giroxPublisherKeys.js` | publisher_admin create-user, panel | Alta de jugadores con la **API key de la campaña** (`Campaign.giroxApiKey`). `createUserAsPublisher`, `testKey`. `invalidateSession()` quedó como **no-op** (no hay sesiones que tirar). |
| `src/utils/periodRanges.js` | reembolsos | Rangos ayer/semana/mes en hora Argentina. Eran funciones de `jugaygana.js`; son PURAS y se movieron acá para que el cliente viejo se pueda borrar. **No tocar los strings de fecha: alimentan los `periodKey` de RefundClaim.** |
| `scripts/migrate-users-to-girox.js` | one-shot manual | Migración de la base de usuarios (ver §4.7). |

### 4.2 Qué DESAPARECIÓ (el doc viejo insistía con estas cosas)

- ❌ **Los ×100 de centavos.** 1girox trabaja en **PESOS** (admite 2 decimales).
  Multiplicar por 100 en cualquier lado sería cargar 100 veces de más.
- ❌ **Las 4 sesiones independientes / `ensureSession` / mutex de login / pool por
  publicista.** No hay login: la auth es un header `X-Api-Key` fijo. No hay token que
  venza ni sesión que invalidar → un cambio de key desde el panel tiene efecto
  inmediato en TODAS las instancias (con JUGAYGANA cada instancia de EB cacheaba su
  propio pool y sólo se invalidaba la que atendía el PUT: era un bug real).
- ❌ **El HTML de Cloudflare.** La Partner API responde JSON siempre (se pide con
  `Accept: application/json`). Ya no hace falta `isHtmlBlocked()` ni el tri-estado
  found/not_found/error de `lookupUserOrError`. **Ojo:** el PANEL de reportes SÍ está
  detrás de Cloudflare y su cliente conserva la detección de HTML.
- ❌ **`jugayganaUserId` como llave de las operaciones de plata.** Todo va por
  `username`. El ID numérico ahora sólo existe para los REPORTES (ver §4.6).

### 4.3 Rate limit — 60 req/min **POR API KEY** (2026-08-19) ⚠️ y POR INSTANCIA

La Partner API permite **60 requests por minuto POR API KEY** (confirmado por su
soporte; a pedido suben keys puntuales a 180) y devuelve 429 al pasarse. Desde
2026-08-19 el limitador local de `giroxService` es **por key ("carril")**, no una
ventana única: la master, cada key de consultas y cada key de publicista esperan
su propio cupo. Techos locales:

- **Master** (o sin key): `GIROX_MAX_RPM` (default 55).
- **Keys de publicista**: `GIROX_PUBLISHER_MAX_RPM` (default **30** — NO heredan
  el de la master, que puede tener el límite subido) + overrides por key con
  `GIROX_PUBLISHER_KEY_RPM=pk_x:90,...`.
- **Keys de consultas** (`GIROX_API_KEY_CONSULTAS=pk_a:90,pk_b:30`): sufijo
  `:rpm` propio; sin sufijo → `GIROX_MAX_RPM`. Son keys del MISMO agente que la
  master; las lecturas puras (`getPlayerStats`, batch del grupo master —
  `readOnly:true` en `_request`) firman con la que tenga más lugar libre. Nunca
  reemplazan la key de un publicista (es la única que ve a SUS jugadores).

Además hay **POOL de keys del MISMO publicista** (`Campaign.giroxApiKeysExtra`):
el resolver devuelve `[principal, ...extras]` y `_pickPublisherKey` elige la de
más lugar libre — **UNA vez por operación, antes del loop de reintentos** (la
reference no cambia entre reintentos). N keys = N×60/min de cupo. Se gestiona
desde el panel (campo multi-key coma-separado que SUMA al pool + endpoints
`pool-status`/`pool-remove`, solo admin).

Y hay **cache + coalescing de lecturas** (la causa raíz del lag nocturno era el
poll de saldo cada 30s × usuarios online del mismo publicista): jugador
`GIROX_PLAYER_CACHE_MS` (8s), netwin `GIROX_STATS_CACHE_MS` (90s), solo éxitos.
⚠️ REGLAS DE PLATA: tras cada operación de plata se invalida el cache del
usuario (con guard anti-race por timestamp contra lecturas en vuelo), y toda
DECISIÓN de plata pasa `{fresh:true}` (guards bono-sobre-bono, anti-fantasma
del retiro, claims de reembolso). Las lecturas de display van cacheadas. El
poll del front bajó a 90s (el socket `balance_updated` sigue instantáneo).

⚠️ **El limitador sigue siendo POR PROCESO.** En AWS EB con N instancias el
techo real por key es N×techo_local → criterio: **techo local = límite de la
key en la plataforma ÷ N instancias**. El 429 igual se reintenta respetando
`Retry-After`. El boot loguea la radiografía `[girox] config:` (a stdout, que
sí entra en los logs de EB — los warns del limitador también se espejan a
console desde 2026-08-19).

La misma cuota la comparte el script de migración: mientras corre, producción
sigue pidiendo saldos, cargas y retiros contra el mismo cupo de la master.

### 4.4 Idempotencia por `reference` — LA REGLA DE ORO

> #231: en `PLATFORM_MODE=mijoker` la API NO acepta `reference`; la misma regla la
> garantiza el libro mayor local `PlatformOp` (§0.3). Las referencias `vip-*` de la
> tabla de abajo se usan igual en los tres modos.

Cada operación de plata (deposit / withdraw / bonus) lleva una `reference` de hasta
**100 caracteres** que es su llave de idempotencia. Si se repite, 1girox NO vuelve a
mover plata: responde `duplicate:true` con los datos de la operación original.

**Regla de oro: ante timeout o error de red, reintentar SIEMPRE con la MISMA
reference.** Nunca generar una nueva para el mismo pago.

Una reference mal elegida rompe plata **en las dos direcciones**:
- Si **se repite entre operaciones distintas** → la segunda vuelve `duplicate:true` y
  el cliente **NO cobra** (parece exitosa: hay que mirar el flag).
- Si **cambia entre reintentos del mismo pago** → se paga **dos veces**.

Corolario: la reference tiene que salir de algo **estable y persistido** (un id de
Transaction generado ANTES de llamar, el periodKey del reembolso, el id del movimiento
bancario). `giroxService` genera una al vuelo si no se le pasa ninguna, pero **loguea
un warning**: eso cubre sólo los reintentos internos de esa llamada, no un reintento
del usuario o del agente.

Prefijos en uso hoy:

| Prefijo | Flujo | De dónde sale |
|---|---|---|
| `vip-dep-<txId>` | Carga manual del agente | uuid generado antes de llamar y reusado como `Transaction.id` |
| `vip-depbonus-<txId>` | Bonificación de esa misma carga | ídem (Transaction del bonus) |
| `vip-wd-<txId>` | Retiro manual del agente | ídem |
| `vip-sdep-<uuid>` | `POST /api/movements/deposit` (self-service) | uuid al vuelo |
| `vip-swd-<uuid>` | `POST /api/movements/withdraw` (self-service) | uuid al vuelo ⚠️ sin persistir: no protege contra un reintento del cliente |
| `vip-bonus-<txId>` | Bono manual desde el panel | uuid reusado como Transaction.id |
| `vip-rf-<periodKey>-<userId>` | Reembolsos | **derivada del PERÍODO, no del RefundClaim.id** (ver abajo) |
| `vip-hg-<coelsa\|movementId>` | Auto-carga hgcash | identificador del MOVIMIENTO bancario (el mismo `chargeKey` del candado) |
| `vip-roulette-<spinId>` | Premio de ruleta | id del DailyRouletteSpin |
| `vip-fire-<userId>-d<día>-<fecha>` | Premio de fueguito | userId + hito + día ART |
| `vip-install-<userId>` | Bono instalación $5.000 | userId (una sola vez en la vida) |
| `vip-payout-<payoutId>` | Débito al confirmar un retiro | PendingPayout.id |
| `vip-payoutref-<payoutId>` (+ `-chips-` / `-bonus-`) | Devolución de retiro rechazado | PendingPayout.id |
| `vip-refcom-<payoutId>` | Comisión de referidos | ReferralPayout.id (uuid persistido en Mongo ANTES de llamar; si un intento anterior quedó pending/failed se REUSA el documento ⇒ misma reference) |
| `vip-lvl-<userId>-<idx>` | Bono por alcanzar un nivel VIP | userId + índice del nivel (cada nivel se paga UNA vez en la vida; por eso NO se pueden reordenar los idx de vipLevels.js) |
| `vip-rake-<fromDateStr>-<userId>` | Rakeback semanal VIP | lunes de la semana reclamada + userId (derivada del PERÍODO, igual que los reembolsos y por el mismo motivo) |
| `vip-welcome-<userId>` | Bono sorpresa del código de bienvenida (tipo cash) | userId (uno por cuenta para siempre, como el de instalación) |
| `vip-nbatch-<batchId>-<userId>` | Regalo de fichas de un lote de notificaciones | id del NotifBatch + userId (uno por lote por usuario — los reintentos del motor o del canje jamás pagan dos veces) |
| `vip-wrf-<periodKey>-<usernameLower>` | Reembolso SEMANAL por planilla (#215, GANAMOS) | la semana (fecha "desde" del lote) + el usuario: estable aunque la semana se anule y se vuelva a subir → una semana se cobra UNA vez |
| `vip-cbk-<userId>-<YYYY-MM-DD>-<seq>` | Reembolso EN VIVO acumulativo | userId + día ART + `seq` del índice único de CashbackClaim: si el crédito falla se borra el doc y el reintento reusa el MISMO seq → misma reference → `duplicate:true` |

⚠️ **Por qué la del reembolso sale del período y no del id del claim** (`_refundReference`,
server.js ~L6086): si la acreditación falla, el handler BORRA el RefundClaim para que el
usuario pueda reintentar, y el reintento genera un id nuevo. Con una reference derivada
de ese id, un fallo FALSO (se acreditó pero se perdió la respuesta por timeout) pagaría
DOS VECES. Derivándola del `periodKey` (que ya es único por usuario+tipo+período), el
reintento manda la misma reference y la plataforma responde `duplicate:true`.

### 4.5 Rollover y bonos ACTIVOS en la plataforma

1girox tiene el feature "Rollover y Bonos" **activo**. Consecuencias:

- **Los retiros se validan contra `wagering.available`, NO contra `balance`.** El
  jugador puede tener saldo que todavía no puede retirar (objetivo de apuestas
  pendiente). `getUserBalance` devuelve `balance`, `available`, `locked`, `bonusLocked`.
  Validar contra `balance` ⇒ la plataforma rechaza con `rollover_locked` y queda un
  retiro colgado en el panel. El confirm de payouts (~L12898) ya usa `available`.
- **Regalos = BONO 0 "regalo directo" (2026-09-07; Partner API v1.10+, manual v1.15
  §2.9/§2.12).** `creditUserBalance(username, amount, reference)` SIN `multiplier`
  va por `POST /players/{username}/bonus` con `multiplier: 0`: la plata queda
  disponible/RETIRABLE al instante, **no pasa por el reclamo** ("el bono 0 nunca
  pasa por el claim: se acredita directo") y **no pisa el bono en curso**. En el
  ledger figura `type: "bonus"` → en el panel de 1girox se ve como **Bono**, no como
  Carga. Lo usan: reembolsos (`vip-rf-*`), ruleta (`vip-roulette-*`), rakeback
  (`vip-rake-*`), bono de nivel VIP (`vip-lvl-*`), comisiones de referidos
  (`vip-refcom-*`), fueguito con rollover 0 y la parte "bonus" de la devolución de
  un retiro rechazado (`vip-payoutref-bonus-*`).
  - **Precheck** contra `GET /config` (cacheado 10 min): `bonus.enabled`,
    `bonus.standalone_enabled`, `0 ∈ bonus.multipliers` y `fixed_min ≤ monto ≤
    fixed_max` (config real del owner: min 2 / max 1.000.000 → un reembolso de $1
    va por depósito). Si no pasa → **depósito libre con la MISMA reference** (log
    info). Si el precheck pasa pero la plataforma responde `feature_disabled`,
    `bonus_out_of_range`, un 422 de validación o `player_not_found` → mismo
    fallback (en un 422 no se mueve plata, reusar la reference es seguro). Errores
    transitorios (red/429/5xx) NO caen al depósito: se devuelven para que el caller
    reintente con la misma reference. El resultado trae `creditedAs:
    'bonus'|'deposit'`.
  - **Cinturón:** si la respuesta trajera el regalo "a reclamar" (`requirement_id`
    presente en `claimable`), se reclama SÓLO ese requirement — nunca claim-all
    (decisión del owner #162: no auto-reclamar el regalito que el cliente ya tenía).
  - **Kill switch sin deploy:** `GIROX_GIFT_AS_BONUS=0` → todo vuelve a depósito
    libre (comportamiento hasta 2026-09-07). La radiografía de boot `[girox]
    config:` y `GET /api/admin/girox/health` (`regalosComoBono`) muestran el modo.
  🪦 Entre la v1.7 (2026-07-31) y la v1.10 (2026-08-03) el bono 0 SÍ quedaba "a
  reclamar"; por eso hasta el 2026-09-07 todos los regalos iban por `/deposit` y
  figuraban como "Carga" (reclamo del owner con captura del panel).
- **ROLLOVER GLOBAL de bonos (2026-09-16, #184, espec §A):** `Config[
  'bonusRolloverGlobal'] = { enabled, x }` (default ENCENDIDO x3; opciones 0/2/3/5/10;
  card "🎯 Rollover GLOBAL de bonos" del panel, solo admin general). Mientras está
  encendido, TODOS los bonos/regalos salen con ese rollover y los individuales de cada
  flujo se ignoran (bonus del agente, Bonificación, código de bienvenida, lotes,
  fueguito, reembolso en vivo, reembolsos, rakeback, nivel VIP, ruleta). Apagado =
  cada flujo con el suyo (sin migración). `getGlobalBonusRollover()` valida `x`
  contra `bonus.multipliers` de la cuenta y usa el permitido más cercano hacia ARRIBA
  (`effective`, `snapped`). El owner pidió x3 habilitado en la cuenta (2026-09-16), así
  que el efectivo es x3; si alguna vez la plataforma lo quita, el panel avisa y usa x5.
  Se aplica en el CLIENTE (`giroxService`, resolver inyectado), no en los endpoints:
  `creditGift` (regalo como bono con rollover; con x0 = bono 0 de siempre; con bono
  activo > $50 se UNIFICA con el anterior — #259, ver abajo — y lo que no se puede va a depósito con multiplier), `creditUserBalance` con
  `multiplier` y `depositToUser` cuando lleva `bonus_amount/bonus_percent`.
  **Excluidos:** comisiones de referidos y devolución de retiro rechazado
  (`ignoreGlobalRollover:true`). Lo que se le DICE al cliente (fueguito, reembolso en
  vivo, código de bienvenida, lotes) usa `applyGlobalRollover(valorDelFlujo)` para
  coincidir con lo acreditado; el cliente además devuelve `rolloverApplied`.
- **Regalo a un jugador con bono activo = UNIFICAR (#259, default; réplica #237 de CARGASGIROXactivo):** `creditGift` con
  `fallback:'merge'` otorga `/bonus` por `bonus_locked + regalo` con el rollover vigente y la MISMA reference (1girox cancela el
  resto del viejo). Devuelve `mergedOld`, `mergedTotal`, `giftAmount`; el caller sigue registrando SOLO el regalo y agrega
  `metadata.mergedBonus` (`_giftMeta(result)` o a mano). Control por saldo de la respuesta → `setGiftMergeAnomalyHook` apaga el modo
  (vuelve a `'deposit'`) y alerta por Telegram. Un mensaje al cliente con el objetivo de apuesta usa `mergedTotal || monto`.
  No se unifica (→ depósito con rollover): algo "a reclamar", total sobre `fixed_max`, monto fuera de rango, rechazo de la plataforma.
- **Los otros dos modos (#258, réplica #236):** `Config['bonusRolloverGlobal'].fallback` = `'merge'` (default) | `'deposit'`
  (depósito con multiplier, figura como Carga) | `'bonus0'` (`_creditDirectGift`: bono 0, figura como Bono, `rolloverApplied:0`).
  Resolver `girox.setGiftFallbackResolver`, inyectado por server.js (en los adaptadores manual / mijoker es un no-op de contrato).
  Todo regalo que igual salga por depósito queda con `metadata.creditedAs:'deposit'` en su Transaction (`_giftMeta(result)`, que
  devuelve `{}` fuera de 1girox): lo suma `summary.giftsAsDeposit` de Transacciones para el cierre (junto a `summary.mergedBonus`).
  Quien le diga al cliente el rollover de un regalo usa `result.rolloverApplied`, no el del flujo.
- **Descripción hacia 1girox (#260/#261, réplica #238/#239):** toda acreditación manda un texto que empieza con el TIPO en mayúsculas
  (`REEMBOLSO …`, `REGALO — …`, `BONO …`, `COMISIÓN de referidos — …`, `DEVOLUCIÓN …`) vía `_platDesc(detallado, deSiempre)`: el
  detallado viaja SOLO con `PLATFORM_MODE=girox`; en manual / mijoker va el de siempre (lo lee el agente en la bandeja). Un regalo
  que cae a `/deposit` lleva además el prefijo de `_giftAsDepositDesc` ("BONO (contar como BONO, NO como carga): …"). La descripción
  de la Transaction local y lo que lee el cliente no cambian. Test: `node scripts/test-gift-fallback.js`.
- **`opts.multiplier` EXPLÍCITO** (incluido 0) = `/bonus` ESTRICTO, sin fallback: un
  `bonus_out_of_range` se devuelve como error (botón Bonificación del panel, welcome
  code cash, lotes con regalo). Con multiplier >0 el bono queda bloqueado hasta
  apostar amount × multiplier, con `claim_required` puede quedar "a reclamar" (los
  callers hacen `claimPendingBonus`) y ⚠️ **PISA un bono activo previo** ("bono
  sobre bono": se debita lo que quedaba del viejo).
- **FUEGUITO (2026-09-07, `_creditFireReward` en server.js):** con rollover >0
  (Config['fireRolloverMultiplier'], default 5, editable en el panel — validado
  contra `bonus.multipliers`) el premio va por **`/bonus` con ese multiplier** →
  figura como BONO, jugable ya, retirable tras apostar multiplier × premio; con
  `claim_required` el jugador lo libera tocando el regalito del casino al
  completar el objetivo. Guard: si el jugador YA tiene bono activo
  (`bonus_locked + claimable > 0`, lectura fresh) — o el bono suelto está apagado,
  el multiplier no está permitido o el monto sale de fixed_min/max — cae al
  **depósito CON `multiplier`** de antes (mismo candado, figura como Carga, warn
  en logs) para no PISAR el bono en curso. Con rollover 0 = regalo directo (bono
  0). Misma reference `vip-fire-*` en todas las ramas. El viejo requisito de
  cargas (milestone.requireDeposits) ya NO se chequea (campos ignorados).
- **Devolución de retiro rechazado** (`vip-payoutref-*`) sigue siendo DEPÓSITO a
  propósito: no es un regalo, es plata real que vuelve (decisión 2026-09-07).
- `depositToUser` acepta `wagering` opcional (`multiplier`, `bonus_percent`,
  `bonus_amount`, `bonus_multiplier`). Caso raro documentado: la carga se acredita pero
  el bono falla (`wagering.bonus.status === 'failed'`) → se marca `bonusFailed` y se
  loguea en ERROR. **No reintentar el depósito completo** (la reference devolvería
  duplicate): escalar a soporte de 1girox.

### 4.6 Stats por jugador — netwin y apostado (Partner API v1.8/v1.9)

**Actualizado 2026-08-03.** Desde la v1.8/v1.9 (2026-07-31, WORKLOG #101) los stats
salen de la MISMA Partner API, con la misma `X-Api-Key` y por **username**:

- `GET /players/{username}/stats?from&to` → `girox.getPlayerStats()`.
- `POST /players/stats/batch` (hasta **100 usuarios** por request) →
  `girox.getPlayersStatsBatch()`. Es lo que hace viables los referidos y el motor
  VIP sin comerse el cupo de 60 req/min.
- Devuelven `totals` + `categories.casino/sports`, cada uno con `bets_count`,
  **`wagered` (apostado)**, `payout` y `netwin` — todo en **PESOS**.
- ⚠️ `netwin` POSITIVO = el jugador PERDIÓ (base del reembolso); negativo = ganó.
- **Bloque `bonus`** (soporte 1girox 2026-09-10, sección 2.10 del manual
  actualizado): `bonus.granted` = bono OTORGADO al jugador en el rango,
  `bonus.still_locked` = cuánto sigue con rollover. A nivel jugador, no por
  categoría. `getPlayerStats`/batch lo exponen como `bonusGranted` /
  `bonusStillLocked` (0 si la API no lo manda). Es el dato oficial para reembolsar
  sobre plata REAL (`netwin − granted`). NO existe "qué parte de cada apuesta fue
  bono": el bono entra al saldo unificado. Diagnóstico: `GET /api/admin/girox/
  stats-raw?username=X&days=30` (solo admin general, respuesta cruda).
- Rango **máximo 92 días** por consulta, evaluado en **hora argentina** del lado de
  la plataforma (`formatStatsDate` ancla a -03:00).
- **Sólo CASINO** por decisión del owner (2026-07-31): reembolsos y comisiones usan
  `casinoNetwin` (`GIROX_NETWIN_SCOPE=total` incluiría sports); el motor VIP usa
  `categories.casino.wagered` (`VIP_WAGER_SCOPE=total` ídem).
- El `not_found` del batch mezcla "no existe" y "no es tuyo" a propósito (lo aclara
  el manual): se trata igual — sin stats.

**La comisión de referidos no viene del proveedor:** 1girox devuelve todos los campos
`commission` en 0, así que la tasa es NUESTRA y es UNA sola (`src/utils/referralRate.js`):
`netwin del referido × %`. El % sale del comando **`/sys_referral_pct`** de COMANDOS
(su `response` es el número; default **3**, #195), con fallback a la env
`GIROX_REFERRAL_COMMISSION_PCT` y override por usuario `referralRateOverride`. El mismo
valor alimenta `GET /api/public/config.referralPct`, `GET /api/referrals/me.referralPct`
(el del usuario) y la variable `{referral_pct}` de cualquier `/sys_*`; la PWA lo pinta
en los `<span class="referral-pct">` / `.referral-pct-example` (`platformmode.js`).

**`giroxUserId`** — el propio `stats` devuelve el ID numérico del jugador y los flujos
lo persisten "gratis" (update condicional sólo si estaba vacío). Ya NO bloquea nada:
todo va por username.

🪦 **Lo que había acá antes:** `giroxReportsService.js` scrapeaba el panel
`admin.1girox.com` con un Bearer de sesión auto-renovable (base64+deflate) y el ID se
buscaba con `POST /users/fetch` (LIKE ambiguo). Era el punto más frágil de toda la
integración. **ELIMINADO el 2026-07-31** junto con `GIROX_ADMIN_USER/PASS/TOKEN`,
`GIROX_ADMIN_BASE_URL` y `GIROX_AGENT_USER_ID`.

### 4.7 Migración de la base (`scripts/migrate-users-to-girox.js`)

- **Dry-run por default**: sin flags no escribe nada (ni en Mongo ni en 1girox); para
  escribir hay que pasar `--execute`. Un argumento desconocido ABORTA. Otros flags:
  `--limit=N`, `--username=xxx`, `--retry-errors`.
- **Throttling**: cada usuario consume hasta 3 llamadas (existe? + alta + búsqueda del
  ID). Default `GIROX_MIGRATION_DELAY_MS=2500` (~24 usuarios/min). Si aparecen 429,
  **SUBIR** el delay: la cuota es compartida con producción.
- **Reanudable e idempotente**: el estado vive en Mongo (`giroxSyncStatus` /
  `giroxUserId`), no en un archivo. Los `synced`/`linked` con ID se saltean; a los que
  tienen cuenta pero les faltó el ID sólo se les reintenta el ID.
- **Las contraseñas NO se migran**: las locales son bcrypt, irrecuperables por diseño.
  Cada cuenta se crea en 1girox con una clave random fuerte que no se guarda en ningún
  lado, y el usuario queda con `giroxPasswordSynced:false`. No deja a nadie afuera: al
  casino se entra por SSO. La clave real se replica en el próximo login o cambio de
  contraseña en VIPCARGAS (server.js ~L3614) y ahí pasa a `true`.
- **No toca `jugaygana*`**: se conservan para revertir.
- Usernames válidos en 1girox: **3-18 caracteres, sólo `[A-Za-z0-9_]`**. Los que no
  pasan quedan en `giroxSyncStatus:'invalid_username'` y necesitan decisión manual.

### 4.8 Variables de entorno

Todas **lazy**: se leen en runtime, NUNCA en el `require()` (SSM carga después) —
por eso `giroxService`/`giroxReportsService`/`giroxPublisherKeys` usan getters y
construyen el cliente HTTP on-demand. Congelarlas en una const de módulo es el bug que
tenían los 4 clientes viejos.

| Variable | Default | Para qué |
|---|---|---|
| `PLATFORM_MODE` | `manual` | `manual` = GANAMOS sin API/bandeja (§0); `girox` = Partner API de 1girox. Cualquier otro valor cae a `manual` (el viejo `ganamos_api` se eliminó, #194) |
| `GANAMOS_PLAY_URL` | `https://ganamos.net` | URL pública de GANAMOS que abre el botón CASINO en modo manual (default = el dominio del logo; se puede pisar en SSM) |
| `PUBLIC_REGISTER_ENABLED` | — | `1`/`true` = reabre el registro público en modo manual (default: alta sólo por agente, 410) |
| `BRAND_NAME` | `GANAMOS` | Marca que devuelve `GET /api/public/config` |
| `GIROX_API_URL` | — | Base de la Partner API, sin barra final (ej. `https://api.1girox.com/api/v1`) |
| `GIROX_API_KEY` | — | Header `X-Api-Key` de la cuenta MASTER (`pk_...`). **SSM, nunca en el repo** |
| `GIROX_PLAY_URL` | `https://1girox.com` | Sitio del jugador (fallback si el SSO falla) |
| `GIROX_NETWIN_SCOPE` | `casino` | `casino` \| `total` (incluiría sports) en reembolsos/comisiones |
| `GIROX_MAX_RPM` | `55` | Techo local de requests/min **por instancia** |
| `GIROX_REFERRAL_COMMISSION_PCT` | `3` | Fallback del % de referidos si el comando `/sys_referral_pct` está vacío/inválido (#195) |
| `VIP_USD_ARS_RATE` | `1500` | Tasa USD→ARS de los umbrales VIP (los umbrales de Stake están en USD) |
| `VIP_WAGER_SCOPE` | `casino` | Qué apostado suma para el nivel (`casino` \| `total`) |
| `VIP_WAGER_EPOCH` | `2026-07` | Primer mes que se acumula (cuando arrancó 1girox) |
| `VIP_ACTIVE_DAYS` | `3` | Días de `lastLogin` que definen "activo" para el tick de 30 min |
| `REFUND_CLAIM_STATS_TIMEOUT_MS` | `35000` | UN intento de lectura del período al COBRAR un reembolso (5–40 s, cola ≤ 5 s: lectura + crédito antes del corte de 60 s de nginx). La pantalla usa la última lectura buena al instante y una lectura larga de fondo (#270, réplica #278 de BUFFALOGIROX; solo PLATFORM_MODE=girox) |
| `VIP_STATS_TIMEOUT_MS` | `35000` | Espera de las lecturas de stats del VIP (lectura PARCIAL: un grupo cortado no tira la tanda, #269) |
| `GIROX_API_KEY_CONSULTAS` | — | Pool de keys SOLO-LECTURA coma-separadas, sufijo `:rpm` opcional (§4.3) |
| `GIROX_PUBLISHER_MAX_RPM` | `30` | Techo local por instancia de las keys de publicista |
| `GIROX_PUBLISHER_KEY_RPM` | — | Overrides `pk_x:rpm` por key de publicista puntual |
| `GIROX_PLAYER_CACHE_MS` | `8000` | TTL del cache de lectura de jugador/saldo |
| `GIROX_STATS_CACHE_MS` | `90000` | TTL del cache de netwin (status de reembolso) |
| `LANDING_SIGNUP_MAX_PER_IP_HOUR` | `8` | Límite de altas por landing por IP/hora (§4.10) |
| `LANDING_SIGNUP_DISABLED` | — | `true` = apaga el alta por landing (410) |
| `SSM_SKIP_KEYS` | — | Claves que SSM NO pisa (solo entornos clon; `loadSecrets.js`) |
| `META_PIXEL_ID_n` / `META_CAPI_ACCESS_TOKEN_n` / `META_PIXEL_PUBLISHER_n` / `META_PIXEL_CAPIONLY_n` (n=2..9) | — | #243: píxel de un publicista con alcance (códigos de campaña / nombre / `*`); alternativa sin SSM: panel → COMANDOS → Píxeles de Meta (§4.10.1) |
| `META_PIXEL_ID_2` / `META_CAPI_ACCESS_TOKEN_2` / `META_TEST_EVENT_CODE_2` | — | 2º pixel CAPI del partner de tracking (mismo `event_id`, envío en paralelo) |
| `GIROX_GIFT_AS_BONUS` | (on) | `0`/`false`/`off` = los regalos vuelven a depósito libre en vez de bono 0 (§4.5). Kill switch sin deploy |
| `TELEGRAM_ALERT_BOT_TOKEN` / `TELEGRAM_ALERT_CHAT_ID` | — | Bot + grupo de Telegram para las BAJADAS y el CIERRE DIARIO del banco (#183, `src/services/telegramAlertService.js`). Sin ambos, no se manda nada |

Opcionales/afinado: `GIROX_TIMEOUT_MS` (20000) y las `GIROX_MIGRATION_*` del script.
🪦 `GIROX_ADMIN_*` y `GIROX_AGENT_USER_ID` se fueron con el scraping del panel (#101).

Si falta la config, el arranque lo grita por consola: `girox.isEnabled()` se chequea
en el bootstrap (y `GET /api/admin/girox/health` es el diagnóstico completo).

### 4.9 Login único (SSO) — el botón CASINO

`POST /api/platform/session` (alias histórico `POST /api/auth/platform-login`,
mismo handler, ~L4250) → `girox.createSession(username)` →
`POST /players/{username}/session` de 1girox → **`redirect_url` con un código de UN
SOLO USO que vence a los 60 segundos**. No se cachea ni se persiste; el front redirige
apenas lo recibe. **No se le pide la contraseña al usuario**: ya está autenticado en
VIPCARGAS con su JWT, y el cliente nunca más necesita conocer su clave del casino.

- ⚠️ **Trampa del bloqueador de pop-ups** (`VIP.ui.enterCasino`, `public/js/ui.js`): el
  link viene de un fetch asíncrono y los navegadores —sobre todo en mobile— bloquean
  `window.open` fuera del gesto del usuario. Por eso **la pestaña se abre PRIMERO,
  vacía** (con un "🎰 Entrando al casino…"), y recién después se le cambia la URL. Si
  igual la bloquearon, se navega en la pestaña actual. Si el SSO falla, se cierra la
  pestaña y se cae al modal de acceso manual. Hay guard anti-doble-click
  (`_casinoOpening`). **No mover el `window.open` después del `await`.**
- **Auto-reparación**: si 1girox responde `player_not_found` (usuario que el script de
  migración no alcanzó, o creado mientras la migración corría), el backend lo crea al
  vuelo con una contraseña random, actualiza `giroxSyncStatus` y reintenta UNA vez.

### 4.10 Alta por LANDING externa (2026-08-19)

`POST /api/landing/signup` (público, sin auth): una landing en un dominio puente
(`landing/index.html`, archivo suelto — NO en `public/`) pide SOLO un nombre →
username único derivado (base saneada + sufijo aleatorio, reglas de 1girox +
colisión local CI) + PIN de 6 dígitos → se crea en **1girox PRIMERO** (key del
publicista si la campaña la tiene → `giroxOwnerCampaign`; si no la master; si
falla, no queda cuenta local huérfana) → `User` con
`acquisitionSource:'landing'` (valor del enum) y `phoneVerificationPending`
(el SMS se exige recién al RETIRAR) → responde `{ accessUrl, username,
password }`. El `accessUrl` es el access-link de un solo uso + `&ir=casino`
(la PWA abre el casino directo al loguear) y su canje **NO fuerza
`mustChangePassword`** para cuentas de landing (ya vieron su clave en
pantalla). Anti-abuso: `landingIpLimiter` por IP/hora + kill-switch
`LANDING_SIGNUP_DISABLED`. CORS: ese path tiene CORS REFLEJADO (los dominios
puente rotan) y se saltea el `cors()` estricto global — ver el middleware
antes del `app.use(cors(...))` en server.js. Conversión: CompleteRegistration
a Meta CAPI (`signup_landing`) + webhook fb-ads.

**Modo manual (#242, 2026-10-27):** con `features.landingSignup` ON (si no, 410) el
alta NO toca ninguna plataforma. Usuario = prefijo `/sys_landing_prefix` (COMANDOS,
`getLandingPrefix`) + nombre saneado + 3 dígitos (`_deriveLandingUsernameManual`, único
en la base local, máx. 30); clave = nombre + 3 dígitos; la respuesta trae `siteUrl`
(`PUBLIC_BASE_URL`) que la landing muestra en la tarjeta. Además: `syncStatus:'pending'`, `platformAccount:{status:
'pending_agent', pin, name, requestedAt, taskId}`, tarea `signup` para el agente
(`requestAccountCreation`), `ChatStatus` abierto, bienvenida
`/sys_landing_cuenta_pendiente` y respuesta `{ accessUrl (sin ir=casino), username,
password, pendingAgent:true }`. La landing (`landing/index.html`, marca GANAMOS;
logo/banners/juegos los toma de `API_BASE` = la app) muestra "tu usuario está listo"
como siempre: **el cliente nunca se entera de que un agente lo crea a mano** (decisión
del owner): ningún texto al cliente (bienvenida, `/sys_ganamos_cuenta_creada`,
`/sys_username_changed`, toast de CASINO) menciona agente/creación. Deploy de la landing en Vercel:
importar el repo con Root Directory `landing` (ahí vive `landing/vercel.json`, estático con
`/:code` → `index.html`); el `vercel.json` de la raíz se borró el 2026-10-27 (era inválido y
rompía el import). Endpoints del panel: `GET /api/admin/users/:id/platform-account`
(estado + PIN sólo si pendiente + tarea + `canSettle`) y `POST …/rename {username}`.
Roles que resuelven la tarea: `_canSettlePlatformTask(role,'signup')` = admin,
depositor, comunidad. Seeds: `/sys_landing_cuenta_pendiente`, `/sys_ganamos_cuenta_creada`,
`/sys_username_changed`.

**Bono de la landing (#245):** `GET /api/landing/config` (público, CORS reflejado) devuelve `{ bonus: { big, sub, extra } }` desde
las 3 líneas del comando `/sys_landing_bonus`; vacío ⇒ la landing oculta la card. Tiene que ser la oferta real.
Las imágenes de la landing (banners, logo, soporte, juegos) son COPIAS en `landing/img/` servidas por Vercel (no se piden a la
app: era lento); al cambiar una imagen en `public/images` o `public/icons`, copiarla también ahí.

### 4.10.1 Píxeles de Meta por publicista (panel) + píxel del navegador de la landing (#243, 2026-10-27, réplica de CARGASGIROX #214–#216/#198)

`src/services/metaCapiService.js` es la versión del gemelo: `listPixels()` = SSM (`META_PIXEL_ID` n=1 propio, recibe todo;
`META_PIXEL_ID_n` + `META_CAPI_ACCESS_TOKEN_n` + `META_PIXEL_PUBLISHER_n` n=2..9) + los cargados en el **panel** (`Config['metaPixels']`,
token cifrado con `_credEncrypt`; `_metaPixelsLoad()` al arrancar / cada 5 min / al guardar → `setConfigPixels`). `_capiDestinations(scopeInfo)`:
un píxel con token recibe por CAPI SÓLO los eventos de los clientes de su alcance (`resolveEventScope` → publicista/campaña del usuario por
`acquisitionCampaign → giroxOwnerCampaign`), `*` o sin alcance = todo; mismo píxel en SSM y panel ⇒ un solo envío (gana el del panel).
`pixelIdsForCampaign(code)` = píxeles para el NAVEGADOR de la landing (nunca el propio ni los `capiOnly`): `GET /api/meta-pixel-id?c=CODIGO`
(público, CORS reflejado por `LANDING_OPEN_CORS_PATHS`). La landing carga fbevents con esos ids, PageView, y `CompleteRegistration` con
`eventID = metaEventId` (= `reg_<id>`, mismo `event_id` de la CAPI en `/api/landing/signup`) → dedupe. Panel: COMANDOS → "📣 Píxeles de Meta por
publicista" (`GET/POST /api/admin/meta-pixels`, `DELETE /:id`, `POST /:n/test` manda `GanamosTest`; `stats()` por instancia).

### 4.10.2 Webhooks salientes a publicistas (#243, 2026-10-27, réplica de CARGASGIROX #197 / AUTOGIROXcompartido #334–#346)

`src/services/outboundWebhookService.js` + `src/models/OutboundWebhookQueue.js` (copiados tal cual). Destinos en
`Config['outboundWebhooks'].destinations[]` (hasta 10; secreto cifrado con la clave de #223; helpers `_normalizeOutboundDest /
_getOutboundWebhooks / _saveOutboundWebhooks / _outboundDestPublic` junto al fan-out de hgcash). Cada destino: nombre, URL https, secreto,
activo, alcance `all | publishers` (nombres de `Campaign.publisher` o códigos), eventos (`registro` y `primera_carga` siempre; `carga` y
`retiro` opcionales), campos opcionales `attribution` / `contact`, auth `hmac_ts` (default: `X-Webhook-Signature` = HMAC-SHA256 de
`"{ts}.{body}"`) | `hmac_body` | `bearer` | `header`. Headers siempre `X-Webhook-Event/Id/Timestamp/Signature`; `event_id` estable por evento
(idempotencia del receptor); el payload NO lleva username (`user.id`). Entrega fire-and-forget: 3 reintentos (1/4/16 s) → cola Mongo cada 5 min
hasta 10 intentos; 4xx (salvo 408/429) no se reintenta. **Hooks:** los 3 registros, carga manual (`_depTxId`), auto-carga hgcash / asignada
(`txId`), autogestión (`selfServiceOrderId`, FTD con `unrecorded:true`) y `notifyPayoutPaid` (`retiro`); `_isFirstDeposit(userId)` = exactamente
1 depósito real (excluye `payout_refund`). Rutas `GET/POST /api/admin/webhooks`, `DELETE /:id`, `POST /:id/test` (solo admin general). Panel:
COMANDOS → "🔗 Webhooks salientes". Worker `outboundWebhook.startWorker()` (tabla §7).

**`user.source` = `User.originUrl` (#248, 2026-10-30).** PulWin valida que TODOS los eventos de un jugador (registro, primera carga,
cargas) traigan la MISMA URL de captación (dominio + ruta + parámetros como `lpcode`; con y sin `www` son dominios distintos). Antes
`source` salía de `landingUrl`, que el login de la PWA pisa (last-touch para Meta, `campaign.js` → `/api/auth/login`) con la URL de la
app (`cargasganamos.com/`) ⇒ el registro llegaba con `www.grupoganamos.com/ganamos` y las cargas con la app ⇒ PulWin las dejaba
pendientes. Ahora los 3 registros guardan `originUrl` (= el `landingUrl` del alta) y NADA lo vuelve a escribir; `buildPayload` manda
`source = originUrl || landingUrl` y en `attribution` `landing_url` = origen y `last_url` = último toque. Migración del boot: copia
`landingUrl → originUrl` en cuentas viejas, salvo las altas por landing con `landingUrl` ya pisado por la app (se listan en el log
`⚠️ #248`; su origen real se perdió). **No escribir `originUrl` en el login ni en ningún otro camino.**

### 4.11 Novedades del manual Partner API v1.11 (2026-08-13) — contexto, sin código

(El PDF no está en este repo — si se consigue, guardarlo como
`docs/PARTNER-APIv1.11.pdf`, igual que el repo original.)

1. **v1.11 — `agent_id` en `POST /players` + `GET /agents`:** la key de la
   cuenta raíz puede crear un jugador colgado de un sub-agente de su red, y
   `GET /agents` lista el subárbol (sirve de diagnóstico: una key de
   publicista devuelve lista vacía). ⚠️ Probado en vivo (en el repo original):
   es "crear y ENTREGAR" — apenas el jugador nace bajo el sub-agente, la key
   creadora recibe `404 player_not_found` en lectura Y en depósito. **NO
   reemplaza el ruteo por keys de publicista** (el pool por publicista, §4.3,
   sigue siendo la solución). Error nuevo: `422 agent_not_allowed`.
2. **v1.10 — bono con `multiplier: 0` = regalo directo:** se acredita
   disponible/retirable al instante, sin reclamo, y **ya no pisa el bono en
   curso**. **IMPLEMENTADO 2026-09-07** como vía por defecto de todos los
   regalos (§4.5). Queda PENDIENTE (sin pedido del owner): relajar los guards
   bono-sobre-bono para regalos con multiplicador 0 (hoy siguen estrictos).
3. **v1.12–1.15 (manual en `docs/PARTNER-APIv1.15.pdf`):** reglas automáticas
   de bono del agente (`promo_code` / `no_bonus` en el depósito, `bonus.auto_rules`
   en `GET /config`; un `/deposit` sin params de bono HEREDA la campaña vigente
   del agente — si el owner configura una "promo 1er depósito" en su panel, las
   cargas por API la aplican solas), `embed:true` en `/session` (oculta los
   controles de sesión del casino en el iframe), `GET /chip-requests` (listado de
   solicitudes de carga/retiro, requiere habilitación del operador) y whitelist
   de IPs por key (`401 ip_not_allowed`). Nada de esto está cableado.

## 5. Flujos principales

- **Username tomado por OTRA estructura de 1girox (2026-09-07):**
  `syncUserToPlatform` devuelve `code:'username_taken_foreign'` cuando el nombre
  está tomado en la plataforma pero nuestra key no lo ve (los usernames son
  únicos en TODA la plataforma, la visibilidad es por rama). TODAS las altas
  rebotan con 400 sin dejar cuenta local (registro, register-quick, POST
  /api/users, POST /api/admin/users — borran la local recién creada —, alta del
  publicista — sync ahora con await inline). El SSO marca `giroxSyncStatus:
  'error'` en cuentas ya rotas. No se rescatan: username nuevo.
- **Registro**: `POST /api/auth/register` (user+pass; OTP solo si manda teléfono) o
  `register-quick` (link de pauta con campaignCode válido, sin SMS,
  phoneVerificationPending=true → no puede retirar hasta verificar). Crea en 1girox
  PRIMERO (`girox.syncUserToPlatform`); guarda atribución, fbc/fbp, registrationIp.
  Crea ChatStatus solo el flujo público (los usuarios creados por admin/publisher NO —
  evita chats vacíos).
- **Alta pública = nunca vincular (#271, réplica #279c de BUFFALOGIROX):** si la
  plataforma dice que el username YA existe (`alreadyExists`), `register` y
  `register-quick` (cerrado con 410) rebotan con 400 "Ese nombre de usuario ya está en
  uso. Elegí otro." y `landing/signup` (sufijo al azar) con 409 "No pudimos crear tu
  cuenta con ese nombre. Probá de nuevo.", ANTES de crear User/ChatStatus/ReferralEvent:
  el alta pública no prueba la clave del jugador y vincularlo era robarle la cuenta y el
  saldo. Ese jugador entra por el login (valida su clave con `validateCredentials`) o
  lo da de alta un agente. Excepción: modo MANUAL (el adaptador de GANAMOS siempre
  contesta `alreadyExists`, no hay cuenta que leer) — se conserva lo de antes. En
  mijoker ya rebotaba por `selfSignup:true`. No cambia: login, altas del panel /
  publicista, auto-reparación del SSO. Test: `node scripts/test-signup-no-link.js`.
- **Login**: `POST /api/auth/login` (~L3361). `findUserByUsernameCI` con
  `critical:true` (fallback regex SIEMPRE disponible — nadie queda afuera). Si no existe
  local pero SÍ en 1girox, se crea la cuenta local al vuelo (cubre jugadores que nunca
  pasaron por VIPCARGAS). Soporta login por teléfono, OTP y `temporaryCode`. Roles staff
  reciben las cookies admin. JWT 30d (registro: 90d). **Efecto lateral importante**: si
  el usuario todavía tiene `giroxPasswordSynced:false`, acá se aprovecha que la clave
  viaja en claro para replicarla en 1girox (fire-and-forget, una sola vez por usuario).
- **Alta por publisher_admin**: `giroxPublisherKeys.createUserAsPublisher(campaignCode)`
  firma el `POST /players` con la **API key de la campaña**, así el jugador queda colgado
  del publicista correcto en la jerarquía. Sin key configurada (o si falla) → fallback a
  `girox.syncUserToPlatform` con la key master. ⚠️ Si el username YA existía en 1girox,
  queda bajo el agente que lo creó primero: recrearlo con otra key NO lo mueve de rama.
  Cargas, retiros y bonos van SIEMPRE por la key master (los depósitos salen del saldo
  del dueño de la key — que es lo que queremos).
- **Pauta / vanity URL**: `GET /:code` matchea Campaign.code exacto (DB directa) o slug
  del publisher (cache 30s). Setea cookie httpOnly `vip_campaign` (60 días) → el server
  reinyecta el código en CADA carga SPA (`renderIndexHtml`) para que "registro sin SMS"
  sea determinístico (las webviews de Meta rompen localStorage).
- **Bienvenida**: `POST /api/messages/welcome` — mensajes de SISTEMA + upsert de
  ChatStatus. Throttle 24h server-side. Guard `_isStaleClientWelcome` descarta
  bienvenidas-fantasma de PWA cacheadas viejas.
- **Multicuenta por TITULAR del comprobante (2026-09-16, #184, espec §B):**
  `_findHolderConflict(userId, holderName)` cruza el titular que leyó la IA contra
  comprobantes verificados de OTRAS cuentas (`originHolderKey` o nombre exacto para
  filas viejas) y movimientos bancarios de OTRAS cuentas (`fromKey`/`fromName`). Se
  usa (1) al verificar el comprobante → nota admin-only "🚨 MULTICUENTA POR TITULAR";
  (2) en `hgcashAutoCarga` tras el cruce de identidad bancaria (`_bankIdentityOr`) →
  la carga entra igual + alerta (acá la auto-carga no aplica bonos automáticos);
  (3) en el fraud-check del panel (señales `bank` 🏦 y `receipt_holder` 🧾). No
  bloquea a nadie solo (homónimos, cuentas familiares): avisa. Fail-open.
- **Chat**: HTTP `POST /api/messages/send` + socket `send_message` (misma lógica
  duplicada: validaciones, comandos `/`, SLA, comprobantes). Imagen de cliente →
  `analyzeComprobanteFromMessage` (IA, fire-and-forget) → aviso adminOnly
  (duplicado/verificado/manual) → `hgcashMatchFromComprobante`.
- **Carga manual**: `POST /api/admin/deposit` → `girox.depositToUser` con
  `reference = vip-dep-<txId>` (el uuid se genera ANTES de llamar y después se reusa
  como `Transaction.id`: así una operación de 1girox se rastrea hasta su fila local y
  viceversa). El bonus va como segunda llamada (`vip-depbonus-<txId>`); el mensaje al
  cliente refleja el resultado REAL y si el bonus falla → alerta adminOnly.
  Consume PromoBonus vigente y movimiento hgcash
  pendiente del mismo monto (`hgcashConsumeOnManualDeposit`; #268: se lanza apenas se acredita —
  reclama la transferencia — y se espera DESPUÉS del `Transaction.create`, donde se persiste
  `metadata.movementId` leyendo el movimiento con `transactionId` = id de la carga). Mensajes `/sys_deposit*`,
  `/sys_reminder`, `/sys_install_app`, `/sys_recover_100`.
- **AUTO-CARGA hgcash** (`POST /api/hgcash/webhook`, firma HMAC sobre rawBody,
  fail-closed en prod): guarda BankMovement → matching contra Comprobantes por
  monto + (N° operación==coelsa/externalID, o nombre de origen + destino consistente)
  dentro de una ventana (60min desde comprobante / 10min desde movimiento). Ambigüedad
  → NO carga. `hgcashAutoCarga`: claims atómicos de movimiento y comprobante → modo
  sombra o real → **mínimo $2.000** (menor → needs_review + aviso) → candado
  HgcashCharge por coelsa → guard anti-duplicado (misma carga <8min → needs_review) →
  `depositToUser` con `reference = vip-hg-<coelsa|movementId>` (**doble candado**: el
  índice único de HgcashCharge de nuestro lado y la idempotencia de 1girox del otro) →
  Transaction + mensaje + SLA. Fallo → se BORRA el HgcashCharge y es reintentable hasta
  3 veces (la reference estable impide que el reintento duplique la carga).
  **Fan-out** (#94): reenvía el webhook crudo+firma a autoreembolsos.com
  (`HGCASH_FANOUT_URL`, 'off' para apagar). **Meta (#241):** el camino de éxito de
  `hgcashAutoCarga` (auto y asignada) manda `Purchase` (`content_name 'deposit_hgcash'`, IP y
  navegador del REGISTRO del jugador vía `userInfo.clientIp/clientUserAgent` de
  `metaCapiService.buildUserData`, `eventSourceUrl` = su landing) + `fbAdsWebhook.notify`, igual
  que la carga manual; fire-and-forget, nunca frena la acreditación. Se manda en CADA carga (no
  hay filtro FTD acá).
  **BANDEJA DEL BANCO (#183, réplica del #155 del gemelo):** manda el MOVIMIENTO, no
  la foto. Todo entrante `done` termina en un estado: cargado auto (foto matcheó) ·
  **asignado** por un agente desde panel→🏦 Banco (`POST /api/admin/bank/movements/:id/
  assign` → `hgcashAutoCarga` con `assign`, mismo candado por coelsa, MISMA reference
  `vip-hg-*`, sin comprobante, sin mínimo, red anti-duplicado saltable con `force`) ·
  **manual anclado** (el modal Depositar manda `movementId`: monto exacto, claim
  atómico antes de acreditar, `chargeSource:'manual_link'`; sin movimiento, `origin`
  otro_banco|sin_movimiento). **Qué puede TOMAR un agente (#225):** el anclaje de Depositar
  y la asignación usan `_bankAgentClaimFilter` = `BANK_AGENT_CLAIMABLE_STATES` (pending ·
  no_match · needs_review · error · **shadow_matched** — en modo sombra, el de GANAMOS, el
  match con comprobante deja el movimiento ahí y el agente lo registra con Depositar) o un
  `claiming` de más de `BANK_STALE_CLAIM_MS` (10 min). Al acreditar, el comprobante del match
  en sombra pasa a `manual_charged`. Si no se puede tomar → 409 con `_bankClaimFailText`
  (según el estado real) + log `[bank] … no se pudo tomar: estado=…` · vinculado a una carga manual ya hecha (`/link`) ·
  "no corresponde" (admin, con motivo). `hgcashConsumeOnManualDeposit` además
  retro-vincula por TITULAR (`fromKey` vs `originHolder` del comprobante, 6 h).
  Salientes clasificados por externalID (`sweep-<id>` bajada / pago / unknown).
  El panel se actualiza por socket `bank_movement` (doc entero, sin `raw`) sin
  recargar — `_emitHgcashUpdate(kind, movementId)`. `BankMovement.chargeSource/
  transactionId` y `Transaction.metadata.{movementId, origin}` son los vínculos en las
  dos direcciones que el cierre cruza. `hgcashAutoCarga` devuelve `{ok, reason|txId}`.
- **Bajadas** (#183): `POST /api/admin/bank/sweeps` (admin|withdrawer) → cash-out hgcash a
  un CBU externo (destino guardado en `Config['sweepDestinations']`, CBU o alias resuelto),
  externalID `sweep-<id>`; el webhook de estado (`_handleSweepStatusWebhook`) y el movimiento
  saliente (`outKind:'sweep'`) se vinculan solos. Telegram "🏦 BAJADA". Registro en BankSweep.
- **Cierre diario** (#183, `src/services/bankCloseService.js`): 3 cruces del día ART —
  banco↔sistema (entrantes sin acreditar / cargas sin transferencia ni origen / salidas sin
  pago ni bajada; vincula y PERSISTE pares inequívocos usuario+monto ±3 h), cajero 1girox
  (Σ opAmount de CashierSnapshot vs delta de saldo, tolerancia $5 — **hoy `sin_datos`**, la
  API no informa el saldo del agente) y errores (pago sin `debitConfirmed`, pago hgcash
  sin movimiento, ambiguos sin resolver). Cron `_runDailyCloseTick` a las 00:05 ART (claim
  `Config['dailyclose_last']`) → Telegram con arrastre + socket `bank_close`. Panel→🏦
  Banco→Cierre: recalcular, resolver diffs con nota (admin).
- **Retiro self-service**: `POST /api/withdrawal/request` — exige phoneVerified, lock
  anti-doble, chequeo de saldo (UX), dedup 10min → crea PendingPayout
  (`deductAtPay:true`, SIN descontar) → mueve el chat a Pagos. El AGENTE confirma:
  `POST /api/admin/payouts/:id/pay` → `_deductChipsAtConfirm` (saldo **`available`**, no
  `balance` — ver §4.5 → `withdrawFromUser` con `reference = vip-payout-<payoutId>` →
  verificación anti-fantasma de que bajó) → cash-out hgcash (externalID=payout.id =
  idempotencia; retry con accountId fresco ante 403) → webhook/poller confirma DONE →
  aviso `/sys_payout_paid` + comprobante PDF (foto vía mupdf + link permanente
  `/api/payout-receipt/:id`). Rechazo (`/cancel`): si NO se descontó → nada que
  devolver; si se descontó → devolución (split bonus/fichas para pagos legacy).
  `pay-other-bank` = pago manual (descuenta igual). Poller `_pollPayingPayouts` cada
  45s (últimas 2h) cubre webhooks perdidos.
- **REEMBOLSO EN VIVO acumulativo de por vida** (2026-09-11, espec completa en
  `docs/ESPEC-REEMBOLSO-1GIROX.md`; aritmética PURA en `src/utils/cashbackFormula.js`
  validada por `scripts/test-cashback-formula.js`; motor `_cashbackStateToday` en
  server.js tras `_refundReference`):
  `reclamable = floor(pct% × max(0, netoDePorVida − regalado) − cobrado)`, capado
  por `topeDiario − cobradoHoy`, con mínimo. `netoDePorVida` = `User.
  cashbackCarryNet` + netwin casino (ancla → hoy): cuando el tramo vivo pasa los
  85 días se PLIEGAN 60 días al carry con `updateOne` condicionado al ancla previa
  (multi-instancia safe). `regalado` = por tramo (< ancla / ≥ ancla) el MAYOR
  entre nuestras Transactions de regalo (`deposit.bonus` + bonus/fire_reward/
  refund/rakeback/vip_levelup/referral_commission/roulette, INCLUIDO el propio
  cashback cobrado → sin "reembolso del reembolso") y el `bonus.granted` oficial.
  ⚠️ La Transaction 'bonus' aparte de la carga con bonus del agente
  (`metadata.source:'deposit_bonus'` / "Bonificación incluida en depósito…") se
  EXCLUYE: ya está en `deposit.bonus`. La suma local matchea por `userId` O
  `username` (Transactions viejas de reembolso sin userId). Una ganancia grande
  resta PARA SIEMPRE; al reclamar queda en 0. Reclamo (`POST /api/cashback/
  claim`): recalcula fresh → reserva CashbackClaim (índice único userId+dateKey+
  seq) → guard 20 s contra otro reclamo → `_creditGiftWithRollover` (= el helper
  del fueguito: `/bonus` con el rollover del panel; cae a depósito CON multiplier
  si el jugador tiene bono activo o el feat no está) con reference `vip-cbk-*` →
  Transaction `bonus` + `metadata.source:'instant_cashback'` + nota admin-only.
  Config `Config['instantCashback']` ({enabled, pct, rolloverX, minArs,
  maxDailyArs}; default APAGADO) desde la card "📉 Reembolso en vivo" del panel
  (solo admin general). Status `GET /api/cashback/status` (`?fresh=1` con
  cooldown 30 s).
- **Reembolsos**: `POST /api/refunds/claim/{daily|weekly|monthly}` — lock Redis,
  ventanas de `models/refunds.js` (semanal: lunes/martes; mensual: desde día 7),
  rangos en hora ART de `src/utils/periodRanges.js`, NETWIN real de
  `girox.getPlayerStats(username, …)` (**sólo casino**, ver §4.6; por username, sin
  gate de ID). **Desde 2026-09-11 (espec §5):** `netLoss = max(0, casinoNetwin −
  bonusGranted)` del período (lo perdido de regalos no genera reembolso) y del
  monto calculado se resta lo ya cobrado como REEMBOLSO EN VIVO dentro del
  período (`_cashbackPaidBetween`) — en el status y en los 3 claims.
  El % sale del RANGO por pérdida del período
  (`src/utils/refundTiers.js`). **Desde 2026-08-05 los rangos son EDITABLES desde
  el panel y CADA PERÍODO tiene su propia escalera** (diario ≠ semanal ≠ mensual):
  `Config['refundTiersByPeriod']` (`{daily/weekly/monthly: [{name,pct,max}]}`),
  leída SIN cache por `getRefundTiersByPeriod()` (server.js) con fallback a
  `DEFAULT_TIERS` (3/6/10%) por período si falta/es inválida. Validación en
  `refundTiers.normalizeTiers` (1-6 rangos, % 0-100, umbrales crecientes, último
  sin techo). Endpoints `GET/POST /api/admin/refund-tiers` (solo admin general);
  el POST devuelve `commandWarnings` = comandos `/sys_*` cuyo texto menciona
  porcentajes (esos se editan A MANO desde COMANDOS). El status manda
  `tiersByPeriod` (+ `tiers` legacy = la del diario). Los viejos
  Config['refundPercents'] quedaron `enUso:false` y su card del panel fue
  reemplazada por el editor de rangos. **El RefundClaim se CREA antes de acreditar** (el índice único
  `userId+type+periodKey` es el candado atómico contra doble cobro; si el crédito
  falla se borra la reserva). El crédito va por `creditUserBalance` = **bono 0
  "regalo directo"** (§4.5; antes depósito libre) con la reference derivada del período.
  Ver #96 y §4.4. ⚠️ En la UI los reembolsos muestran SOLO el % — los nombres
  Bronce/Plata/Oro son del nivel VIP (abajo). **Mínimos para cobrar (2026-08-14):**
  `Config['refundMinimums']` = `{weekly:1500, monthly:5000}` (0 = sin mínimo; el
  diario no tiene), leída SIN cache por `getRefundMinimums()`. Si el reembolso
  CALCULADO da > $0 pero menos que el mínimo, el claim rechaza ANTES de la
  reserva atómica (no quema el una-vez-por-período) con el mínimo VIGENTE en el
  mensaje + `belowMinimum/minAmount`; el status expone `minAmount`/`belowMinimum`
  por período. Editables en la misma card del panel (POST acepta `minimums`
  OPCIONAL: un panel viejo cacheado no los pisa).
- **Lotes de notificaciones con regalo** (NotifBatch, 2026-08-14): envío masivo
  (o código público) con regalo. `percent` → PromoBonus `sourceRuleCode:'lote'`
  (cartel verde, LO APLICA EL AGENTE, exento del cap 30%); `fixed` → fichas
  AUTOMÁTICAS por `_creditNotifBatchGift` con **LEDGER DE INTENCIÓN**: la
  Transaction `bonus` (`metadata.source:'notif_batch'`, no cuenta como carga)
  se escribe ANTES de acreditar (status 'pending') y se completa después — da
  idempotencia real ante crashes (el reintento saltea el guard bono-sobre-bono
  y resuelve por `duplicate:true` con la reference estable `vip-nbatch-*`) y
  hace que los caps anti-abuso (3 créditos/24h, $300.000/7d por usuario
  cruzando todos los lotes; cuenta pending+completed → no se evaden por
  concurrencia) no dependan de un write fire-and-forget. Tope pasado →
  bloqueo + alerta `security_alert` (toast rojo en el panel + nota
  admin-only). Guard bono-sobre-bono solo en el PRIMER intento; auto-claim
  v1.7. Envío por motor reanudable (§7), NUNCA en la request; al VENCER el
  lote (`expiresAt`) el motor cierra los pendientes sin acreditar ni
  notificar (anti lote-zombie: la cola procesa los 20 más viejos). Los textos
  automáticos al cliente son editables por COMANDOS (`/sys_lote_aviso_*` para
  el bloque del regalo, `/sys_lote_canje_*` para el canje). Canje de códigos: hook
  `_tryClaimNotifBatchCode` al principio de `POST /api/community-code/claim`
  (null = no es de lote → sigue el welcome code intacto); membresía sin revelar
  códigos ajenos; público con append atómico + cupo (`$expr $size`); SIN gate
  de app instalada a propósito. Rollover del fixed validado contra
  `bonus.multipliers` (⚠️ no `rollover.multipliers`). Endpoints
  `/api/admin/notif-batches` (+`/preview`, `/:id`): enviar/preview
  admin+depositor, historial también withdrawer. La PWA canjea desde el modal
  "🎁 Reclamar Bono con Código" (los estados pending/used/credited del welcome
  code muestran un input extra para códigos de lote).
- **Niveles VIP** (2026-08-03, réplica de Stake): se sube por APOSTADO acumulado de
  por vida (buckets `VipWagerMonth`, ver §2 y el motor en
  `src/services/vipLevelService.js`; lee el batch de stats en modo PARCIAL — un grupo de key de publicista que se corta
  no tira los datos de los demás, solo esos esperan al próximo tick, #269). Escalera en `src/utils/vipLevels.js`: umbrales
  de Stake en USD × `VIP_USD_ARS_RATE` (1500) — Bronce $15M ARS … Diamante V $750.000M.
  Cada nivel destraba: (a) **bono one-time** al alcanzarlo (lo acredita el motor con
  depósito libre, reference `vip-lvl-<userId>-<idx>`, aviso por chat+push vía
  `/sys_vip_levelup`; `duplicate:true` = otra instancia ya pagó → no re-notificar) y
  (b) **rakeback semanal**: `POST /api/vip/rakeback/claim` paga `rakebackPct` del
  APOSTADO de casino de la semana pasada (gane o pierda) — mismo patrón de reserva
  atómica que los reembolsos (RefundClaim type `rakeback`, periodKey
  `rake:<lunes>`, reference `vip-rake-<lunes>-<userId>`). Estado:
  `GET /api/vip/status` (nivel, progreso, escalera, rakeback). El nivel NUNCA baja;
  `lifetimeWagered` sólo se escribe con `$max`. **On/off desde el panel** (SOLO admin
  general, `GET/POST /api/admin/vip-levels` → flag `vip_levels_disabled` en Config;
  apagado = no acumula, no paga, la PWA oculta la sección; reactivar recupera todo
  solo porque los buckets se recalculan con `$set`).
- **Referidos**: preview/calculate (delta incremental sobre ledger de payouts) /
  payout (acredita con `giroxService.creditUserBalance`, reference
  `vip-refcom-<payoutId>` reusando el documento de intentos fallidos). La comisión es
  netwin del referido × el % del comando `/sys_referral_pct` (3% default, #195; el
  motor llama `refreshReferralPct(true)` antes de calcular). Ver §4.6.
- **Lotes con regalo % — tope y 24 h para usar (#198, réplica #172/#173):**
  `_pendingBonusFor` suma el `PromoBonus` de lote vigente (`sourceRuleCode:'lote'`,
  percent>0) calculado con `_loteBonusAmount(amount, pct, installBonusCfg)` = min(carga,
  capArs)×pct% + excedente×min(pct, excessPct)%; se aplica solo en la carga manual y en
  hgcash (parte `kind:'lote'`), `_settlePendingBonuses` marca el PromoBonus `used` con
  `cargaMonto`/`bonoMonto` y deja la nota "⚡ BONO DE LOTE AUTOMÁTICO… No hay que marcar
  nada". `_loteCapTxt` → " (100% hasta $5.000, el resto al 20%)" en la nota, en el cartel
  verde (`GET /api/admin/promo-bonus.capTxt`) y en la sugerencia del modal Depositar.
  `NotifBatch.useHours` (POST `useHours`, 1–168, default 24): en modo código el
  PromoBonus vence a `canje + useHours` (`_nbBonusExpiresAt`); el mensaje de canje dice
  "Válido hasta" con esa fecha y el aviso del código agrega "una vez canjeado, tenés
  Xhs para usarlo". Canje con cuenta fuera de la lista → "Este código no es para tu
  cuenta…". `GET /api/admin/notif-batches` suma por lote `usados/activos/vencidos/
  bonoTotal`; `GET …/:id` vence los bonos pasados, devuelve `outcome`
  (used|active|expired|cancelled), `bonusExpiresAt`, `cargaMonto`, `bonoMonto` y
  `summary`. Panel: `nbUseHours`, fila del lote con "N cargaron ($X) · N activos · N
  vencidos sin usar · ⏱ Nhs", detalle con resumen y textos por `outcome`.
- **Equipos por inicio del usuario (#212–#214, #224):** `Config['teams']` {general:{telegram,whatsapp}, list:[{prefix,name,telegram,whatsapp}]}; `getTeamsConfig` agrega a cada equipo `key` = prefijo CANÓNICO (`_teamNorm`: sin acentos, minúsculas, sólo `[a-z0-9]`; descarta prefijos que quedan vacíos). `resolveTeamForUsername` (ESTRICTA: la forma canónica del username empieza con la `key`, gana la más larga — `MAR_juan`/`mar.juan`/`marjuan` → `mar`; `juan.mar` → nada) para todo lo que pasa con sesión; `resolveTeamLoose` (tolerante: menos que el prefijo o el nombre del equipo, sólo si apunta a UN equipo) únicamente para el cartel del login. **`_communityChannelResolved(team, teamsCfg, communityCfg?)` → `{url, source}` es la ÚNICA fuente del link de comunidad** (`source`: `equipo` → `general` de Equipos → `comunidad` = card Comunidad → `legacy` = `canalInformativoUrl` → `''`; `_communityChannelUrl` es el wrapper que devuelve sólo la url): la usan `GET /api/config/community` (auth; devuelve también `teamName` y `communitySource` y loguea `[teams] comunidad para <user>: equipo=… fuente=…`), y `GET /go/comunidad?u=<username>` (redirect público; la PWA le agrega `u` con el usuario logueado; loguea igual). `GET /api/admin/teams/resolve?username=` (admin general; card Equipos → "🔎 Probar con un usuario"): equipo detectado con la misma regla estricta, username de la base si existe, forma canónica, comunidad + fuente, WhatsApp del login + fuente, equipos sin Telegram propio. El `username` de `req.user` es el VIGENTE de la base (`authMiddleware`, #224), no el del token. `GET /api/config/team?username=&mode=forgot` (público, cartel del login) devuelve SÓLO WhatsApp — del equipo o el general — (`whatsappUrl`/`hasWhatsapp`/`whatsappIsTeam`); la comunidad NO se muestra en el login (#214) y nunca revela si la cuenta existe. `GET/POST /api/admin/teams` (admin general). PWA: la cache `communityCfgCache` va POR USUARIO (`u`) + copia en memoria (`chat.js`). El Soporte NO se divide por equipo.
- **Recordatorios sin regalos (#209):** `recordatoriosService.tick` cada 30 min (server.js, después del motor de inactividad): `premio` (claim_pending que vence en ≤ N h, fireKey `premio|spinId`), `giro` (último giro entre 24 h y `giroMaxHoras` atrás, `canSpin` inyectado = test user | app + cargas mínimas, fireKey `giro|userId|lastSpinId`), `inactivo` (escalera por `lastLogin`, fireKey `inact|user|díaÚltimoLogin|paso` y repeticiones `|rep|n`). Horario silencioso y tope `maxPorDia` (premio no cuenta). Modelo `RecordatorioFire`. Endpoints `GET/POST /api/admin/recordatorios/config`. Textos con `{username}` `{premio}` `{vence}`.
- **Ruleta — ventana rodante (#208):** `_rouletteSpinWindow(userId, spinsPerDay)` → {used, left, nextAt}; el giro se libera 24 h después del más viejo de los últimos N; `status.nextSpinAt`; "Reiniciar" borra los giros sin reclamar de las últimas 24 h.
- **Referidos (#207):** en manual `/api/referrals/*` → 404, `/api/public/config` sin `referralPct`, seed sin `/sys_referral_pct` (la migración lo borra) y PWA/panel sin UI de referidos.
- **Ruleta — rueda SVG (#201):** `roulette.js` dibuja la rueda desde `status.prizes` (un gajo por premio, gajos iguales); el premio lo decide el server y la rueda frena en el gajo correspondiente (`_segIndexFor` → `_wheelStopAt`). El `weight` sigue mandando la probabilidad real (los gajos NO son proporcionales al peso).
- **Ruleta — probar como cliente y elegibilidad (#199/#200):** `_rouletteSpinCore` es el núcleo del giro (sin gates). `Config['dailyRoulette']` = {prizes, minCargas30d, **minCargasDays** (lapso), **spinsPerDay**, **testUsers** (giran sin app ni cargas mínimas), requireApp}. `DailyRouletteSpin.seq` + índice único `(userId, dateKey, seq)`; `status` → `spinsPerDay/spinsToday/spinsLeft`, `alreadySpun = spinsLeft===0`. Ya NO hay giro desde el panel (spin-as/test-spin eliminados). Menú ☰ → `VIP.roulette.openFromMenu()`. Fila superior del home: ruleta + USUARIO (→ settingsModal) + `.dash-banner` rotativo.
- **Ruleta diaria — RECLAMO con vencimiento (#197):** `POST /api/roulette/spin` ya no
  acredita: crea el `DailyRouletteSpin` en `claim_pending` con `claimExpiresAt = ahora +
  horas(/sys_roulette_claim_hours)` y manda `/sys_roulette_won` al chat. `GET
  /api/roulette/status` devuelve `spin` (hoy) y `openPrize` (premio de otro día aún
  abierto), `claimHours`, y barre vencidos del usuario. `POST /api/roulette/claim`:
  dinero → `claimed` + `creditGift(reference vip-roulette-<spinId>, flow roulette)` (en
  manual queda `platformTaskId` y el listener de PlatformTask pasa el spin a `credited`
  al ✅ del agente, o `credit_failed` si la rechaza; con API pasa directo a `credited`)
  + Transaction `roulette`; % → `percent_pending` + `dailyRoulettePendingPct` en el
  usuario (se consume en la carga con bono o con `POST /api/admin/roulette/:id/
  mark-used`). `GET /api/admin/roulette/stats` trae `totals.cash` y `totals.percent`
  {winners, claimed, open, awaitingAgent, loaded|used, expired}; `history?status=agent`
  lista lo que le falta hacer al agente. Estados del spin: `no_prize | claim_pending |
  expired | claimed | credited | credit_failed | percent_pending | percent_used` (+ `won`
  legacy). Panel: sección Ruleta diaria con las dos cards de reclamo y botones
  "✅ Ya lo cargué" / "✓ Marcar aplicado". PWA: celda bloqueada "Instalá la app" si
  falta la PWA con notificaciones; caja del premio con cuenta regresiva y RECLAMAR.
- **Ruleta diaria** (#188, premios y elegibilidad EDITABLES): `Config['dailyRoulette']`
  = `{ prizes:[{label, emoji, type, value, rolloverX, weight}], minCargas30d,
  requireApp }` (`getDailyRouletteConfig`; default = pirámide histórica + 10 cargas +
  app). Elegible = (app instalada si `requireApp`) + MÁS de `minCargas30d` cargas
  reales en 30 días; si no, la PWA muestra la celda bloqueada con las cargas que
  faltan. Pick ponderado por `weight` + **budget pacing** (solo dinero). Premio
  `cash` → `girox.creditGift` con el `rolloverX` de la fila (el global lo pisa),
  reference `vip-roulette-<spinId>`; `credit_failed` → retry con la MISMA reference.
  Premio `percent` → pendiente en el User (+X% en la PRÓXIMA carga; el modal Depositar
  del panel lo sugiere y `_consumeRoulettePercent` lo marca usado al cargar con bono,
  o a mano con `POST /api/admin/users/:id/roulette-percent/use`). Escribe
  `Transaction type:'roulette'` (dinero; idempotente por `metadata.spinId`).
  Admin: `GET/PUT /api/admin/roulette/config`.
- **Fueguito**: reclamo diario sin requisitos; premios de hitos (editables en panel,
  Config['fireMilestones']) exigen actividad de cargas y expiran el mismo día. Crédito
  con depósito libre (`vip-fire-<userId>-d<día>-<fecha>`).
- **Bono por instalar la app** (#100: % en la PRÓXIMA carga, lo aplica el agente; ya no
  acredita monto): exige standalone real (token FCM), teléfono verificado (salvo creado
  por agente), anti-multicuenta por token, reserva atómica. **#188 regla con TOPE:**
  `Config['installBonus'] = { pct, capArs, excessPct }` (default 100% hasta $5.000 +
  20% del resto; `computeInstallBonus`, `installBonusRuleText`; `GET/POST /api/admin/
  install-bonus`). Todos los textos la muestran (cartel, `/sys_install_bonus` con
  `{pct} {tope} {excedente} {regla}`, Información del Servicio). **#189: lo aplica el
  SERVER solo** — `_pendingBonusFor(user, amount)` (bono instalación + % de ruleta) se
  usa en `/api/admin/deposit` (reemplaza el bono del agente si hay pendientes) y en
  `hgcashAutoCarga` (bonus nativo en la misma operación, salvo multicuenta); al éxito
  `_settlePendingBonuses` marca `firstChargeBonusStatus:'used'` y consume el % de
  ruleta. El botón manual "Marcar como usado" sigue para casos raros.
- **Link de acceso de un solo uso** (2026-08-03): el admin general o un DEPOSITOR
  generan `?acceso=<token>` para un cliente (`POST /api/admin/users/:userId/access-link`,
  también desde el alta del panel; regenerar pisa el anterior). En `User` vive SOLO
  el sha256 (`accessLinkHash`). El canje (`POST /api/auth/access-link`, público +
  authLimiter) borra el hash EN EL MISMO findOneAndUpdate (single-use a prueba de
  carreras), fuerza `mustChangePassword` y emite el mismo JWT del login → la PWA
  (auth.js `tryAccessLink`, disparado en el arranque por app.js) guarda el token,
  limpia la URL del historial y `verifyToken()` abre el recuadro obligatorio de
  crear contraseña (estilo WhatsApp claro/oscuro; piso front: 8+ chars con letras
  y números). No hay botón de logout en la app (eliminado a pedido del owner).
- **SLA demoras**: reloj en ChatStatus (`delayClockOnUserMessage`/`delayClockResolve`);
  responder (mensaje/comando/carga/retiro/CBU) o cerrar lo resuelve; sobre-umbral →
  ChatDelay. Reporte `GET /api/admin/chat-delays` (solo admin).

## 6. Front-end: PWA cliente y panel admin

### PWA (`public/`)
- Namespace global `window.VIP` (`VIP.config`/`VIP.state` en config.js; módulos IIFE:
  auth, socket, chat, ui, refunds, fire, roulette, reviews, promobonus, notifications,
  withdraw, installbonus, notifsurvey, publisherwelcome, campaign, meta-pixel, apptest,
  app). El orden real de carga está en index.html (el comentario de app.js está viejo).
- **SW único**: `firebase-messaging-sw.js` (CACHE_VERSION se bumpea por release —
  ver el valor actual en el archivo) — FCM + caché: `/js/` y `/css/`
  stale-while-revalidate (deploy llega en la SIGUIENTE carga sin bumpear versión),
  `/app.js` y manifest network-first, API/socket nunca. `user-sw.js` es un stub de
  auto-desregistro (no volver a registrarlo).
- **Header del chatScreen** (2026-08-03): [botón Información | menú hamburguesa ☰].
  TODAS las acciones (referidos, soporte con ícono de auricular, notificaciones,
  instalar app, canal, configuración, logout) viven en el desplegable `#mainMenu`
  DENTRO del `<header>`. ⚠️ Los IDs de los botones son los históricos — el JS los
  cablea por id; el inline de FCM reescribe el innerHTML de `#notificationBtn`.
- **Barra de escribir estilo WhatsApp** (réplica de foto del owner): íconos SVG de
  trazo fino sin fondo (`.wa-icon-btn`) — tarjeta = CBU, cámara = foto — + send
  verde. El fueguito NO va ahí: vive en la cabecera del chat (`.fire-topbar-btn`
  en `.chat-topbar`, ids fireBtn/fireStreak intactos). Modo oscuro vía `body.wa-dark`.
- **FCM**: todo el manejo real (getToken 3 tiers, refresh, register-token) está en el
  INLINE de index.html; `window.sendFcmTokenAfterLogin` del inline pisa a propósito la
  de notifications.js. Firebase config duplicada en index.html Y en el SW (cambiar
  ambas). iOS: push solo en PWA instalada.
- SPA sin router: `#loginScreen`/`#chatScreen` + modales. Estado de login en globals
  `window._loginMode` etc. Interceptor global de fetch (auth.js) reabre el modal
  obligatorio ante 403 MUST_CHANGE_PASSWORD.
- Server-side rendering mínimo: `renderIndexHtml` reemplaza placeholders
  (`__META_PIXEL_ID_PLACEHOLDER__`, `__VIP_PUBLIC_BASE_URL_PLACEHOLDER__`,
  `__VIP_CAMPAIGN_CODE_PLACEHOLDER__`) con cache en memoria por proceso.
- **Botón CASINO** (`#plataformaBtn` → `VIP.ui.enterCasino()`): login único contra
  1girox. Ver la trampa del pop-up blocker en §4.9. El modal de acceso manual sigue
  existiendo, pero **sólo como camino de respaldo** cuando el SSO falla.
- **Casino embebido a PANTALLA COMPLETA + widget de soporte** (2026-08-19,
  `VIP.ui._showCasinoFrame` y asociadas, todo estilos inline en ui.js): el overlay
  no tiene barra propia (respeta safe-area arriba/abajo en iPhone standalone); una
  burbuja 🎧 abajo a la derecha (con badge de no leídos por MutationObserver sobre
  `#chatMessages`) abre un widget flotante anclado a la esquina con acciones
  rápidas (Depositar → chips de monto, Retirar, Pedir CBU, Ya transferí, Hablar;
  todo termina como mensaje en el chat del cajero vía
  `VIP.ui.casinoQuickAction` — no es un bot) y escapes "Casino aparte"/"Salir".
  ⚠️ El chat real se **MUDA** al widget (placeholders + appendChild de los nodos
  reales `.chat-container`/`.chat-input-container`; mismos ids/listeners/socket) —
  `closeCasinoFrame` SIEMPRE desmonta primero o la pantalla principal queda sin
  chat. El watchdog del iframe se cancela en su `load`. El access-link con
  `ir=casino` (alta por landing, §4.10) abre el casino directo tras loguear.
  Poll de saldo: 90s (era 30s; parte del fix del lag, §4.3).
- **Información del Servicio** (#185): la tarjeta "Bonos en tus cargas" (infoModal) y el
  pie del grid del adServiceModal muestran "Todos los bonos y regalos tienen rollover xN"
  (N = `bonusRollover.x` de `/api/refunds/status`, el efectivo del panel; oculto si el
  global está apagado) + botón que abre `rolloverInfoModal` (explicación del rollover,
  deportes no suma). `VIP.refunds.updateRolloverLabels` / `showRolloverInfo`.
- Duplicados front/back a mantener sincronizados: mínimo retiro $4.999, bono $5.000,
  `VIP.config.PLATFORM_URL` = `https://1girox.com` (respaldo del SSO; también aparece
  hardcodeada en los mensajes `/sys_deposit*`, `/sys_bonus` y `/sys_welcome` sembrados
  en `initializeData()`), defaults de % de reembolso.
- **Perfil del jugador** (recuadro USUARIO → `VIP.refunds.showProfileModal`): nivel
  VIP con barra de progreso + botón de rakeback semanal + reembolsos por período
  (solo %) + escalera completa (viene de `GET /api/vip/status`, no se duplica). El
  rótulo del recuadro muestra la medalla del nivel (`updateDashVipBadge`).

- **Panel del home con 3 modos** (#244, réplica de CARGASGIROX #199/#201/#202/#203/#205): la barra
  `#homePanelToggle` (3 botones `.hpt-seg[data-mode]`: `▼ Menú completo` · `🎁 Reembolsos` ·
  `▲ Menú cerrado`) pone `#homePanel.mode-full|mode-refunds|mode-closed` (CSS en index.html;
  lógica `applyHomePanel` en app.js). `full` = todo; `refunds` = `.dash-top` SIN `.dash-user`
  (ruleta + banner GANAMOS) + `.dash-play` (PÁGINA CASINO AQUÍ; el saldo lo esconde
  platformmode.js en manual) — se esconden USUARIO, `#installBonusBanner` y `#promoBonusCard`;
  `closed` = SOLO `.dash-play`. ⚠️ Acá el reembolso semanal (`#weeklyRefundBanner`) y RETIRAR
  viven FUERA de `#homePanel` (en el gemelo la fila de reembolsos está adentro: por eso
  "Reembolsos" acá es "lo mínimo + el reembolso semanal"). RETIRAR se ve en los tres modos; el
  reembolso semanal se OCULTA en `closed` (#246: `applyHomePanel` pone `body.home-mode-closed`). La PRIMERA vez
  arranca en `refunds`; al tocar otro botón se guarda `localStorage.homePanelMode` (por
  dispositivo, no viaja al server) y es el modo de arranque siguiente; `activity.js` manda ese
  valor en el ping de Datos IA (`null` = nunca lo cambió). `VIP.ui.setHomePanelMode(mode)` queda
  expuesto. El cartel `#verifyPhoneBanner` sólo se restauraría en `full`, pero está APAGADO (#222).
- **Modales SIEMPRE cerrables (#244, réplica de CARGASGIROX #204):** `VIP.ui.showModal` pasa por
  `_ensureModalClosable`: inyecta un ✕ sticky (`.modal-xbar > .modal-x`, modals.css) si el
  `.modal-content` no trae un ✕/× propio, cierra al tocar el fondo (`e.target === modal`) y con
  Escape. Excepciones: `MODAL_NO_CLOSE` (hoy solo `changePasswordModal`, que además se protege en
  `hideModal` mientras `passwordChangePending`); un modal puede optar con `data-no-x` /
  `data-no-backdrop`. `.modal` lleva padding con `env(safe-area-inset-top/bottom)` y
  `.modal-content` tope **84dvh** (también `#infoModal`): nunca tapan toda la pantalla y el ✕ no
  queda bajo la muesca del iPhone con la app instalada. Los overlays que no usan `.modal`
  (`#reviewModalOverlay`, `#rouletteNeedsAppModal`, `#appTestHelpOverlay`, `#notifBlockedModal`)
  reciben el mismo margen/tope por id con `!important`. Un modal nuevo ⇒ nace cerrable sin hacer
  nada; si tiene que ser obligatorio, sumarlo a `MODAL_NO_CLOSE`.

### Panel admin (`public/adminprivado2026/`)
- `admin.js` (~12k líneas), auth mixta: login → Bearer en memoria + cookies httpOnly;
  `checkAdminSession()` (`GET /api/admin/me`) restaura sesión al recargar.
- Roles: admin ve todo; depositor (abiertos/cerrados); withdrawer (solo Pagos);
  comunidad (abiertos/cerrados/comunidad); **publisher_admin tiene vista propia**
  (`#publisherAdminSection`, early-return en setupRoleBasedUI, funciones `pa*`).
- Chat: `renderConversations` con coalescing rAF + delegación de eventos (#91);
  `selectConversation` → `loadUserInfo` → banners (bloqueo, fraude/multicuenta,
  fueguito 30%, tags/notas, payout pendiente con botones pay/other-bank/cancel/
  dismiss/sync, promo bonus). Races protegidas por `activeConversationId` +
  AbortController — **no romper ese patrón**. La cabecera muestra el nivel VIP del
  cliente (`user.vipLevelInfo`, resuelto por el backend) y la tabla de Usuarios la
  medalla junto al nombre.
- **Nombres legacy en la API de campañas** (deuda a propósito para no romper el panel):
  el body sigue mandando `jugayganaPassword` y el endpoint se llama
  `POST /api/admin/campaigns/:code/test-jugaygana-creds`, pero adentro se guarda y se
  prueba `giroxApiKey` (el panel valida que empiece con `pk_`). La respuesta del listado
  expone `hasJugayganaCreds` mapeado desde `hasGiroxKey`. El "probar login" ya no
  loguea: consulta un jugador inexistente — 404 = key válida, 401 = key rechazada.
- **Pestaña Cerrados con 48hs PAGINADAS (2026-08-14):** `GET /api/admin/conversations`
  con `status=closed` filtra `lastMessageAt ≥ now-48h` y pagina de a 100
  (`?page=N`, clamp a la última página real; responde `{page, hasMore,
  totalPages}`). Abiertos/pagos/comunidad siguen top-100 por actividad (un
  abierto viejo es trabajo pendiente). Panel: paginador `#closedPager` solo en
  Cerrados (ventana de 6 números + input con Enter), página 1 al cambiar de
  pestaña, y el cache de 30s por pestaña guarda SOLO la página 1 (helper único
  `_setConversationsCache`).
- **Sección Notificaciones** suma las cards "🎁 Lote con regalo" (formulario +
  Validar lista + confirm con conteo real + guía "❓ Cómo funciona") y "📤 Lotes
  enviados" (historial con progreso en vivo y detalle por usuario, cap 400
  filas). Listener socket `security_alert` → toast rojo.
- **Sección "📊 Datos 2.0"** (cohortes de retención): `GET /api/admin/datos2?days=N`
  (7..90) — camadas por día ART de registro, retención D1/D3/D7/D14/D30 por
  última carga con ELEGIBILIDAD por edad (celda "—" si la camada no cumplió esa
  edad), desglose pauta/agente/orgánico, $/nuevo y c3Pct10d; tablas con
  semáforo + "🎯 Rendimiento por campaña" (publisher de Campaign). Botones
  "❓ Cómo leer esta hoja" en Datos y Datos 2.0 (guía compartida).
- **Sección Transacciones** (`GET /api/admin/transactions`, paginado + resumen por
  aggregation sobre el rango sin filtro de tipo): tarjetas Depósitos / Retiros /
  Bonificaciones / Reembolsos / Reembolso en vivo / Referidos / Fueguito / Ruleta /
  Rakeback / Nivel VIP y **"Total regalos (no cargas)"** (`summary.gifts` = todo lo
  que no es deposit ni withdrawal — lo que en 1girox va como Bono); filtros por tipo
  incluyen roulette, rakeback, vip_levelup y `cashback` (= `type:'bonus'` +
  `metadata.source:'instant_cashback'`, separado de Bonificaciones en el resumen y
  en el filtro); etiquetas en `getTransactionTypeLabel` / `_txIsCashback` (tipo
  nuevo ⇒ sumar etiqueta + botón + case del resumen).
- **Ruleta diaria** (#188): card "🎁 PREMIOS Y PROBABILIDADES" (tabla editable + cargas
  mínimas + exigir app; guardar solo admin general) sobre el budget diario. Chat: banner
  violeta "RULETA: +X% EXTRA" con "Marcar aplicado". **Config → "📲 Bono por instalar la
  app"**: pct / tope / % excedente con ejemplo. **Modal Depositar:** bloque de bonos
  pendientes que pre-carga "Monto de Bonificación" (`renderDepositPendingBonus`, usa
  `window._chatUserInfo` del chat abierto).
- **Config → "🎯 Rollover GLOBAL de bonos"** (solo admin general, #184): switch + botones
  x0/x2/x3/x5/x10 (los no permitidos por la plataforma en gris con ⚠️), hint con el
  efectivo y aviso de `snapped`. Banner "POSIBLE MULTICUENTA" del chat: señales 📱 ☎️
  🏦 🧾 🌐.
- **Config → "📉 Reembolso en vivo"** (solo admin general): on/off, %, rollover
  (validado contra `bonus.multipliers`), mínimo y tope diario. En la PWA el cliente
  lo ve como botón en el modal 🎁 Reembolsos y como recuadro en el perfil
  (`refunds.js`: `loadCashbackStatus` / `showCashbackModal` / `claimCashback`).
- **🏦 Banco** (#183): nav para admin/depositor/withdrawer (badge = pendientes). Tabs
  Pendientes/Hoy/Otro día (filas en vivo por socket `bank_movement`), Bajadas (modal +
  destinos guardados; crear solo admin|withdrawer), Cierre (tiles + diffs resolubles). El
  modal Depositar tiene el bloque "¿De dónde viene la plata?" (transferencia pendiente /
  otro banco / sin transferencia) que alimenta `movementId`/`origin` de `/api/admin/deposit`.
  Funciones globales con los MISMOS nombres que el gemelo (bankSetTab, loadBankTray,
  openBankAssign, bankAssignConfirm, bankLink, bankResolve, bankReopen, openSweepModal,
  submitSweep, openBankClose, bankCloseResolve, getDepositOrigin…).
- `admin-sw.js` (v41, scope /adminprivado2026/ — vive en `public/admin-sw.js`):
  network-first no-store para el shell.
- Servido por handlers propios con cache en memoria (`readFileCached`) + ADMIN_HOST
  check opcional; el catch-all bloquea todo otro path bajo /adminprivado2026/.
- Secciones "Automatización" y "Estrategia de bonos" están marcadas "No se usa" en el
  sidebar pero siguen funcionales (candidatas a limpieza con el owner).
- La sección "Base de Datos" fue ELIMINADA por completo (2026-07-09): era inalcanzable.

## 7. Motores automáticos / crons (todos `setInterval` en server.js — corren en CADA instancia)

| Motor | Frecuencia | Estado | Idempotencia |
|---|---|---|---|
| `_runNotifRulesEvaluator` (reglas push) | 5 min | activo (reglas refund/tier inertes: PlayerStats no portado) | lastFiredAt + ventana |
| `_runEncuestaTick` | 5 min | pushes sí, **bonos apagados** (`bDays=[]`); el incentivo de la ruleta se eliminó (2026-09-07) | EncuestaFire.slotKey único |
| `_runInactividadTick` | 6 h | **APAGADO** (`INACTIVIDAD_DISABLED=true`) | InactividadFire.fireKey único |
| `_runBonusStrategy` | 10 min | **APAGADO** (`BONUS_STRATEGY_DISABLED=true`) | step en StrategyEnrollment |
| `_runDueSchedules` (ScheduledNotif) | 60 s | activo | lastRunAt |
| `_pollPayingPayouts` | 45 s | activo (confirma pagos si el webhook no llegó) | handlePayoutStatusWebhook idempotente |
| `_runVipTick` (niveles VIP) | 30 min | activo (se apaga desde el panel: Config → "Niveles VIP", flag `vip_levels_disabled` en Config, SOLO admin general — sin cache a propósito para que aplique al instante en todas las instancias) | buckets con `$set` idempotente + bono con reference `vip-lvl-*` (la plataforma dedupe) |
| `_runVipSweepCheck` (sweep VIP) | 1 h (corre a las 05 ART) | activo | claim atómico por día en Config (`vip_sweep_day`) → instancia única |
| `_runFcmPrune` | 24 h | activo | flag anti-overlap en memoria |
| `_runDailyCloseTick` (cierre diario del banco, #183) | 5 min (corre 1×/día desde las 00:05 ART) | activo | claim `Config['dailyclose_last']` + DailyClose único por dateKey |
| `_processNotifBatchQueue` (lotes con regalo) | 45 s (+ setImmediate al crear un lote) | activo | claim atómico por recipient (`findOneAndUpdate` posicional a 'sending'; un 'sending' colgado >10 min se re-reclama solo) + reference `vip-nbatch-*` — reanudable tras deploy y multi-instancia safe |
| `_processWeeklyRefundNotifyQueue` (avisos del reembolso semanal, #215/#230) | 60 s (+ setImmediate al publicar una semana o soltar una tanda) | activo (sólo filas con `availableAt` pasado o null; las tandas futuras esperan su hora) | claim atómico por destinatario (`WeeklyRefund.notifyState` null → sending; un `sending` colgado >10 min se re-reclama) |
| `fbAdsWebhook.startWorker` | 5 min | activo | nextRetryAt |
| `outboundWebhook.startWorker` (webhooks salientes, #243) | 5 min (primer pase al minuto) | activo | nextRetryAt + MAX 10 intentos; descarta si el destino ya no existe |
| `_metaPixelsLoad` (píxeles del panel, #243) | 5 min | activo | sólo lectura de Config → memoria |
| Limpieza mensajes >3d | 6 h | activo (red de seguridad del TTL) | deleteMany |

Migraciones one-shot: patrón flag en Config (`migration_*_done`) en `initializeData()`.
El backfill de `usernameLower` corre en CADA arranque (idempotente) y setea
`_usernameLowerReady`.

## 8. Convenciones importantes

- **Mensajes automáticos al usuario** → `renderSystemCommand(name, fallback, vars)` y
  sembrar el comando en `systemCmds` de `initializeData()`. Respuesta VACÍA en el panel
  = "no enviar" (null). Variables: montos como `${amount}` en el template y se
  reemplaza `{amount}` (el `$` queda como signo); texto como `{username}` sin `$`.
  **Todo mensaje que avise un BONO acreditado lleva la nota del rollover (#186):**
  variable `{rollover}` = `_rolloverNoteText(x)` con `x` = `r.rolloverApplied` del
  cliente de la API (o `applyGlobalRollover(flow)`); vacía con x0. Los mensajes
  armados en código usan la versión corta (`{ short: true }`) en toasts.
- **Identidad**: `user.id` (uuid), no `_id`. Username case-insensitive →
  `findUserByUsernameCI` (indexado + fallback), NUNCA regex nuevo.
- **periodKey**: `YYYY-MM` (referidos y VipWagerMonth); RefundClaim usa
  `daily:YYYY-MM-DD` / `weekly:YYYY-MM-DD` / `monthly:YYYY-MM` /
  `rake:YYYY-MM-DD` (lunes de la semana del rakeback VIP).
- **Montos 1girox: PESOS.** Se envían tal cual (2 decimales), y los balances y el netwin
  del panel vuelven en pesos. **NO multiplicar ni dividir por 100** — el ×100 de
  centavos era de JUGAYGANA y ya no existe.
- **Toda operación de plata lleva `reference`** estable y persistida (§4.4). Reintento
  ⇒ MISMA reference. Chequear `result.duplicate` antes de dar un pago por bueno.
- **Todo lo fire-and-forget** (tracking, comprobantes, fanout, SLA) va en try/catch y
  JAMÁS frena la respuesta al cliente — mantener ese patrón.
- **Crédito de plata al cliente = RESERVAR ATÓMICO ANTES de acreditar** (nunca acreditar
  y limpiar el flag después → TOCTOU/doble cobro). Patrón: `findOneAndUpdate` con guard
  del flag (ruleta, bono instalación, fueguito claim-reward) o `create` con índice único
  (reembolsos). Si el crédito falla, revertir la reserva. Ver #96.
- **Endpoints muertos**: se eliminan con comentario-lápida y rollback `git revert`.
- **Validación local**: sólo `node --check` (no hay node_modules en Tails).

## 9. Trampas / "no rompas esto"

- **Alta por landing en modo manual (#242):** el PIN del cliente vive en claro en `User.platformAccount.pin` y
  `PlatformTask.meta.pin` MIENTRAS la cuenta está `pending_agent` (el agente lo necesita para crearla en GANAMOS);
  `_signupTaskSettled` lo borra del User al marcar creado. `POST /api/admin/users/:id/rename` sólo funciona con la cuenta
  pendiente: una vez creada en GANAMOS el username local TIENE que ser el mismo que allá (no agregar un rename libre).
  `PlatformTask.kind` ahora incluye `'signup'` con `amount:0`: cualquier suma/resumen por `amount` de la bandeja tiene
  que ignorar ese kind, y `_taskKindLabel`/`_ptKindBadge` lo etiquetan.
- **Globales del panel: `window.X = dato` PISA una `function X()` global (#239, 2026-10-26).** En
  `admin.js` las funciones de nivel superior son propiedades de `window`; guardar un dato con el mismo
  nombre (`window._platformFeatures = {...}` vs `function _platformFeatures()`) reemplaza la función y el
  login del panel muere con "Error de conexión" aunque el server haya aceptado las credenciales (el
  `catch` de `handleLogin` tapa cualquier excepción del código que corre después del login). Regla: un
  dato en `window` lleva sufijo propio (`window._platformFeaturesData`), nunca el nombre de una función.
  Test en frío: `node scripts/test-admin-panel-login.js` (evalúa admin.js con los ids reales de index.html
  y corre `handleLogin()` por rol); correrlo tras tocar `admin.js` o `index.html` del panel.
- **Equipos / comunidad (#224):** el inicio del usuario se compara en forma CANÓNICA
  (`_teamNorm`); no volver a `startsWith` sobre texto crudo (un `_` o una mayúscula
  distinta mandaba al cliente a la comunidad general). Un equipo sin Telegram en su fila
  cae al general POR DISEÑO: antes de tocar código, probar con `/api/admin/teams/resolve`
  (card Equipos → "🔎 Probar con un usuario") y leer `[teams] comunidad para …` en el log.
- **Reembolso semanal en tandas (#230):** toda lectura de `WeeklyRefund` que le muestre algo al
  CLIENTE o le avise tiene que pasar por `_wrfAvailable(now)` (`availableAt` null o pasado); si
  se agrega un camino nuevo sin ese filtro, un cliente de una tanda futura ve/reclama antes de
  tiempo y rompe el reparto. El `expiresAt` de cada fila sale de SU `availableAt`, no del lote:
  no "unificar" los vencimientos. El test en frío `scripts/test-weekly-refund-flow.js` cubre esto.
- **MODO MANUAL (§0):** nunca hacer `require('./giroxService')` directo — siempre el
  selector `platformService`. Toda operación de plata NUEVA que dispare el server solo
  tiene que pasar una `reference` estable (nace `pending` en la bandeja); toda la que
  dispare un clic del agente tiene que pasar `agentExecuted:true` (o va a aparecer
  como pendiente y el agente la haría DOS veces). `validateCredentials` manual es
  `valid:false` a propósito: no "arreglarlo". Los flujos que leen saldo tienen que
  tolerar `code:'manual_mode'`.
- **DOS `connectDB`**: el real es `config/database.js`; el de `src/models/index.js` NO
  se usa. No definir schemas en config/database.js.
- **Secrets por SSM**: no leer `process.env.X` al require; lazy getters. Los módulos
  `girox*` ya siguen ese patrón (getters + cliente HTTP on-demand); los 4 clientes
  viejos congelaban `process.env` en consts de módulo — no copiar ese patrón.
- **Código muerto de JUGAYGANA**: `jugaygana.js`, `jugaygana-movements.js`,
  `jugayganaService.js`, `jugayganaPublisherSessions.js`, `referralRevenueService.js` y
  `jugayganaUserLinkService.js` siguen en el repo pero **nadie los importa** (sólo se
  importan entre ellos y desde `scripts/_archive/`). Están para revertir. No agregarles
  llamadas nuevas ni "arreglarlos".
- **Montos en PESOS** — el ×100 murió con JUGAYGANA (§8).
- **`reference` = plata** (§4.4): repetida entre operaciones distintas ⇒ la segunda NO
  se acredita (vuelve `duplicate:true`); cambiada entre reintentos del mismo pago ⇒ se
  paga dos veces. La del reembolso sale del **periodKey**, no del RefundClaim.id (si
  saliera del id, el reintento tras un fallo falso pagaría doble).
- **Retiros: validar contra `available`, no `balance`** — el rollover está activo en
  1girox y parte del saldo puede estar bloqueado (§4.5).
- **Reembolso EN VIVO (2026-09-11):** la base descuenta TODO lo regalado, incluidos
  los propios reembolsos cobrados (§3.2 de la espec) — no "arreglar" eso pensando
  que es doble descuento. Todo regalo nuevo tiene que quedar en Transaction con un
  tipo de `CASHBACK_GIFT_TX_TYPES` (o en `deposit.bonus`) o se reembolsaría. La
  Transaction 'bonus' aparte de la carga con bonus va con `metadata.source:
  'deposit_bonus'` (si no, se contaría dos veces). `User.cashbackCarryNet` puede
  ser negativo a propósito. No cambiar `CASHBACK_STATS_EPOCH` (2026-07-31) ni el
  orden del plegado sin releer §3.4.
- **Rollover GLOBAL (#184):** un flujo de bono NUEVO no tiene que resolver el rollover
  a mano — pasa por `creditGift`/`creditUserBalance`/`depositToUser` y el cliente lo
  aplica. Lo único a decidir es si es un BONO (global) o plata del cliente
  (`ignoreGlobalRollover:true`, como referidos y devoluciones). Un rollover que se
  muestre al cliente sale de `applyGlobalRollover(...)`, nunca del valor crudo del
  flujo. Un regalo NUEVO tiene que seguir escribiendo Transaction con tipo de regalo
  (base del reembolso en vivo). Test en frío: `node scripts/test-rollover-multicuenta.js`.
- **Regalos = bono 0 "regalo directo", NO depósito** (2026-09-07, §4.5): reembolsos,
  ruleta, rakeback, bono VIP y comisiones van por `creditUserBalance` SIN multiplier
  → `/bonus` con `multiplier: 0` (figuran como Bono en el panel de 1girox), con
  fallback automático a depósito libre y misma reference. NO volver a llamar
  `depositToUser` para un regalo (saldría como "Carga"). Un `multiplier` explícito
  >0 en `/bonus` puede quedar "a reclamar" y PISA un bono activo — sólo donde ya
  se hace (welcome code cash, lotes, Bonificación del panel).
- **Rate limit 60/min es POR INSTANCIA** (`GIROX_MAX_RPM`, default 55): con N instancias
  el techo real es N×55. Si aparecen 429, BAJAR el valor (§4.3).
- **Los reportes NO son la Partner API**: `giroxReportsService` scrapea el panel
  `admin.1girox.com` con un Bearer de sesión. Es lo más frágil que tenemos y de ahí
  dependen reembolsos y comisiones de referidos (§4.6). El netwin es **sólo casino**
  (`GIROX_NETWIN_SCOPE`).
- **Sin `User.giroxUserId` no hay reembolso ni comisión** para ese usuario. El buscador
  del panel hace LIKE: la coincidencia tiene que ser EXACTA o se le paga a otro (§4.6).
- **NINGUNA push puede mencionar la ruleta diaria** (2026-09-07): candado global
  `isRouletteText` al inicio de las 5 funciones de envío de
  `notificationService` (devuelve `blocked:'roulette'`), migración de reglas y
  plantillas guardadas en el seed del boot, y sin aviso push en "Reiniciar
  ruleta". La ruleta NO está activa; si se reactiva, sacar el candado.
- **Message TTL 3 días; Transaction permanente.** Snapshot en ChatDelay por eso.
- **ChatStatus se crea con actividad**, no al crear el usuario.
- **Atribución de publicista** se fija al registrar; el login NO la cambia. El referido
  (`?ref=`) tiene prioridad sobre publicista en el front.
- **publisher_admin**: endpoint nuevo para ese rol ⇒ sumarlo a
  `PUBLISHER_ADMIN_ALLOWED_PATHS`.
- **`adminMiddleware` deja pasar 4 roles** — todo endpoint sensible re-chequea
  `role==='admin'` explícito (patrón #80; los CRÍTICOS ya están cerrados).
- **Tope 30% en bonos automáticos** (owner 2026-07-08): cap de lectura en
  `_getActivePromoBonus`, validaciones ≤30 en configs, plantillas bono_50/100
  eliminadas + guard en `_runStrategyLaunch`. Los botones manuales +50/+100 del modal
  de depósito QUEDAN (herramienta del agente).
- **Multi-instancia**: crons corren en cada instancia — la idempotencia vive en los
  índices únicos (slotKey, fireKey, chargeKey, userId+dateKey) — ahora reforzada por la
  `reference` de 1girox del otro lado. No dropearlos. La blacklist JWT de
  src/middlewares/auth.js, `generalLimiter` y el limitador de RPM de `giroxService` son
  por-instancia.
- **USERS_LIST_FIELDS** (`GET /api/admin/users`) y la proyección de
  `AUTH_USER_FIELDS` (authMiddleware): campo nuevo consumido ⇒ sumarlo al select.
- **onclick inline** en panel y PWA dependen de `window.*` — no renombrar exports sin
  actualizar los strings. En `renderUsers` las comillas SIMPLES del onclick con JSON
  son a propósito.
- **CACHE de assets por proceso** (`readFileCached`, `_indexHtmlBase`,
  `_adminHtmlRendered`): index.html/admin.js/css se leen 1 vez por proceso — cambios
  llegan con el redeploy (que reinicia). No agregar contenido dinámico por-request al
  HTML sin pasar por `renderIndexHtml`.
- **Firebase config duplicada** (index.html + firebase-messaging-sw.js) y VAPID key en
  el inline: cambiar en ambos lados.
- **Reclamo de movimientos por un agente (#225):** no volver a un `$in` suelto de estados
  en Depositar/Asignar: usar `_bankAgentClaimFilter`. Sin `shadow_matched` ahí, en modo
  sombra NINGUNA transferencia con comprobante verificado se puede anclar ("ya fue
  acreditada" falso). La auto-carga (sin `assign`) sigue tomando sólo `pending`.
- **Vínculos banco↔carga (#183):** una transferencia = UNA acreditación. Cualquier flujo
  nuevo que acredite plata que entró por hgcash tiene que dejar `BankMovement.transactionId`
  + `chargeSource` y `Transaction.metadata.movementId` (o `origin:'otro_banco'`), o el cierre
  diario lo marca como diferencia (#268: el cierre también reconoce el vínculo desde el lado del
  movimiento — `BankMovement.transactionId` = id de la carga — y persiste `metadata.movementId`).
  La carga asignada SIEMPRE va por `hgcashAutoCarga({assign})`
  (nunca un `depositToUser` suelto: perdería el candado por coelsa y la reference `vip-hg-*`).
  `_emitHgcashUpdate(kind, movementId)` con movementId para que la bandeja se actualice en vivo.
  Nombres de modelos/endpoints/funciones del panel = los del gemelo AUTOREEMBOLSOS (#155):
  no renombrar, así los parches se portan 1:1.
- **`Campaign.hasGiroxKey` es un espejo** de `giroxApiKey` (que es `select:false`):
  cualquier camino que escriba o limpie la key TIENE que actualizar el booleano, o el
  panel muestra el badge equivocado.
- **Trampa del pop-up blocker en el botón CASINO**: la pestaña se abre ANTES del fetch,
  dentro del gesto del usuario. Mover el `window.open` después del `await` rompe el SSO
  en mobile (§4.9).
- **`GET /api/movements` quedó sin backend**: la Partner API no expone historial de
  apuestas/movimientos, así que `girox.getUserMovements()` devuelve siempre
  `not_supported` (explícito a propósito, para fallar claro en vez de con un TypeError).
  El endpoint responde 400. Si alguien lo necesita, hay que pedirlo a 1girox o sacarlo.
- **`_communityRecommendCard` (roulette.js)**: feature pedida por el owner que nunca
  se conectó — lee `VIP.state.communityLink*` que nadie setea (el wiring real de
  comunidad es `loadCommunity()` inline → `/api/config/community`). Es MEJORA
  PENDIENTE (reconectar seteando VIP.state desde loadCommunity), no código muerto.
- **`checkUsernameAvailability` (PWA)**: existe pero no se dispara — mejora pendiente.
- **vercel.json es un artefacto** de un deploy anterior; el deploy real es AWS EB.
- **Env DB_PASSWORD ya no se usa** (sección Base de Datos eliminada 2026-07-09).

## Cronograma de campañas programadas (#228, réplica del #190 de AUTOREEMBOLSOSjygactivo)

- **Modelo `ScheduledCampaign`**: `payload` = body exacto del POST de lotes, `parts[]` (tandas con
  `runAt`/`status`/`usernames`/`batchId`), `paused/cancelled`. Estado de la campaña derivado al leer.
- **`_createNotifBatchFromBody(body, user)`**: el cuerpo del `POST /api/admin/notif-batches` (stub de
  `res` → `{http, body}`). El endpoint y el programador llaman a la misma función: toda validación o
  efecto nuevo del lote va AHÍ.
- **Motor `_schedTick`** (setInterval 60 s en cada instancia): claim posicional
  `parts.$.status scheduled→sending`, crea el lote, marca sent/error; tanda colgada >15 min → error.
  Tandas: audiencia resuelta una vez y repartida sin repetir; cada tanda = lote `list`.
- **Rutas** `/api/admin/cronograma*` (+ `/api/admin/cronograma-report?month=`). `/api/admin/campaigns`
  es de publicistas: no reusar.
- **Rangos de audiencia**: `_notifInactiveRange` sobre la audiencia "inactivos"; campos `audienceDaysMax/dateFrom/dateTo/audienceLabel` en NotifBatch.
- **Panel**: sección 📅 Cronograma (calendario, lista con acciones, edición, comparativo semanal) +
  bloque "📅 Cuándo sale" en el formulario del lote.
- **#229 (réplica #191):** `kind:'push'` en ScheduledCampaign = aviso del compositor, enviado por
  `notificationRoutes.sendBatchPush` (wrapper de `POST /api/notifications/send-batch`) en chunks;
  `manual:true` = envío a mano registrado por `setPushLogHook`. El `GET` del cronograma suma lotes
  enviados a mano y ocurrencias de ScheduledNotif como ítems de sólo lectura.

## 10. Interruptores de funciones y modo de registro (#235, réplica de PICAROJA30 vía CARGASGIROX #208)

- **`src/services/featureFlags.js`** — `Config['features']` = `{ datosIa, fraudRadar, notifCenter, autopilot,
  stories, legacyNotifs, landingSignup }` (#242: alta por landing sin API, §0/§4.10), **todo `false` por default**, cache 30 s por proceso. `isOn(name)`, `getAll()`,
  `set(patch, by)`. Rutas `GET/POST /api/admin/features` (POST solo admin general). Hooks `onFeaturesChanged(fn)`
  en server.js (p. ej. limpiar lo que una función programó al apagarla). Panel: COMANDOS → "🧩 Funciones"; los
  `.nav-item[data-feature]` se esconden si el flag está OFF (`applyFeatureNav`). Regla: **toda función replicada de
  PICA ROJA consulta su flag** en sus rutas (responder 404/`{ok:false}` apagada) y al principio de cada cron.
- `legacyNotifs` = el sistema automático anterior de esta página (reglas `NotificationRule`, encuesta, recordatorios sin
  regalos #209 y estrategia programada `ScheduledNotif`). Los envíos manuales y el reembolso semanal no dependen de él.
- **Registro:** `Config['registrationMode']` `'open'|'invite'` (`getRegistrationMode`, `_inviteOnlyBlocks`). En
  `invite`, `/api/auth/register` y `/api/auth/send-register-otp` → `403 INVITE_ONLY` salvo código de referido real o
  campaña activa. Se evalúa DESPUÉS del 410 de plataforma (`PLATFORM_NO_SELFSIGNUP && !PUBLIC_REGISTER_ENABLED`): en
  modo manual sin la env el tilde no cambia nada. Aviso `/sys_register_invite`. `GET /api/config/access` (público,
  no-store) publica `registrationMode`, `registerInviteText`, `publicRegister` y `features.stories`; la PWA pone
  `body.reg-invite` (`auth.js`, `VIP.state.access`).

### 10.1 Alertas de estafa y Datos IA (#236)

- **Alertas de estafa:** `src/services/fraudRadar.js` (`scan(deps,{days})`, `caseFile(deps,userId)`, `RULES`). Rutas
  `/api/admin/fraud/alerts|case/:id|review/:id`, gate `_fraudGate` (flag `fraudRadar` + admin general). Campos de
  `User`: `fraudFlags`, `fraudNotes`, `fraudReview{status legit|watch|null,by,at,note}`, `lastDevice`, `deviceIds`.
  Un cliente `legit` no vuelve a aparecer. Usa `PendingPayout`, `BankMovement`, `Transaction` y `girox.getPlayersStatsBatch`
  del adaptador activo (manual/mijoker ⇒ sin stats, las reglas de juego no suman). **#240:** la ruta pide las stats con
  `retryable:false` y un tope de 15 s (`Promise.race`); si 1girox no llega, el escaneo sigue sin las reglas de juego y
  responde `playStats {ok, note}` (el panel avisa en amarillo). Antes nginx cortaba a los 60 s con un 504 en HTML.
- **Datos IA:** `src/services/datosIaService.js` (`analyze`, `compare`, `project`, `review`, `dailyRetained`,
  `dayTotals`, `dateKeyART`; cache 5 min por proceso), modelos `AppSession` (TTL 180 d) y `DatosIaSnapshot` (TTL 2 años).
  `app.use('/api/admin/datos-ia')` = flag `datosIa` → admin general → clave (`Config['datosIaPinHash']`, header
  `x-datos-pin`, 423/429). Config: `datosIaPinHash`, `usdtRate`, `adSpend`, `adSpendTotal`, `otherPageStats`,
  `projectionCalibration`. `_diaPromoConfig` lee la escalera del reembolso semanal, `installBonus` y la ruleta.
  `POST /api/activity/ping` (rol user) arma las sesiones y escribe `lastDevice`/`deviceIds`; apagado ⇒ `{ok:false, off:true}`.
  Cliente: `public/js/activity.js` + `window.VIP_DEVICE` (index.html).

### 10.2 Historias (#237)

- Modelo `Story` (`src/models/Story.js`; `autoKey` único sparse, `mediaData` y `autoImg` con `select:false`; vencen por
  `expiresAt` pero quedan en el panel). `User.storyBonus`.
- Rutas cliente: `GET /api/stories/public` (sin sesión), `GET /api/stories/active` (`off:true` si está apagado),
  `POST /api/stories/:id/view|click|react`, `GET /api/stories/:id/auto.svg|media`, `POST /api/stories/:id/claim-bonus`,
  `GET /api/stories/bonus`. Admin: `/api/admin/stories*`, `/api/admin/stories-autopilot*` (admin general). Gate `_storiesGate`.
- Motor: `_storyAutoTick` (5 min), `_storiesRepeatTick` (1 h); plan del día = `storyAuto.planDay(dayKey, matches, ctx)`
  (temas sin reembolso/VIP/referidos, sin rollover); fotos = `storyImage.renderSvg(spec)` servidas en `/auto.svg` (CSP
  estricta). `STORY_IMG_VER` fuerza rearmar las fotos. Config: `storiesConfig`, `storyAutoMatches`, `storyGamesSnapshot`,
  `storyAutoDiag`.
- Bono de historia en la carga: parte `story` de `_pendingBonusFor` + `_consumeStoryBonus` en `_settlePendingBonuses`. El
  bono viaja dentro de la carga (NO hay Transaction 'bonus' aparte). Un flujo de carga nuevo que pase por
  `_settlePendingBonuses` lo hereda solo.
- PWA: `public/js/stories.js` (`VIP.stories = {init, load, loadPublic, open, openById, claimBonus, close, …}`; links
  `app:*` mapeados a `depositModal`, `VIP.withdraw.openWithdrawModal`, `VIP.roulette`, `VIP.weeklyRefund.open`,
  `verifyPhoneModal`, `VIP.appTest.doInstall`, `VIP.ui.enterCasino`), botón `#navHistorias` (header), anillo `#lgStoriesRing`
  (ingreso), visor `#storyViewer`; CSS en `chat.css` y `login.css`. El SW reenvía `data.url` de la push (`vip-open`).

### 10.3 Centro de avisos y piloto automático (#238)

- **Audiencia de lotes:** `_resolveNotifBatchAudience` = wrapper (`appOnly`, `monthlyCap`, `dailyCap`, `rotGroup`) sobre
  `_resolveNotifBatchAudienceBase`. `NotifBatch.giftType 'none'` = sólo aviso. Preferencias: `User.notifPrefs`
  (`prefsFilter` en notificationService; `sendPushIfOffline` mira `data.kind`). Fatiga ⇒ `/api/activity/ping` la resetea.
  PWA: fila en ⚙️ Configuración (`VIP.notifPrefs`, `notifications.js`).
- **Recorrido:** `retentionJourney.{classify,pickStep,render,batchBody}` (textos de GANAMOS); motor `_journeyScan`/`_journeyTick`;
  panel `/api/admin/notif-center` (GET/PUT/run). Config `notifCenter {monthlyCap, journey, refundReminder}`, `journeyTuning`, `journeyLast`.
- **Aviso del reembolso semanal:** `_refundRemindRun/_refundReminderTick` sobre `WeeklyRefund` (`claim_pending` + `_wrfAvailable` +
  sin `remindedAt`, 6 h después de disponible; marca `remindedAt`). Push `kind:'personal'`, `url:'/?open=refund'` ⇒ `app.js`
  abre `VIP.weeklyRefund.open()`. Comando `/sys_refund_reminder_weekly`. No hay diario/mensual.
- **Revisión semanal:** `_weeklyMetrics` (reembolsos = `WeeklyRefund.claimedAt`) + `weeklyReview.decide` ⇒ `journeyTuning`;
  informe en `Config['weeklyReview']`; rutas `/api/admin/weekly-review` (+`/run`).
- **Piloto:** `getAutopilotConfig` (fijo: 19:00, 4 h, 3 tandas/30 min, tope 8 o el del Centro), `_autopilotMonthItems(Raw)`
  (sin `applyMode`), `_autopilotProgramMonth`, `_autopilotClearFuture`, `_autopilotTick`; ruta `/api/admin/cronograma-autopilot`.
  Las campañas las ejecuta `_schedTick` como cualquier otra (`payload` → `_createNotifBatchFromBody`).
- Locks multi-instancia: `_cronClaim(name, ttl)` sobre `Config['cronlock_<name>']` (fail-open). Índice único sparse
  `ScheduledCampaign.autoKey` (no quitarlo).

## 11. Finpro: segundo banco con API (hasta 3 cuentas) + "Bancos automáticos" + rotación (#251, réplica #202–#216 de AUTOREEMBOLSOSjygactivo)

Réplica de los #217–#220 de CARGASGIROXactivo (una cuenta) extendida a varias cuentas con el mismo modelo que las de hgcash (#249).
Finpro convive con hgcash: comparten bandeja, cierre diario, candados y `hgcashAutoCarga`.

### 11.1 Las tres llaves generales (panel 🏛️ Bancos — Configuración → 🏦 Bancos automáticos)
| Llave | Config | Lee | Valores |
|---|---|---|---|
| Por dónde ENTRAN las cargas | `hgcash.enabled` + `Config['finpro'] = {enabled, mode}` | `getHgcashConfig()` / `getFinproConfig()` | hgcash / finpro / both / none |
| Por dónde SALEN los retiros | `Config['bankProvider']` | `getBankProvider()` | `'hgcash'` (default) \| `'finpro'` |
| Qué cuenta VE el cliente | `Config['bankShown']` | `getBankShown()` | `'hgcash'` (default) \| `'finpro'` \| `'manual'` |

`bankShown` decide QUIÉN puede reescribir `Config['cbu']`: `_hgApplyActiveToConfigs` solo lo toca si es `'hgcash'`, `_fpApplyShownToCbu` solo si
es `'finpro'`; con `'manual'` nadie (queda lo de la card de CBU). `_bankLabel(provider)` da el nombre para textos; `_bankCfgForMovement(m)`
devuelve la config (enabled/mode/umbrales) del banco de ESE movimiento.

### 11.2 Cuentas (`Config['finproAccounts']`)
`{ accounts: [{ key:'f1'…, label, apiKeyEnc, apiSecretEnc, webhookSecretEnc, …Last4, bankId, account, fromCvu, extraCvus, baseUrl, alias, bank,
titular, cuit, incomingEnabled }], activeKey, incomingMode:'all'|'active', switchedBy/At }`. Cifrado con `_credEncrypt` (clave derivada de
JWT_SECRET). Cada instancia lo descifra a los 9 s y cada 15 s (`_loadFinproCredentials` → `_fpAccounts`, `_fpActiveKey`, `_fpIncomingMode`) y
pone la cuenta EN USO como estado global de `finproService` (`setOverrides`). Sin cuentas en el panel valen las env/SSM
(`FINPRO_API_KEY/SECRET/ACCOUNT/FROM_CVU/WEBHOOK_SECRET/API_URL`) como pseudo-cuenta `key:null` (`_fpEnvAccount`, se guarda como `'env'`).
- **EN USO** = paga retiros (si `bankProvider='finpro'`) y es lo que ve el cliente (si `bankShown='finpro'`). Las demás = **respaldo**.
- **Quién recibe:** `_fpAccountReceives(a)` = tiene credenciales + CVU o n° de cuenta, no está pausada y (modo `all` o es la en uso).
  `_fpMovementAutoOff(m)` da el motivo si la cuenta del movimiento no carga sola (lo usa `_hgMovementAutoOff`, que cubre los DOS bancos).
- **Contexto por cuenta:** toda operación de `finproService` acepta `ctx` (`{key, creds, baseUrl, bankId, account, fromCvu}`); token cacheado por
  cuenta. `_fpCtx(a)` lo arma; **`_fpCtxFor(key)`** lo resuelve para un pago existente y devuelve `{ok:false}` si esa cuenta ya no está (nunca
  cae en otra cuenta).

### 11.3 Cargas entrantes
1. **Webhook secundario** `POST /api/finpro/webhook` (público, firmado HMAC-SHA256 de `timestamp.body` con `X-Webhook-Signature` /
   `X-Webhook-Timestamp`; fail-closed en producción sin secreto). `_finproCheckWebhookSignature` prueba el secreto de cada cuenta. La cuenta
   sale del **CVU destino** (`_fpAccountForCvu`), si no del secreto que firmó, si no la en uso. → `_finproIngestIncoming` crea el
   `BankMovement` (`movementId 'fp:<notification_id>'`, `provider:'finpro'`, `accountKey`; dedupe por id y por coelsa) → `hgcashMatchFromMovement`.
   Entrante a un CVU no cargado, o saliente → `_finproIngestLedger` (`matchStatus 'ignored'`, para la bandeja y el cierre).
2. **Verificación del comprobante** (respaldo si el webhook no llegó): `hgcashMatchFromComprobante` → `_finproVerifyComprobante` →
   `_finproVerifyAcross` pregunta a todas las cuentas que reciben (`transfers/verify/incoming` por coelsa, o monto+fecha con ventana de
   180 min). Confirmada → ingesta + match. No encontrada → `Comprobante.finproVerifyStatus='pending'` y `_finproReverifyTick` reintenta cada
   2 min hasta 90 min. Dos cuentas confirmando transferencias distintas → `ambiguous` (no se carga).
3. El matcheo/carga es el de hgcash (`hgcashAutoCarga`), con el modo (sombra/auto) del banco del movimiento.

### 11.4 Retiros
`/api/admin/payouts/:id/pay` → si `getBankProvider()==='finpro'` → `_payPayoutViaFinpro`: cuenta en uso fresca, resuelve alias
(`accounts/information`), reclamo atómico → `paying`, guarda `fpProcessId` (uuid), `fpTransactionId`, `fpAccountKey`, y manda UN lote
(`transfers/cvu`, `withCvuLock` por CVU de origen). `0201` = aceptado. Sin respuesta (red / 5xx sin código) → queda `paying` con
`fpAccepted:null`: `_finproSyncPayout` (poll cada minuto hasta 24 h, botón sincronizar, callback) pregunta `processes/status` →
`processes/{id}/result` con la cuenta que pagó y aplica vía `handlePayoutStatusWebhook(p, 'finpro')`. **Webhook principal**
`POST /api/finpro/callback`: decide desde el payload solo si la firma es válida Y habla del `fpProcessId` vigente; si no, es una pista y se
consulta. `handlePayoutStatusWebhook` ignora avisos de un banco distinto a `payout.paidVia`.
Desde #253–#255: antes de reclamar el retiro pasan `_payoutVerifyBlock` y `_payoutResendGuard`, y un pago Finpro confirmado manda
`maybeSendFinproReceipt` (ver más abajo "Candado anti pago doble", "Retiro VERIFICANDO" y "Pagos por fuera de la app").

### 11.4b De qué cuenta sale cada retiro (#262, réplica #223 de AUTOREEMBOLSOSjygactivo)
`_payoutPickSource(body, monto)` → `{ provider, key }` (key `null` = la cuenta en uso de ese banco) o `{ error }`. Prioridad: `body.source`
(cuenta elegida para ESE retiro, botón "🏦 Elegir cuenta") > `body.provider` (#251) > `Config['payoutSource'].mode`:
`active` (default) · `fixed` · `richest` (mayor saldo entre `_paySlots()`, las cuentas de los dos bancos que pueden pagar;
saldos por `_paySlotInfo`, caché 20 s). La ruta `/pay` lo deja en `req._paySrc` y los dos caminos pagan con esa cuenta
(hgcash: `_hgKeyPay` / `_hgAcctPay`; Finpro: `_srcKey` en `_payPayoutViaFinpro`). Si la cuenta elegida ya no existe al pagar → 400, no
se cae a la cuenta en uso. En hgcash, la cuenta REAL que debita un perfil la decide `_hgPickApiAccount` (fijada a mano `payAccountId` >
única > CBU > titular > id guardado > adivinar): un token puede ver varias cuentas. `_hgLastApiPick` recuerda lo último resuelto (para la
nota interna, `_hgDebitNote`). `resolveHgcashAccountId({ acct })` (un pago con perfil fijado, esté o no en uso) no usa el fallback
"último movimiento" (#262c): sin cuenta cierta devuelve null y el pago no sale.
**Candado por cuenta REAL (#262c, réplica #223c):** el envío guarda `PendingPayout.lastSendAccountId` (id de la cuenta del banco;
`_payoutNoteSend(id, bank, account, by, realAccountId)`) y `_payoutResendGuard(…, confirmed, realAccountId)` trata como "otra ruta" al
mismo perfil con otra cuenta real (`sameReal`); el reintento por 403 actualiza el campo; Finpro no lo pasa (null). `richest` en un
reintento no rechazado vuelve por la misma cuenta (`_payoutPickSource(body, monto, prev)` → `why:'retry-same'`); un perfil hgcash sin
secreto de webhook no se elige solo si otro perfil sí tiene (`_paySlotNoWebhook`, `noWebhook` en el payload). Titulares: `_hgNameKey`
(compacto, igualdad; incluye la etiqueta) y `_hgNameContains` (palabras enteras; solo titular y accountName); `_normName` es OTRA cosa
(identidad bancaria / anti-multicuenta). Alta de perfil: `_hgIdForNewToken(perfil, v)` (única / CBU / titular; si no, null — nunca "la
primera"), también en la ruta legacy `/api/admin/hgcash/credentials`. La respuesta de `/pay` trae `paidFrom`. **Sin hacer:** alarma de
pago doble entre dos cuentas del mismo banco; retiros fallados antes del deploy no tienen `lastSendAccountId`.
Endpoints: `GET/POST /api/admin/payout-sources`, `POST /api/admin/hgcash/accounts/:key/pay-account`. El listado de pagos agrega
`payFrom`, `paySources`, `payFromReady`. Panel: `loadPayoutSources` / `savePayoutSource` / `pinHgPayAccount` / `choosePayoutAccount`.
**Trampas:** la rotación (#251 / #256) y "USAR ESTA" no cambian de dónde salen los retiros si el modo es `fixed` / `richest`; las bajadas
siguen por la cuenta en uso; un flujo nuevo que pague no debe leer `_hgActiveKey` / `_fpActiveAccount()` directo si corre
dentro de `/pay` (usar `req._paySrc`). Test: `node scripts/test-payout-source.js` (recorta server.js entre `const _hgLastApiPick` y
`async function _payoutSourcesPayload`).

### 11.5 Endpoints (después de `authMiddleware`; credenciales = solo admin general)
`GET/POST /api/admin/banks` · `GET/POST /api/admin/bank-provider` · `GET/POST /api/admin/finpro/config` (modo) ·
`GET/POST /api/admin/finpro/accounts` · `DELETE /api/admin/finpro/accounts/:key` · `POST …/:key/activate` · `POST …/:key/incoming` ·
`POST …/accounts/incoming-mode` (ver/rotar/pausar/modo: admin, depositor, withdrawer) · `GET /api/admin/finpro/balance` ·
`GET /api/admin/finpro/diag` · `POST /api/admin/finpro/verify`. `GET /api/admin/hgcash/movements?provider=hgcash|finpro`; movimientos y
bandeja traen `hgAccount {key,label,active,bank}` también para Finpro; `GET /api/admin/payouts` trae `bankProvider` y `bankAccount`.

### 11.6 Trampas
- La URL base por defecto (`finpro.DEFAULT_BASE_URL` = `mw-dev.finpro.com.ar`) dice "dev" pero es la que funciona en PRODUCCIÓN (owner lo confirmó con cargas y retiros reales, #251). El panel ya no lo avisa.
- Finpro **no informa reversiones**: una transferencia confirmada se da por firme.
- Un pago existente se consulta con `_fpCtxFor(p.fpAccountKey)`, nunca con la cuenta en uso. Un flujo nuevo que pague guarda `fpAccountKey`.
- No reusar un `process_id` salvo que el lote anterior haya sido ACEPTADO por la misma cuenta; nunca reenviar un lote sin respuesta.
- **Rechazo seguro de un envío** = 4xx (salvo 408/429) o código de la tabla de errores con respuesta < 500. Todo lo demás es "no se sabe": queda
  `paying` y lo resuelve `_finproSyncPayout`. Un lote `hgStatus 'enviando'` (en cola / viajando: `_finproInFlight`, tope 15 min) NO se consulta.
- Después del envío, todo `updateOne` del pago va con `{ id, fpProcessId: processId, status: 'paying' }` (no pisar lo que otro resolvió).
- **Cambio de banco con un intento previo:** `PendingPayout.hgSendUnknown` (envío a hgcash sin respuesta) frena el pago por Finpro hasta que el
  agente confirme (`confirmOtherBank` en el body; el panel muestra el cartel con `needsConfirm`). hgcash consulta a Finpro antes de pagar un
  retiro con `fpProcessId` no rechazado. `handlePayoutStatusWebhook`: ERROR solo actúa sobre `paying`; DONE del banco que NO pagó → alerta.
- No se pueden cambiar credenciales/URL/bankId/CVU de una cuenta con pagos `paying` hechos por ella (ni borrarla).
- La verificación carga el monto que CONFIRMA Finpro, nunca el de la imagen; sin monto informado → revisión.
- `BankMovement.provider` puede faltar en documentos viejos (= hgcash): filtrar con `{ $in: ['hgcash', null] }`.
- El HTML del panel NO debe repetir ids (el bloque de hgcash estuvo duplicado entre COMANDOS y Bancos — Configuración: #251 lo sacó).
- Tests: `node scripts/test-finpro-accounts.js` (corre los bloques reales de server.js recortados por marcadores de texto: si se renombra
  `const FINPRO_DEFAULTS`, `async function _banksPayload` o `const _finproLastProcessByCvu`, actualizar el test) y `node scripts/test-finpro-webhook.js`.

### 11.7 Particularidades de ESTE repo (GANAMOS)
- La plata NO cambia de camino: `hgcashAutoCarga` sigue llamando a `girox.depositToUser(...)` (fachada de `platformService`) y el pago de retiros
  a `_deductChipsAtConfirm` (con el guard `debitConfirmed !== true`). En `PLATFORM_MODE=manual` una carga de Finpro en modo auto queda como
  `PlatformTask` pendiente con flow `hgcash` (igual que una de hgcash); en sombra deja `shadow_matched` + nota "COMPROBANTE OK (Finpro)".
- La nota "⚠️ transfirió a una cuenta que no está en uso" sale de `_bankOffAccountNote(movement, done)` y se agrega a las tres notas internas
  (sombra, pendiente GANAMOS, acreditada).
- No existe acá la detección de "CBU de otro proyecto" (`ownCbus`), así que `getHgcashConfig()` no arma esa lista; `_cbuSameAccount` existe solo
  como helper de Finpro.
- Barra única de 🏦 Banco: `GET/POST /api/admin/bank-in-use` (`slots` con las cuentas de los dos bancos; elegir una = cuenta EN USO de su banco +
  `bankShown` a ese banco). `POST /api/admin/payouts/:id/pay` acepta `body.provider` (pagar ese retiro por el otro banco) y
  `GET /api/admin/payouts` trae `otherBank / otherReady / otherAccount`.

### 11.8 Rotación automática de cuentas de banco (#251)
`Config['bankRotation']` + `_bankRotationTick` (server.js, cada 2 min). Rota la cuenta EN USO del banco mostrado al cliente por CAÍDA
(`_rotProbe`, N controles seguidos) o por TOPE diario/mensual de plata entrante (`_rotUsage`). Candidatas: `_rotSlots()` filtradas por
`_rotSlotBlocked`, tope y probe; otro banco solo con `crossBank`. Cambia con `_hgActivateAccount`/`_fpActivateAccount`; candado
`Config['bankRotationLock']`. Endpoints `GET/POST /api/admin/bank-rotation` (`?probe=1` prueba las cuentas). Test `scripts/test-bank-rotation.js`.
`bankRotation = { enabled, onFailure, failChecks, onLimit, crossBank, movePayouts, loop, limits:{'hgcash:a1':{day,month,next}…}, log }`. Destino
elegido (`limits[id].next`) se prueba primero aunque sea del otro banco. Vueltas: `Config['bankRotationLap'] = { dayKey, n }` → en la vuelta N el
tope del día vale N× (`_rotOverLimit`); el tope del mes no da vueltas. `_rotUsage` suma también los movimientos sin `accountKey` (por CVU / id de
cuenta, o todos si ese banco tiene una sola cuenta). Todo apagado por defecto; el contador de fallas es por instancia.

### Candado anti pago doble entre cuentas / bancos (#253, réplica #219 de AUTOREEMBOLSOSjygactivo)
La idempotencia de cada banco solo vale DENTRO de una cuenta (hgcash: `externalID`; Finpro: `process_id`). Todo camino que mande un retiro
llama, antes de reclamar el `PendingPayout`, a **`_payoutResendGuard(payout, banco, cuenta, cbuDestino, confirmado)`** (devuelve `null` o
`{ http, body }` para responder tal cual): (1) salida del banco ya registrada con el id del retiro → `alreadySent`, nunca se paga otra vez;
(2) desde el primer envío salió el mismo monto al mismo CBU/CVU sin ligar a otro retiro → `needsConfirm`; (3) reintento por otra cuenta u otro
banco → `wait` durante `PAYOUT_RESEND_COOLDOWN_MS` (2 min) y después `needsConfirm` si el envío anterior no quedó `rejected`.
Justo antes del POST al banco: **`_payoutNoteSend(id, banco, cuenta, quién)`**; con la respuesta: **`_payoutNoteResult(id, 'accepted' |
'rejected' | 'unknown', detalle)`** (`PendingPayout.lastSend*` + `sendLog`). En hgcash la cuenta que paga se fija al empezar el pedido
(`_hgAcctPay` / `_hgTokPay`) y el token viaja explícito (`createCashOut({ token })`, `resolveHgcashAccountId({ acct })`): nunca el global.
El panel muestra `wait` / `alreadySent` con un cartel fijo y `needsConfirm` con la confirmación de siempre (`confirmOtherBank`).
Test: `node scripts/test-payout-guard.js` (recorta el bloque entre `const PAYOUT_RESEND_COOLDOWN_MS` y `async function _payPayoutViaFinpro`).

### Retiro "VERIFICANDO" y cartel del chat (#255, réplica #221)
- **Estados que ve el operador** (cartel `loadPayoutBanner`, `GET /api/admin/payouts?status=chat`): `pending_review` → RETIRO PENDIENTE;
  `failed` con `verifyLeftSec>0` → 🛑 VERIFICANDO (sin botones); `paying` → ⏳ EN PROCESO (solo "Consultar estado"); `failed` → PAGO FALLADO
  (botones). `status=chat` solo trae `paying`/`failed` con `lastSendAt` de las últimas 24 h. El listado agrega `verifyLeftSec` y `sendLabel`.
- **Ventana de verificación (solo hgcash):** `PendingPayout.verifyUntil` + `hgSendUnknown`; `_payoutVerifyLeft/_payoutVerifyBlock` (junto al
  candado #253). La abre la rama de fallo de `/pay` cuando hgcash no responde claro; la cierran `handlePayoutStatusWebhook` (`_wasUnknown`:
  el banco lo tiene → `paying`/pagado; ERROR → liberado) y el webhook de movimientos (salida `outKind:'payout'` done → DONE).
  ⚠️ Trampa: toda ruta nueva que cambie el estado de un `PendingPayout` desde `failed` tiene que llamar a `_payoutVerifyBlock` antes.
- **Evento de socket `payout_update`** `{ userId, id, status }` a la sala de admins: refresca el cartel (listener en `initSocket`, `admin.js`).

### Pagos por fuera de la app y comprobante Finpro (#254, réplica #220)
- **Saliente externo:** un `BankMovement` `Outbound` con `outKind:'unknown'` es una transferencia que la app no originó (alguien la cargó
  en el panel del banco). `_alertUnknownOutbound(movementId)` se dispara al registrarlo (webhook hgcash y `_finproIngestLedger`): espera
  20/60/120 s por si se vincula a un pago nuestro (`hgTxId`/`hgTransactionId`, `fpCoelsaId`, `BankSweep`), reclama `raw._extAlertAt` (una
  alerta por movimiento) y avisa por Telegram; si hay un `PendingPayout` de 48 h con mismo monto (±1) y CBU, nota adminOnly en el chat
  (POSIBLE PAGO DOBLE si está `paying`/`paid`; PAGADO POR FUERA si `pending_review`/`failed`). `_payoutResendGuard` paso 1b usa lo mismo
  para pedir confirmación antes del primer envío. ⚠️ Trampa: todo saliente NUEVO que origine la app tiene que quedar vinculado
  (externalID / payoutId / sweepId) o va a disparar esta alerta.
- **Comprobante Finpro:** `maybeSendFinproReceipt(payout, coelsaId)` en la rama DONE de `handlePayoutStatusWebhook` (hgcash sigue con
  `maybeSendPayoutReceipt`, PDF + foto). Texto por `renderSystemCommand('/sys_payout_receipt_finpro')`, idempotente por `receiptSentAt`.

### Código COELSA del comprobante (#253)
La IA devuelve `codigo_coelsa` además de `numero_operacion` (`comprobanteAiService`, `normCoelsa`: 22 alfanuméricos con letras y números) →
`Comprobante.coelsaCode`. Lo usan `_comprobanteMatchesMovement` (regla 1b: == `BankMovement.coelsaCode`) y `_finproVerifyInputFor` (consulta
por código; si no confirma, se prueba por monto + fecha y solo se adopta si confirma una única transferencia). Una verificación por MONTO que
no alcanza para decidir NO pone el comprobante en `needs_review`: sigue matcheable para el aviso del banco que llega después.
En este repo el servicio de IA es el de prompt libre (sin salida estructurada): `codigo_coelsa` se pide en el prompt y en la lista de claves
del JSON; todo valor que no pase `normCoelsa` se descarta.

### Rotación en una sala que carga a mano (#256)
`_rotSlotBlocked(slot, hgCfg, fpCfg, manualOk)`: con `manualOk` (= `_rotManualOk`: el banco de la cuenta EN USO tiene las cargas automáticas
apagadas) la condición "no recibe cargas automáticas" no descarta al destino. `_bankInUsePayload` y el cambio manual siguen sin `manualOk`
(ahí es solo una advertencia). El uso por cuenta (`_rotUsage`) sale de `BankMovement` Inbound, que el webhook guarda aunque `enabled:false`.

### Rotación: cuenta fuera de la rotación (#253)
`bankRotation.limits[id].skip === true` → nunca es destino de `_bankRotate` y, si está en uso, `_bankRotationTick` no hace nada con ella.

### Cuenta en uso: cambio manual y registro (#252)
Cualquier rol del panel menos `comunidad` cambia la cuenta que ve el cliente con el botón fijo "🏦" (`bankQuickChip`, `admin.js`) →
`POST /api/admin/bank-in-use` (`_bankCanSwitch`). Todo cambio MANUAL (ese botón, la barra, o "USAR ESTA" en las cards de hgcash/Finpro)
queda en `Config['bankSwitchLog']` vía `_bankSwitchLog` (quién, rol, hora, de cuál a cuál); se lee con `GET /api/admin/bank-in-use/log`.
Un camino nuevo que cambie la cuenta en uso a mano tiene que llamar a `_bankSwitchLog`.

### Webhook saliente `visita` (#257)
Opcional por destino (`events.visita`). `_notifyVisit(req.user, {installed})` se llama desde `/api/auth/verify` y `/api/activity/ping`;
reclama `User.lastVisitWebhookAt` (una cada 30 min por jugador, atómico) y recién ahí hace `outboundWebhook.notify('visita', …)` con
`eventKey` `visita_<userId>_<ms>`. Body igual al resto + `visit: { installed }`. Solo rol `user` y con sesión; si ningún destino lo pidió
no toca la base. Un punto nuevo de "el jugador abrió la app" llama a `_notifyVisit`.

### Bono general de carga (#263, réplica #267/#268/#270/#270b de BUFFALOGIROX)
`Config['generalDepositBonus'] = { enabled, pct, capArs, excessPct, untilDate, rolloverX, maxBalanceArs }` →
`getGeneralDepositBonusConfig()` (`active` = prendido + % > 0 + antes del fin del día `untilDate` en hora argentina; sin fecha nunca
está activo; máx. ~3 meses al guardar). Card "🎉 Bono general de carga" en COMANDOS; `GET/POST /api/admin/general-deposit-bonus`
(GET staff, POST solo `role === 'admin'`; este repo no tiene equipos).
- **Dónde engancha:** al FINAL de `_pendingBonusFor(user, monto)`: `computeInstallBonus(monto, cfg)` (pct hasta `capArs`, `excessPct`
  sobre el resto). Si es MAYOR que `out.total` (acá el % de un lote vigente ya está sumado como parte `lote`, por eso no hace falta
  el `_peekAutoPromoAmount` del gemelo), deja `parts = [{kind:'general'}]`, `generalOnly:true`, `mult`. Empate ⇒ queda lo de antes.
  `_settlePendingBonuses` recibe `ctx.parts` (los DOS llamadores lo pasan) y con `'general'` vuelve sin consumir nada (instalar, ruleta,
  historia y lote siguen vivos). No hay `_recordAppliedBonusTx` en este repo: el bono queda en la carga (`Transaction.bonus` +
  `metadata.generalBonus`) y, en la manual, en la Transaction `bonus` (`metadata.generalBonus:true`).
- **Carga manual (`/api/admin/deposit`):** un bono del cajero MAYOR que el general manda (y no se llama al settle); con el general no se
  marca usada la `PromoBonus` (lote/promo) ni el premio del fueguito. El modal Depositar muestra el general en la sugerencia
  (`renderDepositPendingBonus` con `user.generalDepositBonus` del perfil del chat): en GANAMOS el agente carga a mano lo que ve ahí.
- **Carga automática (`hgcashAutoCarga`, hgcash y Finpro):** mismo `_pendingBonusFor` (nunca con multicuenta por banco). En modo manual
  el bono viaja en la `PlatformTask` (CARGA + BONO); en mijoker como segundo INCOME `<ref>-bonus`; en 1girox dentro del depósito.
- **Según la plataforma** (`PLATFORM_FEATURES`): `rolloverX` solo con rollover (1girox; validado contra `bonus.multipliers` al guardar y
  en cada carga, viaja con `ignoreGlobalRollover:true`); `maxBalanceArs` solo si hay saldo (1girox / mijoker; en manual el POST lo
  rechaza): una lectura `girox.getUserBalance(fresh)` con tope `GENERAL_BONUS_BALANCE_TIMEOUT_MS` (3 s) — saldo ≥ tope ⇒ sin general
  (`generalSkippedNote`), sin respuesta ⇒ el bono va igual (`generalUncheckedNote`). Límites `bonus.fixed_min/fixed_max` de
  `getPlatformConfig()` (solo 1girox los informa; manual/mijoker = 0): debajo del mínimo ⇒ sin general, arriba ⇒ recorte
  (`generalRangeNote`). Las notas las emite cada llamador con la carga ya registrada.
- **Carga repetida (`duplicate`) en el banco:** `_depositDupBonus(result)` lee el bono de aquel intento (1girox: `data.wagering.bonus`;
  manual: `bonus.amount` de la PlatformTask original; mijoker: la PlatformOp `<ref>-bonus`). Mismo bono ⇒ camino normal (liquida);
  distinto o desconocido ⇒ `_hgDupUnsure`: registra el informado (o $0), no liquida nada y avisa — solo si hay bono en juego
  (`_hgBonus > 0 || _known > 0`, #263b). `charged = true` se marca apenas la plataforma confirma (antes de los updates de Mongo); si
  después falla algo local, el catch deja el movimiento `auto_charged` + `chargeError` "ACREDITADA … falló el registro local" (nunca
  `needs_review` ni `claiming`, que se pueden reasignar) y nota "NO la cargues de nuevo" (#263b, réplica #270c).
- **Panel (#263b):** el modal Depositar muestra el general SOLO como línea informativa ("≈ $Y, lo aplica el sistema solo"); NUNCA lo
  escribe en el campo Bonificación: lo que va ahí el server lo toma como bono del cajero y se saltearía el saldo máximo, los límites de
  1girox y un general apagado. En GANAMOS el bono aplicado queda en la `PlatformTask` y en la nota "🤖 BONO AUTOMÁTICO" del chat.
- **POST (#263b, réplica #270c):** apagar (`enabled !== true`) nunca falla: guarda `enabled:false` con la config vigente, sin validar ni
  consultar la plataforma. Al prender, el rollover se valida con `getPlatformConfig({ force: true })`. Con un bono del cajero MAYOR que
  el general, el ROI de la carga manual no marca usado el lote (`sourceRuleCode: { $ne: 'lote' }`).
- ⚠️ Decisiones del owner (en el gemelo, 2026-12-04): un general con rollover sobre un bono activo PISA el anterior (1girox) y el general
  se aplica a toda carga manual, también las "sin transferencia". Test: `node scripts/test-general-bonus.js`.

## Sorteos (#264, réplica #271…#271d de BUFFALOGIROX) — APAGADO de fábrica

- **Piezas:** reglas puras en `src/services/sorteos.js` (períodos, puntos, tickets, huella/semilla, Bases, `prizeRef`); modelos
  `SorteoEntry` (inscripción), `SorteoScore` (puntaje por período), `SorteoTicket` + `SorteoCounter` (numeración), `SorteoImage` (fotos de
  premios); en server.js el bloque `// ===== #271 SORTEOS` … `// ===== fin #271 SORTEOS =====` (antes del SPA fallback); PWA
  `public/js/sorteos.js` + `css/sorteos.css`; panel 🏆 Sorteos (bloque al final de admin.js).
- **Interruptores:** flag `sorteos` (`_sorteoGate` ⇒ `FEATURE_OFF`) y `Config['sorteos'].enabled`. Los dos apagados de fábrica.
- **Config / actas:** `Config['sorteos']` (normalizada con `sorteosRules.normalize(saved, _sorteoEnv())`), `Config['sorteodraws']`
  (actas: se escriben campo por campo con updates condicionales, nunca el documento entero), candados `srtlock_*`, `sorteodiag`.
- **Motor:** `_sorteoTick` cada hora (y `POST /api/admin/sorteos/recalc`): por cada anotado junta las cargas reales (`SORTEO_REAL_DEP`:
  excluye tareas rechazadas en manual) y, sólo si hay stats, lo apostado; guarda `SorteoScore` y emite los `SorteoTicket` que falten
  (idempotente por índice único). Publica huellas y revela semillas en sus ventanas.
- **Modo de plataforma (`_sorteoEnv()` = `{ noWager: PLATFORM_NO_STATS, noRollover: PLATFORM_NO_ROLLOVER, manualPay: PLATFORM_MANUAL, brand }`):**
  - `noWager` (manual, mijoker): puntos y tickets SÓLO por cargas; `_sorteoStats` no llama a la plataforma; textos sin "apostado".
    #264c: sin stats UNA sola regla — sólo existen las cargas de `dayDepositMin` o más (de fábrica $10.000) para días, puntos,
    tickets, hitos, `depositTotal`, `firstDepositAt`, elegibilidad, SORTEO EXTRA y el requisito "una carga" (`_sorteoDepMatch(cfg, s)`
    filtra por monto; con stats cuentan todas); quien queda sin cargas que cuenten pasa a 0 puntos.
  - `noRollover` (manual, mijoker): `payout.rolloverX` = 0 siempre; el panel esconde el campo; textos sin "rollover".
  - `manualPay` (manual): pagar = `girox.creditGift` ⇒ PlatformTask (`flow: 'sorteo'`, `meta.sorteoDk/sorteoUserId`); el listener de
    tareas llama a `_sorteoOnTaskSettled` y deja `task.<userId>` en el acta.
  - El `env` viaja a la PWA (`GET /api/sorteos` → `env`, `rules.noWager`) y al panel (`GET /api/admin/sorteos` → `env`, `platformMode`).
- **Orden del ranking (#264b) — UN solo lugar:** `sorteosRules.rankOrder(env)` → `_sorteoOrder` / `_sorteoSort` (todos los `.sort()`),
  `rankBefore` ("tu puesto" en `_sorteoRankOf`), `rankTop` (lo congelado) y `rankCmp` (tests). Con stats: puntos ↓ · apostado ↓ ·
  1ª carga ↑ · userId ↑. Sin stats: puntos ↓ · total cargado ↓ · 1ª carga válida ↑ · userId ↑. Un desempate nuevo se agrega AHÍ (y el
  texto en `tieText`), nunca en una consulta suelta: si el puesto y el orden usan criterios distintos, con empates todos ven "#1".
- **`depositsNeedBank` (#264b, apagado de fábrica):** `_sorteoDepMatch(cfg, s)` suma `metadata.movementId` al filtro de cargas (motor,
  requisito "una carga" del GET y de la inscripción). Protege de cargas inventadas por un agente.
- **Tarea rechazada (manual, #264b / #264c):** el estado de la tarea se LEE siempre en el momento de escribir:
  `_sorteoPrizeTxState(ref)` deja la Transaction `srt-<ref>` en `cancelled` (rechazada) o `completed` (pendiente / hecha) y
  `_sorteoTaskMarkSync(dk, uid, ref)` la marca `task.<userId>` del acta (pendiente ⇒ sin marca). Los usan el listener, `pay-reopen` y
  `_sorteoTasksFill` (GET del panel). OJO: `cancelled` sólo saca el premio de los reportes que filtran por estado (Datos IA, total de
  regalos de por vida); el resto lo muestra con `metadata.platformTaskStatus`.
  - `POST …/:key/pay-reopen` (admin general): lee al cliente (bloqueado ⇒ no), `girox.reopenTask(ref, { by, username, userId })`
    devuelve la MISMA tarea a `pending` (atómico) con la identidad de hoy. Nunca crear otra tarea ni otra reference para el mismo premio.
  - `POST …/:key/pay-manual-done` (admin general, nota obligatoria) = **"Resuelto a mano"**: el premio se pagó por fuera (o quedó en
    `amount_mismatch`). Deja `paid.<userId>.manualResolved` y la Transaction en `cancelled` + `metadata.manualResolved`; no acredita ni
    crea tareas. Después `/pay` y `/pay-reopen` dan 409 `MANUAL_RESOLVED`. Se niega con tarea pendiente / hecha, premio ya acreditado
    por API o intento sin respuesta clara.
- **Índices de `SorteoScore` (#264c):** los dos del ranking terminan en `userId` como `rankOrder`. No hay `syncIndexes`: un índice
  viejo (sin `userId`) que existiera queda sin uso y se puede borrar a mano; no se borra nada al arrancar.
- **⚠️ Regla de operación:** no cambiar `PLATFORM_MODE` con un período en curso o con premios sin pagar: cambian el orden del ranking,
  qué carga cuenta, los textos publicados y el camino del pago (una reference usada en un modo no figura en el libro del otro).
- **Pago de premios en plata** (`POST /api/admin/sorteos/:key/pay`, sólo `role === 'admin'`): reference fija `vip-srt-…`; pasos
  `credited` → Transaction `srt-<ref>` (type `bonus`, `metadata.source: 'sorteo_prize'`) → `paid` (update condicional) → aviso
  `/sys_sorteo_paid`. Resultados que FRENAN sin "reintentá": `unknown_outcome` (409 `UNKNOWN_OUTCOME`, `payErr.unknown`),
  `amount_mismatch` (409), tarea rechazada (409 `TASK_REJECTED`). Falla común ⇒ 502 "reintentá: usa la misma referencia".
- **Rutas:** cliente `GET /api/sorteos`, `POST /api/sorteos/:key/join`, `GET /api/sorteos/:key/frozen`, `GET /api/sorteos/img/:id`;
  admin `GET|PUT /api/admin/sorteos`, `…/recalc`, `…/stats`, `…/explain`, `…/prize-image`, `…/:key/tickets`, `…/:key/draw/:step`,
  `…/:key/draw-extra`, `…/:key/pay`, `…/:key/pay-reopen` (manual), `…/:key/reactivate`.
- **Comandos:** `/sys_sorteo_explain`, `/sys_sorteo_paid`, `/sys_sorteo_winner`, `/sys_sorteo_nudge` (defaults distintos por modo: en manual el pago dice
  que lo carga un agente). **Lotes:** `NotifBatch.link` (`/?open=sorteos`) abre el sorteo desde la push.
- **Trampas:** no escribir `Config['sorteodraws']` entero; no pagar un premio por otro camino que la ruta (la reference es la garantía);
  un texto nuevo de sorteos tiene que salir de `sorteosRules` con el `env` (en manual/mijoker no se nombra lo apostado ni el rollover);
  en manual `paid` significa "tarea creada", no "plata cargada" (ver `task.<userId>`).
- **Tests:** `scripts/test-sorteos-{rules,server,modes,front}.js`.

---

## CBU por DNI (#265, réplica #242 / #242b / #242c / #242d de AUTOREEMBOLSOSjygactivo) — APAGADO de fábrica

A los clientes cuyo DNI cae en un rango se les muestra un **CBU especial** (cuenta sin carga automática); al resto, el de siempre.

- **Llaves:** `featureFlags.dniCbu` + `Config['dniCbu']` (`enabled, desde, hasta, cbu, alias, titular, banco, ownDocs`). `dniCbu.normalizeConfig`
  solo da `active:true` con todo completo y válido. `_dniCbuActive()` devuelve la config activa o `null`.
- **Dónde se prende (#266, réplica #245 de AUTOREEMBOLSOS, owner):** la llave `dniCbu` y la tarjeta 🪪 viven en 🏛️ Bancos — Configuración
  (bloque "🔌 Funciones de banco", `loadBankFeatures` / `saveBankFeatures` en admin.js, solo admin general), NO en COMANDOS.
  `featureFlags.BANK_KEYS` (hoy `['dniCbu', 'sharedLedger']`) dice cuáles son de banco: `GET /api/admin/features` las devuelve en `bankKeys` y COMANDOS las
  saca de su lista. El guardado manda solo las llaves cambiadas y redibuja con la respuesta del POST.
- **Archivos:** `src/services/dniCbu.js` (reglas puras), bloque `// ===== #242 CBU POR DNI` de `server.js`, bloque `#242` de `admin.js` (las marcas conservan el número del origen; acá "#242" a secas también es el alta por landing: no confundir).
- **Decisión:** `_cbuForUser(userId)` → `{ cbu, special, why }`. Sin función activa devuelve `getConfig('cbu')` sin leer al usuario. Con
  función: `dniCbu.decide(user, cfg)` — `cbuMode:'special'` ⇒ especial; `'normal'` ⇒ el de todos; si no, DNI con fuente conocida dentro de
  `[desde, hasta]` (comparación numérica) ⇒ especial. Solo `role:'user'`. Cualquier error ⇒ el de todos.
- **Salidas que pasan por la función:** `GET /api/config/cbu`, `POST /api/cbu/request`, `POST /api/messages/welcome`, `POST /api/admin/send-cbu`.
  Los lectores de `Config['cbu']` que quedan son del panel / bancos (no le hablan al cliente).
- **Modelo `User` (todos `select:false`, sin default):** `dni, dniSource ('manual'|'bank'|'comprobante'), dniAt, dniRef (mov:<id> / comp:<id> /
  admin:<user>)`, `dniPrev*` (el anterior al reemplazo), `dniOther*` + `dniOtherCount` (documento distinto que NO pisó; el contador es
  de ESE documento), `dniSharedSeen`, `cbuMode, cbuModeBy, cbuModeAt`. Quien los necesite los pide con `+campo`. Índices parciales
  `dni_exists_1` / `cbuMode_exists_1` (`$exists:true`).
- **Lo NUESTRO (`_dniCbuOwn`)**: documentos (`ownDocs` + CUIT de cuentas Finpro + `_dniCbuOwnAuto`: `toCUIT` de entrantes y `fromCUIT` de
  salientes de los últimos 120 días, memoria 15 min, `maxTimeMS`), nombres de titulares (config, hgcash, Finpro, los que informa el
  banco) y CBU/alias (el de todos, cuentas con API, la especial).
- **Aprender el DNI** (todo termina en `_dniCbuApply`: plan de `dniCbu.planApply` + escritura condicional + chequeo cruzado):
  - **Banco** — `_dniCbuLearnFromMovement(movementId, userId)`, un solo enganche: `hgcashAutoCarga` cuando NO es `assign`. Reglas en
    `dniCbu.docFromMovement`: entrante, `auto_charged` + `chargeSource:'auto'`, vinculado a ese usuario. hgcash: `fromCUIT`. Finpro:
    clave de `FP_ORIGIN_KEYS` en `raw` (anidada; se saltean objetos cuyo nombre indica destino / cuenta; dos valores distintos ⇒ nada), o
    `fromCUIT` con `fromCUITSource === 'coelsa:<ese documento>'`, o consulta a Coelsa (`needLookup`).
  - **Comprobante** — `_dniCbuLearnFromComprobante`, reglas en `dniCbu.docFromComprobante(r, own)`: destino nuestro leído
    (`accountIn`: sufijo de ≥ 6 dígitos o alias), origen no nuestro, nombre del ordenante presente y `nameLike` falso contra los
    nuestros y contra el destinatario, documento válido, distinto del destinatario y no nuestro.
  - Descartes comunes: empresa, verificador malo, igual a `toCUIT` / documento del destinatario, documento nuestro.
- **Comprobantes — orden en `analyzeComprobanteFromMessage`:** `_dniCbuComprobanteDest` (solo configuración) → `Comprobante.create`
  (con `special_cbu` si va a la especial) → `_dniCbuAfterComprobante(...)` SIN await (notas + DNI) → matcheo del banco (salvo especial).
- **IA de comprobantes (distinto del origen):** acá el pedido es un solo texto con respuesta en JSON libre. `analyzeComprobante(content,
  { payerDoc:true })` manda `USER_TEXT_DOCS` (`_buildDocsText`: el `PROMPT` con las dos viñetas ANTES de "Respondé ÚNICAMENTE…" y una sola
  lista final de claves; ancla faltante ⇒ `null` ⇒ pedido de siempre + un aviso) y devuelve `payerDocs` aparte. Si el parseo de siempre
  falla, `_firstJsonObject` rescata el primer objeto con `es_comprobante` (solo con documentos pedidos; si ninguno la trae no hay
  lectura: nunca "el primero que haya"). Lo que se guarda en `rawText`
  sale de `_safeRawText`: lista blanca de las 11 claves de siempre, solo escalares; lista / anidado / documento repetido ⇒ `null`;
  nunca el texto crudo. Sin `payerDoc` todo es byte a byte lo de siempre (`parseJsonLoose` no se toca).
- **Sin la lista automática no se aprende (#242c / #242d):** `_dniCbuOwnAuto` lee del banco qué documentos y nombres son NUESTROS
  (memoria de 15 min, UNA lectura en curso compartida vía `_dniCbuOwnAutoRead`, que nunca tira; fallo ⇒ reintento al minuto y
  `failSince` = primer fallo de la racha). Mientras no hubo ninguna lectura buena (`own.autoOk === false`) NINGUNA fuente automática
  aprende: comprobante y movimiento del banco contestan `skip:'own_unknown'`, y la recorrida da 503 `OWN_UNKNOWN` antes de buscar la
  tanda (no avanza el cursor). La tarjeta avisa las dos situaciones (sin lista / relectura fallando hace más de 1 h, con la lista
  vieja en uso). Lo del banco se recupera con la recorrida; lo de un comprobante de ese rato no se recupera solo. Límite: `autoOk`,
  `failSince` y los avisos son por INSTANCIA (la tarjeta puede no ver el problema de otra) y `autoOk` arranca en `false` tras un deploy.
- **Modo manual (GANAMOS):** la carga automática deja la transferencia `auto_charged` + `chargeSource:'auto'` y una `PlatformTask`
  pendiente; el DNI se aprende en ese momento (la transferencia ya está verificada con el banco y vinculada al comprobante del cliente).
- **No existe acá:** la IA de auditoría de chats (`_systemFactsForAi`) ni el estado `other_cbu`; no hay nada enganchado ahí.
- **Finpro — marca:** `_finproIngestIncoming` guarda `fromCUITSource` si el aviso trae `fromCuitSource:'coelsa'` (solo lo pone el webhook
  tras `lookupPayerCached`, con la llave prendida). Un aviso posterior que cambia `fromCUIT` pone su marca o la quita en la misma escritura.
- **Rutas (`/api/admin/dni-cbu/*`, 404 `FEATURE_OFF` con la llave apagada):** `GET|POST config` (admin), `GET user/:userId` (admin, depositor,
  withdrawer), `POST user/:userId/mode` (admin, depositor), `POST user/:userId/dni` (admin), `POST backfill` (admin).
- **Notas internas del chat:** las reciben todos los roles del panel (incluida `comunidad`) ⇒ no llevan el DNI, ni enmascarado.
- **Varias cuentas especiales con tope y rotación (#267, réplica #244):** `Config['dniCbu'].accounts[]` (hasta 3, clave fija por fila `s1`–`s3`,
  `limitDay` / `limitMonth` en pesos o null, `paused`) + `onAllFull` (`normal` = todas llenas ⇒ el CBU de todos; `restart` = otra
  vuelta: tope DIARIO × vuelta, el MENSUAL es duro). Forma vieja de una cuenta ⇒ `s1`. `dniCbu.pickAccount(cfg, usage)` elige SIN
  estado la primera sin pausar que no llegó al tope; `_cbuForUser` la muestra y la anota en `User.cbuShownKey` / `cbuShownCbu` /
  `cbuShownAt`. Lo cargado: `_dniCbuDepositAcct` (en `/api/admin/deposit`, antes del `Transaction.create`) marca `metadata.dniCbuAcct` +
  `dniCbuCbu` según el comprobante especial reciente (`Comprobante.dniCbuAcct` / `dniCbuCbu`) o la cuenta mostrada, SIEMPRE por CBU
  (las filas se pueden reordenar); no marca las elegidas de la bandeja ni origen `hgcash`. Después del create, `_dniCbuUsageTouch()`.
  `_dniCbuUsage` agrega hoy / mes argentino (`dniCbu.artBounds`) las marcadas sin `metadata.movementId` y sin tarea de GANAMOS
  rechazada (`metadata.platformTaskStatus:'rejected'`, adaptación de este repo) — índice parcial `dniCbuAcct_ts`; `usageForCfg` las
  asigna a cada cuenta por su CBU. Memoria 20 s (con generación), 5 s sin reintentar tras un fallo; sin lectura ⇒ la primera cuenta.
  Despliegue por tandas: no tocar la tarjeta mientras convivan instancias viejas.

**Trampas:**
- Todo lugar NUEVO que muestre o valide el CBU frente al cliente pasa por `_cbuForUser`; no leer `Config['cbu']` directo.
- No guardar nunca un CUIT/CUIL en `User.dni`, ni sacar el DNI de texto libre: siempre `dniFromIdDoc` sobre un campo de ORIGEN.
- No ampliar `LINK_SOURCES` / `LINK_STATES` (vínculos a mano) ni aflojar "destino nuestro leído" del comprobante sin que el owner lo
  pida: son las defensas contra anotar el documento de un tercero o el NUESTRO (incidente de la auditoría: comprobante de un pago nuestro).
- Un documento de Finpro sin marca o sin clave inequívoca no se usa; no volver a deducir "vino de Coelsa" por descarte.
- No poner `await` a `_dniCbuAfterComprobante` / `_dniCbuLearnFromMovement` en los flujos de carga.
- No sumar el CBU especial a `Config['cbu']`, `ownCbus`, la rotación ni las cuentas de un banco: dejaría de ser "sin carga automática".
- `special_cbu` es un valor nuevo de `Comprobante.bankMatchStatus`: quien liste comprobantes "sin matchear" tiene que saber que existe.
- El DNI no va en claro a logs, notas, webhooks, exports ni respuestas a la app. Nunca escribir `dni: null` (usar `$unset`).
- Toda fuente NUEVA de DNI automático mira `own.autoOk` antes de aprender (y `_dniCbuOwnAutoRead` no puede tirar: todo dentro de su `try`).
- Límite: el DNI "por el banco" es el de quien pagó (ver WORKLOG #265, límites conocidos).
- #267 (réplica #244): un flujo NUEVO de carga manual que pueda recibir plata de una cuenta especial tiene que marcar la Transaction con
  `_dniCbuDepositAcct` (si no, esa plata no cuenta para el tope y la rotación se queda corta). La marca solo sirve SIN
  `metadata.movementId`. La clave de cuenta es la fila del panel: no reordenar las filas en el código.
- Test: `node scripts/test-dni-cbu.js` (con control de mutación).

## Registro compartido entre apps (#272, réplica #251 de AUTOREEMBOLSOSjygactivo) — APAGADO de fábrica

**👥 Lista de repetidos (solo lectura):** `sharedLedger.event()` copia a `repeats` (TTL 180 días) los avisos de `REPEAT_KINDS`; `repeats()` los junta con
`events` y `groupRepeats` une cuentas por comprobante. Ruta `GET /api/admin/shared-ledger/repeats`. No bloquea ni marca a nadie.

`src/services/sharedLedger.js` (acceso a la base común, idéntico en todas las apps; ninguna función tira, contesta `{unavailable}`) + bloque
`// ===== #251 REGISTRO COMPARTIDO` … `fin` de `server.js`. Segunda conexión de mongoose, perezosa, `BANK_SHARED_URI`.

- **Colecciones de la base común:** `transfers` (`_id` = clave; `app`, `state` `claimed` → `charged`, `token`; TTL 180 d), `receipts`, `unlinked`
  (cargas a mano sin transferencia, 3 d), `people`, `apps` (latido), `events`. Titulares, CUIT y CBU van como sha256; los usuarios, en claro.
- **Claves:** `c:<COELSA>` y `m:<banco>:<movementId>` (hgcash: id del aviso; Finpro: `fp:…`). Se reclaman todas o ninguna.
- **Reclamo (`_sharedClaim`)** pegado a `girox.depositToUser` en `hgcashAutoCarga` (automática / Finpro / asignada) y en la carga manual. Frenada: si la
  otra app ya la CARGÓ ⇒ `duplicate` + `sharedTakenBy`; si solo la tiene tomada o la base no contesta ⇒ `needs_review` (la asignación se puede forzar solo
  en este último caso). Los retiros, devoluciones, regalos y `/api/movements/deposit` no son transferencias del banco: no reclaman.
- **Soltar (`_sharedRelease`)** solo con `_sharedNotSent(result)` (4xx salvo 408/409/425/429, monto inválido, sin configurar, `op_write_failed`) o si no se
  llegó a llamar a la plataforma. Lo demás queda tomado aunque acá se reintente: la misma app vuelve a conseguir su propio reclamo.
- **Carga manual sin transferencia elegida:** `_hgManualCandidate` (solo lee; la misma búsqueda del consumo) dice cuál reclamar; se consume esa misma
  (`opts.target`). Tomada por otra app ⇒ 409 `SHARED_TAKEN`, se confirma con `sharedForce` y queda excluida del consumo (`excludeIds`); la siguiente igual se
  reclama también antes de usarla. Sin candidata y en
  `block` se miran los comprobantes (COELSA, o titular + monto en 24 h). Una elegida por el cajero no se puede forzar. Base caída ⇒ carga con nota.
  Con el registro prendido la candidata puede ser una `shadow_matched` de las últimas 24 h. Sin transferencia y con un solo comprobante (el mismo repetido cuenta como uno) con COELSA y ese monto, se anota
  `c:<COELSA>` (`_sharedNoteUnlinked`). Una candidata no elegida se suelta con `_sharedReleaseManual` (solo si nadie la tocó en el medio).
- **Duda propia (`_sharedOwnDoubt`: `chargeAttempts` > 0 o "SIN CONFIRMAR" en `chargeError`):** el ciclo no la cierra pero avisa una vez; los caminos de carga la cierran como `duplicate`
  conservando la duda en el texto y con nota de posible carga doble.
- **Modo (`_sharedMode`)**: lee `features` y `sharedledger` directo de la base, sin memoria; si falla vale el último conocido.
- **`_sharedSyncTick` (1 min):** anota lo cargado en los últimos 3 días (lo más nuevo primero; `BankMovement.sharedSync`: `ok` | `conflict` = POSIBLE CARGA DOBLE, chat + Telegram | `task` | `rejected`);
  marca lo abierto que cargó otra app (en `block` pasa a `duplicate`, salvo con una duda propia o un reclamo pisado) y lee el historial de
  titulares (`Config['sharedledgerpeople']`, se relee al volver a prender la llave).
- **Modo manual GANAMOS:** la carga a mano del agente ya está hecha ⇒ nunca se frena (`doneAlready`), solo avisa. Una automática / asignada es una `PlatformTask`
  (`_sharedTaskStatus`, por reference `vip-hg-…`): pendiente ⇒ `claimed` renovado cada 10 min (`sharedSync:'task'`); hecha ⇒ `charged`; rechazada ⇒ `'rejected'`, sin marcar ni
  soltar (el agente pudo rechazarla por haberla cargado a mano): 🔓 desde la otra app a los 30 min. Acá el movimiento sigue `auto_charged` / `manual_charged`.
- **Panel:** tarjeta 🔗 en 🏛️ Bancos (solo admin general; `/api/admin/shared-ledger*`), estado en la bandeja y "🔓 Soltar" (más de 30 min, solo reclamos de OTRAS apps, nunca algo ya cargado).
- Test: `node scripts/test-shared-ledger.js`.
