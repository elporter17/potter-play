// Lugares de trabajo de día para los sketches: puesto de baleadas, puesto de frutas, gimnasio, salón de belleza y obra, con sus
// muebles; y tres objetos sueltos: perro, zapato_regalo y bola_cristal. Mismo formato que fondos-dia.mjs.
// En los puestos, el que vende va detrás de la mesa (el mueble tiene «capa»). Rótulos inventados: nada de marcas.
import { W, H, PI2, azar } from './util.mjs';

const T = 'rgba(45,28,26,0.92)';
const F = (px) => `900 ${px}px Montserrat`;
function rr(c, x, y, w, h, r, color, lw = 5) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = color; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = T; c.stroke(); } }
function elipse(c, x, y, rx, ry, color, lw = 5, giro = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, giro, 0, PI2); c.fillStyle = color; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = T; c.stroke(); } }
function texto(c, s, x, y, px, color = '#2a1a18', borde = null) { c.save(); c.font = F(px); c.textAlign = 'center'; c.textBaseline = 'middle'; if (borde) { c.lineJoin = 'round'; c.lineWidth = px * 0.2; c.strokeStyle = borde; c.strokeText(s, x, y); } c.fillStyle = color; c.fillText(s, x, y); c.restore(); }

// Calle con sol, cerros y casas de colores; acera de adoquín
function calle(c, casas) {
  const g = c.createLinearGradient(0, 0, 0, 1000); g.addColorStop(0, '#5fbdf0'); g.addColorStop(1, '#e6f6fb'); c.fillStyle = g; c.fillRect(0, 0, W, 1180);
  for (const [x, y, s] of [[170, 260, 1.2], [610, 170, 0.9], [960, 250, 0.7]]) for (const [dx, r] of [[-50, 34], [0, 50], [52, 36]]) elipse(c, x + dx * s, y, r * s * 1.2, r * s * 0.8, 'rgba(255,255,255,0.92)', 0);
  c.fillStyle = '#5fae6b'; c.beginPath(); c.moveTo(0, 1180); c.lineTo(0, 700); c.quadraticCurveTo(200, 520, 420, 690); c.quadraticCurveTo(700, 500, 1080, 720); c.lineTo(1080, 1180); c.fill();
  casas.forEach(([x, y, w, color, puerta], i) => { rr(c, x, y, w, 1180 - y, 2, color, 5); c.fillStyle = '#b5533c'; c.beginPath(); c.moveTo(x - 16, y + 6); c.lineTo(x + 14, y - 44); c.lineTo(x + w - 14, y - 44); c.lineTo(x + w + 16, y + 6); c.closePath(); c.fill(); c.strokeStyle = T; c.lineWidth = 5; c.stroke();
    rr(c, x + 26, y + 70, 74, 92, 4, '#bfe6f5', 5); if (puerta) rr(c, x + w - 104, 960, 78, 220, 4, i % 2 ? '#7a4a2c' : '#2f7fd1', 5); });
  c.fillStyle = '#d9cbb2'; c.fillRect(0, 1180, W, H - 1180); c.strokeStyle = 'rgba(120,90,60,0.25)'; c.lineWidth = 4;
  for (let i = 0, y = 1180; y < H; i++, y += 38 + i * 18) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } for (let i = -9; i <= 9; i++) { c.beginPath(); c.moveTo(W / 2 + i * 100, 1180); c.lineTo(W / 2 + i * 250, H); c.stroke(); }
  c.fillStyle = 'rgba(60,30,20,0.35)'; c.fillRect(0, 1175, W, 8);
}
// Toldo de rayas con su lona de fondo, sus palos y el rótulo colgado
function toldo(c, { a, b, lona, rotulo, fondoRotulo }) {
  rr(c, 440, 440, 610, 760, 4, lona, 5); c.fillStyle = 'rgba(90,45,20,0.16)'; c.fillRect(443, 443, 604, 130);
  for (const x of [424, 1036]) rr(c, x, 400, 24, 800, 4, '#a8794c', 5);
  const n = 8, x0 = 372, x1 = 1112, y0 = 296, y1 = 420, d = (x1 - x0) / n; for (let i = 0; i < n; i++) { const xa = x0 + i * d, ta = x0 + 50 + i * (d - 12.5); c.beginPath(); c.moveTo(ta, y0); c.lineTo(ta + d - 12.5, y0); c.lineTo(xa + d, y1); c.arc(xa + d / 2, y1, d / 2, 0, Math.PI); c.closePath(); c.fillStyle = i % 2 ? b : a; c.fill(); c.lineWidth = 5; c.strokeStyle = T; c.stroke(); }
  for (const x of [540, 890]) { c.strokeStyle = '#6b4a34'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, 440); c.lineTo(x, 482); c.stroke(); }
  rr(c, 480, 476, 470, 118, 14, fondoRotulo, 7); texto(c, rotulo[0], 715, 513, 42, '#fff7e0'); texto(c, rotulo[1], 715, 561, 42, '#ffd84a');
}
function interior(c, { pared, zocalo, piso, junta = 'rgba(60,40,60,0.18)' }) {
  c.fillStyle = pared; c.fillRect(0, 0, W, 1180); const g = c.createRadialGradient(W * 0.3, H * 0.25, 60, W * 0.3, H * 0.25, 1200); g.addColorStop(0, 'rgba(255,250,225,0.5)'); g.addColorStop(1, 'rgba(80,50,90,0.12)'); c.fillStyle = g; c.fillRect(0, 0, W, 1180);
  c.fillStyle = zocalo; c.fillRect(0, 1130, W, 50); c.fillStyle = piso; c.fillRect(0, 1180, W, H - 1180); c.strokeStyle = junta; c.lineWidth = 4;
  for (let i = 0, y = 1180; y < H; i++, y += 34 + i * 17) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } for (let i = -9; i <= 9; i++) { c.beginPath(); c.moveTo(W / 2 + i * 95, 1180); c.lineTo(W / 2 + i * 240, H); c.stroke(); }
  c.fillStyle = 'rgba(60,30,20,0.35)'; c.fillRect(0, 1175, W, 8);
}
const reflejo = (c, x, y, w, h) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 20; for (const k of [0.25, 0.4]) { c.beginPath(); c.moveTo(x + w * k, y + h); c.lineTo(x + w * (k + 0.45), y); c.stroke(); } c.restore(); };
const PUESTO = { puntos: { mostrador: [0.67, 0.52], cliente: [0.24, 0.12], centro: [0.45, 0.15] }, ventanas: [], oscuridad: 0, ambiente: 'calle', claro: true, luces: () => [] };
const LOCAL = { puntos: { centro: [0.5, 0.2], izq: [0.3, 0.2], der: [0.74, 0.25] }, ventanas: [], oscuridad: 0, ambiente: 'murmullo', claro: true, fijos: [], luces: () => [] };

export const FONDOS_OFICIO = {
  puesto_baleadas: { ...PUESTO, fijos: [{ id: 'mesa_baleadas', x: 0.68, y: 0.79, capa: 0.4 }],
    pintar(c) { calle(c, [[-60, 640, 260, '#f7b7c0', true], [214, 700, 230, '#ffe08a', false]]); toldo(c, { a: '#e8493f', b: '#fff7e0', lona: '#ffe9bd', rotulo: ['HOY SÍ HAY', 'BALEADAS'], fondoRotulo: '#c2352c' }); } },
  puesto_frutas: { ...PUESTO, fijos: [{ id: 'mesa_frutas', x: 0.68, y: 0.79, capa: 0.4 }],
    pintar(c) { calle(c, [[-60, 700, 240, '#9fd8e8', false], [196, 620, 250, '#c9b3e6', true]]); toldo(c, { a: '#3aa66b', b: '#fff7e0', lona: '#e3f3d3', rotulo: ['SI LA TOCA,', 'SE LA LLEVA'], fondoRotulo: '#1f7a4d' }); } },
  gimnasio: { ...LOCAL,
    pintar(c) { interior(c, { pared: '#9ad7e0', zocalo: '#2f5f8f', piso: '#8f97a8' });
      // espejo, pesas en su rejilla y caminadora
      rr(c, 40, 470, 420, 560, 6, '#dff1f7', 9); reflejo(c, 46, 476, 408, 548);
      rr(c, 640, 312, 380, 118, 12, '#f2b51d', 6); texto(c, 'SÍ SE PUEDE', 830, 352, 46); texto(c, '(EL LUNES)', 830, 402, 34, '#b3271d');
      for (const [y, r] of [[720, 24], [860, 32], [1010, 40]]) { rr(c, 560, y + r, 480, 16, 4, '#5a6275', 5); for (let i = 0; i < 4; i++) { const x = 620 + i * 120, col = ['#e8493f', '#2f7fd1', '#3aa66b', '#8d5bc2'][i]; rr(c, x - 34, y - 6, 68, 12, 3, '#c9d2da', 4); for (const s of [-1, 1]) rr(c, x + s * 40 - 13, y - r, 26, r * 2, 7, col, 5); } }
      for (const x of [560, 1024]) rr(c, x, 660, 16, 520, 3, '#5a6275', 5);
      c.save(); c.translate(120, 1240); rr(c, -60, -30, 330, 44, 12, '#39404f', 6); c.fillStyle = '#1d2230'; c.fillRect(-40, -34, 290, 14); c.strokeStyle = T; c.lineCap = 'round'; for (const [w, col] of [[30, T], [20, '#c9d2da']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(-34, -30); c.lineTo(-10, -330); c.lineTo(90, -330); c.stroke(); } rr(c, -44, -400, 100, 76, 10, '#e8493f', 5); c.lineCap = 'butt'; c.restore(); } },
  salon: { ...LOCAL,
    pintar(c) { interior(c, { pared: '#f6b6cf', zocalo: '#c65a88', piso: '#efe2ea' });
      rr(c, 600, 312, 420, 118, 20, '#8d5bc2', 6); texto(c, 'CORTES', 810, 350, 48, '#fff7e0'); texto(c, 'Y CONSEJOS', 810, 400, 40, '#ffd84a');
      // dos espejos con focos y su repisa con frascos
      for (const x of [60, 600]) { rr(c, x, 500, 400, 440, 30, '#fff3dd', 7); rr(c, x + 34, 534, 332, 372, 12, '#d8eef6', 5); reflejo(c, x + 37, 537, 326, 366); for (let i = 0; i < 6; i++) elipse(c, x + 30 + i * 68, 517, 12, 12, '#ffdf55', 4); rr(c, x - 10, 968, 420, 26, 5, '#b77a45', 5);
        const r = azar(x); for (let i = 0; i < 7; i++) { const h = 40 + r() * 34, col = ['#e8493f', '#23a6a6', '#f2b51d', '#8d5bc2', '#3aa66b'][Math.floor(r() * 5)]; rr(c, x + 14 + i * 56, 968 - h, 34, h, 7, col, 4); rr(c, x + 23 + i * 56, 954 - h, 16, 16, 3, '#fff', 4); } }
      // silla
      c.save(); c.translate(540, 1290); rr(c, -16, -90, 32, 110, 4, '#b9c4cc', 5); elipse(c, 0, 26, 92, 20, '#b9c4cc', 5); rr(c, -100, -150, 200, 66, 24, '#c2352c', 6); rr(c, -84, -390, 168, 236, 36, '#c2352c', 6); c.restore();
      for (const [x, y, g] of [[250, 1560, 0.4], [430, 1690, -0.7], [720, 1600, 1.1], [880, 1760, 0.1]]) { c.save(); c.translate(x, y); c.rotate(g); c.strokeStyle = 'rgba(60,35,25,0.6)'; c.lineWidth = 6; c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(0, -22, 26, 2); c.stroke(); c.restore(); } } },
  // Cuarto en obra, sin puerta: pared de bloque a medio repellar y torcida, enchufe pegado al techo, escalera y cemento
  obra: { ...LOCAL, ambiente: 'calle',
    pintar(c) { interior(c, { pared: '#c9b8a4', zocalo: '#b3a18c', piso: '#b9b2a8' });
      c.fillStyle = '#efe6d6'; c.fillRect(0, 0, W, 300); c.save(); c.translate(0, 300); c.rotate(-0.03); c.fillStyle = '#8f7f6d'; c.fillRect(-30, 0, W + 60, 14); c.restore();
      c.save(); c.beginPath(); c.moveTo(0, 330); c.lineTo(620, 330); c.quadraticCurveTo(700, 480, 600, 620); c.quadraticCurveTo(520, 780, 660, 900); c.quadraticCurveTo(720, 1040, 610, 1130); c.lineTo(0, 1130); c.closePath(); c.clip(); c.fillStyle = '#a9a39b'; c.fillRect(0, 300, W, 900);
      c.rotate(-0.045); c.strokeStyle = '#d6d0c6'; c.lineWidth = 9; for (let i = 0, y = 340; y < 1260; y += 88, i++) { c.beginPath(); c.moveTo(-60, y); c.lineTo(760, y); c.stroke(); for (let x = -60 + (i % 2) * 85; x < 760; x += 170) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 88); c.stroke(); } } c.restore();
      // enchufe junto al techo, con su cable
      c.strokeStyle = '#3a3440'; c.lineWidth = 7; c.beginPath(); c.moveTo(860, 290); c.quadraticCurveTo(890, 330, 860, 356); c.stroke(); rr(c, 806, 352, 108, 84, 12, '#ffffff', 6); for (const x of [838, 882]) rr(c, x - 6, 376, 12, 32, 4, '#2a1a18', 0);
      // escalera, sacos y cubeta
      c.save(); c.translate(960, 1190); c.rotate(0.1); for (const x of [-62, 50]) rr(c, x, -640, 18, 640, 4, '#d98a3a', 5); for (let y = -580; y < -40; y += 92) rr(c, -50, y, 104, 16, 3, '#e8a55a', 5); c.restore();
      for (const [x, y] of [[420, 1150], [560, 1158], [490, 1066]]) { rr(c, x - 76, y - 92, 152, 96, 24, '#d8d2c6', 6); texto(c, 'CEMENTO', x, y - 42, 26, '#5a6275'); }
      c.beginPath(); c.moveTo(66, 1150); c.lineTo(196, 1150); c.lineTo(178, 1270); c.lineTo(84, 1270); c.closePath(); c.fillStyle = '#2f7fd1'; c.fill(); c.lineWidth = 6; c.strokeStyle = T; c.stroke(); elipse(c, 131, 1150, 65, 17, '#a9a39b', 6); } }
};

function mesa(c, tela, borde) { rr(c, -370, -370, 780, 510, 10, tela, 7); c.fillStyle = 'rgba(255,255,255,0.2)'; for (let i = 0; i < 6; i++) c.fillRect(-350 + i * 128, -330, 8, 440); rr(c, -400, -412, 840, 56, 10, borde, 7); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(-390, -404, 820, 9); }
const en = (c, x, y, s, f) => { c.save(); c.translate(x, y); c.scale(s, s); f(); c.restore(); return null; };
export const OBJETOS_OFICIO = {
  // Mesa con la plancha caliente (tortillas, una chuleta y humo que se mueve), frijoles, bolitas de masa y mantequilla
  mesa_baleadas: (c, x, y, s, t = 0) => en(c, x, y, s, () => {
    mesa(c, '#f2b51d', '#c98146'); texto(c, 'BALEADAS', 20, -40, 92, '#fff7e0', '#a83226'); texto(c, 'SENCILLAS Y CON TODO', 20, 40, 46, '#fff7e0', '#a83226');
    rr(c, -384, -450, 330, 40, 8, '#39404f', 6); rr(c, -372, -458, 306, 14, 5, '#1d2230', 0);
    for (const [dx, k] of [[-318, 0], [-220, 1.7], [-122, 3]]) { if (k === 3) { elipse(c, dx, -464, 48, 17, '#b5653a', 5, -0.06); elipse(c, dx + 40, -470, 11, 9, '#fff3d6', 4); } else elipse(c, dx, -462, 46, 13, '#f6dfae', 4); c.fillStyle = k === 3 ? '#7a3a1e' : '#c98b4a'; for (const [a, b] of [[-18, -3], [8, 3], [22, -4]]) { c.beginPath(); c.ellipse(dx + a, -462 + b, 7, 3, 0, 0, PI2); c.fill(); }
      c.lineCap = 'round'; for (let i = 0; i < 2; i++) { const f = (t * 0.45 + i / 2 + k * 0.21) % 1; c.strokeStyle = `rgba(255,255,255,${0.75 * Math.sin(f * Math.PI)})`; c.lineWidth = 13 + f * 8; c.beginPath(); for (let j = 0; j <= 6; j++) { const yy = -486 - f * 120 - j * 11, xx = dx + Math.sin(t * 2 + k + j * 0.7) * (6 + f * 12); if (j) c.lineTo(xx, yy); else c.moveTo(xx, yy); } c.stroke(); } c.lineCap = 'butt'; }
    for (const [dx, dy] of [[232, -474], [272, -486], [314, -476], [252, -500], [294, -504]]) elipse(c, dx, dy, 27, 23, '#fff3d6', 4);
    c.beginPath(); c.moveTo(184, -474); c.lineTo(364, -474); c.quadraticCurveTo(350, -412, 316, -410); c.lineTo(232, -410); c.quadraticCurveTo(198, -412, 184, -474); c.fillStyle = '#2f9e8f'; c.fill(); c.lineWidth = 5; c.strokeStyle = T; c.stroke();
    for (const [dx, col] of [[388, '#e8493f'], [420, '#fff7e0']]) { rr(c, dx - 13, -470, 26, 58, 7, col, 4); c.beginPath(); c.moveTo(dx - 8, -470); c.lineTo(dx, -492); c.lineTo(dx + 8, -470); c.closePath(); c.fillStyle = col; c.fill(); c.stroke(); } }),
  // Mesa con cajones de naranjas, guineos y piñas
  mesa_frutas: (c, x, y, s) => en(c, x, y, s, () => {
    for (const [dx, dy] of [[-330, -440], [-282, -446], [-234, -440], [-186, -446], [-306, -474], [-258, -480], [-210, -474], [-282, -506], [-234, -508]]) { elipse(c, dx, dy, 28, 27, '#f59a23', 4); elipse(c, dx - 8, dy - 9, 7, 5, 'rgba(255,255,255,0.6)', 0); }
    for (const dx of [250, 330, 404]) { for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(dx - 6, -496); c.quadraticCurveTo(dx + i * 16, -530, dx + i * 20, -552 + Math.abs(i) * 14); c.quadraticCurveTo(dx + i * 8 + 8, -520, dx + 6, -496); c.fillStyle = '#3c9a56'; c.fill(); c.lineWidth = 4; c.strokeStyle = T; c.stroke(); } elipse(c, dx, -452, 34, 50, '#e8b02e', 5); c.strokeStyle = 'rgba(120,70,10,0.5)'; c.lineWidth = 3; for (const k of [-24, -8, 8, 24]) { c.beginPath(); c.moveTo(dx - 28, -452 + k); c.lineTo(dx + 28, -452 + k + 12); c.stroke(); } }
    mesa(c, '#a9743f', '#c98146'); for (const yy of [-250, -130, -10]) { c.fillStyle = 'rgba(70,35,15,0.35)'; c.fillRect(-366, yy, 772, 8); }
    rr(c, -250, -230, 540, 190, 16, '#fff7e0', 6); texto(c, 'NARANJAS', 20, -172, 74, '#e0761a'); texto(c, 'DULCES DE VERDAD', 20, -92, 44, '#1f7a4d'); }),
  // Perro sentado que mueve la cola y respira con la lengua afuera
  perro: (c, x, y, s, t = 0, o = {}) => en(c, x, y, s, () => {
    if (o.flip) c.scale(-1, 1); const col = o.color || '#d99a4e', cla = '#fbe6c4', m = Math.sin(t * 11);
    c.save(); c.translate(-92, -48); c.rotate(-0.7 + m * 0.35); c.lineCap = 'round'; for (const [w, k] of [[38, T], [28, col]]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-46, -20, -54, -74); c.stroke(); } c.lineCap = 'butt'; c.restore();
    elipse(c, -42, -74, 82, 78, col, 6); c.beginPath(); c.moveTo(-46, -20); c.quadraticCurveTo(-30, -220, 40, -232); c.quadraticCurveTo(96, -170, 74, -6); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 6; c.strokeStyle = T; c.stroke(); elipse(c, 40, -110, 26, 58, cla, 0);
    for (const dx of [22, 68]) rr(c, dx - 20, -92, 40, 92, 18, col, 6); elipse(c, -70, -10, 46, 16, col, 6);
    c.save(); c.translate(44, -258 + Math.sin(t * 7) * 3); elipse(c, 0, 0, 84, 74, col, 6); elipse(c, 22, 26, 52, 38, cla, 0); const l = 26 + 5 * Math.sin(t * 14); c.beginPath(); c.moveTo(10, 46); c.lineTo(42, 46); c.quadraticCurveTo(46, 46 + l * 1.6, 26, 48 + l * 1.7); c.quadraticCurveTo(8, 46 + l * 1.6, 10, 46); c.fillStyle = '#f0718a'; c.fill(); c.lineWidth = 4; c.stroke();
    c.beginPath(); c.moveTo(-14, 34); c.quadraticCurveTo(6, 56, 26, 40); c.quadraticCurveTo(46, 56, 64, 32); c.lineWidth = 5; c.stroke(); elipse(c, 28, 12, 17, 12, '#2a1512', 0);
    for (const dx of [-22, 44]) { elipse(c, dx, -18, 19, 21, '#fff', 4); elipse(c, dx + 5, -15, 9, 10, '#2a1512', 0); } for (const [dx, g] of [[-74, 0.35], [80, -0.35]]) elipse(c, dx, -4, 24, 56, '#a8692c', 6, g); c.restore();
    rr(c, 0, -196, 88, 18, 9, '#e8493f', 5); elipse(c, 44, -172, 12, 12, '#ffd84a', 4); }),
  // El zapato de Reyes, con el sobre asomado
  zapato_regalo: (c, x, y, s) => en(c, x, y, s, () => { c.save(); c.translate(-40, -92); c.rotate(-0.18); rr(c, -46, -96, 96, 130, 6, '#fff7e0', 5); rr(c, -46, -96, 96, 20, 4, '#e8493f', 4); c.restore();
    c.beginPath(); c.moveTo(-100, 0); c.lineTo(-104, -98); c.quadraticCurveTo(-50, -82, -2, -98); c.quadraticCurveTo(30, -50, 96, -46); c.quadraticCurveTo(146, -34, 140, 0); c.closePath(); c.fillStyle = '#8a5230'; c.fill(); c.lineWidth = 6; c.strokeStyle = T; c.stroke(); rr(c, -106, -6, 252, 18, 6, '#3a2418', 5); c.strokeStyle = '#ffe9bd'; c.lineWidth = 6; for (const k of [0, 1, 2]) { c.beginPath(); c.moveTo(4 + k * 20, -86 + k * 13); c.lineTo(24 + k * 20, -58 + k * 8); c.stroke(); } }),
  // Mesita con mantel de estrellas y la bola de cristal que brilla
  bola_cristal: (c, x, y, s, t = 0) => en(c, x, y, s, () => { c.beginPath(); c.moveTo(-150, -230); c.lineTo(150, -230); c.lineTo(190, 0); for (let i = 0; i < 5; i++) c.quadraticCurveTo(190 - i * 76 - 38, -34, 190 - (i + 1) * 76, 0); c.closePath(); c.fillStyle = '#6a3fa0'; c.fill(); c.lineWidth = 6; c.strokeStyle = T; c.stroke(); elipse(c, 0, -230, 152, 26, '#8d5bc2', 6);
    for (const [dx, dy, r] of [[-80, -120, 24], [30, -86, 32], [110, -150, 18]]) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; c.lineTo(dx + Math.cos(a) * q, dy + Math.sin(a) * q); } c.closePath(); c.fillStyle = '#ffd84a'; c.fill(); } rr(c, -46, -262, 92, 32, 10, '#c98146', 5);
    const g = c.createRadialGradient(-20, -350, 8, 0, -326, 78); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, `rgba(${150 + 40 * Math.sin(t * 2)},215,255,1)`); g.addColorStop(1, '#7a6fe0'); elipse(c, 0, -326, 76, 76, '#fff', 0); c.fillStyle = g; c.beginPath(); c.arc(0, -326, 76, 0, PI2); c.fill(); c.lineWidth = 6; c.stroke(); })
};
