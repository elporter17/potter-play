// Insertos a pantalla completa: primer plano de un celular (bloqueo con notificación, llamada entrante, llamada en
// curso). Se dibujan en coordenadas de pantalla, con todo lo importante entre y = 200 y 1200 (debajo van los subtítulos).
// Escena: { "inserto": { "tipo": "celular", "pantalla": "bloqueo|llamando|en_llamada", "nombre": "Yo", "hora": "3:17",
//           "aviso": "Llamada perdida", "mano": "daniel", "vibra": true, "sobre": "mesa|cama" } }
// Acción: { "pantalla": "en_llamada" } cambia la pantalla en ese momento (el contador arranca ahí).
import { W, H, PI2, clamp, ease, azar, tono } from './util.mjs';
import { insertoMano } from './objetos-hospital.mjs';

export const PANTALLAS = ['bloqueo', 'llamando', 'en_llamada'];
export const INSERTOS = ['celular', 'laptop', 'celular_tapa', 'casete', 'grabadora', 'mirilla', 'foto', 'identificacion', 'cuaderno', 'mano'];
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
  const otro = { laptop, celular_tapa: celularTapa, casete, grabadora, mirilla, mano: insertoMano }[I.tipo];
  if (otro) { ctx.save(); const z = 1 + 0.025 * ts + (I.acercar || 0) * ts * 0.02; ctx.translate(W / 2, H * 0.4); ctx.scale(z, z); ctx.translate(-W / 2, -H * 0.4); otro(ctx, I, ts, t, estado); ctx.restore(); return; }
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

/* ---------- otros insertos ---------- */
function mesaOscura(ctx, t, tinte = '#140f0b') { const g = ctx.createRadialGradient(CX, CY, 80, CX, CY, 1200); g.addColorStop(0, tono(tinte, 0.12)); g.addColorStop(1, '#030304'); ctx.fillStyle = g; ctx.fillRect(-200, -200, W + 400, H + 400);
  const r = azar(13); ctx.strokeStyle = 'rgba(80,60,40,0.18)'; ctx.lineWidth = 3; for (let i = 0; i < 22; i++) { const y = r() * H; ctx.beginPath(); ctx.moveTo(-100, y); ctx.bezierCurveTo(W * 0.3, y + (r() - 0.5) * 50, W * 0.7, y + (r() - 0.5) * 50, W + 100, y); ctx.stroke(); } void t; }
function brillo(ctx, x, y, r, color, a) { const g = ctx.createRadialGradient(x, y, 10, x, y, r); g.addColorStop(0, color.replace('A', a)); g.addColorStop(1, color.replace('A', 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }

// Laptop: pantalla «registro» (registro de llamadas vacío) o «texto» (I.titulo / I.lineas)
function laptop(ctx, I, ts, t) {
  mesaOscura(ctx, t, '#101622'); brillo(ctx, CX, 640, 900, 'rgba(110,160,255,A)', 0.25);
  const x0 = 110, y0 = 300, w = 860, h = 560;
  ctx.fillStyle = '#0c0d10'; ctx.beginPath(); ctx.roundRect(x0 - 26, y0 - 26, w + 52, h + 52, 26); ctx.fill(); ctx.strokeStyle = '#2b2f37'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#16181d'; ctx.beginPath(); ctx.moveTo(x0 - 90, y0 + h + 60); ctx.lineTo(x0 + w + 90, y0 + h + 60); ctx.lineTo(x0 + w + 30, y0 + h + 26); ctx.lineTo(x0 - 30, y0 + h + 26); ctx.closePath(); ctx.fill();
  const g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, '#eef2f8'); g.addColorStop(1, '#d9e0ea'); ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = '#2d5bd6'; ctx.fillRect(x0, y0, w, 70); texto(ctx, I.titulo || 'Registro de llamadas', CX, y0 + 36, 34, '#fff', 800);
  const lineas = I.lineas || ['Entrantes a las 3:17: 0', 'Salientes a las 3:17: 0', 'Sin registros en los últimos 30 días'];
  lineas.forEach((l, i) => { const a = clamp((ts - 0.4 - i * 0.5) / 0.3); ctx.globalAlpha = a; ctx.fillStyle = i % 2 ? '#e6ebf3' : '#f6f8fb'; ctx.fillRect(x0 + 30, y0 + 110 + i * 92, w - 60, 78); ctx.globalAlpha = 1; texto(ctx, l, CX, y0 + 150 + i * 92, 34, '#1d2433', 800, a); });
  if (I.grande) { const a = clamp((ts - 1.6) / 0.3); ctx.globalAlpha = a; ctx.fillStyle = '#d13438'; ctx.beginPath(); ctx.roundRect(CX - 170, y0 + h - 130, 340, 100, 18); ctx.fill(); ctx.globalAlpha = 1; texto(ctx, I.grande, CX, y0 + h - 80, 64, '#fff', 900, a); }
}

// Celular rojo de tapa, abierto: pantallita LCD con llamadas perdidas (I.titulo, I.lineas)
function celularTapa(ctx, I, ts, t) {
  mesaOscura(ctx, t, '#1a120c'); brillo(ctx, CX, 640, 700, 'rgba(255,70,60,A)', 0.18);
  const vib = I.vibra && (ts % 1.2) < 0.5; if (vib) ctx.translate(Math.sin(t * 90) * 6, 0);
  ctx.save(); ctx.translate(CX, 690); ctx.rotate(-0.06);
  const rojo = (x, y, w, h, r) => { const g = ctx.createLinearGradient(x, y, x + w, y); g.addColorStop(0, '#6e0f12'); g.addColorStop(0.5, '#b3191f'); g.addColorStop(1, '#5a0c0f'); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.strokeStyle = '#1a0405'; ctx.lineWidth = 5; ctx.stroke(); };
  rojo(-210, -470, 420, 480, 60); rojo(-200, 30, 400, 470, 50); // tapa y teclado
  ctx.strokeStyle = 'rgba(255,220,220,0.35)'; ctx.lineWidth = 2; for (const [a, b, c, d] of [[-150, -420, -60, -300], [90, -200, 160, -120], [-120, 120, -20, 260], [60, 330, 150, 420]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); } // rayones
  ctx.fillStyle = '#20262a'; ctx.beginPath(); ctx.roundRect(-160, -410, 320, 330, 18); ctx.fill();
  const lcd = ctx.createLinearGradient(0, -400, 0, -90); lcd.addColorStop(0, '#9fd8c4'); lcd.addColorStop(1, '#6fae99'); ctx.fillStyle = lcd; ctx.fillRect(-145, -395, 290, 300);
  ctx.fillStyle = '#0d2a22'; ctx.font = '900 21px Montserrat'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(I.titulo || '47 LLAMADAS PERDIDAS', 0, -365);
  (I.lineas || ['Yo  3:17  LUN 22', 'Yo  3:17  MAR 23', 'Yo  3:17  MIE 24', 'Yo  3:17  JUE 25', 'Yo  3:17  VIE 26']).forEach((l, i) => { const a = clamp((ts - 0.3 - i * 0.25) / 0.2); ctx.globalAlpha = a; ctx.font = '800 23px Montserrat'; ctx.fillText(l, 0, -318 + i * 44); ctx.globalAlpha = 1; });
  ctx.fillStyle = '#3a0709'; ctx.fillRect(-200, 10, 400, 26); // bisagra
  for (let f = 0; f < 4; f++) for (let c = 0; c < 3; c++) { ctx.fillStyle = '#2a0b0c'; ctx.beginPath(); ctx.roundRect(-140 + c * 100, 170 + f * 72, 80, 50, 14); ctx.fill(); }
  ctx.fillStyle = '#2a0b0c'; ctx.beginPath(); ctx.roundRect(-110, 70, 220, 70, 30); ctx.fill();
  ctx.restore();
}

// Casete con etiqueta escrita a mano (I.etiqueta)
function casete(ctx, I, ts, t) {
  mesaOscura(ctx, t, '#1b140e'); brillo(ctx, CX, 700, 800, 'rgba(255,190,120,A)', 0.2);
  ctx.save(); ctx.translate(CX, 720); ctx.rotate(-0.05);
  ctx.fillStyle = '#16171a'; ctx.beginPath(); ctx.roundRect(-400, -250, 800, 500, 26); ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = '#e6dcc2'; ctx.beginPath(); ctx.roundRect(-350, -210, 700, 300, 12); ctx.fill(); ctx.fillStyle = '#c23b2b'; ctx.fillRect(-350, -210, 700, 34);
  ctx.fillStyle = '#2b2b30'; ctx.beginPath(); ctx.roundRect(-230, -110, 460, 120, 60); ctx.fill();
  for (const x of [-150, 150]) { ctx.fillStyle = '#e9e9e9'; ctx.beginPath(); ctx.arc(x, -50, 44, 0, PI2); ctx.fill(); ctx.save(); ctx.translate(x, -50); ctx.rotate(ts * (I.gira ? 3 : 0)); ctx.fillStyle = '#222'; for (let k = 0; k < 6; k++) { ctx.rotate(Math.PI / 3); ctx.fillRect(-5, -40, 10, 16); } ctx.restore(); }
  ctx.save(); ctx.rotate(-0.03); ctx.font = '900 40px Montserrat'; ctx.fillStyle = '#1b1f3a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(I.etiqueta || 'MATEO — NO CONTESTES', 0, -142); ctx.restore();
  ctx.fillStyle = '#0e0f12'; ctx.beginPath(); ctx.moveTo(-260, 250); ctx.lineTo(-220, 140); ctx.lineTo(220, 140); ctx.lineTo(260, 250); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// Grabadora de casetes reproduciendo: carretes que giran, luz roja, aguja del nivel con el audio
function grabadora(ctx, I, ts, t) {
  mesaOscura(ctx, t, '#18120d'); brillo(ctx, CX, 760, 760, 'rgba(255,170,90,A)', 0.16);
  ctx.save(); ctx.translate(CX, 760);
  ctx.fillStyle = '#2b2a2e'; ctx.beginPath(); ctx.roundRect(-430, -300, 860, 560, 40); ctx.fill(); ctx.strokeStyle = '#0a0a0b'; ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = '#1a1a1d'; for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) { ctx.beginPath(); ctx.arc(-360 + i * 26, -230 + j * 26, 7, 0, PI2); ctx.fill(); } // parlante
  ctx.fillStyle = '#121214'; ctx.beginPath(); ctx.roundRect(-110, -250, 480, 280, 18); ctx.fill();
  ctx.fillStyle = 'rgba(150,170,190,0.18)'; ctx.fillRect(-100, -240, 460, 260);
  for (const x of [20, 250]) { ctx.fillStyle = '#e2e2e2'; ctx.beginPath(); ctx.arc(x, -110, 52, 0, PI2); ctx.fill(); ctx.save(); ctx.translate(x, -110); ctx.rotate(t * 3.2); ctx.fillStyle = '#1d1d1f'; for (let k = 0; k < 6; k++) { ctx.rotate(Math.PI / 3); ctx.fillRect(-6, -46, 12, 18); } ctx.restore(); }
  ctx.fillStyle = '#e6dcc2'; ctx.fillRect(-60, -230, 380, 50); ctx.font = '900 21px Montserrat'; ctx.fillStyle = '#1b1f3a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(I.etiqueta || 'MATEO — NO CONTESTES', 130, -204);
  const nivel = 0.3 + 0.7 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 2.1)); // vúmetro
  ctx.fillStyle = '#e8dcb0'; ctx.beginPath(); ctx.roundRect(-380, 60, 220, 120, 10); ctx.fill(); ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-270, 170); ctx.lineTo(-270 + Math.cos(Math.PI * (1 - nivel * 0.8) - 0.2) * 95, 170 - Math.sin(Math.PI * (1 - nivel * 0.8) - 0.2) * 95); ctx.stroke();
  ['REC', 'PLAY', 'REW', 'FF', 'STOP'].forEach((b, i) => { ctx.fillStyle = i === 1 ? '#5c5c62' : '#3a3a3f'; ctx.beginPath(); ctx.roundRect(-110 + i * 98, 80, 84, 70, 10); ctx.fill(); ctx.font = '800 20px Montserrat'; ctx.fillStyle = '#c9c9cf'; ctx.fillText(b, -68 + i * 98, 115); });
  ctx.fillStyle = Math.floor(t * 2) % 2 ? '#ff2b2b' : '#7a1010'; ctx.beginPath(); ctx.arc(330, 200, 12, 0, PI2); ctx.fill();
  ctx.restore();
}

// Mirilla: vista de ojo de pez del pasillo de afuera, con una silueta (I.silueta) quieta o golpeando
function mirilla(ctx, I, ts, t) {
  ctx.fillStyle = '#000'; ctx.fillRect(-200, -200, W + 400, H + 400);
  const R = 420, cx = CX, cy = 720; ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, PI2); ctx.clip();
  const g = ctx.createRadialGradient(cx, cy - 120, 40, cx, cy, R); g.addColorStop(0, '#c9b27e'); g.addColorStop(0.55, '#5a4a32'); g.addColorStop(1, '#0d0a07'); ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  ctx.strokeStyle = 'rgba(30,20,10,0.6)'; ctx.lineWidth = 6; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 70, cy - R); ctx.quadraticCurveTo(cx + i * 110, cy, cx + i * 70, cy + R); ctx.stroke(); } // pasillo curvo
  if (I.silueta !== false) { const b = I.golpea ? Math.sin(t * 9) * 6 : 0; ctx.fillStyle = '#0b0908'; ctx.beginPath(); ctx.ellipse(cx + b, cy - 150, 95, 120, 0, 0, PI2); ctx.fill(); ctx.beginPath(); ctx.moveTo(cx - 260, cy + R); ctx.quadraticCurveTo(cx - 230, cy - 40, cx + b, cy - 40); ctx.quadraticCurveTo(cx + 230, cy - 40, cx + 260, cy + R); ctx.fill(); }
  const v = ctx.createRadialGradient(cx, cy, R * 0.55, cx, cy, R); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.95)'); ctx.fillStyle = v; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  ctx.restore(); ctx.strokeStyle = 'rgba(200,200,210,0.25)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, R, 0, PI2); ctx.stroke();
}
