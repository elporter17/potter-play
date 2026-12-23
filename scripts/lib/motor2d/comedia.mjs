// Lo que la comedia (tipo «sketch») agrega al personaje articulado: cara grande y expresiva, manos con dedos, objetos
// de mano, emoticonos dibujados (gota, enojo, duda…) y rayas de impacto. Todo se dibuja en código. Solo se usa con
// personajes en estilo cómico (S.comico); las series de suspenso no pasan por aquí.
import { Path2D } from '@napi-rs/canvas';
import { W, H, PI2, clamp, lerp, ease, tono, mezcla, azar } from './util.mjs';

const TRAZO = 'rgba(38,22,20,0.95)';

/* ---------- cara ---------- */
// Medidas de la cara cómica en unidades del personaje (las usan también los lentes, el bigote y las arrugas)
export function medidasCara(w, h, g) {
  const rx = w * 0.17, ry = h * 0.165, fx = g * w * 0.2;
  return { fx, eyY: -h * 0.05, rx, ry, ew: rx / 1.2, eh: ry / 1.4, ny: h * 0.14, mx: fx * 0.95 + g * 1.5, my: h * 0.3,
    ojos: [{ x: fx + w * 0.185 * (1 - 0.45 * g), s: 1 - 0.16 * g, n: true }, { x: fx - w * 0.185 * (1 - 0.1 * g), s: 1 - 0.34 * g, n: false }] };
}
export function caraComica(ctx, S, Q, F, M, { w, h, piel, t }) {
  const g = Q.giro, f = S.genero === 'f';
  // Rubor
  if (F.rubor > 0.02) { ctx.fillStyle = `rgba(232,80,80,${0.4 * F.rubor})`; for (const o of M.ojos) { ctx.beginPath(); ctx.ellipse(o.x + (o.n ? 1 : -1) * w * 0.06, h * 0.17, w * 0.1 * o.s, h * 0.055, 0, 0, PI2); ctx.fill(); } }
  for (const o of M.ojos) {
    const sgn = o.n ? 1 : -1, k = 1 + (F.ojo || 0), rx = M.rx * o.s * (0.5 + 0.5 * k), ry = M.ry * k;
    const cierre = clamp(Math.max(F.parpado, 0) + (1 - Math.max(F.parpado, 0)) * F.parpadeo + (o.n ? 0 : F.guino || 0), 0, 1), inf = clamp(F.inferior);
    ctx.save(); ctx.translate(o.x, M.eyY);
    const ojo = new Path2D(); ojo.ellipse(0, 0, rx, ry, 0, 0, PI2);
    if (cierre > 0.93) { // cerrado: una curva
      ctx.strokeStyle = TRAZO; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; const c = F.boca > 0.4 ? -1 : 1; ctx.beginPath(); ctx.moveTo(-rx, ry * 0.25); ctx.quadraticCurveTo(0, ry * (0.25 + 0.75 * c), rx, ry * 0.25); ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff'; ctx.fill(ojo);
      ctx.save(); ctx.clip(ojo);
      const px = (F.mirada?.[0] ?? 0) * rx * 0.46 + g * rx * 0.12, py = (F.mirada?.[1] ?? 0) * ry * 0.42 + cierre * ry * 0.22, r = Math.min(rx, ry) * 0.56 * lerp(0.72, 1, clamp(F.pupila));
      ctx.fillStyle = S.ojos; ctx.beginPath(); ctx.arc(px, py, r, 0, PI2); ctx.fill();
      ctx.fillStyle = '#120c0c'; ctx.beginPath(); ctx.arc(px, py, r * 0.68, 0, PI2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px + r * 0.36, py - r * 0.4, r * 0.28, 0, PI2); ctx.fill();
      // Párpados: el de arriba se inclina con el ceño (enojo hacia dentro, pena hacia fuera)
      const yp = -ry + 2 * ry * cierre * 0.86, inc = clamp(F.cejaIn, -1, 1) * ry * 0.42, yi = yp - inc, ye = yp + inc * 0.7;
      ctx.fillStyle = tono(piel, -0.1); ctx.strokeStyle = TRAZO; ctx.lineWidth = 1.2;
      if (cierre > 0.02 || F.cejaIn < -0.2) { ctx.beginPath(); ctx.moveTo(-sgn * rx * 1.3, yi); ctx.lineTo(sgn * rx * 1.3, ye); ctx.lineTo(sgn * rx * 1.4, -ry * 2.5); ctx.lineTo(-sgn * rx * 1.4, -ry * 2.5); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      if (inf > 0.04) { ctx.beginPath(); ctx.moveTo(-rx * 1.3, ry * (1 - inf * 0.7)); ctx.quadraticCurveTo(0, ry * (0.8 - inf), rx * 1.3, ry * (1 - inf * 0.7)); ctx.lineTo(rx * 1.3, ry * 2); ctx.lineTo(-rx * 1.3, ry * 2); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.restore();
      ctx.strokeStyle = TRAZO; ctx.lineWidth = 1.15; ctx.stroke(ojo);
    }
    if (f) { ctx.strokeStyle = TRAZO; ctx.lineWidth = 1.1; ctx.lineCap = 'round'; for (const a of [0.12, 0.42]) { const ax = sgn * rx * Math.cos(a), ay = -ry * Math.sin(a) - ry * 0.12 + (cierre > 0.93 ? ry * 0.4 : 0); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + sgn * 2.4, ay - 1.9); ctx.stroke(); } }
    if (S.accesorios.has('ojeras')) { ctx.strokeStyle = 'rgba(90,50,80,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, ry * 0.5, rx * 0.95, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke(); }
    if (S.accesorios.has('arrugas')) { ctx.strokeStyle = 'rgba(90,50,40,0.45)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(sgn * rx * 1.2, 0.5); ctx.lineTo(sgn * rx * 1.55, -0.6); ctx.moveTo(sgn * rx * 1.2, 2); ctx.lineTo(sgn * rx * 1.55, 2.8); ctx.stroke(); }
    // Ceja gruesa
    const cin = F.cejaIn + (o.n ? 0 : F.asim), cout = F.cejaOut + (o.n ? 0 : F.asim * 0.8), by = -ry - 3.2;
    ctx.strokeStyle = tono(S.pelo.color, S.edad === 'mayor' ? -0.25 : -0.15); ctx.lineWidth = f ? 1.7 : 2.7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-sgn * rx * 0.85, by - cin * 3.4); ctx.quadraticCurveTo(sgn * rx * 0.1, by - 1.6 - (cin + cout) * 2, sgn * rx * 1.12, by - cout * 3.4 + 1); ctx.stroke();
    ctx.restore();
  }
  // Nariz redonda
  const nx = M.fx + g * w * 0.13; ctx.fillStyle = tono(piel, -0.09); ctx.strokeStyle = TRAZO; ctx.lineWidth = 0.95;
  ctx.beginPath(); ctx.ellipse(nx, M.ny - 0.6, w * (f ? 0.055 : 0.075), h * (f ? 0.045 : 0.058), 0, 0, PI2); ctx.fill(); ctx.beginPath(); ctx.ellipse(nx, M.ny - 0.6, w * (f ? 0.055 : 0.075), h * (f ? 0.045 : 0.058), 0, -0.25, Math.PI + 0.25); ctx.stroke();
  // Boca: visema × volumen real de la voz, con dientes y lengua
  const ab = clamp(F.abre + (F.habla?.abre || 0), 0, 1.1), vis = F.habla?.visema || 'reposo';
  const VS = { A: [1.02, 1], E: [1.2, 0.62], I: [1.15, 0.45], O: [0.7, 1], U: [0.5, 0.72], M: [0.95, 0.04], F: [0.95, 0.2], reposo: [1, 0.8] }[vis] || [1, 0.8];
  const mw = w * 0.19 * (1 - 0.22 * g) * VS[0] * (1 + 0.25 * Math.max(0, F.boca)), mh = h * 0.25 * ab * VS[1], cv = F.boca * 3.4, lad = (F.ladeada || 0) * 3;
  ctx.save(); ctx.translate(M.mx, M.my); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (mh > 1.1) {
    const p = new Path2D(); p.moveTo(-mw, -cv * 0.45); p.quadraticCurveTo(0, -mh * 0.32 + cv * 0.35, mw, -cv * 0.45 - lad);
    p.bezierCurveTo(mw * 0.95, mh * 0.95 + cv * 0.3, -mw * 0.95, mh * 0.95 + cv * 0.3, -mw, -cv * 0.45); p.closePath();
    ctx.fillStyle = '#5b1420'; ctx.fill(p); ctx.save(); ctx.clip(p);
    ctx.fillStyle = '#e5636b'; ctx.beginPath(); ctx.ellipse(0, mh * 0.85 + cv * 0.2, mw * 0.62, mh * 0.42, 0, 0, PI2); ctx.fill();
    if (vis !== 'U') { ctx.fillStyle = '#fff'; ctx.fillRect(-mw, -mh, mw * 2, mh * 1.02 + cv * 0.1 - mh * 0.02 + Math.min(1.6, mh * 0.14)); }
    ctx.restore(); ctx.strokeStyle = f ? '#a8323c' : TRAZO; ctx.lineWidth = f ? 1.6 : 1.25; ctx.stroke(p);
  } else if (F.dientes > 0.5) { // sonrisa apretada con todos los dientes («¿yo? nada»)
    const p = new Path2D(); p.moveTo(-mw * 1.15, -cv * 0.4 - 1.6); p.quadraticCurveTo(0, cv * 0.5 - 1.6, mw * 1.15, -cv * 0.4 - 1.6 - lad); p.lineTo(mw * 1.05, 2.6 - cv * 0.2 - lad); p.quadraticCurveTo(0, 4 + cv * 0.6, -mw * 1.05, 2.6 - cv * 0.2); p.closePath();
    ctx.fillStyle = '#fff'; ctx.fill(p); ctx.strokeStyle = TRAZO; ctx.lineWidth = 1.25; ctx.stroke(p); ctx.save(); ctx.clip(p); ctx.lineWidth = 0.6; ctx.beginPath(); for (let i = -3; i <= 3; i++) { ctx.moveTo(i * mw * 0.32, -8); ctx.lineTo(i * mw * 0.32, 9); } ctx.moveTo(-mw * 1.2, 0.6 + cv * 0.1); ctx.quadraticCurveTo(0, 1.4 + cv * 0.5, mw * 1.2, 0.6 + cv * 0.1 - lad); ctx.stroke(); ctx.restore();
  } else {
    ctx.strokeStyle = f ? '#b03a44' : TRAZO; ctx.lineWidth = f ? 1.9 : 1.6; ctx.beginPath(); ctx.moveTo(-mw, -cv * 0.5); ctx.quadraticCurveTo(0, cv * 0.85, mw, -cv * 0.5 - lad); ctx.stroke();
    if (F.ladeada > 0.3) { ctx.lineWidth = 1.1; ctx.strokeStyle = TRAZO; ctx.beginPath(); ctx.arc(mw + 1, -cv * 0.5 - lad, 2, -0.9, 0.9); ctx.stroke(); }
  }
  ctx.restore();
  void t; void mezcla;
}

/* ---------- mano con dedos ---------- */
export function manoComica(ctx, Hp, Ep, tipo, color, lado) {
  const an = Math.atan2(Hp[1] - Ep[1], Hp[0] - Ep[0]); ctx.save(); ctx.translate(Hp[0], Hp[1]); ctx.rotate(an); ctx.scale(1.22, 1.22); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const dedo = (x0, y0, x1, y1, r = 1.55) => { ctx.strokeStyle = TRAZO; ctx.lineWidth = r * 2 + 1.5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
  const relleno = (x0, y0, x1, y1, r = 1.55) => { ctx.strokeStyle = color; ctx.lineWidth = r * 2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
  const D = tipo === 'abierta' ? [[4, -2.6, 9.5, -4.6], [4.5, -0.9, 11, -1.4], [4.5, 0.9, 10.6, 1.6], [2, 2.6, 5.4, 6.2]] : tipo === 'señala' ? [[4, -1.6, 12.5, -1.8], [2, 2.6, 5, 4]] : [];
  for (const d of D) dedo(...d);
  ctx.fillStyle = color; ctx.strokeStyle = TRAZO; ctx.lineWidth = 0.8; ctx.beginPath(); if (tipo === 'agarra') ctx.roundRect(-0.6, -4.2, 8.2, 8.4, 3.4); else ctx.ellipse(2.4, 0, 4.4, 4, 0, 0, PI2); ctx.fill(); ctx.stroke();
  for (const d of D) relleno(...d);
  if (tipo === 'puño' || tipo === 'agarra') { ctx.strokeStyle = 'rgba(38,22,20,0.55)'; ctx.lineWidth = 0.7; for (const y of [-1.6, 0.2, 2]) { ctx.beginPath(); ctx.moveTo(3.6, y); ctx.lineTo(6.6, y); ctx.stroke(); } }
  void lado; ctx.restore();
}

/* ---------- objetos de mano ---------- */
export const OBJETOS_MANO = ['telefono', 'huevos', 'cuaderno', 'yuca', 'billete', 'papel', 'lonchera', 'bolsa'];
// Se dibujan derechos (no giran con la mano). Devuelve true si lo dibujó.
export function objetoComico(ctx, nombre, Hp, sx) {
  if (!['huevos', 'cuaderno', 'yuca', 'billete', 'papel', 'lonchera', 'bolsa'].includes(nombre)) return false;
  ctx.save(); ctx.translate(Hp[0] + 2, Hp[1]); ctx.strokeStyle = TRAZO; ctx.lineWidth = 0.9; ctx.lineJoin = 'round';
  if (nombre === 'huevos') { // cartón de huevos visto de frente
    ctx.fillStyle = '#fff4e2'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(-12 + i * 5, -7.5, 2.7, 3.8, 0, 0, PI2); ctx.fill(); ctx.stroke(); } ctx.fillStyle = '#b79b78'; ctx.beginPath(); ctx.moveTo(-16, -6); for (let i = 0; i < 6; i++) ctx.quadraticCurveTo(-13.5 + i * 5.3, -3, -10.7 + i * 5.3, -6); ctx.lineTo(14, 2.5); ctx.lineTo(-14, 2.5); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (nombre === 'cuaderno') { // cuaderno del fiado, gordo de hojas
    ctx.rotate(-0.1); ctx.fillStyle = '#f7f1df'; ctx.fillRect(-9, -21, 23, 26); ctx.strokeRect(-9, -21, 23, 26); ctx.fillStyle = '#d3403c'; ctx.beginPath(); ctx.roundRect(-11, -23, 22, 28, 1.5); ctx.fill(); ctx.stroke();
    ctx.save(); if (sx < 0) { ctx.translate(0, 0); ctx.scale(-1, 1); } ctx.fillStyle = '#fff'; ctx.fillRect(-7.5, -17.5, 15, 7); ctx.fillStyle = '#2a1a18'; ctx.font = '900 5px Montserrat'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('FIADO', 0, -13.7); ctx.restore();
  } else if (nombre === 'yuca') { ctx.rotate(-1.15); ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.moveTo(-13, -2.5); ctx.quadraticCurveTo(4, -8, 25, -3.4); ctx.quadraticCurveTo(31, 0, 25, 3); ctx.quadraticCurveTo(4, 7, -13, 2.5); ctx.quadraticCurveTo(-17, 0, -13, -2.5); ctx.fill(); ctx.stroke(); ctx.strokeStyle = 'rgba(60,34,18,0.7)'; ctx.lineWidth = 0.7; for (const x of [-6, 2, 11, 19]) { ctx.beginPath(); ctx.moveTo(x, -4); ctx.quadraticCurveTo(x + 2, 0, x, 4); ctx.stroke(); } ctx.fillStyle = '#f6ead2'; ctx.beginPath(); ctx.ellipse(-14, 0, 1.6, 2.8, 0, 0, PI2); ctx.fill(); ctx.stroke();
  } else if (nombre === 'billete') { ctx.rotate(-0.2); ctx.fillStyle = '#7fc08a'; ctx.fillRect(-4, -9, 20, 10); ctx.strokeRect(-4, -9, 20, 10); ctx.beginPath(); ctx.arc(6, -4, 2.8, 0, PI2); ctx.stroke();
  } else if (nombre === 'papel') { ctx.rotate(0.06); ctx.fillStyle = '#fffdf6'; ctx.fillRect(-6, -20, 17, 23); ctx.strokeRect(-6, -20, 17, 23); ctx.strokeStyle = 'rgba(60,60,80,0.6)'; ctx.lineWidth = 0.7; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-3.5, -16.5 + i * 3); ctx.lineTo(8.5 - (i % 3) * 2.5, -16.5 + i * 3); ctx.stroke(); }
  } else if (nombre === 'lonchera') { ctx.fillStyle = '#e8b23a'; ctx.beginPath(); ctx.roundRect(-11, 3, 24, 16, 2.5); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#3f8f7d'; ctx.fillRect(-11, 8, 24, 3); ctx.beginPath(); ctx.arc(1, 4, 6, Math.PI, PI2); ctx.stroke();
  } else if (nombre === 'bolsa') { ctx.fillStyle = 'rgba(245,250,255,0.9)'; ctx.beginPath(); ctx.moveTo(-3, 0); ctx.quadraticCurveTo(-13, 12, -9, 24); ctx.lineTo(12, 24); ctx.quadraticCurveTo(15, 12, 5, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.restore(); return true;
}

/* ---------- emoticonos junto a la cabeza ---------- */
export const EMOTES = ['gota', 'enojo', 'duda', 'sorpresa', 'idea', 'puntos', 'corazon', 'mareo', 'sueño'];
// (x, y) = centro de la cabeza en el mundo; u = píxeles por unidad; k = 0–1 de su duración
export function emote(ctx, nombre, x, y, u, lado, d, dur) {
  const pop = d < 0.16 ? ease(d / 0.16) * 1.15 : 1, sale = clamp((dur - d) / 0.15); if (sale <= 0) return;
  ctx.save(); ctx.translate(x + lado * 22 * u, y - 19 * u); ctx.scale(pop * u, pop * u); ctx.globalAlpha *= sale; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = TRAZO; ctx.lineWidth = 1.1;
  if (nombre === 'gota') { ctx.translate(-lado * 6, 4 + Math.min(d, 1) * 5); ctx.fillStyle = '#7fd0f5'; ctx.beginPath(); ctx.moveTo(0, -7); ctx.bezierCurveTo(6, 0, 4.5, 6, 0, 6); ctx.bezierCurveTo(-4.5, 6, -6, 0, 0, -7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-1.6, 1.6, 0.9, 1.8, 0.3, 0, PI2); ctx.fill(); }
  else if (nombre === 'enojo') { ctx.rotate(0.1 * Math.sin(d * 20)); ctx.strokeStyle = '#e02a2a'; ctx.lineWidth = 2.4; for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(i * Math.PI / 2 + 0.3); ctx.beginPath(); ctx.moveTo(2, -7.5); ctx.quadraticCurveTo(2, -2, 7.5, -2); ctx.stroke(); ctx.restore(); } }
  else if (nombre === 'duda' || nombre === 'sorpresa') { ctx.rotate(lado * 0.2 + 0.06 * Math.sin(d * 12)); ctx.font = '900 21px Montserrat'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const tx = nombre === 'duda' ? '?' : '!'; ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.strokeText(tx, 0, 0); ctx.fillStyle = nombre === 'duda' ? '#2f6fdb' : '#e02a2a'; ctx.fillText(tx, 0, 0); }
  else if (nombre === 'idea') { ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(0, -2, 6, 0, PI2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#b9bec7'; ctx.fillRect(-2.6, 4, 5.2, 4); ctx.strokeRect(-2.6, 4, 5.2, 4); ctx.strokeStyle = '#ffb800'; ctx.lineWidth = 1.5; for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 8.5, -2 + Math.sin(a) * 8.5); ctx.lineTo(Math.cos(a) * 11.5, -2 + Math.sin(a) * 11.5); ctx.stroke(); } }
  else if (nombre === 'puntos') { const n = Math.min(3, 1 + Math.floor(d / 0.28)); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-12, -7, 24, 13, 6.5); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#2a1a18'; for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(-6 + i * 6, -0.5, 1.8, 0, PI2); ctx.fill(); } }
  else if (nombre === 'corazon') { ctx.scale(1 + 0.12 * Math.sin(d * 14), 1 + 0.12 * Math.sin(d * 14)); ctx.fillStyle = '#ef3f63'; ctx.beginPath(); ctx.moveTo(0, 7); ctx.bezierCurveTo(-11, -1, -6, -9, 0, -3.5); ctx.bezierCurveTo(6, -9, 11, -1, 0, 7); ctx.fill(); ctx.stroke(); }
  else if (nombre === 'mareo') { ctx.strokeStyle = '#7a4fc0'; ctx.lineWidth = 1.7; ctx.rotate(d * 5); ctx.beginPath(); for (let a = 0; a < 14; a += 0.3) ctx.lineTo(Math.cos(a) * a * 0.55, Math.sin(a) * a * 0.55); ctx.stroke(); }
  else if (nombre === 'sueño') { ctx.font = '900 13px Montserrat'; ctx.textAlign = 'center'; for (let i = 0; i < 3; i++) { const f = (d * 0.7 + i / 3) % 1; ctx.globalAlpha = sale * Math.sin(f * Math.PI); ctx.lineWidth = 3.4; ctx.strokeStyle = '#fff'; ctx.strokeText('Z', f * 12 - 4, 6 - f * 22); ctx.fillStyle = '#3c63c9'; ctx.fillText('Z', f * 12 - 4, 6 - f * 22); } }
  ctx.restore();
}

/* ---------- pantalla ---------- */
// Rayas de impacto que salen del borde hacia la cara (zoom del remate). k = 0–1, foco en píxeles de pantalla
export function rayasImpacto(c, foco, k, cuadro) {
  if (k <= 0) return; const r = azar(1 + Math.floor(cuadro / 2) % 5); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.translate(foco[0], foco[1]); c.fillStyle = `rgba(255,255,255,${0.8 * k})`;
  for (let i = 0; i < 44; i++) { const a = i / 44 * PI2 + r() * 0.12, r0 = 560 + r() * 240, an = 0.008 + r() * 0.022; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * 1.15); c.lineTo(Math.cos(a - an) * 2200, Math.sin(a - an) * 2200); c.lineTo(Math.cos(a + an) * 2200, Math.sin(a + an) * 2200); c.closePath(); c.fill(); }
  c.restore(); void W; void H;
}
