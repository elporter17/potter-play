// Objetos sueltos para historias de enredos: ataud_abierto (encima del ataúd pintado en el fondo «velorio»), televisor,
// zapatos y sobre. Mismo formato que fondos-dia.mjs; nada de marcas.
import { PI2 } from './util.mjs';

const T = 'rgba(45,28,26,0.92)';
function rr(c, x, y, w, h, r, color, lw = 5) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = color; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = T; c.stroke(); } }
const en = (c, x, y, s, f) => { c.save(); c.translate(x, y); c.scale(s, s); f(); c.restore(); };
const texto = (c, s, x, y, px, color, alinea = 'left') => { c.font = `800 ${px}px Montserrat`; c.textAlign = alinea; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(s, x, y); };

// Televisor con el centro de la base en (0, 0). o.encendida pinta la pantalla y da luz
function tele(c, t, o = {}) {
  rr(c, -70, -26, 140, 26, 8, '#23262d', 5); rr(c, -22, -60, 44, 40, 4, '#23262d', 5); rr(c, -200, -290, 400, 240, 14, '#23262d', 6);
  if (o.encendida) { const g = c.createLinearGradient(0, -276, 0, -66); g.addColorStop(0, '#bfeaff'); g.addColorStop(1, '#5fb4e8'); c.fillStyle = g; c.fillRect(-184, -274, 368, 208); c.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 3; i++) c.fillRect(-184, -274 + ((t * 60 + i * 70) % 208), 368, 8); }
  else { c.fillStyle = '#0f1218'; c.fillRect(-184, -274, 368, 208); c.fillStyle = 'rgba(255,255,255,0.14)'; c.beginPath(); c.moveTo(-150, -66); c.lineTo(-30, -274); c.lineTo(40, -274); c.lineTo(-80, -66); c.closePath(); c.fill(); }
}
export const OBJETOS_ENREDO = {
  televisor: (c, x, y, s, t = 0, o = {}) => { en(c, x, y, s, () => tele(c, t, o)); return o.encendida ? { tipo: 'punto', x, y: y - 170 * s, radio: 620 * s, color: '#a8dcff', fuerza: 0.6 } : null; },
  // Va en x 0.5, y 0.5 (960 px): tapa la tapa cerrada del fondo «velorio» y la muestra levantada. o.dentro: 'televisor' o nada
  ataud_abierto: (c, x, y, s, t = 0, o = {}) => { en(c, x, y, s, () => {
    rr(c, -342, -330, 684, 360, 26, '#a8673c', 7); rr(c, -312, -300, 624, 320, 18, '#efe6fa', 5);
    c.strokeStyle = 'rgba(125,90,158,0.35)'; c.lineWidth = 5; for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(i * 70, -296); c.quadraticCurveTo(i * 70 + 12, -150, i * 70, 10); c.stroke(); }
    if (o.dentro === 'televisor') { c.save(); c.translate(0, 70); tele(c, t, o); c.restore(); }
    rr(c, -340, 0, 680, 126, 22, '#8a5230', 7); for (const dx of [-240, 0, 240]) { c.strokeStyle = '#f2c230'; c.lineWidth = 10; c.beginPath(); c.moveTo(dx - 34, 70); c.lineTo(dx + 34, 70); c.stroke(); } }); return null; },
  // Par de zapatos de hombre, de lado. o.color
  zapatos: (c, x, y, s, t = 0, o = {}) => { en(c, x, y, s, () => { for (const [dx, dy] of [[34, -26], [-30, 0]]) { c.save(); c.translate(dx, dy);
    c.beginPath(); c.moveTo(-100, 0); c.lineTo(-104, -92); c.quadraticCurveTo(-54, -76, -8, -92); c.quadraticCurveTo(26, -48, 92, -44); c.quadraticCurveTo(142, -34, 138, 0); c.closePath(); c.fillStyle = o.color || '#6b4226'; c.fill(); c.lineWidth = 6; c.strokeStyle = T; c.stroke();
    rr(c, -106, -8, 250, 18, 6, '#2a1a12', 4); c.fillStyle = '#1c120c'; c.beginPath(); c.ellipse(-56, -88, 46, 11, 0, 0, PI2); c.fill(); c.strokeStyle = '#ead9bd'; c.lineWidth = 6; for (const k of [0, 1, 2]) { c.beginPath(); c.moveTo(-2 + k * 20, -80 + k * 13); c.lineTo(18 + k * 20, -54 + k * 8); c.stroke(); } c.restore(); } }); return null; },
  // Sobre de carta visto de frente, centrado en (0, 0): o.para (destinatario) y o.sello (estampilla y matasellos)
  sobre: (c, x, y, s, t = 0, o = {}) => { en(c, x, y, s, () => { c.rotate(o.giro ?? 0); rr(c, -210, -130, 420, 260, 8, '#f3ead2', 6); c.strokeStyle = 'rgba(120,90,60,0.35)'; c.lineWidth = 4; c.beginPath(); c.moveTo(-206, -126); c.lineTo(0, -10); c.lineTo(206, -126); c.stroke();
    texto(c, o.para || '', -176, 56, 36, '#3a3a48'); c.fillStyle = 'rgba(60,60,80,0.35)'; c.fillRect(-176, 88, 220, 5);
    if (o.sello) { rr(c, 110, -112, 78, 92, 3, '#c0473f', 4); c.fillStyle = '#f3ead2'; c.beginPath(); c.arc(149, -66, 22, 0, PI2); c.fill(); c.strokeStyle = 'rgba(40,40,60,0.75)'; c.lineWidth = 5; c.beginPath(); c.arc(100, -50, 42, 0, PI2); c.stroke(); for (const k of [-14, 0, 14]) { c.beginPath(); c.moveTo(-50, -50 + k); c.lineTo(58, -50 + k); c.stroke(); } } }); return null; }
};
