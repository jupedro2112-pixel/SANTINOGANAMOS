
/**
 * Service Worker para Admin Panel - Sala de Juegos
 * Maneja notificaciones push y caché de la app
 *
 * IMPORTANTE: Incrementar CACHE_VERSION en cada deploy para forzar
 * la invalidación del caché en dispositivos con la app instalada.
 */

// ============================================
// FIREBASE CLOUD MESSAGING — handler de background del panel admin.
// Sin esto, los push al admin con la app cerrada no se mostraban (este SW
// no importaba el SDK y no había handler de background).
// ============================================
try {
    importScripts('/lib/firebase/9.1.2/firebase-app-compat.js');
    importScripts('/lib/firebase/9.1.2/firebase-messaging-compat.js');
} catch (localImportErr) {
    console.warn('[SW-Admin] Firebase SDK local no disponible, cayendo a gstatic:', localImportErr && localImportErr.message);
    importScripts('https://www.gstatic.com/firebasejs/9.1.2/firebase-app-compat.js');
    importScripts('https://www.gstatic.com/firebasejs/9.1.2/firebase-messaging-compat.js');
}

const firebaseConfig = {
    apiKey: "AIzaSyAjZuVIxNY-SrnihkyNVupZ8AhXX6qxAxY",
    authDomain: "saladejuegos-673fa.firebaseapp.com",
    projectId: "saladejuegos-673fa",
    storageBucket: "saladejuegos-673fa.firebasestorage.app",
    messagingSenderId: "553123191180",
    appId: "1:553123191180:web:277eb460ef78dab8525ea9",
    measurementId: "G-3ZJRT0NCTE"
};
firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

// Bump this version with every deploy so the admin PWA always loads fresh code.
const CACHE_VERSION = 'v90'; // v90: 👥 quiénes usan el mismo comprobante en varias apps · v89: 🔗 registro compartido — botón de forzar según el motivo, 🔓 Soltar dice bien si ya no la tiene nadie (#272b) · v88: 🔗 registro compartido entre apps — tarjeta en 🏛️ Bancos, estado en la bandeja, 🔓 Soltar y confirmación en Depositar (#272, réplica #251 de AUTOREEMBOLSOSjygactivo) · v87: 🪪 CBU por DNI — hasta 3 cuentas especiales con tope diario / mensual y rotación (#267, réplica #244) · v86: 🔌 CBU por DNI se prende en 🏛️ Bancos — Configuración (tarjeta 🪪 movida de COMANDOS) (#266, réplica #245) · v85: 🪪 CBU por DNI — la recorrida que el server corta muestra el motivo y no un "Listo" (#265c, réplica #242d) · v84: 🪪 CBU por DNI — tarjeta en COMANDOS, cartel "🏦 CBU ESPECIAL" en el chat y distintivo en Usuarios (#265, réplica #242 de AUTOREEMBOLSOSjygactivo) · v83: sorteos — 'Resuelto a mano', reabrir con el motivo del rechazo (#264c) · v82: sorteos — reabrir tarea rechazada, carga mínima que cuenta, sólo cargas del banco, textos por falla (#264b) · v81: sección 🏆 Sorteos + botón 'Explicación del sorteo' en el chat (#264) · v80: el bono general en el modal Depositar es solo informativo (no va al campo Bonificación) + el aviso del depósito muestra el bono que aplicó el sistema (#263b) // v79: 🎉 bono general de carga en COMANDOS (#263, réplica #267/#268/#270 de BUFFALOGIROX) // v78: correcciones de la auditoría del #262 (aviso 'SALIÓ POR', cuentas sin webhook marcadas, moneda/estado al fijar cuenta) // v77: ¿de qué CUENTA salen los retiros? (en uso / fija / la de más saldo), saldos por cuenta y botón 🏦 Elegir cuenta en cada retiro (#262, réplica #223 de AUTOREEMBOLSOSjygactivo) // v76: regalo a un jugador con bono activo → UNIFICAR / bono sin rollover / depósito (radios en Rollover GLOBAL) + tarjetas 'Regalos que 1girox muestra como Carga' y 'Bonos anteriores unificados' en Transacciones (#258–#261, réplica #236–#239 de CARGASGIROXactivo) · // v75: webhooks salientes — evento visita (#257) · // v74: retiros: candado anti pago doble entre cuentas/bancos, cartel de pago con banco y cuenta (SALE POR), cartel del retiro con VERIFICANDO / EN PROCESO / FALLADO, sacar una cuenta de la rotación (#253–#255, réplica #219–#221 de AUTOREEMBOLSOSjygactivo) // v73: cambiar la cuenta en uso desde cualquier pantalla + registro (#252) // v72: Finpro como segundo banco con API (hasta 3 cuentas) + 🏦 Bancos automáticos + 🔁 rotación automática de cuentas + barra única de cuentas en 🏦 Banco + pagar un retiro por el otro banco (#251, réplica #202–#216 de AUTOREEMBOLSOSjygactivo) // v71: sección propia 🏛️ Bancos — Configuración debajo de COMANDOS con todo lo de bancos (#250, réplica #224 de CARGASGIROXactivo) // v70: hasta 3 cuentas hgcash con cuenta ACTIVA rotable con un botón, cargas automáticas por todas/solo la en uso y pausa por cuenta (#249, réplica #223/#223b de CARGASGIROXactivo) // v69: #243 píxeles de Meta por publicista + webhooks salientes · v68: #242 alta por landing (cartel crear usuario) · v65: clases por capacidad de la plataforma (platform-noextras/norollover/nobalance) para PLATFORM_MODE=mijoker (#231) // v64: Reembolsos semanales: programar el primer aviso y repartir en tandas + 'Soltar la próxima tanda ahora' (#230) // v63: programar desde 'Redactar notificación' + calendario con TODAS las notificaciones (avisos push, lotes a mano, plantillas automáticas) (#191) // v62: 📅 Cronograma: campañas programadas, calendario mensual, tandas, rangos de días/fechas y comparativo semanal (réplica #190 de AUTOREEMBOLSOSjygactivo) // v61: tope propio por lote (% completo hasta $X + Y% del resto) (réplica #189 de AUTOREEMBOLSOSjygactivo) // v60: el secreto hgcash de AWS ya no se acepta si hay uno en el panel (#226). v59: bandeja: Reabrir también un 'Tomando…' colgado (#225) // v58: Equipos: probador 'a qué equipo/comunidad va este usuario' + detección por inicio sin separadores/acentos (#224) // v57: cards 'Cuenta hgcash conectada' (token+secreto desde el panel) y 'Reenviar los avisos a otras páginas' (#223 = #320/#326 del gemelo) // v56: COMANDOS marca los /sys_* que no son de este proyecto y deja borrarlos (#220) // v55: marca del panel → ADMIN GANAMOS (título, manifest, login) (#218) // v54: sección Reembolsos semanales por planilla + cartel 'Marcar como entregado' en el chat (#215) // v53: ayuda de Equipos: en el login sólo WhatsApp (#214) // v52: ayuda de la card Equipos (comunidad por equipo, general) (#213) // v51: card Equipos por inicio del usuario (WhatsApp/Telegram por equipo + general) (#212) // v50: card Recordatorios automáticos sin regalos (#209) // v49: ruleta: ventana rodante de 24 h (#208) // v48: sin referidos en modo manual (nav, filtro, stat) (#207) // v47: ruleta: lapso de días, giros por día y usuarios de prueba; se van los giros desde el panel (#200) // v46: Ruleta diaria: girar por un usuario (giro real de prueba) (#199) // v45: lotes: tope del % con la regla del bono app, horas para usar el bono tras canjear, resumen canjeó/cargó/venció por lote (#198, réplica #172/#173 del gemelo) // v44: Ruleta diaria con reclamos por tipo, acciones ✅ cargué / marcar aplicado (#197) // v43: GANAMOS sin reembolsos/VIP/rollover/saldo: clase platform-manual oculta nav, filtros, cards y campos (#196) // v42: sección Pendientes GANAMOS (modo manual sin API) + oculta saldos (#190) // v41: textos del bono automático en Depositar y banners (#189) // v40: premios/elegibilidad de la ruleta editables, regla del bono por instalar, sugerencia de bono en Depositar (#188) // v39: card Rollover GLOBAL de bonos + señales 🏦/🧾 en el banner multicuenta (#184) // v38: sección 🏦 Banco (bandeja en vivo, bajadas, cierre diario) + origen en Depositar (#183) // v37: card "Reembolso en vivo" en Config + categoría/filtro en Transacciones
const CACHE_NAME = 'admin-sala-' + CACHE_VERSION;

// Only pre-cache stable assets (icons rarely change).
const PRECACHE_URLS = [
    '/icons/icon-192x192.png',
    '/icons/icon-512x512.png'
];

// Main admin files that must always be fetched fresh from the network after a
// redeploy so admins never run stale admin.js code.
function isNetworkFirst(url) {
    return (
        url.includes('/adminprivado2026/') ||
        url.includes('admin.js') ||
        url.includes('admin.css') ||
        url.includes('manifest.json')
    );
}

// Verifica si una URL pertenece a Cloudflare u otros dominios de seguridad
// que NUNCA deben pasar por el caché del SW.
function isCloudflareOrSecurityUrl(url) {
    try {
        const parsed = new URL(url);
        return (
            parsed.hostname === 'challenges.cloudflare.com' ||
            parsed.hostname.endsWith('.cloudflare.com') ||
            parsed.pathname.startsWith('/cdn-cgi/')
        );
    } catch (e) {
        return false;
    }
}

// Instalación del Service Worker
self.addEventListener('install', (event) => {
    console.log('[SW-Admin] Instalando Service Worker', CACHE_VERSION);
    
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('[SW-Admin] Pre-cacheando recursos estables');
                return cache.addAll(PRECACHE_URLS);
            })
            .catch((err) => {
                console.log('[SW-Admin] Error al pre-cachear:', err);
            })
    );
    
    self.skipWaiting();
});

// Activación del Service Worker
self.addEventListener('activate', (event) => {
    console.log('[SW-Admin] Service Worker activado', CACHE_VERSION);
    
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('[SW-Admin] Eliminando cache antiguo:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    
    self.clients.claim();
});

// Interceptar fetch requests
self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') {
        return;
    }

    const url = event.request.url;

    // CLOUDFLARE FIX: nunca interceptar navigation requests.
    // Igual que en firebase-messaging-sw.js: si el SW intercepta una
    // navegación y Cloudflare redirige a challenges.cloudflare.com,
    // el challenge falla porque la respuesta se sirve en el contexto URL
    // incorrecto. Dejando pasar las navegaciones, el challenge se resuelve
    // correctamente y la pantalla de "red incompatible" desaparece.
    if (event.request.mode === 'navigate') {
        console.log('[SW-Admin] Navigation request - pasando al navegador nativo:', url);
        return;
    }

    // Excluir URLs de Cloudflare y seguridad.
    if (isCloudflareOrSecurityUrl(url)) {
        console.log('[SW-Admin] URL de seguridad excluida del caché:', url);
        return;
    }

    if (url.includes('/api/') || 
        url.includes('/socket.io/')) {
        return;
    }

    if (isNetworkFirst(url)) {
        // Network-first con `cache: 'no-store'`: ignora el caché HTTP del
        // navegador para que admin.js / index.html / admin.css siempre lleguen
        // frescos del servidor tras un deploy (el caché del SW queda solo como
        // respaldo offline).
        event.respondWith(
            fetch(event.request, { cache: 'no-store' })
                .then((response) => {
                    if (response && response.status === 200 && response.type === 'basic') {
                        // Only cache same-origin ('basic') responses.
                        // Opaque cross-origin responses are excluded intentionally
                        // to avoid caching errors or security issues.
                        const responseToCache = response.clone();
                        caches.open(CACHE_NAME).then((cache) => {
                            cache.put(event.request, responseToCache);
                        });
                    }
                    return response;
                })
                .catch(() => {
                    console.log('[SW-Admin] Red no disponible, buscando en caché:', url);
                    return caches.match(event.request);
                })
        );
    } else {
        // Cache-first for icons and other stable assets.
        event.respondWith(
            caches.match(event.request)
                .then((response) => {
                    if (response) {
                        return response;
                    }
                    return fetch(event.request)
                        .then((networkResponse) => {
                            if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
                                return networkResponse;
                            }
                            const responseToCache = networkResponse.clone();
                            caches.open(CACHE_NAME)
                                .then((cache) => {
                                    cache.put(event.request, responseToCache);
                                });
                            return networkResponse;
                        });
                })
                .catch(() => undefined)
        );
    }
});

// Notificaciones en background del panel admin (FCM SDK). Cuando el admin
// tiene la app cerrada, FCM entrega el mensaje acá y se muestra la notif.
messaging.onBackgroundMessage((payload) => {
    console.log('[SW-Admin] Notificación en background:', payload);
    const notif = (payload && payload.notification) || {};
    const webNotif = (payload && payload.webpush && payload.webpush.notification) || {};
    const data = (payload && payload.data) || {};
    const title = notif.title || webNotif.title || 'Panel Admin';
    const body = notif.body || webNotif.body || 'Tenés una notificación nueva';
    const icon = notif.icon || webNotif.icon || '/icons/icon-192x192.png';
    return self.registration.showNotification(title, {
        body: body,
        icon: icon,
        badge: '/icons/icon-192x192.png',
        tag: data.tag || 'admin-notification',
        data: data,
        vibrate: [200, 100, 200]
    });
});

// Manejar click en notificación
self.addEventListener('notificationclick', (event) => {
    console.log('[SW-Admin] Click en notificación:', event);
    
    event.notification.close();
    
    const notificationData = event.notification.data;
    let url = '/adminprivado2026/';
    
    if (notificationData && notificationData.url) {
        url = notificationData.url;
    }
    
    if (event.action === 'close') {
        return;
    }
    
    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true })
            .then((clientList) => {
                for (const client of clientList) {
                    if (client.url.includes('/adminprivado2026/') && 'focus' in client) {
                        return client.focus();
                    }
                }
                if (clients.openWindow) {
                    return clients.openWindow(url);
                }
            })
    );
});

// Escuchar mensajes desde la app
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
    // NOTA: el handler SHOW_NOTIFICATION fue removido junto con el handler
    // 'push' manual. La app admin no postMessage-ea al SW para mostrar
    // notificaciones; usa el SDK FCM (background) o muestra UI in-app
    // (foreground). Este listener solo gestiona SKIP_WAITING.
});

console.log('[SW-Admin] Service Worker cargado', CACHE_VERSION);

