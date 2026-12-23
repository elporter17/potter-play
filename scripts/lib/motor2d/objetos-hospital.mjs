// Objetos genéricos de hospital y de recepción (documentados en docs/motor-2d.md): tablero de timbres, manta para tapar
// a quien está en una cama y libro de visitas con almohadilla de tinta. También el inserto «mano» (pantallas.mjs).
import { W, H, PI2, azar, tono, clamp, ease } from './util.mjs';
const LINEA = 'rgba(6,8,14,0.85)';

export const OBJETOS_HOSPITAL = {
  // Tablero de timbres de una estación de enfermería: un foco por cuarto. o.cuartos: lista de números · o.encendido: el que
  // llama (parpadea en rojo) · o.titulo. (x, y) = centro del tablero
  tablero_timbres(ctx, x, y, s, t, o = {}) {
    const cs = o.cuartos || [6, 7, 8, 9, 10, 11, 12, 13, 14], cols = o.cols || 3, filas = Math.ceil(cs.length / cols), cw = 118, ch = 122, w = cols * cw + 40, h = filas * ch + 92;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#c3cac6'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 16); ctx.fill(); ctx.strokeStyle = LINEA; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#28403c'; ctx.beginPath(); ctx.roundRect(-w / 2 + 14, -h / 2 + 14, w - 28, 50, 8); ctx.fill();
    ctx.fillStyle = '#e6efe9'; ctx.font = '800 32px Montserrat'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.titulo || 'TIMBRES', 0, -h / 2 + 40);
    let luz = null; const viva = (t * 1.5) % 1 < 0.62;
    cs.forEach((n, i) => {
      const cx = -w / 2 + 20 + cw * (i % cols + 0.5), cy = -h / 2 + 76 + ch * (Math.floor(i / cols) + 0.5), suena = String(o.encendido ?? '') === String(n), on = suena && viva;
      ctx.fillStyle = suena ? '#4a1512' : '#8f9b96'; ctx.beginPath(); ctx.roundRect(cx - 50, cy - 52, 100, 104, 12); ctx.fill();
      if (on) { const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, 92); g.addColorStop(0, 'rgba(255,90,70,0.9)'); g.addColorStop(1, 'rgba(255,60,50,0)'); ctx.fillStyle = g; ctx.fillRect(cx - 92, cy - 92, 184, 184); }
      ctx.fillStyle = on ? '#ff4a3a' : suena ? '#a3281f' : '#56635e'; ctx.beginPath(); ctx.arc(cx, cy, 42, 0, PI2); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = suena ? '#fff' : '#cfd8d3'; ctx.font = '900 42px Montserrat'; ctx.fillText(String(n), cx, cy + 2);
      if (on) luz = { tipo: 'punto', x: x + cx * s, y: y + cy * s, radio: 420 * s, color: '#ff5a48', fuerza: 0.8 };
    });
    ctx.restore(); return luz;
  },
  // Manta sobre las piernas de quien está recostado (con «delante»: true). (x, y) = esquina de abajo a la izquierda · o.w, o.h, o.color
  manta(ctx, x, y, s, t, o = {}) {
    const w = o.w || 430, h = o.h || 150, c = o.color || '#9ab3c4'; ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-10, -h * 0.7, w * 0.12, -h * 0.92); ctx.quadraticCurveTo(w * 0.42, -h * 1.12, w * 0.66, -h * 0.94); ctx.quadraticCurveTo(w * 0.96, -h * 0.8, w, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = LINEA; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = tono(c, 0.35); ctx.beginPath(); ctx.moveTo(-2, -h * 0.28); ctx.quadraticCurveTo(0, -h * 0.72, w * 0.12, -h * 0.92); ctx.lineTo(w * 0.22, -h * 0.99); ctx.quadraticCurveTo(w * 0.1, -h * 0.6, w * 0.1, -h * 0.1); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 5; for (const k of [0.36, 0.56, 0.76]) { ctx.beginPath(); ctx.moveTo(w * k, -h * 0.86); ctx.quadraticCurveTo(w * (k + 0.05), -h * 0.4, w * (k + 0.02), -6); ctx.stroke(); }
    ctx.restore(); return null;
  },
  // Almohadones apilados contra la cabecera, detrás de quien está recostado. (x, y) = esquina de abajo a la izquierda
  almohadones(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = LINEA; ctx.lineWidth = 4;
    for (const [px, py, a, w, h, c] of [[150, -42, 0.04, 300, 92, '#a5b4bd'], [112, -118, -0.06, 262, 92, '#b9c6cd'], [80, -196, 0.1, 232, 90, '#cdd8dd'], [52, -276, -0.08, 206, 92, '#e4ebee']]) { ctx.save(); ctx.translate(px, py); ctx.rotate(a); ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 40); ctx.fill(); ctx.stroke(); ctx.restore(); }
    ctx.restore(); return null;
  },
  // Libro de visitas abierto y su almohadilla de tinta, sobre un mostrador. o.tinta: color · o.mueble: dibuja el mostrador (alto en px) para que alguien atienda detrás
  libro_visitas(ctx, x, y, s, t, o = {}) {
    const c = o.tinta || '#2f56c9'; ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (o.mueble) { const h = o.mueble === true ? 400 : o.mueble; ctx.fillStyle = '#3c2e22'; ctx.fillRect(-236, 14, 512, h); ctx.fillStyle = '#4c3a2a'; ctx.fillRect(-256, -14, 552, 32); ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 5; ctx.strokeRect(-206, 54, 214, h - 90); ctx.strokeRect(34, 54, 214, h - 90); }
    ctx.fillStyle = '#5b2f2a'; ctx.beginPath(); ctx.moveTo(-118, 0); ctx.lineTo(118, 0); ctx.lineTo(96, -52); ctx.lineTo(-96, -52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#efe7d2'; ctx.beginPath(); ctx.moveTo(-106, -6); ctx.lineTo(0, -10); ctx.lineTo(106, -6); ctx.lineTo(88, -54); ctx.lineTo(0, -48); ctx.lineTo(-88, -54); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -48); ctx.stroke();
    ctx.strokeStyle = 'rgba(40,50,90,0.6)'; for (const [a, b, yy] of [[-84, -20, -42], [-88, -34, -30], [-92, -22, -18], [22, 70, -42]]) { ctx.beginPath(); ctx.moveTo(a, yy); ctx.lineTo(b, yy); ctx.stroke(); }
    ctx.fillStyle = c; for (const [a, b] of [[36, -28], [68, -20]]) { ctx.beginPath(); ctx.ellipse(a, b, 9, 6, 0.2, 0, PI2); ctx.fill(); }
    ctx.fillStyle = '#23262c'; ctx.beginPath(); ctx.roundRect(134, -22, 92, 24, 5); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(180, -22, 38, 9, 0, 0, PI2); ctx.fill();
    ctx.restore(); return null;
  }
};

// Inserto «mano»: una mano en reposo sobre la sábana, en primer plano. I.mancha: color de tinta en el pulgar · I.boton: lleva
// un timbre con cable · I.aprieta: segundo en que el pulgar lo aprieta (el foco del timbre se enciende) · piel: la de I.mano
export function insertoMano(ctx, I, ts, t, estado = {}) {
  const sk = tono(estado.piel || '#b88d6c', -0.12), som = tono(estado.piel || '#b88d6c', -0.38), g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8fa3ad'); g.addColorStop(1, '#4d5c66'); ctx.fillStyle = g; ctx.fillRect(-200, -200, W + 400, H + 400);
  const r = azar(21); ctx.lineCap = 'round'; for (let i = 0; i < 9; i++) { const y = 120 + i * 210 + r() * 60; ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(10,20,30,0.14)'; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(-100, y); ctx.bezierCurveTo(W * 0.3, y - 90 * r(), W * 0.7, y + 110 * r(), W + 100, y - 40); ctx.stroke(); }
  const k = I.aprieta == null ? 0 : ease(clamp((ts - I.aprieta) / 0.35)), on = I.aprieta != null && ts > I.aprieta + 0.3;
  ctx.save(); ctx.translate(540, 720); ctx.lineJoin = 'round'; ctx.strokeStyle = LINEA; ctx.lineWidth = 7;
  const dedo = (x, y, a, l, w) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.roundRect(-w / 2, -l, w, l + 50, w / 2); ctx.fillStyle = sk; ctx.fill(); ctx.stroke(); ctx.fillStyle = tono(sk, 0.25); ctx.beginPath(); ctx.roundRect(-w * 0.26, -l + 12, w * 0.52, 44, 16); ctx.fill(); ctx.strokeStyle = som; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-w * 0.28, -l * 0.52); ctx.lineTo(w * 0.28, -l * 0.52); ctx.stroke(); ctx.restore(); ctx.strokeStyle = LINEA; ctx.lineWidth = 7; };
  if (I.boton) { // timbre de cama: pera con botón y cable
    ctx.strokeStyle = '#20262b'; ctx.lineWidth = 20; ctx.beginPath(); ctx.moveTo(-300, 130); ctx.bezierCurveTo(-420, 420, -260, 620, -520, 900); ctx.stroke();
    if (on) { const b = ctx.createRadialGradient(-292, -70, 20, -292, -70, 420); b.addColorStop(0, 'rgba(255,80,60,0.75)'); b.addColorStop(1, 'rgba(255,60,50,0)'); ctx.fillStyle = b; ctx.fillRect(-712, -490, 840, 840); }
    ctx.strokeStyle = LINEA; ctx.lineWidth = 7; ctx.fillStyle = '#e8ece9'; ctx.beginPath(); ctx.roundRect(-374, -180, 164, 330, 72); ctx.fill(); ctx.stroke();
    ctx.fillStyle = on ? '#ff4a3a' : '#a3281f'; ctx.beginPath(); ctx.arc(-292, -78 + k * 6, 54, 0, PI2); ctx.fill(); ctx.stroke();
  }
  // Dedos, palma y muñeca
  dedo(60, -150, 0.02, 300, 92); dedo(160, -130, 0.12, 280, 90); dedo(250, -90, 0.24, 225, 82); dedo(-40, -140, -0.1, 270, 92);
  ctx.fillStyle = sk; ctx.beginPath(); ctx.moveTo(-96, -190); ctx.quadraticCurveTo(110, -250, 300, -120); ctx.quadraticCurveTo(330, 120, 250, 330); ctx.lineTo(290, 900); ctx.lineTo(-60, 900); ctx.lineTo(-40, 360); ctx.quadraticCurveTo(-150, 180, -96, -190); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = sk; ctx.fillRect(-70, -200, 330, 90);
  ctx.strokeStyle = som; ctx.lineWidth = 5; for (const [a, b, c, d] of [[-10, -110, 20, 60], [90, -120, 110, 60], [190, -90, 190, 60]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo((a + c) / 2 + 14, (b + d) / 2, c, d); ctx.stroke(); }
  ctx.fillStyle = '#dfe7ea'; ctx.strokeStyle = LINEA; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(-110, 520, 460, 460, 30); ctx.fill(); ctx.stroke(); // puño de la bata
  // Pulgar: descansa abierto y, al apretar, gira hasta el botón
  ctx.save(); ctx.translate(-70, 160); ctx.rotate(-0.62 - k * 0.12 + (I.tiembla && !on ? Math.sin(t * 13) * 0.012 : 0)); ctx.fillStyle = sk; ctx.strokeStyle = LINEA; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(-58, -330, 116, 400, 58); ctx.fill(); ctx.stroke(); ctx.fillStyle = sk; ctx.fillRect(-30, 0, 120, 78);
  if (I.mancha) { ctx.save(); ctx.beginPath(); ctx.roundRect(-55, -327, 110, 396, 55); ctx.clip(); ctx.fillStyle = I.mancha; ctx.globalAlpha = 0.88; ctx.beginPath(); ctx.ellipse(0, -268, 62, 74, 0, 0, PI2); ctx.fill(); ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.ellipse(6, -196, 50, 34, 0.2, 0, PI2); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = tono(I.mancha, 0.45); ctx.lineWidth = 3; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.ellipse(0, -258, i * 10, i * 13, 0, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke(); } ctx.restore(); }
  ctx.restore(); ctx.restore();
  const v = ctx.createRadialGradient(540, 700, 300, 540, 700, 1150); v.addColorStop(0, 'rgba(4,8,14,0.05)'); v.addColorStop(1, 'rgba(4,8,14,0.86)'); ctx.fillStyle = v; ctx.fillRect(-200, -200, W + 400, H + 400);
}
// Huella azul al pie de un documento (inserto «cuaderno» con «huella»)
export function huella(ctx, x, y, s, color, a = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(0.12); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round'; for (let i = 1; i < 8; i++) { ctx.beginPath(); ctx.ellipse(0, 0, i * 8, i * 11, 0, Math.PI * (0.85 - i * 0.02), Math.PI * (2.2 + i * 0.05)); ctx.stroke(); } ctx.globalAlpha = a * 0.22; ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(0, 0, 62, 84, 0, 0, PI2); ctx.fill(); ctx.restore(); }
