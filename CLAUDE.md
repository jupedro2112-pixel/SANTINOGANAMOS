# CLAUDE.md — Contexto del proyecto SANTINOGANAMOS (clon de VIPCARGASANTINO para GANAMOS)

> 🟢 **ESTE REPO ES GANAMOS — PLATAFORMA SIN API (MODO MANUAL, #190, 2026-09-29).**
> Clon de VIPCARGASANTINO para la sala GANAMOS, que hoy opera por WhatsApp y **no
> expone API**: el cliente pide cargar/retirar por el chat de la web y **un agente lo
> ejecuta a mano en el panel de GANAMOS**. `PLATFORM_MODE=manual` (default) hace que
> `src/services/platformService.js` entregue **`ganamosPlatformService`** (mismo
> contrato que `giroxService`) y que cada carga/retiro/bono sea una **`PlatformTask`**:
> las del agente nacen `done`; las que genera el server solo (hgcash, ruleta,
> fueguito, VIP, lotes…) quedan `pending` en la sección **"⏳ Pendientes GANAMOS"**
> del panel hasta que un agente las marca hechas (el cliente recibe
> `/sys_ganamos_acreditado`). **#242: alta por LANDING sin API** (flag `landingSignup`,
> apagado por default): la landing crea la cuenta local + tarea `signup` (👤 CREAR USUARIO,
> botón de 2 toques, "✏️ Cambiar usuario" si el nombre ya existe en GANAMOS; el PIN se ve
> al agente sólo mientras está pendiente). Sin saldo, sin SSO (CASINO abre en pestaña la URL de
> `/sys_casino_url` en COMANDOS, #247, o si está vacío `GANAMOS_PLAY_URL`), **SIN reembolsos por netwin, SIN niveles VIP/rakeback y SIN rollover de bonos**
> (#196: todo eso se eliminó de la PWA y se cierra/oculta en backend y panel en modo
> manual — no volver a mencionarlos en ningún texto al cliente; la ÚNICA excepción es el
> **reembolso semanal por planilla**, #215, ver gotchas), registro público
> apagado (alta por agente con el MISMo username que en GANAMOS). **Leer `docs/ARCHITECTURE.md` §0 antes de tocar
> cualquier flujo de plata.** Todo lo que sigue sobre "1girox" es el diseño heredado
> (sigue vigente como modelo de flujos; el cliente real de 1girox queda para
> `PLATFORM_MODE=girox`). Test del adaptador: `node scripts/test-ganamos-adapter.js`.
> 
> 🚫 **NO existe modo con API de GANAMOS.** Hubo un `PLATFORM_MODE=ganamos_api` (#191–#193,
> cliente contra `agents.ganamos.co`) y se ELIMINÓ el 2026-09-29 (#194): GANAMOS bloquea
> esa API con Cloudflare + un desafío JS de Servicepipe y no se va a saltear. Si
> alguien pide "automatizar contra GANAMOS", la respuesta es: no hay acceso oficial.
>
> 🟡 **TERCER MODO `PLATFORM_MODE=mijoker` (#231, 2026-10-21): copia de GANAMOS CON API.**
> Para la sala mijoker.com, que expone una **Operator API v0.1** (Bearer token; alta, saldo,
> carga/retiro `INCOME|OUTCOME`, historial, clave, estado — doc transcripta de capturas en
> `docs/API-MIJOKER-OPERATOR-v0.1.md`, la web está detrás de Cloudflare). Cliente
> `src/services/mijokerService.js`, mismo contrato que los otros dos. **La API NO tiene
> idempotencia**: cada operación de plata se registra ANTES en `src/models/PlatformOp.js`
> (reference única, `pending|done|failed|unknown`) y un timeout/5xx se RECONCILIA contra
> `balance-history` antes de cualquier reintento; si no se puede confirmar, el flujo recibe
> `code:'unknown_outcome'` y queda en el panel → "🔁 Operaciones plataforma" (Conciliar). **Una reference = un
> monto** (#263b): un reintento con OTRO monto se rechaza (`amount_mismatch`) sin llamar a la API.
> `validateCredentials` es SIEMPRE `valid:false` (la API no valida la clave del jugador: no
> abrir esa puerta) y el registro público pasa `selfSignup:true` (username existente rebota).
> Capacidades por modo en `girox.FEATURES` (`platformService.js`): mijoker = saldo visible,
> sin rollover/netwin/SSO/bonos; `MIJOKER_*` en SSM salvo `MIJOKER_PUBLIC_REGISTER` (EB).
> #232: ya manda `idempotency-key: <reference>` (el proveedor lo va a soportar); token vence al
> año (`MIJOKER_TOKEN_EXPIRES_AT` avisa); SSO/stats/bonos los puede desarrollar el proveedor.
> Test en frío: `node scripts/test-mijoker-adapter.js`. **Todavía NO probado contra la API
> real** (ver pendientes de #231 en WORKLOG). Detalle: `docs/ARCHITECTURE.md` §0.3.

> ⚠️ **LEER PRIMERO (continuidad entre sesiones).** El owner trabaja en **Tails sin
> almacenamiento persistente**: al reiniciar la PC se borra TODO lo local y vuelve a
> clonar este repo desde GitHub. Por eso el contexto vive ACÁ (en el repo), no en la
> memoria local del asistente.
>
> **REGLA PERMANENTE (los 3 docs vivos):** tras cada cambio significativo (feature,
> fix importante, decisión de diseño) mantené actualizados:
>   1. `WORKLOG.md` — QUÉ se hizo y por qué (diario de sesiones, entrada numerada).
>   2. `docs/ARCHITECTURE.md` — CÓMO funciona (si el cambio altera un flujo, modelo,
>      endpoint o agrega una trampa nueva, reflejalo ahí; corregí lo que quede stale).
>   3. `CLAUDE.md` (este archivo) — solo si cambió algo del CONTEXTO de arranque
>      (estructura, gotchas de primer nivel, reglas de trabajo).
> Commiteá y pusheá a GitHub para que la próxima sesión pueda seguir donde se dejó.
> Esta regla aplica siempre, sin que el owner tenga que pedirlo cada vez. El objetivo:
> que una sesión nueva en Tails sepa TODO leyendo estos docs, sin re-analizar el repo.
>
> Al iniciar una sesión nueva: leé `WORKLOG.md` (estado actual) y `docs/ARCHITECTURE.md`
> (mapa completo de modelos, flujos, front y trampas — actualizado 2026-07-09 tras una
> lectura de punta a punta del repo). Antes de modificar un flujo central, leé además
> el código puntual del área. El código es la verdad; los docs son el mapa.

---

## Qué es

Backend de una **sala de juegos** (mercado argentino) que opera como wrapper sobre la
plataforma externa **1girox** (Partner API REST/JSON; panel en `admin.1girox.com`).
Capta usuarios, los crea en la plataforma por API, gestiona cargas/retiros vía CBU,
reembolsos, ruleta, fueguito, referidos y campañas/publicistas. UX en PWA con
notificaciones push (FCM).

> **Migración 2026-07-31:** antes el wrapper era sobre **JUGAYGANA**
> (`admin.agentesadmin.bet`). Los 4 clientes viejos (`jugaygana.js`,
> `jugaygana-movements.js`, `src/services/jugayganaService.js`,
> `jugayganaPublisherSessions.js`) + `referralRevenueService.js` y
> `jugayganaUserLinkService.js` **siguen en el repo pero YA NADIE los importa**: se
> conservan sólo para poder revertir. No agregarles features ni tomarlos de referencia.

**Stack:** Node 20 · Express · MongoDB (Atlas) · Mongoose · Socket.IO (+ Redis adapter
para multi-instancia en AWS EB) · Firebase Admin (FCM) · AWS SNS (SMS OTP).
Deploy: AWS Elastic Beanstalk. Dominio público: vipcargas.com. Git user: jupedro2112-pixel.

## Estructura

- `server.js` (~15.7k líneas) — entry point. ~180 rutas, authMiddleware inline (~L2477),
  Socket.IO (~L7325), motores cron por setInterval (~L14100+), bootstrap async con SSM
  (final del archivo). Comentario dice "en migración" pero en la práctica sigue
  creciendo acá. (Los números de línea derivan con cada cambio — usar grep.)
- `config/database.js` — el `connectDB` que server.js realmente usa (TTL de mensajes,
  proxy a /src/models). **OJO: hay DOS connectDB** (este y `src/models/index.js`); el
  segundo NO se usa desde server.js. No tocar schemas en config/database.js (sólo
  define ExternalUser y UserActivity; el resto es proxy a /src/models).
- `src/services/platformService.js` — **SELECTOR** del cliente de plataforma
  (`PLATFORM_MODE`): `ganamosPlatformService.js` (manual, default — registra
  `PlatformTask`, sin API), `mijokerService.js` (Operator API de mijoker.com, #231) o
  `giroxService.js` (Partner API de 1girox). Expone `FEATURES` (capacidades del modo activo;
  server.js deriva de ahí `PLATFORM_NO_ROLLOVER/NO_STATS/NO_SSO/NO_SELFSIGNUP`). **Requerir
  siempre el selector, nunca un cliente directo.**
- `src/services/mijokerService.js` + `src/models/PlatformOp.js` — cliente de la Operator
  API y libro mayor local de operaciones de plata (idempotencia + reconciliación por
  historial). Doc de la API: `docs/API-MIJOKER-OPERATOR-v0.1.md`.
- `src/services/giroxService.js` — cliente de la Partner API de 1girox (altas, saldo,
  cargas, retiros, bonos, cambio de clave y login único/SSO). Sólo con `PLATFORM_MODE=girox`.
- `src/services/ganamosPlatformService.js` + `src/models/PlatformTask.js` — adaptador
  manual y bandeja "Pendientes GANAMOS" (#190). Opciones extra del contrato:
  `agentExecuted`, `agentName`, `flow`, `meta`.
- `src/services/giroxUserLinkService.js` — resuelve y cachea `User.giroxUserId`.
- `src/services/giroxPublisherKeys.js` — alta de jugadores con la API key del publicista.
- `src/utils/periodRanges.js` — rangos de fecha (ayer / semana / mes) en hora argentina.
- `jugaygana*.js` + `referralRevenueService.js` + `jugayganaUserLinkService.js` —
  **muertos**, sin consumidores. Ver la nota de migración arriba.
- `src/models/` — schemas Mongoose canónicos (fuente de verdad). Banco: BankMovement,
  BankSweep (bajadas), DailyClose (cierre), CashierSnapshot (saldo cajero 1girox — hoy
  vacío, la API no lo informa).
- `src/services/` — lógica (referidos, notificaciones, otp, metaCapi, fbAds, hgcash,
  comprobantes IA, analítica publicistas…).
- `src/services/dniCbu.js` + bloque `#242 CBU POR DNI` de `server.js` — 🪪 CBU por DNI (#265, réplica #242 de AUTOREEMBOLSOSjygactivo; llave `dniCbu`, APAGADA de fábrica). Detalle en `docs/ARCHITECTURE.md` → "CBU por DNI".
- `src/services/finproService.js` — cliente de Finpro, el SEGUNDO banco con API (#251; hgcash es el primero). Detalle en `docs/ARCHITECTURE.md` §11.
- `public/` — PWA del cliente (namespace global `window.VIP`, SW único
  `firebase-messaging-sw.js`). `public/adminprivado2026/` — panel admin (~12k líneas
  de admin.js, cookie httpOnly, SW propio `admin-sw.js` con scope /adminprivado2026/).

## Cosas que NO hay que romper (gotchas)

- **Alta pública = nunca vincular (#271, réplica #279c de BUFFALOGIROX):** `/api/auth/register`, `register-quick` y `/api/landing/signup`
  rechazan un username que la plataforma dice que YA existe (`alreadyExists`) antes de crear nada local (no prueban la clave del jugador:
  vincular = robarle la cuenta). Solo el login (que valida la clave) o el panel vinculan. Excepción: modo MANUAL (el adaptador siempre dice
  `alreadyExists`). Un alta pública nueva hace lo mismo. Test: `node scripts/test-signup-no-link.js`.
- **Registro compartido entre apps (#272, réplica #251 de AUTOREEMBOLSOSjygactivo; APAGADO de fábrica, llave `sharedLedger` + `Config['sharedLedger'].mode`
  `warn`|`block`):** todo camino NUEVO que acredite una transferencia del banco llama a `_sharedClaim` justo antes de `girox.depositToUser` y suelta
  (`_sharedRelease`) SOLO si la carga seguro no salió (`_sharedNotSent(result)` o todavía no se llamó a la plataforma); dudoso ⇒ queda tomada. GANAMOS manual (#272b): la carga a mano
  registra algo ya hecho ⇒ nunca se frena (`doneAlready`); una automática / asignada es una TAREA: cuenta como cargada recién cuando el agente la marca hecha, y
  rechazada NO se suelta sola. Decide
  solo ENTRE apps: no reemplaza a `claiming` ni a `HgcashCharge`. `src/services/sharedLedger.js` es el protocolo común: idéntico en todas las apps, no
  tocarlo en una sola; tampoco `_normName` / `_bankFromKey` ni el armado de `movementId` (cambian las claves). `BANK_SHARED_URI` va en los secrets, nunca
  en el repo, el panel ni un log. No renombrar `// ===== #251 REGISTRO COMPARTIDO` / su `fin` (número del origen). Detalle en
  `docs/ARCHITECTURE.md` → "Registro compartido". Test: `node scripts/test-shared-ledger.js`.
- **CBU por DNI (#265, réplica #242 de AUTOREEMBOLSOSjygactivo; APAGADO de fábrica, llave `dniCbu` + `Config['dniCbu']`):** todo lugar NUEVO que le muestre o le valide el CBU
  a un cliente pasa por la función central `_cbuForUser(userId)` (nunca `getConfig('cbu')` directo). El especial vive solo en
  `Config['dniCbu']`: no sumarlo a `Config['cbu']`, a la rotación ni a las cuentas de un banco (es una cuenta SIN carga automática).
  `User.dni` guarda SIEMPRE el DNI (nunca CUIT/CUIL), sale solo de `dniCbu.dniFromIdDoc` sobre un campo de ORIGEN, jerarquía manual >
  banco > comprobante, sin pisar. **Defensas que no se aflojan sin el owner:** el banco enseña solo con la carga AUTOMÁTICA de una
  entrante (`LINK_SOURCES` / `LINK_STATES`; nunca lo asignado a mano ni un saliente); el comprobante solo si el DESTINO leído es una
  cuenta nuestra y el origen / ordenante no somos nosotros; Finpro solo con clave de origen inequívoca o la marca `fromCUITSource`.
  Sin la lista automática de documentos NUESTROS (`own.autoOk === false`) ninguna fuente automática aprende (`own_unknown`, #242c/d).
  Aprender el DNI va SIN `await` en los flujos de carga. Los campos `dni*` / `cbuMode*` son `select:false`: no mandarlos a la app, a
  publicistas ni a un log en claro (`maskDni`); las notas internas del chat no llevan el DNI (las ve `comunidad`). No renombrar
  `// ===== #242 CBU POR DNI` / `// ===== fin #242 CBU POR DNI =====` (conservan el número del origen; el "#242" de ESTE repo es el alta
  por landing, otra cosa). El pedido a la IA de comprobantes sin la función tiene que seguir siendo byte a byte el de siempre
  (`PROMPT`; los documentos solo con `opts.payerDoc`), y con documentos pedidos `rawText` sale SOLO de `_safeRawText` (lista blanca; nunca el texto crudo ni "todo menos dos claves"). **#267 (réplica #244):** hasta 3 cuentas especiales con tope diario / mensual que
  rotan (`dniCbu.pickAccount`, sin estado); lo cargado sale de las cargas MANUALES marcadas con `_dniCbuDepositAcct`
  (`metadata.dniCbuAcct`): un flujo nuevo de carga manual tiene que marcarlas. Detalle en `docs/ARCHITECTURE.md` → "CBU por DNI". Test: `node scripts/test-dni-cbu.js`.

- **JWT_SECRET y otros secrets** se cargan desde AWS SSM en el bootstrap async, NO al
  `require()`. Por eso hay lazy getters en `src/middlewares/auth.js` y rutas.
- **IDEMPOTENCIA POR `reference` (lo más importante de la plataforma nueva).** Cargas,
  retiros y bonos llevan una `reference` única por operación. Reintentar con la MISMA
  no duplica (la API devuelve `duplicate:true`). Se rompe plata en las dos direcciones:
  si dos operaciones DISTINTAS comparten reference, la segunda **no se acredita** (el
  cliente transfiere y no recibe fichas); si la reference **cambia** entre reintentos
  del mismo pago, se paga **dos veces**. Por eso cada flujo la deriva de una llave que
  ya es única y estable (id de Transaction, periodKey del reembolso, movimiento
  bancario, id del giro/payout). Ver la tabla de prefijos `vip-*` en ARCHITECTURE §.
- **Rate limit: 60 req/min** en la Partner API. Hay un limitador local (`GIROX_MAX_RPM`,
  default 55) pero es **por proceso** → con N instancias en EB el techo real es N×55 y
  el 429 sigue siendo posible (se reintenta respetando `Retry-After`).
- **Rollover ACTIVO en la plataforma:** el jugador puede tener saldo que NO puede
  retirar. Validar retiros contra `wagering.available`, **nunca** contra `balance`.
- **El netwin sale de la Partner API** (`GET /players/{username}/stats`, v1.8), por
  username y con la misma API key. ⚠️ `netwin` POSITIVO = el jugador PERDIÓ (es la base
  del reembolso); negativo = ganó. Máximo 92 días por consulta, y el rango se evalúa
  en hora argentina del lado de la plataforma. Para varios jugadores está el batch
  (`POST /players/stats/batch`, hasta 100) — es lo que hace viable el cálculo de
  comisiones de referidos sin comerse el límite de 60 req/min.
- **Reembolsos por RANGO** (Bronce 3% / Plata 6% / Oro 10%), según lo perdido EN EL
  PERÍODO que se reclama — no un acumulado. Ver `src/utils/refundTiers.js`. Desde
  2026-09-11 la base del período es `casinoNetwin − bonus.granted` y se descuenta
  lo ya cobrado como reembolso en vivo.
- **REEMBOLSO EN VIVO acumulativo (2026-09-11):** espec en
  `docs/ESPEC-REEMBOLSO-1GIROX.md` (leerla antes de tocar reembolsos). Fórmula pura
  en `src/utils/cashbackFormula.js` + test `scripts/test-cashback-formula.js`
  (correrlo tras cualquier cambio); motor `_cashbackStateToday` en server.js; modelo
  `CashbackClaim`; reference `vip-cbk-<userId>-<día>-<seq>`. La base descuenta
  TODO lo regalado (incluidos los reembolsos ya cobrados) → todo regalo nuevo tiene
  que quedar en Transaction con tipo de regalo o en `deposit.bonus`. Config en el
  panel (`Config['instantCashback']`, default apagado).
- **Regalos = BONO 0 "regalo directo" (2026-09-07, Partner API v1.10+/manual v1.15 en
  `docs/`):** `creditUserBalance` sin `multiplier` va por `POST /players/{u}/bonus`
  con `multiplier: 0` → disponible/retirable al instante, SIN reclamo, NO pisa el bono
  en curso, y en el panel de 1girox figura como **Bono** (antes iba por `/deposit` y
  reembolsos/ruleta/rakeback/VIP/referidos salían como "Carga"). Fallback automático
  a depósito libre con la MISMA reference si el bono suelto está apagado, 0 no está
  permitido o el monto sale de `fixed_min/fixed_max`. Kill switch `GIROX_GIFT_AS_BONUS=0`.
  **#259 (réplica #237 de CARGASGIROXactivo):** con rollover >0 y el jugador con bono activo, el regalo se UNIFICA con el bono
  anterior (bono nuevo = resto viejo + regalo, misma reference; `result.mergedOld`). Nunca usar `result.mergedTotal` como monto del
  regalo en la contabilidad local: el regalo es el monto pedido. Modo en `Config['bonusRolloverGlobal'].fallback`
  (`merge` default | `deposit` | `bonus0`, card de Rollover global). Un regalo nuevo guarda `..._giftMeta(result)` en su Transaction
  y manda su descripción con `_platDesc('TIPO — detalle', 'texto de siempre')` (#261: el detallado viaja SOLO a 1girox; en manual /
  mijoker va el de siempre). Todo esto existe solo con `PLATFORM_MODE=girox`. Test: `node scripts/test-gift-fallback.js`.
  Un `multiplier` EXPLÍCITO (>0) sí usa `/bonus` con rollover: puede quedar "a reclamar"
  (`girox.claimPendingBonus()`) y PISA un bono activo. El **fueguito** con rollover >0
  va por `/bonus` con ese multiplier (`_creditFireReward`) salvo que el jugador ya
  tenga bono activo → cae al depósito con `multiplier` de antes. **La ruleta escribe
  `Transaction type:'roulette'`**; tipo de Transaction nuevo ⇒ etiqueta + filtro +
  case del resumen en el panel (§6 de ARCHITECTURE). La devolución de retiro
  rechazado sigue como depósito (no es regalo).
- **REEMBOLSO SEMANAL POR PLANILLA (#215, 2026-10-02) — el único reembolso de GANAMOS:**
  el admin general sube la planilla de la semana (Type | User | Amount) en el panel →
  "Reembolsos semanales"; el server calcula por usuario `neto = cargas − retiros` → rango
  → % (`src/utils/weeklyRefund.js`, rangos en `Config['weeklyRefund']`). El cliente lo
  RECLAMA en la app dentro de `/sys_refund_claim_hours` (default 48 h) → `creditGift` con
  reference `vip-wrf-<semana>-<usuario>` (PlatformTask pendiente) → el agente lo carga en
  GANAMOS y toca "Marcar como entregado" → `/sys_refund_delivered`. Modelos `RefundBatch`
  + `WeeklyRefund`. **#230 (2026-10-19): al publicar se puede programar el primer aviso y repartir a
  los clientes en TANDAS** (`WeeklyRefund.availableAt`/`part`, `RefundBatch.partsPlan`): hasta su hora el
  cliente no ve ni puede reclamar, y su plazo arranca recién ahí (toda lectura al cliente pasa por
  `_wrfAvailable`); "Soltar la próxima tanda" = `release-next`. Detalle en ARCHITECTURE §0.1. Tras tocarlo correr
  `node scripts/test-weekly-refund.js` y `node scripts/test-weekly-refund-flow.js` (este
  ejecuta el bloque REAL de server.js contra una base falsa: no mover sus comentarios-marca).
  Los comandos `/sys_refund_*` son los ÚNICOS que pueden decir "reembolso".
- **GANAMOS NO TIENE ROLLOVER NI REEMBOLSOS POR NETWIN (#196, 2026-09-29):** en modo manual
  `PLATFORM_NO_ROLLOVER` apaga el rollover global (x0 fijo, ignora la Config),
  `_rolloverNoteText` devuelve '' y el adaptador fuerza x0; reembolsos/cashback/
  rakeback/VIP: endpoints de reclamo 404, crons cortados, seeds y PWA sin esos
  textos, panel con `body.platform-manual`. Un texto nuevo al cliente NO puede
  decir "rollover", "rakeback" ni "nivel VIP" (ni "reembolso", salvo el semanal por
  planilla de arriba). La migración del boot pisa los `/sys_*` que todavía los
  mencionen (saltea `/sys_refund_*`). Todo lo de abajo sobre rollover y
  reembolsos aplica sólo a `PLATFORM_MODE=girox`.
- **ROLLOVER GLOBAL de bonos (2026-09-16):** espec en
  `docs/ESPEC-ROLLOVER-GLOBAL-Y-MULTICUENTA-TITULAR.md`. Se aplica en el CLIENTE
  (`giroxService`: `creditGift`, `creditUserBalance` con multiplier, `bonus_multiplier`
  de `depositToUser`) con un resolver inyectado desde server.js; default ENCENDIDO x3
  (decisión del owner 2026-09-16: TODO con x3; x3 habilitado en la cuenta). Un bono
  nuevo no resuelve el
  rollover a mano; solo referidos y devoluciones pasan `ignoreGlobalRollover:true`.
  Test en frío: `node scripts/test-rollover-multicuenta.js`. La misma espec (§B)
  cruza el TITULAR del comprobante (`Comprobante.originHolderKey`) contra otras
  cuentas: avisa, no bloquea.
- **Ruleta diaria y bono por instalar (2026-09-18):** los premios de la ruleta
  (tipo dinero/bonificación %, valor, rollover, peso) y la elegibilidad (cargas
  mínimas en 30 días, app requerida) viven en `Config['dailyRoulette']`; la regla
  del bono por instalar (% hasta un tope + % del excedente) en `Config['installBonus']`.
  No hardcodear "100%", "$5.000" ni "10 cargas": salen de la config y de las variables
  `{pct} {tope} {excedente} {regla}` de `/sys_install_bonus`. Desde #211 la regla también
  se edita en COMANDOS (`/sys_install_bonus_pct|_tope|_excedente`, mandan sobre la Config). Un premio "%" de la
  ruleta y el bono de instalación los APLICA EL SERVER solo en la carga (hgcash y
  manual, pisando el bono del agente si hay pendientes; nunca en multicuenta) vía
  `_pendingBonusFor` + `_settlePendingBonuses`. Un flujo de carga nuevo tiene que
  pasar por ahí.
- **Bono general de carga (#263, réplica #267/#268/#270 de BUFFALOGIROX):** `Config['generalDepositBonus']` (COMANDOS, fecha de fin
  obligatoria, se apaga solo) entra al FINAL de `_pendingBonusFor` como `kind:'general'` y **reemplaza** a los demás si es mayor
  (`out.generalOnly`, `out.mult`); `_settlePendingBonuses` corta ahí si recibe `ctx.parts` (todo llamador nuevo TIENE que pasarlas).
  Una fuente nueva de % en la carga se suma ANTES de ese bloque. Un efecto nuevo de "la carga salió con bono" en la carga manual
  (marcar una promo usada) se saltea con `_autoBonus && _pend.generalOnly`. Rollover propio solo en girox; saldo máximo solo con
  `PLATFORM_FEATURES.balance`. **El panel NUNCA escribe el general en el campo Bonificación** (#263b): lo que va ahí el server lo toma
  como bono del cajero y se saltea saldo máximo / límites de 1girox. Apagarlo nunca valida nada (#263b). Test:
  `node scripts/test-general-bonus.js`. Detalle en ARCHITECTURE "Bono general de carga".
- **Sorteos (#264, réplica #271 de BUFFALOGIROX; APAGADO: flag `sorteos` + `Config['sorteos'].enabled`):** el modo de plataforma manda
  vía `_sorteoEnv()`: en manual/mijoker puntos y tickets salen SÓLO de las cargas y ningún texto nombra lo apostado ni el rollover
  (los textos salen de `sorteosRules` con el `env`, no hardcodear). Un premio en plata se paga SOLO por `POST /api/admin/sorteos/:key/pay`
  (reference fija `vip-srt-…`, pasos `credited` → Transaction `srt-<ref>` → `paid`); en manual `paid` = tarea creada para el agente
  (`task.<userId>` dice si la cargó o la rechazó); `unknown_outcome` / `amount_mismatch` FRENAN sin "reintentá". No escribir
  `Config['sorteodraws']` entero. No borrar los marcadores `// ===== #271 SORTEOS` del bloque. **Orden del ranking en UN lugar
  (#264b):** `sorteosRules.rankOrder(env)` alimenta el sort, "tu puesto" y lo congelado; un desempate nuevo va ahí. Sin stats
  SÓLO existen las cargas de `dayDepositMin` o más ($10.000 de fábrica) para TODO (#264c: días, puntos, tickets, total, elegibilidad,
  "una carga"): toda consulta nueva de cargas del sorteo usa `_sorteoDepMatch(cfg, s)`. Tarea rechazada = `pay-reopen` sobre la MISMA
  tarea (`girox.reopenTask`) o `pay-manual-done` ("Resuelto a mano": cierra sin pagar; después no se paga ni se reabre), nunca otra
  reference. El estado de la tarea no se pasa por parámetro: se lee al escribir (`_sorteoPrizeTxState` / `_sorteoTaskMarkSync`). **No cambiar `PLATFORM_MODE` con un
  período en curso o premios sin pagar.** Tests:
  `node scripts/test-sorteos-{rules,server,modes,front}.js`. Detalle en ARCHITECTURE "Sorteos".
- **Lotes con % (#198, réplica #172/#173 del gemelo, 2026-09-29):** el % de un lote lo
  aplica el SISTEMA en la carga (manual y hgcash) vía `_pendingBonusFor` con el
  MISMO tope del bono app (`_loteBonusAmount`: % hasta `capArs`, excedente al
  `excessPct`, `Config['installBonus']`); `_settlePendingBonuses` lo marca usado
  (`PromoBonus.bonoMonto`). Con código, el bono canjeado vence a las
  `NotifBatch.useHours` (default 24) del canje, no al vencer el lote. No hay
  franja horaria ni `applyMode` acá (eso es del gemelo).
- **Pushes de RULETA: candado APAGADO (#209, 2026-09-30):** `notificationService.ROULETTE_PUSH_BLOCKED = false`
  (la ruleta está activa y el owner quiere avisos de giro). Si se vuelve a poner en `true`,
  `isRouletteText` bloquea las 5 funciones de envío y el seed migra reglas guardadas.
- **RECORDATORIOS SIN REGALOS (#209):** `src/services/recordatoriosService.js` +
  `Config['recordatorios']` (panel → Inactivos, card "Recordatorios automáticos"): pushes
  de texto para inactivos (días sin entrar), "tu giro ya está disponible" y "tu premio
  vence pronto". NUNCA crea PromoBonus ni acredita. Los motores con BONOS
  (`INACTIVIDAD_DISABLED`, `BONUS_STRATEGY_DISABLED`, `CHARGE_BONUSES_DISABLED`)
  siguen APAGADOS: el owner los pausó porque "regalaba bonos a todos por todos lados".
- **Ruleta diaria = CON RECLAMO y vencimiento (#197, 2026-09-29):** ningún premio se
  acredita solo. Nace `claim_pending` y el cliente tiene las horas del comando
  `/sys_roulette_claim_hours` (COMANDOS, default 24) para tocar RECLAMAR en la app, si
  no pasa a `expired` (barrido perezoso `_rouletteExpireStale`, sin cron). Elegibilidad
  (#200): `minCargas30d` en `minCargasDays`, `spinsPerDay` (índice único
  userId+dateKey+seq) y `testUsers` que giran sin app para probar como cliente. Dinero
  reclamado → `creditGift` (manual: PlatformTask pendiente, spin `claimed` →
  `credited` cuando el agente marca ✅; el listener de tareas lo refleja). % reclamado
  → `percent_pending` en el usuario (se aplica en su próxima carga o "Marcar aplicado"
  en el panel). Requisito: app instalada con notificaciones (`requireApp`); sin eso la
  PWA muestra la celda bloqueada "Instalá la app". Mensajes: `/sys_roulette_won`,
  `/sys_roulette_claimed`.
- **Username tomado en 1girox por OTRA estructura** (2026-09-07):
  `syncUserToPlatform` devuelve `code:'username_taken_foreign'` y TODAS las altas
  rebotan sin dejar cuenta local (una cuenta así "vinculada" es inoperable para
  siempre: username nuevo).
- **Roles:** `user`, `admin` (todo), `depositor` (solo cargas), `withdrawer` (solo
  retiros), `publisher_admin` (solo crea usuarios de su publicista — lockdown via
  `PUBLISHER_ADMIN_ALLOWED_PATHS`).
- **Auth:** JWT por header Authorization O por cookie httpOnly `admin_api_session`
  (el panel admin usa cookie).
- **CORS (#219):** el MISMO origen siempre pasa (`corsOriginAllowed`: host del `Origin` ==
  `Host` del request); `ALLOWED_ORIGINS` es sólo para orígenes distintos. No volver a una
  allowlist pura: el sitio se bloquea a sí mismo (login "Algo salió mal") en cualquier
  dominio no listado. El adapter de Redis usa el canal `socket.io:<dominio>` para no
  cruzar eventos con otro proyecto que comparta el Redis.
- **SIN REFERIDOS en GANAMOS (#207, 2026-09-30):** en modo manual `/api/referrals/*`
  da 404, la PWA no tiene menú/modal/cards de referidos y el panel los oculta. El
  sistema (referralRate.js con `/sys_referral_pct`, controlador, payouts) queda sólo
  para `PLATFORM_MODE=girox`. No agregar textos de referidos al cliente.
- **EQUIPOS por inicio del usuario (#212–#214, #224):** `Config['teams']` (panel → COMANDOS →
  card Equipos): prefijo → WhatsApp y Telegram (comunidad) del equipo, + un general.
  El link de comunidad sale SIEMPRE de `_communityChannelResolved` / `_communityChannelUrl`
  (equipo → general → card Comunidad): lo usan `/api/config/community` y
  `/go/comunidad?u=<username>`. El cartel del login (`/api/config/team`) da SÓLO WhatsApp
  (equipo o general), nunca la comunidad (decisión del owner, #214). Nunca leer
  `communityConfig.channelUrl` directo para mandar a un cliente a la comunidad: terminaría
  en la de otro equipo. Con sesión se usa `resolveTeamForUsername` (estricta);
  `resolveTeamLoose` es sólo para el login. La comparación del inicio es CANÓNICA
  (`_teamNorm`: sin acentos, minúsculas, sólo letras/números → `MAR_juan` es de `mar`);
  no volver a comparar texto crudo. Un equipo SIN Telegram en su fila manda a sus clientes
  al general: si "todos caen en la misma comunidad", probarlo con "🔎 Probar con un
  usuario" en la card (`/api/admin/teams/resolve`) y mirar `[teams] comunidad para …` en el
  log. `req.user.username` es el de la BASE (no el del token).
- **Ruleta = ventana de 24 h REALES desde el último giro (#208):** `_rouletteSpinWindow`;
  no se renueva a las 00:00. `spinsPerDay` = giros por ventana.
- **Mensajes automáticos al usuario** son editables desde la sección COMANDOS
  (comandos `/sys_*`). Usar el helper `renderSystemCommand(name, fallback, vars)` para
  cualquier mensaje automático nuevo.
- **Transaction** (cargas/retiros) es permanente (sin TTL). **Message** tiene TTL de 3
  días. La analítica de clientes se basa en Transaction.
- **Montos en PESOS.** ⚠️ Ojo si mirás código o docs viejos: JUGAYGANA trabajaba en
  centavos y todo se multiplicaba ×100. **1girox NO** — se manda el monto tal cual, con
  decimales si hace falta. Multiplicar por 100 sería cargar 100 veces de más.
- **No hay NINGUNA sesión que renovar.** Auth por `X-Api-Key` fija en todo, incluido
  el netwin. Se fueron `ensureSession`, el mutex de login, `isHtmlBlocked` y el Bearer
  del panel (con `giroxReportsService`, eliminado el 2026-07-31).
- **Bonos automáticos APAGADOS por flags** (owner 2026-06-24): `INACTIVIDAD_DISABLED`
  y `BONUS_STRATEGY_DISABLED` (server.js) + `CHARGE_BONUSES_DISABLED`
  (notificationRulesService) + bonos de encuesta con `bDays=[]`. Tope 30% en TODO lo
  automático (cap de lectura en `_getActivePromoBonus` incluido).
- **Bandeja del banco / cierre diario (#183, réplica 1:1 del #155 del gemelo
  AUTOREEMBOLSOS):** una transferencia hgcash = UNA acreditación. Toda carga que venga
  del banco deja el vínculo en las dos direcciones (`BankMovement.transactionId` +
  `chargeSource` y `Transaction.metadata.movementId`), y la carga ASIGNADA desde la
  bandeja va SIEMPRE por `hgcashAutoCarga({assign})` (misma reference `vip-hg-*`, mismo
  candado por coelsa). Si no, el cierre diario (`src/services/bankCloseService.js`,
  Telegram 00:05 ART) lo marca. Mismos nombres de modelos/endpoints/funciones del panel
  que el gemelo: no renombrar. El cruce con el cajero queda `sin_datos` hasta que 1girox
  informe el saldo del agente. **Lo que un agente puede TOMAR de la bandeja (Depositar
  anclado / Asignar) sale de `_bankAgentClaimFilter` (#225):** incluye `shadow_matched`
  (en modo sombra el match con comprobante deja el movimiento ahí y el agente lo registra
  con Depositar) y un `claiming` viejo (>10 min). No volver a un `$in` suelto de estados.
- **hgcash: token/secreto/reenvío pueden venir del PANEL (#223):** `Config['hgcashCredentials']`
  (cifrado con `JWT_SECRET`) y `Config['hgcashFanout']` mandan sobre SSM. Leer SIEMPRE con
  `hgcashPay.getToken()` / `_hgcashWebhookSecrets()` / `_getHgcashFanout()`, nunca
  `process.env.HGCASH_*` directo. Cambiar `JWT_SECRET` invalida lo guardado en el panel.
- **Cuentas hgcash (hasta 3, #249 — réplica #223/#223b de CARGASGIROXactivo):** hasta 3 cuentas cargadas desde el
  panel (cifradas en `Config['hgcashAccounts']` con clave derivada de JWT_SECRET; panel > SSM; lo de una sola cuenta de antes se
  migra solo a `a1`) y UNA activa que se rota con el botón "USAR ESTA" (card "🏦 Cuentas hgcash" de la sección **🏛️ Bancos — Configuración** del panel, #250, debajo de Comandos, solo admin general; también la barra de 🏦 Banco;
  la pueden tocar admin/depositor/withdrawer). La activa paga y es lo que ve el cliente (al activar se reescribe `Config['cbu']`);
  **las cargas entran por TODAS** (el webhook acepta cualquiera de los secretos y etiqueta `BankMovement.accountKey`) salvo que el
  panel diga "solo la en uso" o pause una cuenta (`incomingMode` / `incomingEnabled` → `_hgAccountReceives`; lo pausado queda en la bandeja,
  no se carga solo — todo matcheo automático nuevo tiene que respetar `_hgMovementAutoOff(m)`). Un pago recuerda su cuenta
  (`hgAccountKey`): toda consulta nueva a hgcash sobre un pago existente tiene que pasar `_hgTokenFor(x.hgAccountKey)`, y todo
  flujo nuevo que pague tiene que guardar `hgAccountKey: _hgActiveKey`. No volver a leer `process.env.HGCASH_API_TOKEN` directo:
  usar `hgcashPay.getToken()` / `_hgcashWebhookSecretEntries()`.
- **Dos bancos con API: hgcash y Finpro (#251, réplica #202–#216 de AUTOREEMBOLSOSjygactivo):** tres llaves en
  **🏛️ Bancos — Configuración → 🏦 Bancos automáticos**: por dónde ENTRAN las cargas (`hgcash.enabled` / `Config['finpro'].enabled`), por dónde
  SALEN los retiros (`getBankProvider()`) y qué cuenta VE el cliente (`getBankShown()`: solo ese banco reescribe `Config['cbu']`, sin heredar nada
  de la cuenta anterior). Las cuentas Finpro (`Config['finproAccounts']`, cifradas, panel > SSM) funcionan como las de hgcash: una EN USO, las
  otras de respaldo. Reglas: un pago existente se consulta con **`_fpCtxFor(p.fpAccountKey)`**, nunca con la cuenta en uso; todo flujo nuevo que
  pague por Finpro guarda `fpAccountKey`; `_hgMovementAutoOff(m)` ya cubre los dos bancos (seguir usándolo); un `BankMovement` sin `provider` es
  de hgcash; nunca se reenvía un lote de Finpro sin respuesta (se consulta con `_finproSyncPayout`); un `ERROR` tardío solo actúa sobre pagos
  `paying`; un texto nuevo sobre una carga usa `_bankLabel(m.provider)`. Finpro reusa `hgcashAutoCarga` tal cual (misma fachada `girox.*` de
  `platformService`, misma `PlatformTask` flow `hgcash` en modo manual): NO crear otra capa de plataforma para bancos. Las credenciales NO van
  en el repo. Detalle en `docs/ARCHITECTURE.md` §11. Tests: `node scripts/test-finpro-accounts.js` y `node scripts/test-finpro-webhook.js`
  (recortan bloques reales de server.js por marcadores: `const FINPRO_DEFAULTS`, `async function _banksPayload`, `const _finproLastProcessByCvu`).
- **Retiro "VERIFICANDO" (#255, réplica #221 de AUTOREEMBOLSOSjygactivo):** un envío a hgcash sin respuesta clara deja el retiro `failed` +
  `hgSendUnknown` + `verifyUntil` (3 min): el pago pudo haber salido. Toda ruta que pague, marque pagado, rechace o descarte un
  `PendingPayout` llama a `_payoutVerifyBlock(payout)` primero. El cartel del chat (`?status=chat`) muestra también EN PROCESO y FALLADO:
  no volver a esconderlos.
- **Salientes del banco SIEMPRE vinculados (#254, réplica #220):** una salida que el banco informa sin vínculo a un retiro o bajada
  (`outKind:'unknown'`) dispara `_alertUnknownOutbound` (Telegram + "POSIBLE PAGO DOBLE" en el chat). Todo flujo nuevo que saque plata del
  banco tiene que mandar su `externalID` / dejar `payoutId` o `sweepId`, o va a alertar en falso. Un pago confirmado por Finpro manda
  `maybeSendFinproReceipt` (comprobante en texto con COELSA, `/sys_payout_receipt_finpro`).
- **Dirección de aviso de hgcash (#273):** la decide `hgcashService.publicWebhookUrl` (siempre https pública o ninguna); no volver a mandar una armada con
  `req.protocol`: hgcash rechaza el pago. Test: `node scripts/test-hgcash-webhook-url.js`.
- **Pagos de retiros: candado anti pago doble (#253, réplica #219; incidente del 2026-11-20 en el gemelo, $2,4M):** la idempotencia del banco
  solo vale dentro de UNA cuenta. Todo camino que mande un retiro llama a `_payoutResendGuard(...)` antes de reclamarlo,
  `_payoutNoteSend(...)` justo antes del POST al banco y `_payoutNoteResult(...)` con la respuesta. En hgcash el token va EXPLÍCITO
  (`createCashOut({ token })`, cuenta fijada al empezar el pedido), nunca el global de "la cuenta en uso". No aflojar la espera de 2 minutos
  ni dar por "rechazado" un envío sin respuesta clara. Test: `node scripts/test-payout-guard.js` (recorta server.js por los marcadores
  `const PAYOUT_RESEND_COOLDOWN_MS` y `async function _payPayoutViaFinpro`).
- **De qué cuenta sale un retiro (#262, réplica #223 de AUTOREEMBOLSOSjygactivo):** lo decide `_payoutPickSource` (elegida para ese
  retiro > `Config['payoutSource']`: en uso / fija / la de más saldo) y queda en `req._paySrc`; los dos caminos de pago usan ESA cuenta, no
  "la que está en uso", y si esa cuenta ya no está el pago se corta (nunca salta sola a otra). Un token de hgcash puede ver varias cuentas:
  la de un perfil la resuelve `_hgPickApiAccount` (fijada a mano > CBU > titular); nunca volver a tomar "la primera de la lista".
  Todo envío pasa la cuenta REAL del banco a `_payoutNoteSend` / `_payoutResendGuard` (`lastSendAccountId`, #262c); un pago con perfil
  fijado nunca resuelve la cuenta por "el último movimiento"; para comparar titulares usar `_hgNameKey` / `_hgNameContains`, no `_normName`.
  Detalle en `docs/ARCHITECTURE.md` §11.4b. Test: `node scripts/test-payout-source.js`.
- **Rotación automática de cuentas (#251):** `_bankRotationTick` puede cambiar SOLA la cuenta en uso (y, entre bancos, `bankShown` /
  `bankProvider`). Nada debe asumir que la cuenta en uso es la misma que hace un rato: seguir usando `hgAccountKey` / `fpAccountKey` del pago.
  Un banco o cuenta nuevos se suman a `_rotSlots()` / `_rotProbe` / `_rotSlotBlocked`. Todo apagado por defecto. Test: `node scripts/test-bank-rotation.js`.
  Con las cargas automáticas APAGADAS en el banco en uso (sala que carga a mano) rota igual entre sus cuentas (#256, `_rotManualOk`).
- **Multi-instancia (AWS EB):** los crons son `setInterval` en CADA instancia; su
  idempotencia depende de índices únicos (EncuestaFire.slotKey, InactividadFire.fireKey,
  HgcashCharge.chargeKey, RecordatorioFire.fireKey, DailyRouletteSpin
  userId+dateKey+seq, RefundBatch.activeKey, WeeklyRefund batchId+usernameLower, Story.autoKey,
  ScheduledCampaign.autoKey) y de los locks `_cronClaim` (#238). No quitar esos índices.
- **PWA: menú del inicio con 3 modos + modales cerrables (#244, réplica de CARGASGIROX #199–#205):**
  `#homePanel.mode-full|mode-refunds|mode-closed` desde la barra `#homePanelToggle` (app.js
  `applyHomePanel`; primera vez `refunds`, después `localStorage.homePanelMode`). Un bloque nuevo del
  inicio que tenga que verse en TODOS los modos va FUERA de `#homePanel` (como el reembolso semanal y
  RETIRAR); si va adentro, decidir en qué modo se ve (CSS de index.html). Excepción #246: el reembolso
  semanal se oculta en "Menú cerrado" vía `body.home-mode-closed`. **Todo `.modal` abierto por
  `VIP.ui.showModal` nace cerrable** (✕ inyectado si no trae uno, tocar afuera, Escape:
  `_ensureModalClosable` en ui.js); un modal obligatorio va en `MODAL_NO_CLOSE`, y el opt-out fino es
  `data-no-x` / `data-no-backdrop`. `.modal-content` nunca pasa de 84dvh.
- **Front frágil:** cientos de `onclick` inline dependen de funciones en `window.*`
  (no renombrar exports sin actualizar el HTML/strings). Tabla de usuarios del panel
  acoplada a `USERS_LIST_FIELDS` del backend (columna nueva ⇒ sumar campo al select).
  **Nunca guardar un dato en `window.X` si existe una `function X()` global en admin.js**
  (#239: `window._platformFeatures = {...}` pisó `_platformFeatures()` y el panel entero quedó
  sin login, "Error de conexión"). Tras tocar `admin.js`/`index.html` del panel correr
  `node scripts/test-admin-panel-login.js`. Detalle completo de trampas en `docs/ARCHITECTURE.md` §9.

- **Funciones replicadas de PICA ROJA (#235+, 2026-10-26, réplica de CARGASGIROX #208–#211):** TODAS arrancan
  APAGADAS y se prenden desde COMANDOS → "🧩 Funciones" (`src/services/featureFlags.js`, `Config['features']`); las de BANCO (`BANK_KEYS`, hoy `dniCbu` y `sharedLedger`) desde 🏛️ Bancos — Configuración → 🔌 Funciones de banco (#266). Toda
  ruta/cron de Datos IA, Alertas de estafa, Centro de avisos, piloto automático e historias tiene que consultar
  `featureFlags.isOn(...)`; un ítem nuevo del menú del panel lleva `data-feature="x"`. El sistema de notificaciones
  automáticas ANTERIOR (reglas, encuesta, recordatorios #209, `ScheduledNotif`) corre sólo con `legacyNotifs` ON. El
  registro es `Config['registrationMode']` `'open'|'invite'` (`_inviteOnlyBlocks`; también en el envío del OTP) y se
  evalúa después del 410 de plataforma. Detalle en ARCHITECTURE §10. Marca en textos: GANAMOS (nunca PICA ROJA).
  **Historias (#237):** el bono `+X%` de una historia (`User.storyBonus`) lo aplica el server en la carga por
  `_pendingBonusFor`/`_settlePendingBonuses` (parte `story`), SIN Transaction 'bonus' aparte. El SW abre `data.url` de
  las pushes (`vip-open`).
  **Centro de avisos / piloto (#238):** todo lote nuevo pasa por `_resolveNotifBatchAudience` (wrapper con `appOnly`,
  `monthlyCap`, `dailyCap`, `rotGroup`) y respeta `User.notifPrefs` (`prefsFilter`, `data.kind` promo/personal). El aviso
  del reembolso es SÓLO el semanal por planilla (`WeeklyRefund.remindedAt`, `/sys_refund_reminder_weekly`). El piloto usa
  `ScheduledCampaign.autoKey` (único sparse). Un flag nuevo de notificaciones: sumar `_cronClaim` (multi-instancia).
  **Píxeles de Meta por publicista + webhooks salientes (#243, réplica de CARGASGIROX #214/#197):** `Config['metaPixels']`
  (token cifrado) y `Config['outboundWebhooks']` (secreto cifrado) se cargan en COMANDOS; `metaCapiService` es la versión del gemelo
  (un píxel con token recibe por CAPI sólo SU alcance). Todo flujo nuevo de registro/carga/retiro pagado tiene que llamar a
  `outboundWebhook.notify(...)` al lado de `fbAdsWebhook.notify(...)` (carga: `firstDeposit` con `_isFirstDeposit`). **`user.source` del webhook = `User.originUrl`** (#248: URL de captación fija desde el registro; `landingUrl` la pisa el login y PulWin rechaza eventos con origen distinto). Un alta nueva tiene que guardar `originUrl`; nada más lo escribe. Nada de esto
  depende de la API de GANAMOS. Detalle en ARCHITECTURE §4.10.1/§4.10.2.

- **Lotes y Cronograma (#228):** el POST `/api/admin/notif-batches` es un wrapper de
  `_createNotifBatchFromBody(body, user)`; cualquier validación/efecto nuevo del lote va en esa
  función (así lo heredan las campañas programadas). Las rutas del cronograma son
  `/api/admin/cronograma*` porque `/api/admin/campaigns` YA es de publicistas: no reusar ese path.
  El compositor push (`/api/notifications/send-batch`) es un wrapper de `sendBatchPush` en
  `notificationRoutes.js` (misma regla: lo nuevo del envío va en la función).

## Flujo de trabajo del asistente

1. Leer `WORKLOG.md` al iniciar.
2. Hacer el cambio. Validar sintaxis (`node --check` en archivos tocados), **si se
   tocó el adaptador o el contrato de plataforma correr `node scripts/test-ganamos-adapter.js`
   y `node scripts/test-mijoker-adapter.js`**, **si se tocó `admin.js` o `index.html` del panel
   correr `node scripts/test-admin-panel-login.js`** (#239), **si se tocó
   el reembolso semanal correr `node scripts/test-weekly-refund.js` y
   `node scripts/test-weekly-refund-flow.js`**, **y, si se
   tocó `server.js`, correr `node scripts/check-tdz.js`** (detecta usos de nivel
   superior antes de su `require` y rutas antes de `const authMiddleware`: `node
   --check` NO los ve y tumban el server al arrancar — pasó el 2026-09-16). No hay
   node_modules local, así que no se puede correr el server; sólo syntax check).
3. Actualizar `WORKLOG.md` SIEMPRE y en el mismo cambio, y `CLAUDE.md` /
   `docs/ARCHITECTURE.md` cuando lo hecho cambia el contexto, un flujo o una trampa.
   Es AUTOMÁTICO: el owner no lo tiene que pedir (reiterado el 2026-10-01). Si al leer
   los docs aparece algo desactualizado, corregirlo en el momento.
4. Commitear y pushear a `main` AUTOMÁTICAMENTE después de cada cambio terminado y
   validado, sin esperar a que el owner lo pida (autorizado el 2026-10-01: trabaja en
   Tails y lo que no se pushea se pierde al reiniciar). Si una validación falla, NO
   pushear: avisar primero.

## Reglas permanentes del owner (valen en TODOS sus repos)

- **Todo lo de BANCO / CBU se activa desde 🏛️ Bancos — Configuración (owner, 2026-12-15):** "que todo lo que sea BANCO, CBU, etc. se
  active desde BANCOS CONFIGURACION y no desde COMANDOS". Las llaves y tarjetas de funciones de banco van en esa sección, nunca en
  COMANDOS (llaves: sumar a `featureFlags.BANK_KEYS`, bloque 🔌 Funciones de banco). Hoy: CBU por DNI y el registro compartido (#272).

- **CBU por DNI (owner, 2026-12-06):** el DNI del cliente se guarda SIEMPRE como DNI (nunca CUIT/CUIL) y solo del documento de QUIEN
  ENVÍA (nunca del titular / banco que recibe); ante la duda no se guarda nada. El comprobante es fuente válida y activa el CBU especial
  por sí solo ("no va a pasar nunca q fingan un dni falso"). Sin DNI conocido ⇒ el CBU de todos. No cambiarlo sin que el owner lo pida. Y nunca
  se le anota a un cliente el documento de una cuenta NUESTRA ni el de un tercero por un vínculo hecho a mano ("que no sea un descontrol").
- **Sorteos — quién ve y quién toca (owner, 2026-12-05):** la sección Sorteos del panel la pueden VER todos los roles del panel; configurar y acreditar premios, solo el admin general (sea o no el owner). No restringir la lectura ni abrir la escritura sin que lo pida.
- **Reenvío de webhooks de hgcash (owner, 2026-12-05):** el destino por defecto del reenvío (a otra app) es INTENCIONAL: sirve para usar la misma cuenta hgcash en dos apps. No quitarlo ni cambiarlo sin que el owner lo pida.

- **Sorteos sin API = no se habilitan (owner, 2026-12-05):** en modo manual GANAMOS y mijoker (sin API de lo jugado) la función Sorteos no se puede prender (`_sorteosOn()` + rechazo en `POST /api/admin/features`). No reabrirlo sin que el owner lo pida.

- **Bono general de carga: el % lo elige el owner (owner, 2026-12-04):** el bono general NO lleva el tope de 30% de los bonos
  automáticos ni ningún otro tope de % fuera del rango del panel (1–200%): se configura el bono que el owner quiera. Y va en TODA carga
  manual (también correcciones/devoluciones hechas desde el modal de carga): NO agregar un tilde "sin bono general". No cambiar ninguna
  de las dos cosas sin que el owner lo pida.
- **AUDITAR ANTES DE REPLICAR (owner, 2026-11-25):** cuando un cambio se va a replicar a los demás repos con subagentes,
  ANTES se lanza un subagente auditor independiente que revise errores al detalle y en profundidad sobre lo implementado en el
  repo de origen (se le da el diff y el código, no la conclusión). Recién con sus hallazgos corregidos se replica — y conviene
  hacerlo también antes de decirle al owner que despliegue. Motivo: un subagente que replicaba encontró un error ya desplegado
  (una `function` nueva con el mismo nombre que otra existente, que la pisaba por hoisting). Chequeo mínimo propio antes de cerrar
  un cambio en `server.js`: buscar declaraciones `function` duplicadas
  (`grep -oE '^(async )?function [A-Za-z0-9_$]+' server.js | awk '{print $NF}' | sort | uniq -d` tiene que salir vacío);
  ni `node --check` ni los tests lo avisan.
- **El "reembolso en vivo" (cashback acumulativo) NO se usa (owner, 2026-11-25):** está apagado en todas las apps y no se va a
  usar. No plantear riesgos, pendientes ni trabajo sobre ese flujo salvo que el owner lo pida.
- **NADA SOLO EN LA MEMORIA LOCAL (owner, 2026-11-25):** el owner trabaja en Tails y al reiniciar se borra todo lo local,
  incluida la memoria del asistente (`~/.claude/...`). Toda regla, preferencia o dato que el owner pida recordar se escribe
  en ESTE archivo (sección "Reglas permanentes del owner"), se commitea y se pushea en el momento — y si vale para todas sus
  apps, en el `CLAUDE.md` de TODOS sus repos. La memoria local sirve, a lo sumo, de copia dentro de la misma sesión.
