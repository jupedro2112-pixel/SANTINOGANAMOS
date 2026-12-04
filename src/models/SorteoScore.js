// #915: puntaje de un jugador en un sorteo y período (lo recalcula `_sorteoTick` cada 20 min con lo que informe la plataforma: lo apostado del período donde hay stats; si no, sólo las cargas).
// Entran TODOS los clientes con al menos una carga real en el período (ranking "del general"); `joined` dice si está anotado (sólo los
// anotados pueden ganar). Único por (key, periodKey, userId).
const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  key: { type: String, required: true },
  periodKey: { type: String, required: true },    // mensual: 'YYYY-MM' · gran: 'YYYY-MM-DD_YYYY-MM-DD'
  userId: { type: String, required: true },
  username: { type: String, required: true },
  points: { type: Number, default: 0 },           // total (base + extras)
  basePts: { type: Number, default: 0 },          // por lo apostado con plata real
  dayPts: { type: Number, default: 0 },           // gran: +N por cada día con cargas >= mínimo
  missionPts: { type: Number, default: 0 },       // gran: +% por semanas con misiones
  weekPts: { type: Number, default: 0 },          // #981: +N por cada semana con K días con carga
  wageredCounted: { type: Number, default: 0 },   // #981: apostado que contó (con el techo diario)
  activeWeeks: { type: Number, default: 0 },
  streakWeeks: { type: Number, default: 0 },
  cum: { type: mongoose.Schema.Types.Mixed, default: null }, // #981: { 'YYYY-MM-DD': apostado acumulado del período a ese día } ⇒ apuesta por día
  tickets: { type: Number, default: 0 },          // #981: tickets emitidos (total) y por origen
  ticketsPlay: { type: Number, default: 0 },
  ticketsDays: { type: Number, default: 0 },
  ticketsMilestones: { type: Number, default: 0 },
  wagered: { type: Number, default: 0 },          // apostado bruto (stats)
  realShare: { type: Number, default: 1 },        // cargas / (cargas + bono otorgado) del período
  deposits: { type: Number, default: 0 },         // cantidad de cargas reales en el período QUE CUENTAN (#264c: sin stats, sólo las de `dayDepositMin` o más; `depositTotal`, días y primera carga salen de esas mismas)
  depositTotal: { type: Number, default: 0 },
  depositDays: { type: Number, default: 0 },      // días con cargas >= mínimo (gran)
  missionWeeks: { type: Number, default: 0 },
  joined: { type: Boolean, default: false },
  eligible: { type: Boolean, default: false },    // anotado + carga real en el período
  firstDepositAt: { type: Date, default: null },  // desempate
  updatedAt: { type: Date, default: Date.now }
});
schema.index({ key: 1, periodKey: 1, userId: 1 }, { unique: true });
// #264c: los dos índices del ranking terminan en `userId`, IGUAL que `sorteosRules.rankOrder` (si el índice no cubre el orden completo,
// Mongo ordena en memoria). Reemplazan a las definiciones sin `userId` del #264/#264b: Mongoose (autoIndex) CREA los nuevos y NO borra
// los viejos; como Sorteos nunca se desplegó, no deberían existir. Si existieran, quedan sin uso (inofensivos) y se pueden borrar a mano.
schema.index({ key: 1, periodKey: 1, points: -1, depositTotal: -1, firstDepositAt: 1, userId: 1 }); // orden SIN stats (manual / mijoker)
schema.index({ key: 1, periodKey: 1, points: -1, wagered: -1, firstDepositAt: 1, userId: 1 }); // orden con stats (girox)
module.exports = mongoose.models['SorteoScore'] || mongoose.model('SorteoScore', schema);
