// Insertos a pantalla completa: primer plano de un celular (bloqueo con notificación, llamada entrante, llamada en
// curso). Se dibujan en coordenadas de pantalla, con todo lo importante entre y = 200 y 1200 (debajo van los subtítulos).
// Escena: { "inserto": { "tipo": "celular", "pantalla": "bloqueo|llamando|en_llamada", "nombre": "Yo", "hora": "3:17",
//           "aviso": "Llamada perdida", "mano": "daniel", "vibra": true, "sobre": "mesa|cama" } }
// Acción: { "pantalla": "en_llamada" } cambia la pantalla en ese momento (el contador arranca ahí).
import { W, H, PI2, clamp, ease, azar, tono } from './util.mjs';

export const PANTALLAS = ['bloqueo', 'llamando', 'en_llamada'];
const CX = 540, CY = 700, PW = 470, PH = 960;

function fondo(ctx, sobre, t) {
  if (sobre === 'mesa') { const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1a130e'); g.addColorStop(1, '#0b0806'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const r = azar(5); ctx.strokeStyle = 'rgba(70,50,35,0.35)'; ctx.lineWidth = 3; for (let i = 0; i < 26; i++) { const y = r() * H; ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(W * 0.3, y + (r() - 0.5) * 60, W * 0.7, y + (r() - 0.5) * 60, W, y + (r() - 0.5) * 40); ctx.stroke(); } }
  else { const g = ctx.createRadialGradient(CX, CY, 100, CX, CY, 1100); g.addColorStop(0, '#1a2133'); g.addColorStop(1, '#05070c'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const r = azar(9); ctx.strokeStyle = 'rgba(120,140,180,0.08)'; ctx.lineWidth = 26; for (let i = 0; i < 9; i++) { const y = r() * H; ctx.beginPath(); ctx.moveTo(-50, y); ctx.quadraticCurveTo(W / 2, y + (r() - 0.5) * 300, W + 50, y + (r() - 0.5) * 200); ctx.stroke(); } }
  // Bokeh muy tenue (el reloj rojo y la ventana fuera de foco)
  for (const [x, y, rr, c] of [[150, 260, 90, 'rgba(255,40,40,0.10)'], [920, 1500, 140, 'rgba(120,160,230,0.08)'], [880, 330, 60, 'rgba(120,160,230,0.07)']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y + Math.sin(t * 0.4) * 6, rr, 0, PI2); ctx.fill(); }
}
function telefonoIcono(ctx, x, y, s, rot = 0) { // auricular dibujado (sin emoji)
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.fillStyle = '#fff'; ctx.beginPath();
  ctx.moveTo(-14, -10); ctx.quadraticCurveTo(-16, -16, -10, -18); ctx.lineTo(-4, -14); ctx.quadraticCurveTo(-1, -11, -4, -7); ctx.lineTo(-7, -4); ctx.quadraticCurveTo(-2, 4, 4, 7); ctx.lineTo(7, 4); ctx.quadraticCurveTo(11, 1, 14, 4); ctx.lineTo(18, 10); ctx.quadraticCurveTo(16, 16, 10, 14); ctx.quadraticCurveTo(-10, 8, -14, -10); ctx.fill(); ctx.restore();
}
function texto(ctx, s, x, y, size, color = '#fff', peso = 800, alfa = 1) { ctx.save(); ctx.globalAlpha = alfa; ctx.font = `${peso} ${size}px Montserrat`; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); ctx.restore(); }
function manoAtras(ctx, piel) { // palma y manga (detrás del celular)
  const sk = tono(piel || '#b88d6c', -0.38); ctx.save(); ctx.strokeStyle = 'rgba(8,10,18,0.9)'; ctx.lineWidth = 5;
  ctx.fillStyle = sk; ctx.beginPath(); ctx.moveTo(CX - 150, 1920); ctx.quadraticCurveTo(CX - 190, 1330, CX - 120, 1120); ctx.lineTo(CX + 150, 1120); ctx.quadraticCurveTo(CX + 210, 1330, CX + 170, 1920); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2f3644'; ctx.beginPath(); ctx.moveTo(CX - 200, 1920); ctx.quadraticCurveTo(CX - 200, 1640, CX - 160, 1560); ctx.lineTo(CX + 190, 1560); ctx.quadraticCurveTo(CX + 230, 1640, CX + 230, 1920); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}
function manoDelante(ctx, piel) { // pulgar a la izquierda y yemas de los dedos a la derecha, sobre el borde
  const sk = tono(piel || '#b88d6c', -0.3), os = tono(piel || '#b88d6c', -0.5); ctx.save(); ctx.strokeStyle = 'rgba(8,10,18,0.9)'; ctx.lineWidth = 4;
  ctx.fillStyle = sk; ctx.beginPath(); ctx.moveTo(CX - PW / 2 - 30, 1320); ctx.quadraticCurveTo(CX - PW / 2 - 52, 1130, CX - PW / 2 - 6, 1040); ctx.quadraticCurveTo(CX - PW / 2 + 22, 1016, CX - PW / 2 + 26, 1050); ctx.quadraticCurveTo(CX - PW / 2 + 14, 1150, CX - PW / 2 + 34, 1320); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = os; ctx.beginPath(); ctx.ellipse(CX - PW / 2 + 8, 1052, 10, 14, 0.3, 0, PI2); ctx.fill(); // uña
  for (const [y, l] of [[880, 34], [990, 38], [1095, 34]]) { ctx.fillStyle = sk; ctx.beginPath(); ctx.roundRect(CX + PW / 2 - 6, y, l, 86, [6, 30, 30, 6]); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}

// estado: { pantalla, desde (s en que cambió), piel }
export function dibujarInserto(ctx, I, ts, t, estado = {}) {
  const pant = estado.pantalla || I.pantalla || 'bloqueo', dt = ts - (estado.desde ?? 0);
  const vibra = I.vibra && pant !== 'en_llamada' && (ts % 1.3) < 0.55, z = 1 + 0.025 * ts + (I.acercar || 0) * ts * 0.02;
  ctx.save(); fondo(ctx, I.sobre, t);
  ctx.translate(W / 2, H * 0.4); ctx.scale(z, z); ctx.translate(-W / 2, -H * 0.4);
  if (vibra) ctx.translate(Math.sin(t * 90) * 7, Math.cos(t * 77) * 3);
  // Brillo de la pantalla sobre lo que la rodea
  const gl = ctx.createRadialGradient(CX, CY, PW * 0.3, CX, CY, PH * 0.95); gl.addColorStop(0, 'rgba(120,170,255,0.30)'); gl.addColorStop(1, 'rgba(120,170,255,0)'); ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
  if (I.mano) manoAtras(ctx, estado.piel);
  // Cuerpo del celular
  ctx.fillStyle = '#07080a'; ctx.beginPath(); ctx.roundRect(CX - PW / 2 - 14, CY - PH / 2 - 14, PW + 28, PH + 28, 70); ctx.fill(); ctx.strokeStyle = '#2b2f37'; ctx.lineWidth = 4; ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.roundRect(CX - PW / 2, CY - PH / 2, PW, PH, 58); ctx.clip();
  const y0 = CY - PH / 2;
  if (pant === 'bloqueo') {
    const g = ctx.createLinearGradient(0, y0, 0, y0 + PH); g.addColorStop(0, '#0e1a33'); g.addColorStop(1, '#1d1430'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, PH);
    texto(ctx, I.hora || '3:17', CX, y0 + 230, 150, '#e8eefc', 800);
    // Notificación
    const a = clamp(dt / 0.35), ny = y0 + 400 + (1 - ease(a)) * -30; ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(235,240,250,0.14)'; ctx.beginPath(); ctx.roundRect(CX - PW / 2 + 24, ny, PW - 48, 150, 30); ctx.fill();
    ctx.fillStyle = '#e5484d'; ctx.beginPath(); ctx.arc(CX - PW / 2 + 82, ny + 75, 34, 0, PI2); ctx.fill(); telefonoIcono(ctx, CX - PW / 2 + 82, ny + 75, 1.25, 2.36);
    ctx.font = '800 34px Montserrat'; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(I.aviso || 'Llamada perdida', CX - PW / 2 + 134, ny + 52);
    ctx.font = '800 30px Montserrat'; ctx.fillStyle = 'rgba(230,236,250,0.78)'; ctx.fillText(`${I.nombre || 'Yo'} · ${I.hora || '3:17'}`, CX - PW / 2 + 134, ny + 100); ctx.globalAlpha = 1;
  } else {
    const g = ctx.createLinearGradient(0, y0, 0, y0 + PH); g.addColorStop(0, '#16243c'); g.addColorStop(1, '#0a0f1a'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, PH);
    ctx.fillStyle = '#5a6b86'; ctx.beginPath(); ctx.arc(CX, y0 + 230, 82, 0, PI2); ctx.fill(); texto(ctx, (I.nombre || 'Yo').slice(0, 1).toUpperCase(), CX, y0 + 234, 84, '#e8eefc', 800);
    texto(ctx, I.nombre || 'Yo', CX, y0 + 380, 70, '#fff', 800);
    if (pant === 'llamando') {
      texto(ctx, 'llamando…', CX, y0 + 450, 34, 'rgba(225,232,248,0.8)', 800, 0.55 + 0.45 * Math.abs(Math.sin(t * 2.2)));
      for (const [bx, col, rot] of [[CX - 120, '#e5484d', 2.36], [CX + 120, '#30c158', 0]]) {
        if (col === '#30c158') for (let k = 0; k < 2; k++) { const f = ((t * 0.9 + k * 0.5) % 1); ctx.strokeStyle = `rgba(48,193,88,${0.5 * (1 - f)})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(bx, y0 + PH - 170, 58 + f * 60, 0, PI2); ctx.stroke(); }
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(bx, y0 + PH - 170, 58, 0, PI2); ctx.fill(); telefonoIcono(ctx, bx, y0 + PH - 170, 1.7, rot);
      }
    } else {
      const s = Math.max(0, Math.floor(dt)); texto(ctx, `00:${String(s).padStart(2, '0')}`, CX, y0 + 450, 36, 'rgba(225,232,248,0.85)', 800);
      for (const [k, bx] of [[0, CX - 130], [1, CX], [2, CX + 130]]) { ctx.fillStyle = 'rgba(235,240,250,0.14)'; ctx.beginPath(); ctx.arc(bx, y0 + 640, 48, 0, PI2); ctx.fill(); ctx.fillStyle = 'rgba(235,240,250,0.6)'; ctx.beginPath(); ctx.arc(bx, y0 + 640, 10 + k * 3, 0, PI2); ctx.fill(); }
      ctx.fillStyle = '#e5484d'; ctx.beginPath(); ctx.arc(CX, y0 + PH - 170, 58, 0, PI2); ctx.fill(); telefonoIcono(ctx, CX, y0 + PH - 170, 1.7, 2.36);
      // Ondas de audio de la llamada (lo que «se oye»)
      ctx.strokeStyle = 'rgba(140,200,255,0.8)'; ctx.lineWidth = 5; ctx.beginPath(); for (let i = 0; i <= 60; i++) { const x = CX - 180 + i * 6, a = Math.sin(i * 0.5 + t * 9) * Math.sin(i * 0.11 + t * 1.3) * 30 * (0.4 + 0.6 * Math.abs(Math.sin(t * 1.7))); if (i) ctx.lineTo(x, y0 + 540 + a); else ctx.moveTo(x, y0 + 540 + a); } ctx.stroke();
    }
    // Animación al contestar: el verde crece y llena la pantalla un instante
    if (pant === 'en_llamada' && dt < 0.4) { ctx.fillStyle = `rgba(48,193,88,${0.6 * (1 - dt / 0.4)})`; ctx.beginPath(); ctx.arc(CX + 120, y0 + PH - 170, 58 + dt * 2400, 0, PI2); ctx.fill(); }
  }
  ctx.fillStyle = '#000'; ctx.beginPath(); ctx.roundRect(CX - 60, y0 + 22, 120, 34, 17); ctx.fill(); // cámara frontal
  ctx.restore();
  // Reflejo del vidrio
  const rf = ctx.createLinearGradient(CX - PW / 2, y0, CX + PW / 2, y0 + PH); rf.addColorStop(0, 'rgba(255,255,255,0.06)'); rf.addColorStop(0.4, 'rgba(255,255,255,0)'); ctx.fillStyle = rf; ctx.beginPath(); ctx.roundRect(CX - PW / 2, y0, PW, PH, 58); ctx.fill();
  if (I.mano) manoDelante(ctx, estado.piel);
  ctx.restore();
}
