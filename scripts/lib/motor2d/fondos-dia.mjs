// Fondos de día con color para comedia (tipo «sketch»): cuarto, pulpería, banco, oficina, bus, sala y velorio, con sus muebles.
// Mismo formato que fondos.mjs: mundo de 1080×1920, piso desde y ≈ 1180, «puntos» con nombre y objetos «fijos».
// Los rótulos y productos son inventados: nada de marcas.
import { W, H, PI2, azar, tono } from './util.mjs';

const T = 'rgba(45,28,26,0.92)'; // contorno cálido
const F = (px, peso = 900) => `${peso} ${px}px Montserrat`;

/* ---------- piezas ---------- */
function rr(c, x, y, w, h, r, color, lw = 5) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = color; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = T; c.stroke(); } }
function texto(c, s, x, y, px, color = '#2a1a18', o = {}) { c.save(); c.translate(x, y); if (o.giro) c.rotate(o.giro); c.font = F(px, o.peso); c.textAlign = o.alinea || 'center'; c.textBaseline = 'middle'; if (o.borde) { c.lineJoin = 'round'; c.lineWidth = o.trazo || px * 0.2; c.strokeStyle = o.borde; c.strokeText(s, 0, 0); } c.fillStyle = color; c.fillText(s, 0, 0); c.restore(); }
function paredDia(c, { color, piso = '#e8d9b8', junta = 'rgba(120,80,50,0.22)', zocalo = null, horizonte = 1180, luz = [0.3, 0.25] }) {
  c.fillStyle = color; c.fillRect(0, 0, W, horizonte);
  const g = c.createRadialGradient(W * luz[0], H * luz[1], 60, W * luz[0], H * luz[1], 1200); g.addColorStop(0, 'rgba(255,250,225,0.5)'); g.addColorStop(1, 'rgba(120,60,60,0.12)'); c.fillStyle = g; c.fillRect(0, 0, W, horizonte);
  if (zocalo) { c.fillStyle = zocalo; c.fillRect(0, horizonte - 210, W, 210); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, horizonte - 214, W, 6); }
  c.fillStyle = piso; c.fillRect(0, horizonte, W, H - horizonte); c.strokeStyle = junta; c.lineWidth = 4;
  for (let i = 0, y = horizonte; y < H; i++, y += 34 + i * 17) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  for (let i = -9; i <= 9; i++) { c.beginPath(); c.moveTo(W / 2 + i * 95, horizonte); c.lineTo(W / 2 + i * 240, H); c.stroke(); }
  c.fillStyle = 'rgba(60,30,20,0.35)'; c.fillRect(0, horizonte - 5, W, 8);
}
function cieloDia(c, x, y, w, h, { cerros = true } = {}) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#6cc3f2'); g.addColorStop(1, '#dff4fb'); c.fillStyle = g; c.fillRect(x, y, w, h);
  c.fillStyle = 'rgba(255,255,255,0.9)'; for (const [a, b, s] of [[0.25, 0.22, 1], [0.75, 0.34, 0.7]]) for (const [dx, r] of [[-34, 22], [0, 32], [36, 24]]) { c.beginPath(); c.ellipse(x + w * a + dx * s, y + h * b, r * s * 1.2, r * s * 0.8, 0, 0, PI2); c.fill(); }
  if (cerros) { c.fillStyle = '#5fae6b'; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + h * 0.7); c.quadraticCurveTo(x + w * 0.3, y + h * 0.45, x + w * 0.55, y + h * 0.72); c.quadraticCurveTo(x + w * 0.8, y + h * 0.52, x + w, y + h * 0.75); c.lineTo(x + w, y + h); c.fill(); }
  c.restore();
}
function ventanaDia(c, x, y, w, h, { marco = '#ffffff', cortina = null } = {}) {
  cieloDia(c, x, y, w, h); c.strokeStyle = marco; c.lineWidth = 20; c.strokeRect(x, y, w, h); c.lineWidth = 10; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.stroke(); c.strokeStyle = T; c.lineWidth = 4; c.strokeRect(x - 11, y - 11, w + 22, h + 22);
  if (cortina) for (const s of [-1, 1]) { const bx = s < 0 ? x - 46 : x + w + 46; c.fillStyle = cortina; c.strokeStyle = T; c.lineWidth = 4; c.beginPath(); c.moveTo(bx, y - 44); c.lineTo(bx - s * 150, y - 44); c.quadraticCurveTo(bx - s * 120, y + h * 0.55, bx - s * 40, y + h + 60); c.lineTo(bx, y + h + 60); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.35)'; for (const k of [40, 80]) { c.beginPath(); c.moveTo(bx - s * k, y - 40); c.quadraticCurveTo(bx - s * k * 0.8, y + h * 0.5, bx - s * k * 0.3, y + h + 50); c.stroke(); } }
  if (cortina) rr(c, x - 80, y - 60, w + 160, 20, 10, '#8a5a34', 4);
}
const COLORES = ['#e8493f', '#f2b51d', '#3aa66b', '#2f7fd1', '#f07f2e', '#8d5bc2', '#f4f0e6', '#e86aa0', '#23a6a6'];
// Repisa llena de productos inventados
function repisa(c, x, y, w, alto, semilla) {
  const r = azar(semilla); let px = x + 10;
  while (px < x + w - 34) { const k = r(), col = COLORES[Math.floor(r() * COLORES.length)], hh = alto * (0.55 + r() * 0.35);
    if (k < 0.4) { const ww = 34 + r() * 14; rr(c, px, y - hh * 0.8, ww, hh * 0.8, 5, col, 3); c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(px + 3, y - hh * 0.55, ww - 6, hh * 0.24); px += ww + 5; } // lata
    else if (k < 0.72) { const ww = 44 + r() * 22; rr(c, px, y - hh, ww, hh, 3, col, 3); c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.arc(px + ww / 2, y - hh * 0.55, ww * 0.26, 0, PI2); c.fill(); c.fillStyle = tono(col, -0.3); c.fillRect(px + 6, y - hh * 0.24, ww - 12, 6); px += ww + 5; } // caja
    else { const ww = 28; rr(c, px + 8, y - hh, 12, hh * 0.4, 3, tono(col, 0.3), 3); rr(c, px, y - hh * 0.72, ww, hh * 0.72, 8, col, 3); c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(px + 3, y - hh * 0.46, ww - 6, hh * 0.2); px += ww + 6; } } // botella
  rr(c, x - 6, y, w + 12, 18, 3, '#b77a45', 4);
}
function planta(c, x, y, s = 1) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#3c9a56'; c.strokeStyle = T; c.lineWidth = 4; for (const a of [-1.1, -0.7, -0.3, 0.1, 0.5, 0.95]) { c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, -60); c.quadraticCurveTo(-34, -170, 0, -250); c.quadraticCurveTo(34, -170, 0, -60); c.fill(); c.stroke(); c.restore(); } c.beginPath(); c.moveTo(-58, -90); c.lineTo(58, -90); c.lineTo(42, 0); c.lineTo(-42, 0); c.closePath(); c.fillStyle = '#d9703c'; c.fill(); c.stroke(); c.restore(); }

/* ---------- fondos ---------- */
export const FONDOS_DIA = {
  // Cuarto de soltero a media mañana: cama a la izquierda (la cobija de tigre es un objeto), puerta a la derecha
  cuarto_dia: {
    puntos: { cama: [0.55, 0.3], puerta: [0.83, 0.62], centro: [0.6, 0.15], frente: [0.5, 0.02] }, ventanas: [], oscuridad: 0, ambiente: 'calle', claro: true,
    fijos: [{ id: 'ventilador', x: 0.62, y: 0.6 }, { id: 'cama_tigre', x: 0.5, y: 0.615, delante: true }],
    luces: () => [],
    pintar(c) {
      paredDia(c, { color: '#86d3c5', piso: '#f0d3a2', luz: [0.2, 0.2] });
      ventanaDia(c, 90, 215, 290, 290, { cortina: '#f6c445' });
      // afiche inventado y foto
      rr(c, 500, 300, 190, 260, 4, '#e8493f', 5); c.fillStyle = '#fff'; c.beginPath(); c.arc(595, 400, 56, 0, PI2); c.fill(); c.strokeStyle = T; c.lineWidth = 4; c.stroke(); c.fillStyle = '#2a1a18'; for (let i = 0; i < 5; i++) { const a = i * PI2 / 5 - 1.57; c.beginPath(); c.arc(595 + Math.cos(a) * 40, 400 + Math.sin(a) * 40, 12, 0, PI2); c.fill(); } c.beginPath(); c.arc(595, 400, 15, 0, PI2); c.fill(); texto(c, 'EL ONCE', 595, 505, 32, '#fff'); texto(c, 'DEL BARRIO', 595, 536, 24, '#ffe08a');
      // puerta abierta hacia el pasillo iluminado
      c.fillStyle = '#7a4a2c'; c.fillRect(744, 470, 296, 710); c.fillStyle = '#ffe9b8'; c.fillRect(768, 494, 248, 686); const g = c.createLinearGradient(768, 0, 1016, 0); g.addColorStop(0, 'rgba(240,150,70,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(768, 494, 248, 686);
      c.fillStyle = '#c98146'; c.beginPath(); c.moveTo(1016, 494); c.lineTo(1080, 450); c.lineTo(1080, 1240); c.lineTo(1016, 1180); c.closePath(); c.fill(); c.strokeStyle = T; c.lineWidth = 5; c.stroke(); c.strokeRect(768, 494, 248, 686);
      // ropa en el suelo y chancletas
      rr(c, 840, 1720, 150, 46, 22, '#e86aa0', 5); rr(c, 890, 1690, 120, 50, 24, '#2f7fd1', 5); for (const x of [600, 690]) { c.beginPath(); c.ellipse(x, 1780, 24, 44, 0.3, 0, PI2); c.fillStyle = '#f07f2e'; c.fill(); c.strokeStyle = T; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.moveTo(x - 18, 1776); c.lineTo(x + 4, 1752); c.lineTo(x + 20, 1784); c.stroke(); }
      // cabecera y almohada
      rr(c, 40, 900, 60, 560, 14, '#9a5f36', 6); c.save(); c.translate(262, 1010); c.rotate(-0.62); rr(c, -215, -110, 430, 220, 80, '#ffffff', 6); c.fillStyle = 'rgba(120,170,220,0.35)'; for (let i = -3; i < 4; i++) c.fillRect(i * 56 - 9, -102, 18, 204); c.restore(); rr(c, 92, 1090, 380, 130, 54, '#fdf3dc', 6);
    }
  },
  // Pulpería: repisas llenas, churros colgando, guineos y el rótulo de siempre. El mostrador es un objeto con «capa»
  pulperia: {
    puntos: { mostrador: [0.67, 0.52], cliente: [0.24, 0.12], puerta: [0.06, 0.3], centro: [0.45, 0.15] }, ventanas: [], oscuridad: 0, ambiente: 'calle', claro: true,
    fijos: [{ id: 'mostrador', x: 0.68, y: 0.79, capa: 0.4 }],
    luces: () => [],
    pintar(c) {
      paredDia(c, { color: '#ffd166', piso: '#d8b48a', luz: [0.15, 0.3] });
      // puerta a la calle, a la izquierda
      cieloDia(c, 0, 420, 110, 760); c.fillStyle = '#cfa777'; c.fillRect(0, 1010, 110, 170); c.fillStyle = '#e86a4a'; c.fillRect(0, 760, 80, 260); c.fillStyle = '#fff'; c.fillRect(16, 820, 44, 80); c.strokeStyle = T; c.lineWidth = 5; c.strokeRect(-6, 760, 86, 260); c.fillStyle = '#2f8f83'; c.fillRect(110, 400, 26, 780); c.fillRect(0, 396, 136, 26);
      // repisas: empiezan pasada la cabeza del cliente (x≈270), que así queda contra la pared lisa
      c.fillStyle = '#c98f55'; c.fillRect(400, 470, 680, 710); c.strokeStyle = T; c.lineWidth = 5; c.strokeRect(400, 470, 690, 712);
      [640, 810, 980, 1150].forEach((y, i) => { c.fillStyle = 'rgba(90,45,20,0.28)'; c.fillRect(403, y - 150, 677, 150); repisa(c, 406, y, 680, 128, 31 + i * 7); });
      // rótulo pintado a mano
      rr(c, 480, 462, 470, 132, 14, '#1f8a7a', 7); texto(c, 'HOY NO FÍO,', 715, 502, 50, '#fff7e0'); texto(c, 'MAÑANA SÍ', 715, 556, 50, '#ffd84a');
      // churros colgando
      c.strokeStyle = '#6b4a34'; c.lineWidth = 5; c.beginPath(); c.moveTo(400, 336); c.lineTo(1080, 336); c.stroke(); for (let i = 0; i < 6; i++) { const x = 440 + i * 88, col = COLORES[(i * 2 + 1) % 6]; c.save(); c.translate(x, 336); c.rotate((i % 3 - 1) * 0.07); rr(c, -30, 6, 60, 84, 6, col, 4); c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.ellipse(0, 46, 20, 15, 0, 0, PI2); c.fill(); c.fillStyle = tono(col, -0.3); c.fillRect(-28, 10, 56, 7); c.restore(); }
      // guineos: cuelgan a la derecha, lejos de las cabezas
      c.save(); c.translate(765, -70);
      c.strokeStyle = '#6b4a34'; c.lineWidth = 6; c.beginPath(); c.moveTo(250, 400); c.lineTo(250, 560); c.stroke(); c.lineCap = 'round'; for (let f = 0; f < 3; f++) for (let i = -2; i <= 2; i++) { c.strokeStyle = T; c.lineWidth = 27; c.beginPath(); c.moveTo(250 + i * 9, 565 + f * 50); c.quadraticCurveTo(250 + i * 30, 590 + f * 50, 250 + i * 26, 630 + f * 50); c.stroke(); c.strokeStyle = f + i & 1 ? '#f7cf2d' : '#ffdf55'; c.lineWidth = 19; c.stroke(); } c.lineCap = 'butt'; c.restore();
      // saco de frijoles en el suelo
      c.fillStyle = '#e6d3ab'; c.beginPath(); c.moveTo(30, 1420); c.quadraticCurveTo(0, 1260, 50, 1230); c.lineTo(200, 1230); c.quadraticCurveTo(250, 1270, 225, 1420); c.closePath(); c.fill(); c.strokeStyle = T; c.lineWidth = 6; c.stroke(); c.fillStyle = '#7a2e22'; c.beginPath(); c.ellipse(125, 1232, 76, 22, 0, 0, PI2); c.fill(); c.stroke(); texto(c, 'FRIJOLES', 122, 1335, 32, '#8a3c24');
    }
  },
  // Banco: caja 3, rótulos optimistas y número de turno (objeto «turno»)
  banco: {
    puntos: { caja: [0.68, 0.62], cliente: [0.38, 0.22], fila: [0.14, 0.12], centro: [0.5, 0.2] }, ventanas: [], oscuridad: 0, ambiente: 'murmullo', claro: true,
    fijos: [{ id: 'ventanilla', x: 0.7, y: 0.8, capa: 0.45 }, { id: 'turno', x: 0.27, y: 0.2, numero: '98' }],
    luces: () => [],
    pintar(c) {
      paredDia(c, { color: '#bfe0f5', piso: '#eef0ea', junta: 'rgba(80,110,130,0.2)', zocalo: '#2f6f9f', luz: [0.5, 0.05] });
      c.fillStyle = '#fff'; for (const x of [120, 460, 800]) { c.fillRect(x, 120, 200, 34); c.strokeStyle = T; c.lineWidth = 4; c.strokeRect(x, 120, 200, 34); }
      rr(c, 500, 250, 520, 120, 14, '#f2b51d', 6); texto(c, 'ATENCIÓN RÁPIDA', 760, 312, 48, '#2a1a18');
      rr(c, 500, 392, 330, 62, 8, '#fff', 5); texto(c, 'SU TIEMPO', 612, 425, 32, '#2f6f9f'); texto(c, 'VALE', 768, 425, 36, '#e8493f'); // arriba, para que no asome detrás de las cabezas
      planta(c, 60, 1300, 1.05);
    }
  },
  // Oficina de viernes: ventana, cubículos y el reloj que manda (objeto reloj_pared)
  oficina_dia: {
    puntos: { escritorio: [0.3, 0.3], jefe: [0.76, 0.35], puerta: [0.95, 0.45], centro: [0.5, 0.2] }, ventanas: [], oscuridad: 0, ambiente: 'zumbido', claro: true,
    fijos: [{ id: 'reloj_pared', x: 0.5, y: 0.2, escala: 1.5, hora: '4:59', moderno: true }, { id: 'escritorio_dia', x: 0.17, y: 0.83, capa: 0.12 }],
    luces: () => [],
    pintar(c) {
      paredDia(c, { color: '#f3e3c8', piso: '#8fa9b8', junta: 'rgba(30,50,70,0.18)', luz: [0.15, 0.2] });
      ventanaDia(c, 60, 290, 340, 400, { marco: '#dfe5ea' }); c.fillStyle = 'rgba(255,255,255,0.75)'; for (let i = 0; i < 6; i++) c.fillRect(66, 296 + i * 24, 328, 12);
      rr(c, 700, 300, 310, 230, 8, '#2f7fd1', 6); texto(c, 'AQUÍ SOMOS', 855, 372, 38, '#fff'); texto(c, 'FAMILIA', 855, 440, 62, '#ffd84a');
      // cubículos del fondo
      for (const [x, col] of [[430, '#6bb39a'], [690, '#e39a5b']]) { rr(c, x, 850, 240, 330, 10, col, 6); c.fillStyle = 'rgba(255,255,255,0.8)'; c.save(); c.translate(x + 60, 900); c.rotate(-0.08); c.fillRect(-26, -22, 56, 50); c.restore(); c.save(); c.translate(x + 160, 920); c.rotate(0.1); c.fillStyle = '#ffe27a'; c.fillRect(-26, -26, 52, 52); c.restore(); }
      rr(c, 950, 640, 130, 540, 6, '#a8673c', 6); c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(974, 930, 12, 0, PI2); c.fill(); planta(c, 660, 1240, 0.8);
    }
  },
  // Bus por dentro, visto de lado: el paisaje pasa por las ventanas (objeto «paisaje_bus»)
  bus: {
    puntos: { puerta: [0.13, 0.1], izq: [0.32, 0.3], centro: [0.52, 0.2], der: [0.76, 0.25], fondo: [0.9, 0.5] }, ventanas: [], oscuridad: 0, ambiente: 'bus', claro: true,
    fijos: [{ id: 'paisaje_bus', x: 0, y: 0 }, { id: 'asientos_bus', x: 0, y: 0 }, { id: 'barra_bus', x: 0, y: 0, capa: 0.05 }],
    luces: () => [],
    pintar(c) { c.fillStyle = '#7cc7ea'; c.fillRect(0, 0, W, H); }
  },
  // Sala de casa: puerta abierta a la calle a la izquierda, sofá con su tapetito y cuadro de familia sin caras
  sala_dia: {
    puntos: { puerta: [0.16, 0.3], centro: [0.5, 0.2], izq: [0.3, 0.2], der: [0.74, 0.25], sofa: [0.7, 0.5] }, ventanas: [], oscuridad: 0, ambiente: 'calle', claro: true,
    fijos: [],
    luces: () => [],
    pintar(c) {
      paredDia(c, { color: '#f7b98b', piso: '#d9c3a0', luz: [0.2, 0.3] });
      cieloDia(c, 30, 450, 210, 730); c.fillStyle = '#cfa777'; c.fillRect(30, 1060, 210, 120); c.strokeStyle = '#7a4a2c'; c.lineWidth = 26; c.strokeRect(30, 450, 210, 740); c.strokeStyle = T; c.lineWidth = 5; c.strokeRect(16, 436, 238, 760);
      // cuadros altos, por encima de las cabezas
      rr(c, 560, 330, 210, 160, 6, '#8a5a34', 6); c.fillStyle = '#bfe6f5'; c.fillRect(578, 348, 174, 124); c.fillStyle = '#5fae6b'; c.beginPath(); c.moveTo(578, 472); c.lineTo(578, 430); c.quadraticCurveTo(630, 380, 680, 428); c.quadraticCurveTo(720, 400, 752, 436); c.lineTo(752, 472); c.fill(); c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(716, 378, 15, 0, PI2); c.fill();
      rr(c, 830, 300, 200, 110, 6, '#fff7e0', 5); texto(c, 'HOGAR', 930, 338, 36, '#e8493f'); texto(c, 'DULCE HOGAR', 930, 376, 23, '#2f6f9f');
      // sofá
      rr(c, 470, 960, 570, 190, 50, '#3f8f7d', 7); rr(c, 440, 1040, 90, 190, 40, '#357a6b', 7); rr(c, 980, 1040, 90, 190, 40, '#357a6b', 7); rr(c, 510, 1110, 490, 110, 26, '#4fa893', 7); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(690, 958); c.lineTo(830, 958); c.lineTo(812, 1030); for (let i = 0; i < 5; i++) c.quadraticCurveTo(798 - i * 21, 1050, 790 - i * 21, 1030); c.closePath(); c.fill(); c.strokeStyle = T; c.lineWidth = 3; c.stroke();
    }
  },
  // Velorio en la casa: ataúd cerrado, flores, velas y la corona con su cinta, que cuelga más arriba que las cabezas
  velorio: {
    puntos: { izq: [0.26, 0.2], centro: [0.5, 0.2], der: [0.74, 0.25], fondo: [0.5, 0.6] }, ventanas: [], oscuridad: 0, ambiente: 'murmullo', claro: true,
    fijos: [],
    luces: () => [],
    pintar(c) {
      paredDia(c, { color: '#cdbfe0', piso: '#cbb79a', luz: [0.5, 0.3] });
      for (const s of [-1, 1]) { c.fillStyle = '#7d5a9e'; c.strokeStyle = T; c.lineWidth = 5; c.beginPath(); c.moveTo(540 + s * 560, 230); c.lineTo(540 + s * 250, 230); c.quadraticCurveTo(540 + s * 330, 520, 540 + s * 500, 640); c.lineTo(540 + s * 560, 640); c.closePath(); c.fill(); c.stroke(); } rr(c, -20, 206, 1120, 34, 10, '#5f4280', 5);
      // corona de flores y su cinta
      const r = azar(11); for (let i = 0; i < 26; i++) { const a = i * PI2 / 26; c.fillStyle = i % 2 ? '#3c9a56' : '#2f7f47'; c.beginPath(); c.ellipse(540 + Math.cos(a) * 112, 400 + Math.sin(a) * 112, 40, 20, a, 0, PI2); c.fill(); } for (let i = 0; i < 16; i++) { const a = i * PI2 / 16 + 0.1, col = ['#ffffff', '#f7cf2d', '#e86aa0'][Math.floor(r() * 3)]; for (let k = 0; k < 5; k++) { c.fillStyle = col; c.beginPath(); c.arc(540 + Math.cos(a) * 110 + Math.cos(k * PI2 / 5) * 13, 400 + Math.sin(a) * 110 + Math.sin(k * PI2 / 5) * 13, 11, 0, PI2); c.fill(); } c.fillStyle = '#f2951d'; c.beginPath(); c.arc(540 + Math.cos(a) * 110, 400 + Math.sin(a) * 110, 8, 0, PI2); c.fill(); }
      rr(c, 322, 372, 436, 74, 8, '#fff7e0', 5); texto(c, 'DESCANSE EN PAZ', 540, 411, 39, '#6b3f8f');
      // ataúd sobre su mesa, con flores encima
      c.fillStyle = '#f4f0fa'; c.strokeStyle = T; c.lineWidth = 6; c.beginPath(); c.moveTo(210, 1080); c.lineTo(870, 1080); c.lineTo(850, 1240); c.lineTo(230, 1240); c.closePath(); c.fill(); c.stroke(); rr(c, 200, 960, 680, 126, 22, '#8a5230', 7); rr(c, 214, 934, 652, 46, 20, '#a8673c', 7); for (const x of [300, 540, 780]) { c.strokeStyle = '#f2c230'; c.lineWidth = 10; c.beginPath(); c.moveTo(x - 34, 1030); c.lineTo(x + 34, 1030); c.stroke(); }
      for (let i = 0; i < 7; i++) { c.fillStyle = ['#ffffff', '#e86aa0', '#f7cf2d'][i % 3]; c.beginPath(); c.arc(470 + i * 24, 926 - (i % 2) * 14, 17, 0, PI2); c.fill(); c.strokeStyle = T; c.lineWidth = 3; c.stroke(); }
      // velas a los lados
      for (const x of [60, 1010]) { c.fillStyle = '#b98a3c'; c.fillRect(x - 6, 960, 12, 260); rr(c, x - 34, 1210, 68, 16, 6, '#b98a3c', 4); rr(c, x - 26, 944, 52, 18, 6, '#b98a3c', 4); rr(c, x - 15, 850, 30, 96, 5, '#fffbe8', 4); c.fillStyle = 'rgba(255,200,80,0.35)'; c.beginPath(); c.arc(x, 826, 44, 0, PI2); c.fill(); c.fillStyle = '#ffb52e'; c.beginPath(); c.moveTo(x, 796); c.quadraticCurveTo(x + 15, 832, x, 848); c.quadraticCurveTo(x - 15, 832, x, 796); c.fill(); }
    }
  }
};

/* ---------- objetos ---------- */
export const OBJETOS_DIA = {
  // Equipaje de la suegra: valijas, colchón enrollado y la gallina en su canasto, que cabecea
  equipaje(c, x, y, s, t) {
    c.save(); c.translate(x, y); c.scale(s, s); rr(c, -130, -130, 260, 130, 16, '#c0473f', 7); rr(c, -26, -152, 52, 24, 10, '#7a2e22', 5); c.fillStyle = '#f2c230'; c.fillRect(-90, -130, 16, 130); c.fillRect(74, -130, 16, 130); rr(c, -112, -226, 214, 96, 14, '#2f7fd1', 7); c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 6; c.beginPath(); c.moveTo(-100, -178); c.lineTo(90, -178); c.stroke();
    const p = Math.sin(t * 5) > 0.55 ? 7 : 0; c.fillStyle = '#fff'; c.strokeStyle = T; c.lineWidth = 5; c.beginPath(); c.moveTo(-66, -262); c.quadraticCurveTo(-92, -322, -52, -318); c.quadraticCurveTo(-20, -288, 14, -300); c.quadraticCurveTo(22, -344, 46, -342 + p); c.quadraticCurveTo(72, -338 + p, 66, -300); c.quadraticCurveTo(66, -256, 30, -250); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#e8493f'; for (const d of [-9, 1, 11]) { c.beginPath(); c.arc(46 + d, -346 + p, 7, 0, PI2); c.fill(); } c.fillStyle = '#f2951d'; c.beginPath(); c.moveTo(66, -326 + p); c.lineTo(86, -318 + p); c.lineTo(66, -311 + p); c.closePath(); c.fill(); c.lineWidth = 3; c.stroke(); c.fillStyle = '#2a1512'; c.beginPath(); c.arc(54, -325 + p, 4.5, 0, PI2); c.fill();
    c.fillStyle = '#c99a54'; c.lineWidth = 6; c.beginPath(); c.moveTo(-88, -272); c.lineTo(80, -272); c.lineTo(62, -224); c.lineTo(-70, -224); c.closePath(); c.fill(); c.stroke(); c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-68 + i * 26, -268); c.lineTo(-58 + i * 22, -228); c.stroke(); } c.restore(); return null;
  },
  // Colchón, base de madera y cobija de tigre (tapa las piernas de quien esté recostado). o.tapado 0–1 sube la cobija
  cama_tigre(c, x, y, s, t, o = {}) {
    c.save(); c.translate(x, y); c.scale(s, s); const k = o.tapado ?? 0, r = 3 * Math.sin(t * 2.2);
    rr(c, -470, 0, 1060, 150, 26, '#fdf3dc', 6); rr(c, -490, 130, 1080, 90, 12, '#9a5f36', 6); c.fillStyle = '#7a4a2c'; c.fillRect(-460, 220, 44, 70);
    const cob = () => { c.beginPath(); c.moveTo(-20 - k * 255, 60 - k * 215); c.quadraticCurveTo(0 - k * 150, -50 - k * 190, 90 - k * 50, -72 - k * 105 - r); c.quadraticCurveTo(200, -150 - r, 290, -146 - r); c.quadraticCurveTo(400, -130, 470, -60); c.quadraticCurveTo(540, -60, 620, -50); c.lineTo(620, 250); c.quadraticCurveTo(420, 285, 260, 262); c.quadraticCurveTo(110, 240, 10, 268); c.quadraticCurveTo(-50 - k * 170, 180, -20 - k * 255, 60 - k * 215); c.closePath(); };
    cob(); c.fillStyle = '#f0902f'; c.fill(); c.save(); c.clip(); c.fillStyle = '#c65f1c'; c.fillRect(-200, 214, 900, 80);
    c.strokeStyle = '#2a1512'; c.lineCap = 'round'; c.lineWidth = 17; for (const [a, b, d, e] of [[20, -30, 60, 40], [70, -60, 100, -10], [20, 90, 70, 130], [60, 160, 110, 190], [440, -60, 420, 0], [500, -20, 470, 50], [560, -10, 530, 70], [500, 110, 460, 150], [570, 130, 540, 190]]) { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + d) / 2 + 18, (b + e) / 2 - 8, d, e); c.stroke(); }
    // cara del tigre
    c.translate(290, 34); c.scale(0.94, 0.94); for (const sx of [-1, 1]) { c.beginPath(); c.arc(sx * 98, -92, 36, 0, PI2); c.fillStyle = '#f7a94a'; c.fill(); c.strokeStyle = '#2a1512'; c.lineWidth = 7; c.stroke(); c.beginPath(); c.arc(sx * 98, -92, 17, 0, PI2); c.fillStyle = '#ffd9b0'; c.fill(); } c.beginPath(); c.ellipse(0, 0, 138, 122, 0, 0, PI2); c.fillStyle = '#f7a94a'; c.fill(); c.lineWidth = 7; c.strokeStyle = '#2a1512'; c.stroke();
    c.fillStyle = '#fff3dd'; for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(sx * 34, 48, 44, 34, 0, 0, PI2); c.fill(); } c.lineWidth = 12; for (const sx of [-1, 1]) { for (const [a, b, d, e] of [[126, -26, 88, -14], [130, 12, 94, 14], [112, 50, 84, 42]]) { c.beginPath(); c.moveTo(sx * a, b); c.lineTo(sx * d, e); c.stroke(); } } for (const [a, b] of [[0, -112], [-36, -104], [36, -104]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(a * 0.7, b + 40); c.stroke(); }
    for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(sx * 50, -14, 23, 25, 0, 0, PI2); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 6; c.stroke(); c.beginPath(); c.arc(sx * 50 - 8 + 5 * Math.sin(t * 0.8), -12, 10, 0, PI2); c.fillStyle = '#2a1512'; c.fill(); } c.beginPath(); c.moveTo(-18, 24); c.lineTo(18, 24); c.lineTo(0, 44); c.closePath(); c.fillStyle = '#e0526a'; c.fill(); c.stroke(); c.beginPath(); c.moveTo(-34, 60); c.quadraticCurveTo(0, 84, 34, 60); c.stroke();
    c.restore(); cob(); c.strokeStyle = T; c.lineWidth = 7; c.stroke(); c.restore(); return null;
  },
  ventilador(c, x, y, s, t) { c.save(); c.translate(x, y); c.scale(s * 0.9, s * 0.9); c.fillStyle = '#e9eef2'; c.strokeStyle = T; c.lineWidth = 5; c.fillRect(-9, 80, 18, 180); c.strokeRect(-9, 80, 18, 180); rr(c, -60, 250, 120, 22, 10, '#e9eef2', 5); c.beginPath(); c.arc(0, 0, 96, 0, PI2); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fill(); c.stroke(); c.save(); c.rotate(t * 17); c.fillStyle = 'rgba(47,127,209,0.75)'; for (let i = 0; i < 3; i++) { c.rotate(PI2 / 3); c.beginPath(); c.ellipse(0, -46, 24, 42, 0.35, 0, PI2); c.fill(); } c.restore(); c.lineWidth = 2; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(i * PI2 / 12) * 94, Math.sin(i * PI2 / 12) * 94); c.stroke(); } c.beginPath(); c.arc(0, 0, 17, 0, PI2); c.fillStyle = '#e8493f'; c.fill(); c.lineWidth = 4; c.stroke(); c.restore(); return null; },
  // Mostrador de la pulpería con frasco de confites, pesa y panel pintado
  mostrador(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s); rr(c, -370, -370, 780, 510, 10, '#2f9e8f', 7); c.fillStyle = 'rgba(255,255,255,0.22)'; for (let i = 0; i < 6; i++) c.fillRect(-350 + i * 128, -330, 8, 440); rr(c, -400, -412, 840, 56, 10, '#c98146', 7); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(-390, -404, 820, 9);
    texto(c, 'PULPERÍA', -90, -30, 76, '#fff7e0', { borde: '#1b5f56', trazo: 15 }); texto(c, 'DOÑA MIRNA', -90, 44, 48, '#ffd84a', { borde: '#1b5f56', trazo: 12 });
    rr(c, 250, -540, 112, 128, 18, 'rgba(230,245,250,0.75)', 5); const r = azar(5); for (let i = 0; i < 26; i++) { c.beginPath(); c.arc(268 + r() * 76, -424 - r() * 82, 11, 0, PI2); c.fillStyle = COLORES[Math.floor(r() * 6)]; c.fill(); } rr(c, 244, -560, 124, 26, 8, '#e8493f', 5);
    rr(c, -370, -452, 120, 40, 8, '#e9eef2', 5); rr(c, -384, -478, 148, 22, 8, '#b9c4cc', 5); c.restore(); return null;
  },
  // Ventanilla del banco: mostrador con vidrio y el rótulo de la caja
  ventanilla(c, x, y, s, t, o = {}) {
    c.save(); c.translate(x, y); c.scale(s, s); rr(c, -330, -400, 760, 440, 6, '#3f86b8', 7); c.fillStyle = '#ffffff22'; c.fillRect(-310, -350, 700, 18); rr(c, -350, -440, 800, 50, 8, '#f4f0e6', 7);
    c.fillStyle = 'rgba(215,240,250,0.2)'; c.fillRect(-300, -1040, 700, 600); c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 16; c.beginPath(); c.moveTo(250, -1020); c.lineTo(120, -760); c.moveTo(310, -1020); c.lineTo(220, -840); c.stroke(); c.strokeStyle = '#dfe5ea'; c.lineWidth = 16; c.strokeRect(-300, -1040, 700, 600); c.strokeStyle = T; c.lineWidth = 4; c.strokeRect(-310, -1050, 720, 612); rr(c, -60, -500, 200, 60, 8, '#c9dfe9', 5);
    rr(c, -40, -1130, 200, 78, 10, '#e8493f', 6); texto(c, o.rotulo || 'CAJA 3', 60, -1090, 46, '#fff'); if (o.caido) { c.save(); c.rotate(-0.07); rr(c, -130, -330, 380, 150, 10, '#fff8d8', 7); texto(c, 'NO HAY', 60, -286, 52, '#e8493f'); texto(c, 'SISTEMA', 60, -226, 52, '#e8493f'); c.restore(); } c.restore(); return null;
  },
  // Pantalla del turno (o.numero); parpadea al cambiar
  turno(c, x, y, s, t, o = {}) { const on = (o.tc ?? 9) > 0.9 || Math.floor((o.tc ?? 0) * 8) % 2 === 0; c.save(); c.translate(x, y); c.scale(s, s); rr(c, -170, -110, 340, 220, 14, '#1d2530', 7); texto(c, 'TURNO', 0, -68, 40, '#e9eef2'); if (on) { c.shadowColor = 'rgba(255,60,50,0.9)'; c.shadowBlur = 22; texto(c, String(o.numero ?? '98'), 0, 28, 132, '#ff4a3c'); } c.restore(); return null; },
  escritorio_dia(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); rr(c, -260, -420, 620, 40, 8, '#c98146', 6); rr(c, -240, -380, 200, 380, 6, '#a8673c', 6); for (const yy of [-360, -240, -120]) { rr(c, -222, yy, 164, 96, 6, '#c08050', 4); c.fillStyle = '#ffd84a'; c.fillRect(-160, yy + 42, 40, 10); } c.fillStyle = '#a8673c'; c.fillRect(306, -380, 34, 380); c.strokeStyle = T; c.lineWidth = 5; c.strokeRect(306, -380, 34, 380);
    rr(c, -170, -640, 270, 180, 12, '#2b3240', 6); c.fillStyle = '#8fd8f2'; c.fillRect(-154, -624, 238, 148); c.fillStyle = '#fff'; for (let i = 0; i < 5; i++) c.fillRect(-140, -610 + i * 26, 90 + (i * 47) % 110, 10); c.fillStyle = '#2b3240'; c.fillRect(-50, -460, 30, 40); rr(c, 190, -520, 110, 100, 4, '#fff', 4); rr(c, 180, -535, 110, 100, 4, '#fffbe8', 4); rr(c, 178, -470, 50, 52, 6, '#e8493f', 5); c.restore(); return null; },
  // Bus: paisaje que corre (o.parado lo detiene), carrocería, asientos y barra
  paisaje_bus(c, x, y, s, t, o = {}) {
    const v = o.parado ? 0 : t * (o.vel ?? 520); c.save(); c.beginPath(); c.rect(0, 380, W, 480); c.clip(); const g = c.createLinearGradient(0, 380, 0, 860); g.addColorStop(0, '#74c8f3'); g.addColorStop(1, '#e4f6fb'); c.fillStyle = g; c.fillRect(0, 380, W, 480);
    c.fillStyle = '#7fc08a'; for (let i = -1; i < 4; i++) { const px = i * 520 - (v * 0.15) % 520; c.beginPath(); c.moveTo(px, 760); c.quadraticCurveTo(px + 260, 520, px + 520, 760); c.fill(); }
    for (let i = -1; i < 7; i++) { const n = i + Math.floor(v / 260), px = i * 260 - (v % 260), col = COLORES[((n * 5) % 9 + 9) % 9], h = 150 + ((n * 37) % 90 + 90) % 90; c.fillStyle = col === '#f4f0e6' ? '#f0b98a' : tono(col, 0.18); c.fillRect(px, 820 - h, 200, h); c.fillStyle = '#9a4a34'; c.fillRect(px - 10, 806 - h, 220, 20); c.fillStyle = '#fff'; c.fillRect(px + 30, 850 - h, 50, 56); c.fillStyle = tono('#6b4a34', 0); c.fillRect(px + 120, 860 - h, 46, h); }
    c.fillStyle = '#6d727a'; c.fillRect(0, 812, W, 60); c.restore(); return null;
  },
  asientos_bus(c) {
    // techo, marco de ventanas y pared
    c.fillStyle = '#f6efdc'; c.fillRect(0, 0, W, 380); c.fillStyle = '#e4d8bb'; c.fillRect(0, 120, W, 12); c.fillStyle = '#f2b51d'; c.fillRect(0, 846, W, 340); c.fillStyle = '#d3392f'; c.fillRect(0, 900, W, 60); for (const px of [-20, 330, 690, 1050]) rr(c, px, 366, 50, 494, 4, '#f6efdc', 5); c.fillStyle = '#f6efdc'; c.fillRect(0, 366, W, 26); c.fillRect(0, 836, W, 26); c.strokeStyle = T; c.lineWidth = 5; for (const yy of [366, 862]) { c.beginPath(); c.moveTo(0, yy); c.lineTo(W, yy); c.stroke(); }
    rr(c, 330, 190, 560, 96, 12, '#2f7fd1', 6); texto(c, 'DIOS ES MI COPILOTO', 610, 240, 42, '#fff');
    for (let i = 0; i < 9; i++) { c.fillStyle = COLORES[i % 6]; c.beginPath(); c.moveTo(i * 124, 132); c.lineTo(i * 124 + 100, 132); c.lineTo(i * 124 + 50, 178); c.closePath(); c.fill(); }
    // piso y asientos
    c.fillStyle = '#5f6d7a'; c.fillRect(0, 1186, W, H - 1186); c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 5; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(0, 1220 + i * 62); c.lineTo(W, 1220 + i * 62); c.stroke(); }
    for (const px of [170, 520, 870]) { rr(c, px, 900, 210, 330, 34, '#2f8f83', 7); rr(c, px + 20, 920, 170, 120, 24, '#46b3a5', 0); rr(c, px - 16, 1190, 240, 80, 24, '#2f8f83', 7); }
    return null;
  },
  barra_bus(c, x, y, s, t) { c.lineCap = 'round'; c.strokeStyle = T; c.lineWidth = 34; c.beginPath(); c.moveTo(-20, 420); c.lineTo(W + 20, 420); c.stroke(); c.strokeStyle = '#e9eef2'; c.lineWidth = 23; c.stroke(); c.lineCap = 'butt'; for (let i = 0; i < 4; i++) { const px = 150 + i * 270, a = 0.12 * Math.sin(t * 3.1 + i); c.save(); c.translate(px, 430); c.rotate(a); c.strokeStyle = '#d3392f'; c.lineWidth = 11; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 66); c.stroke(); c.strokeStyle = '#2a1a18'; c.lineWidth = 13; c.beginPath(); c.arc(0, 98, 30, 0, PI2); c.stroke(); c.restore(); } return null; }
};

