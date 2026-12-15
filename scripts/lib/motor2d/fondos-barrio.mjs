// Fondos y objetos de barrio, edificios y casas (segunda tanda de la biblioteca). Sirven para cualquier serie:
// salas, cocinas, calles, fachadas, entretechos. Se suman a FONDOS y OBJETOS de fondos.mjs.
// Mundo: 1080×1920; en interiores el piso empieza en y ≈ 1180. Los objetos se dibujan con la base en (x, y) y escala s.
// «fijos»: objetos que el fondo trae siempre (la escena los cambia usando el mismo id en «objetos» o con «cambia»).
import { Path2D, createCanvas } from '@napi-rs/canvas';
import { W, H, PI2, azar, tono, lerp, clamp } from './util.mjs';
import { pared, ventanaLluvia, cuadro, LINEA, relojDigital } from './fondos-depto.mjs';
import { preparar, poseBase, dibujarPersonaje } from './personaje.mjs';
import { EXPRESIONES } from './poses.mjs';

/* ---------- piezas comunes ---------- */
function fachada(ctx, x, y, w, h, { color = '#2b3140', cols = 4, filas = 6, encendidas = [], dia = false, semilla = 3 } = {}) {
  ctx.fillStyle = dia ? tono(color, 0.25) : color; ctx.fillRect(x, y, w, h);
  const r = azar(semilla); ctx.fillStyle = 'rgba(0,0,0,0.08)'; for (let i = 0; i < 40; i++) ctx.fillRect(x + r() * w, y + r() * h, 60 + r() * 120, 2);
  const mx = w * 0.08, my = h * 0.05, cw = (w - mx * 2) / cols, ch = (h - my * 2) / filas;
  for (let f = 0; f < filas; f++) for (let c = 0; c < cols; c++) {
    const wx = x + mx + c * cw + cw * 0.18, wy = y + my + f * ch + ch * 0.18, ww = cw * 0.64, wh = ch * 0.6, on = encendidas.some(([a, b]) => a === c && b === f);
    ctx.fillStyle = '#15171c'; ctx.fillRect(wx - 6, wy - 6, ww + 12, wh + 12);
    const g = ctx.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, on ? '#ffe2a8' : dia ? '#7d8da3' : '#0b1019'); g.addColorStop(1, on ? '#e8b46a' : dia ? '#9fb0c4' : '#141b28'); ctx.fillStyle = g; ctx.fillRect(wx, wy, ww, wh);
    ctx.fillStyle = '#15171c'; ctx.fillRect(wx + ww / 2 - 3, wy, 6, wh); ctx.fillStyle = tono(color, -0.25); ctx.fillRect(wx - 12, wy + wh + 6, ww + 24, 10);
  }
  return { mx, my, cw, ch };
}
function cielo(ctx, y0, y1, dia, { atardecer = false } = {}) { const g = ctx.createLinearGradient(0, y0, 0, y1); if (dia) { g.addColorStop(0, atardecer ? '#d7a77a' : '#9fb6cf'); g.addColorStop(1, atardecer ? '#f0cf9b' : '#dfe6ec'); } else { g.addColorStop(0, '#070b16'); g.addColorStop(1, '#17223a'); } ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); }
function poste(ctx, x, y, alto, dia) { ctx.fillStyle = '#1b1d22'; ctx.fillRect(x - 7, y - alto, 14, alto); ctx.fillRect(x - 7, y - alto, 90, 10); ctx.fillStyle = dia ? '#c9ccd0' : '#ffe8b0'; ctx.beginPath(); ctx.ellipse(x + 80, y - alto + 16, 22, 9, 0, 0, PI2); ctx.fill(); }
function acera(ctx, y0, y1, { calle = '#2c2f35', acera = '#6d6a66', bordillo = '#8b8884', cebra = false } = {}) {
  ctx.fillStyle = acera; ctx.fillRect(0, y0, W, 70); ctx.fillStyle = bordillo; ctx.fillRect(0, y0 + 64, W, 12);
  const g = ctx.createLinearGradient(0, y0 + 76, 0, y1); g.addColorStop(0, tono(calle, -0.15)); g.addColorStop(1, calle); ctx.fillStyle = g; ctx.fillRect(0, y0 + 76, W, y1 - y0 - 76);
  if (cebra) { ctx.fillStyle = 'rgba(235,235,230,0.88)'; for (let i = 0; i < 7; i++) { const yy = y0 + 110 + i * 60, k = (yy - y0) / (y1 - y0); ctx.beginPath(); ctx.moveTo(300 - k * 160, yy); ctx.lineTo(780 + k * 160, yy); ctx.lineTo(780 + k * 170, yy + 32); ctx.lineTo(300 - k * 170, yy + 32); ctx.closePath(); ctx.fill(); } }
  else { ctx.fillStyle = 'rgba(230,200,80,0.7)'; for (let x = 20; x < W; x += 180) ctx.fillRect(x, (y0 + y1) / 2 + 40, 110, 10); }
}
function casita(ctx, x, y, w, h, color, { puerta = true, ventanas = 2, techo = '#7a3b2c', letrero = null, dia = true } = {}) {
  ctx.fillStyle = dia ? color : tono(color, -0.55); ctx.fillRect(x, y - h, w, h); ctx.strokeStyle = LINEA; ctx.lineWidth = 4; ctx.strokeRect(x, y - h, w, h);
  ctx.fillStyle = tono(techo, dia ? 0 : -0.5); ctx.fillRect(x - 12, y - h - 22, w + 24, 26);
  for (let i = 0; i < ventanas; i++) { const wx = x + 30 + i * (w - 60) / Math.max(1, ventanas); ctx.fillStyle = dia ? '#3d4a5c' : '#0c1220'; ctx.fillRect(wx, y - h + 50, 70, 80); ctx.strokeStyle = '#f0ece2'; ctx.lineWidth = 6; ctx.strokeRect(wx, y - h + 50, 70, 80); }
  if (puerta) { ctx.fillStyle = tono(color, -0.45); ctx.fillRect(x + w - 90, y - 170, 64, 170); }
  if (letrero) { ctx.fillStyle = '#f3e3c3'; ctx.fillRect(x + 10, y - h - 70, w - 20, 50); ctx.strokeStyle = LINEA; ctx.lineWidth = 3; ctx.strokeRect(x + 10, y - h - 70, w - 20, 50); ctx.fillStyle = '#7a2f1f'; ctx.font = '900 34px Montserrat'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(letrero, x + w / 2, y - h - 44); }
}
function cortinaFlores(ctx, x, y, w, h, color = '#b98a6a') { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w * 0.6, y + h * 0.5, x + w * 0.2, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill();
  const r = azar(x + 1); ctx.fillStyle = 'rgba(240,210,160,0.5)'; for (let i = 0; i < 26; i++) { const fx = x + w * (0.3 + r() * 0.7), fy = y + r() * h; ctx.beginPath(); ctx.arc(fx, fy, 6, 0, PI2); ctx.fill(); } }
function papelFlores(ctx, x0, y0, x1, y1, color = 'rgba(80,40,30,0.18)') { ctx.fillStyle = color; for (let y = y0 + 30; y < y1; y += 70) for (let x = x0 + ((y / 70) % 2 ? 35 : 0); x < x1; x += 70) { for (let k = 0; k < 5; k++) { const a = k * PI2 / 5; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 5, 0, PI2); ctx.fill(); } } }
function luzFalla(on) { return on ? 'falla' : undefined; }

/* ---------- fondos ---------- */
export const FONDOS_BARRIO = {
  // Sala con escritorio frente a un ventanal (se ve el edificio de enfrente) y, a la derecha, el pasillo con trampilla en el techo
  sala_ventanal: {
    puntos: { escritorio: [0.4, 0.12], ventana: [0.4, 0.5], pasillo: [0.86, 0.62], trampilla: [0.86, 0.66], centro: [0.5, 0.3], frente: [0.5, 0.02], puerta: [0.95, 0.4] },
    ventanas: [[90, 250, 640, 760]], oscuridad: 0.66,
    fijos: [{ id: 'trampilla', x: 0.865, y: 380 / 1920, escala: 1, abierta: 0 }, { id: 'ventana_luz', x: 0.29, y: 0.33, escala: 0.55, encendida: false }],
    luces: (o = {}) => [{ tipo: 'punto', x: 915, y: 480, radio: 420, color: '#8ea7d6', fuerza: 0.5 }, { tipo: 'rect', x: 90, y: 250, w: 640, h: 760, color: o.dia ? '#dfe8f5' : '#8ea7d6', fuerza: o.dia ? 0.8 : 0.32, haz: 0.3 }, { tipo: 'punto', x: 610, y: 980, radio: 520, color: '#ffc27a', fuerza: 0.8 }],
    pintar(ctx, o = {}) {
      pared(ctx, { color: '#3b4458', piso: '#3a2d25' });
      cielo(ctx, 250, 1010, o.dia); ctx.save(); ctx.beginPath(); ctx.rect(90, 250, 640, 760); ctx.clip(); fachada(ctx, 60, 300, 720, 900, { color: '#2a2f3b', cols: 3, filas: 4, dia: o.dia, semilla: 9 }); ctx.restore();
      ctx.strokeStyle = '#1b1915'; ctx.lineWidth = 20; ctx.strokeRect(90, 250, 640, 760); ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(410, 250); ctx.lineTo(410, 1010); ctx.moveTo(90, 630); ctx.lineTo(730, 630); ctx.stroke();
      ctx.fillStyle = '#2a2420'; ctx.fillRect(60, 1010, 700, 22);
      // Pasillo a la derecha con la trampilla
      ctx.fillStyle = '#141820'; ctx.fillRect(790, 300, 250, 880); const gp = ctx.createLinearGradient(790, 0, 1040, 0); gp.addColorStop(0, 'rgba(0,0,0,0.5)'); gp.addColorStop(1, 'rgba(40,46,60,0.3)'); ctx.fillStyle = gp; ctx.fillRect(790, 300, 250, 880);
      ctx.fillStyle = '#20252f'; ctx.beginPath(); ctx.moveTo(790, 300); ctx.lineTo(1040, 300); ctx.lineTo(1000, 420); ctx.lineTo(830, 420); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#1b1915'; ctx.lineWidth = 16; ctx.strokeRect(790, 300, 250, 880);
      // Escritorio, lámpara y silla
      ctx.fillStyle = '#4a3828'; ctx.fillRect(150, 1090, 620, 26); ctx.fillStyle = '#3a2b1f'; ctx.fillRect(170, 1116, 24, 300); ctx.fillRect(726, 1116, 24, 300); ctx.fillRect(520, 1116, 200, 150);
      ctx.fillStyle = '#16181c'; ctx.fillRect(606, 960, 8, 130); ctx.beginPath(); ctx.moveTo(560, 960); ctx.lineTo(660, 960); ctx.lineTo(640, 910); ctx.lineTo(580, 910); ctx.closePath(); ctx.fillStyle = '#c9a56a'; ctx.fill();
      ctx.fillStyle = '#0e1013'; ctx.beginPath(); ctx.roundRect(300, 1010, 210, 80, 6); ctx.fill(); ctx.fillStyle = '#7aa6e8'; ctx.fillRect(312, 1020, 186, 62); ctx.fillStyle = '#16181d'; ctx.fillRect(280, 1088, 250, 8);
    }
  },
  // Fachada del edificio de enfrente, de noche, vista por la ventana. «ventana_4c» se enciende con «cambia»
  edificio_noche: {
    puntos: { calle: [0.5, 0.05], centro: [0.5, 0.3] }, ventanas: [], oscuridad: 0.55, exterior: true,
    fijos: [{ id: 'ventana_luz', nuevo: true, x: 0.5, y: 0.47, escala: 1, encendida: false }],
    luces: (o = {}) => [{ tipo: 'punto', x: 900, y: 1500, radio: 500, color: '#ffd59a', fuerza: o.dia ? 0.1 : 0.5 }],
    pintar(ctx, o = {}) {
      cielo(ctx, 0, 400, o.dia); fachada(ctx, -40, 120, 1160, 1500, { color: '#262b37', cols: 4, filas: 5, dia: o.dia, semilla: 21 });
      ctx.fillStyle = '#16181d'; ctx.fillRect(0, 1620, W, 300); poste(ctx, 860, 1700, 520, o.dia);
      ctx.fillStyle = '#0c0e12'; for (let i = 0; i < 6; i++) ctx.fillRect(i * 190 - 20, 1600, 6, 30);
    }
  },
  // Primer plano de una ventana vista desde afuera: pared de ladrillo, hueco con la habitación encendida detrás.
  // Encima van «marco_ventana» y «vaho» (objetos delante), así quien esté detrás queda detrás del vidrio.
  ventana_cerca: {
    puntos: { detras: [0.5, 0.95], centro: [0.5, 0.5] }, ventanas: [], oscuridad: 0.5, hueco: [140, 300, 800, 1080],
    fijos: [{ id: 'marco_ventana', x: 0.5, y: 1380 / 1920, escala: 1, delante: true }, { id: 'vaho', x: 0.5, y: 0.47, escala: 1, delante: true, texto: '' }],
    luces: () => [{ tipo: 'punto', x: 540, y: 700, radio: 900, color: '#fff1d8', fuerza: 0.9 }],
    pintar(ctx) {
      ctx.fillStyle = '#2b2522'; ctx.fillRect(0, 0, W, H); const r = azar(4);
      for (let y = 0; y < H; y += 46) for (let x = (y / 46) % 2 ? -50 : 0; x < W; x += 100) { ctx.fillStyle = tono('#5a3f34', (r() - 0.5) * 0.25); ctx.fillRect(x + 3, y + 3, 94, 40); }
      const g = ctx.createRadialGradient(540, 700, 60, 540, 760, 640); g.addColorStop(0, '#a8977a'); g.addColorStop(1, '#4e4436'); ctx.fillStyle = g; ctx.fillRect(140, 300, 800, 1080);
      ctx.fillStyle = 'rgba(60,50,40,0.35)'; ctx.fillRect(140, 1150, 800, 230); ctx.fillStyle = '#1c1915'; ctx.fillRect(140, 1130, 800, 6);
    }
  },
  // Portería de un edificio: mostrador con llaves y buzones, escalera, puerta de vidrio a la calle
  porteria: {
    puntos: { mostrador: [0.3, 0.32], escalera: [0.82, 0.5], entrada: [0.55, 0.1], centro: [0.5, 0.3], frente: [0.5, 0.02] }, ventanas: [[420, 380, 260, 520]], oscuridad: 0.5,
    luces: (o = {}) => [{ tipo: 'rect', x: 420, y: 380, w: 260, h: 520, color: o.dia ? '#e6eef8' : '#9fb6e0', fuerza: o.dia ? 0.85 : 0.35, haz: 0.5 }, { tipo: 'punto', x: 260, y: 700, radio: 520, color: '#ffe0a8', fuerza: 0.6 }],
    pintar(ctx, o = {}) {
      pared(ctx, { color: '#5b5a4c', piso: '#4b4740', zocalo: '#3a3830' });
      ctx.fillStyle = 'rgba(255,255,255,0.05)'; for (let x = 0; x < W; x += 120) ctx.fillRect(x, 1180, 60, 740);
      cielo(ctx, 380, 900, o.dia); ctx.fillStyle = o.dia ? '#8b97a3' : '#0d1118'; ctx.fillRect(420, 640, 260, 260); ctx.strokeStyle = '#2a2a26'; ctx.lineWidth = 16; ctx.strokeRect(420, 380, 260, 800); ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(550, 380); ctx.lineTo(550, 1180); ctx.stroke();
      ctx.fillStyle = '#3c2e22'; ctx.fillRect(60, 1010, 330, 180); ctx.fillStyle = '#4c3a2a'; ctx.fillRect(40, 990, 370, 26); // mostrador
      ctx.fillStyle = '#6b5a3d'; ctx.fillRect(80, 560, 240, 170); ctx.fillStyle = '#c8b27a'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(110 + i * 58, 600 + j * 50, 5, 0, PI2); ctx.fill(); ctx.fillRect(108 + i * 58, 604 + j * 50, 4, 18); } // llavero
      ctx.fillStyle = '#7b8088'; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { ctx.fillRect(80 + j * 62, 770 + i * 60, 54, 50); ctx.fillStyle = '#5c6068'; ctx.fillRect(88 + j * 62, 790 + i * 60, 38, 6); ctx.fillStyle = '#7b8088'; } // buzones
      for (let i = 0; i < 9; i++) { const y = 1180 - i * 60; ctx.fillStyle = i % 2 ? '#5a5650' : '#66625a'; ctx.fillRect(740 + i * 30, y - 60, 400, 60); } // escalera
      ctx.strokeStyle = '#1a1b1e'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(720, 1100); ctx.lineTo(1000, 640); ctx.stroke();
    }
  },
  // Departamento vacío: sin muebles ni focos, polvo, marcas de cuadros, ventana a la calle con el edificio de enfrente
  depto_vacio: {
    puntos: { ventana: [0.5, 0.55], centro: [0.5, 0.3], izq: [0.22, 0.3], der: [0.78, 0.3], frente: [0.5, 0.02] }, ventanas: [[300, 300, 480, 680]], oscuridad: 0.68,
    fijos: [{ id: 'ventana_luz', x: 0.42, y: 0.45, escala: 0.42, encendida: true, escritorio: true }],
    luces: () => [{ tipo: 'rect', x: 300, y: 300, w: 480, h: 680, color: '#a9bfe6', fuerza: 0.5, haz: 0.6, inclina: 0.2 }],
    pintar(ctx) {
      pared(ctx, { color: '#4a4f57', piso: '#3d342c' });
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 4; for (const [x, y, w, h] of [[80, 420, 150, 200], [860, 380, 140, 120], [880, 560, 120, 160]]) ctx.strokeRect(x, y, w, h); // marcas de cuadros
      cielo(ctx, 300, 980, false); ctx.save(); ctx.beginPath(); ctx.rect(300, 300, 480, 680); ctx.clip(); fachada(ctx, 240, 330, 620, 900, { color: '#23283a', cols: 3, filas: 4, semilla: 33 }); ctx.restore();
      ctx.strokeStyle = '#26221d'; ctx.lineWidth = 18; ctx.strokeRect(300, 300, 480, 680); ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(540, 300); ctx.lineTo(540, 980); ctx.stroke();
      ctx.strokeStyle = '#0e0f12'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(540, 0); ctx.lineTo(540, 150); ctx.stroke(); ctx.fillStyle = '#1b1c1f'; ctx.fillRect(528, 150, 24, 30); // portalámparas sin foco
      const r = azar(8); ctx.fillStyle = 'rgba(200,190,170,0.06)'; for (let i = 0; i < 260; i++) ctx.fillRect(r() * W, 1180 + r() * 740, 3 + r() * 8, 2); // polvo
    }
  },
  // Entretecho: vigas inclinadas, aislante, cajas, una manta y latas; luz que sube por la trampilla abierta
  entretecho: {
    puntos: { trampilla: [0.5, 0.15], manta: [0.75, 0.45], cajas: [0.2, 0.4], centro: [0.5, 0.3] }, ventanas: [], oscuridad: 0.8,
    luces: () => [{ tipo: 'rect', x: 380, y: 1560, w: 320, h: 120, color: '#d9c7a0', fuerza: 0.6, haz: 0.8, inclina: 0 }],
    pintar(ctx) {
      ctx.fillStyle = '#1e1a16'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#2d261f'; ctx.beginPath(); ctx.moveTo(0, 1300); ctx.lineTo(540, 380); ctx.lineTo(W, 1300); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(190,150,110,0.18)'; for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.ellipse(80 + i * 70, 1290 - Math.abs(i - 7) * 4, 40, 14, 0, 0, PI2); ctx.fill(); } // aislante
      ctx.strokeStyle = '#3d3024'; ctx.lineWidth = 34; for (let i = 0; i < 6; i++) { const k = i / 5; ctx.beginPath(); ctx.moveTo(lerp(-300, 380, k), 1300); ctx.lineTo(540, 380); ctx.stroke(); ctx.beginPath(); ctx.moveTo(lerp(W + 300, 700, k), 1300); ctx.lineTo(540, 380); ctx.stroke(); }
      ctx.fillStyle = '#2a221b'; ctx.fillRect(0, 1300, W, 620); ctx.strokeStyle = '#3b2f24'; ctx.lineWidth = 26; for (let y = 1340; y < H; y += 150) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.fillStyle = '#0a0908'; ctx.fillRect(380, 1560, 320, 120); ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 10; ctx.strokeRect(380, 1560, 320, 120); // hueco de la trampilla
      const caja = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y - h, w, h); ctx.fillStyle = tono(c, -0.2); ctx.fillRect(x, y - h, w, 14); ctx.strokeStyle = LINEA; ctx.lineWidth = 3; ctx.strokeRect(x, y - h, w, h); };
      caja(40, 1480, 200, 150, '#5d4932'); caja(70, 1330, 150, 110, '#51402c'); caja(250, 1470, 120, 90, '#66503a');
      ctx.fillStyle = '#4c5260'; ctx.beginPath(); ctx.moveTo(700, 1500); ctx.quadraticCurveTo(760, 1400, 900, 1420); ctx.quadraticCurveTo(1010, 1440, 1000, 1520); ctx.closePath(); ctx.fill(); ctx.strokeStyle = LINEA; ctx.lineWidth = 3; ctx.stroke(); // manta
      ctx.fillStyle = '#8d9096'; for (const [x, y] of [[640, 1520], [680, 1536], [610, 1546]]) { ctx.beginPath(); ctx.ellipse(x, y, 16, 8, 0.3, 0, PI2); ctx.fill(); } // latas
    }
  },
  // Calle entre dos edificios, de noche: postes, asfalto mojado, patrulla (objeto) estacionada
  calle_noche: {
    puntos: { acera: [0.3, 0.05], calle: [0.5, 0.3], patrulla: [0.62, 0.35], centro: [0.5, 0.25], frente: [0.5, 0] }, ventanas: [], oscuridad: 0.7, exterior: true,
    luces: () => [{ tipo: 'cono', x: 300, y: 560, angulo: Math.PI / 2, apertura: 0.5, alcance: 1200, color: '#ffd59a', fuerza: 0.7 }, { tipo: 'cono', x: 940, y: 600, angulo: Math.PI / 2, apertura: 0.45, alcance: 1100, color: '#ffd59a', fuerza: 0.55, parpadeo: 'falla' }],
    pintar(ctx) {
      cielo(ctx, 0, 900, false);
      fachada(ctx, -200, 80, 520, 1180, { color: '#2a2f3b', cols: 2, filas: 6, encendidas: [[1, 2]], semilla: 2 });
      fachada(ctx, 780, 140, 520, 1120, { color: '#30333f', cols: 2, filas: 6, encendidas: [[0, 3]], semilla: 5 });
      ctx.fillStyle = '#14161c'; ctx.fillRect(320, 600, 460, 660); fachada(ctx, 330, 520, 440, 740, { color: '#1c2029', cols: 3, filas: 5, semilla: 7 });
      acera(ctx, 1200, H, { calle: '#22252b', acera: '#3c3b3a' }); poste(ctx, 220, 1270, 720, false); poste(ctx, 860, 1270, 680, false);
      ctx.fillStyle = 'rgba(255,214,150,0.07)'; ctx.fillRect(0, 1450, W, 470); // reflejos del asfalto mojado
    }
  },
  // Sala vieja: madera, papel de flores, cortinas de flores, repisa con la radio, la foto y el reloj de pared
  sala_vieja: {
    puntos: { repisa: [0.66, 0.55], sillon: [0.25, 0.22], centro: [0.5, 0.3], frente: [0.5, 0.03], puerta: [0.95, 0.5], ventana: [0.15, 0.6] }, ventanas: [[50, 380, 250, 420]], oscuridad: 0.6,
    fijos: [{ id: 'radio', x: 0.63, y: 904 / 1920, escala: 1, encendida: false, voz: 'locutor' }, { id: 'foto_marco', x: 0.82, y: 904 / 1920, escala: 0.9 }, { id: 'reloj_pared', x: 0.5, y: 0.3, escala: 1, hora: '11:59' }],
    luces: (o = {}) => [{ tipo: 'rect', x: 50, y: 380, w: 250, h: 420, color: o.dia ? '#e8ecf0' : '#8ea7d6', fuerza: o.dia ? 0.8 : 0.3, haz: 0.4 }, { tipo: 'punto', x: 140, y: 1000, radio: 420, color: '#ffbf72', fuerza: o.dia ? 0.3 : 0.7, parpadeo: 'vaiven' }],
    pintar(ctx, o = {}) {
      pared(ctx, { color: '#6b5440', piso: '#4a3524', zocalo: '#3a281a' });
      papelFlores(ctx, 0, 0, W, 760); ctx.fillStyle = '#4b3423'; ctx.fillRect(0, 760, W, 420); ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 4; for (let x = 0; x < W; x += 90) { ctx.beginPath(); ctx.moveTo(x, 760); ctx.lineTo(x, 1180); ctx.stroke(); } ctx.fillStyle = '#5c4330'; ctx.fillRect(0, 748, W, 16);
      ventanaLluvia(ctx, 50, 380, 250, 420, { cortina: null, dia: o.dia }); cortinaFlores(ctx, 10, 340, 120, 560); ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1); cortinaFlores(ctx, W - 340, 340, 120, 560); ctx.restore();
      ctx.fillStyle = '#5b3d26'; ctx.fillRect(560, 904, 420, 24); ctx.fillStyle = '#3d2818'; ctx.fillRect(590, 928, 20, 50); ctx.fillRect(930, 928, 20, 50); // repisa
      ctx.fillStyle = '#5b3b2a'; ctx.beginPath(); ctx.roundRect(120, 1180, 300, 300, 26); ctx.fill(); ctx.fillStyle = '#6b4632'; ctx.beginPath(); ctx.roundRect(100, 1390, 340, 90, 16); ctx.fill(); ctx.fillStyle = '#3a2516'; ctx.fillRect(90, 1300, 40, 300); ctx.fillRect(410, 1300, 40, 300); // sillón
      ctx.fillStyle = 'rgba(160,110,70,0.35)'; ctx.beginPath(); ctx.ellipse(620, 1650, 330, 90, 0, 0, PI2); ctx.fill(); // alfombra
    }
  },
  // Cocina vieja: azulejos, estufa de gas (objeto «estufa») y tubería de gas a la vista
  cocina_vieja: {
    puntos: { estufa: [0.55, 0.35], fregadero: [0.2, 0.4], puerta: [0.92, 0.5], centro: [0.5, 0.3], frente: [0.5, 0.03] }, ventanas: [[90, 420, 230, 280]], oscuridad: 0.58,
    fijos: [{ id: 'estufa', x: 0.55, y: 1180 / 1920, escala: 1, cerrada: false }],
    luces: (o = {}) => [{ tipo: 'rect', x: 90, y: 420, w: 230, h: 280, color: o.dia ? '#e8ecf0' : '#8ea7d6', fuerza: o.dia ? 0.8 : 0.35, haz: 0.4 }, { tipo: 'punto', x: 540, y: 300, radio: 600, color: '#ffe0b0', fuerza: 0.55 }],
    pintar(ctx, o = {}) {
      pared(ctx, { color: '#7d8a80', piso: '#4a3f36', zocalo: '#3f4a42' });
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2; for (let y = 760; y < 1150; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); } for (let x = 0; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 760); ctx.lineTo(x, 1150); ctx.stroke(); }
      ventanaLluvia(ctx, 90, 420, 230, 280, { cortina: null, dia: o.dia });
      ctx.fillStyle = '#c9cbc6'; ctx.fillRect(40, 960, 360, 30); ctx.fillStyle = '#4b3a2c'; ctx.fillRect(40, 990, 360, 190); ctx.fillStyle = '#9ea3a8'; ctx.fillRect(120, 950, 180, 14); // fregadero
      ctx.strokeStyle = '#c9a334'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(1080, 300); ctx.lineTo(820, 300); ctx.lineTo(820, 820); ctx.lineTo(700, 820); ctx.lineTo(700, 900); ctx.stroke(); // tubería de gas
      ctx.fillStyle = '#a5862a'; for (const [x, y] of [[820, 300], [820, 820], [700, 820]]) { ctx.beginPath(); ctx.arc(x, y, 12, 0, PI2); ctx.fill(); }
      ctx.fillStyle = '#5a4232'; ctx.fillRect(760, 380, 280, 260); ctx.strokeStyle = LINEA; ctx.lineWidth = 4; ctx.strokeRect(760, 380, 280, 260); ctx.beginPath(); ctx.moveTo(900, 380); ctx.lineTo(900, 640); ctx.stroke(); // alacena
    }
  },
  // Frente de la panadería del barrio (letrero, vitrina). Con «humo» y el objeto «fuego» se vuelve el incendio
  panaderia: {
    puntos: { acera: [0.5, 0.08], puerta: [0.6, 0.3], izq: [0.2, 0.12], der: [0.82, 0.12], centro: [0.5, 0.2] }, ventanas: [], oscuridad: 0.3, exterior: true, niebla: 0,
    luces: () => [{ tipo: 'punto', x: 540, y: 600, radio: 1300, color: '#f2efe8', fuerza: 0.8 }],
    pintar(ctx, o = {}) {
      cielo(ctx, 0, 500, true, { atardecer: o.atardecer });
      casita(ctx, -60, 1250, 1200, 900, '#e2c290', { puerta: false, ventanas: 0, techo: '#8a4a32' });
      ctx.fillStyle = '#7a2f1f'; ctx.fillRect(100, 380, 880, 140); ctx.fillStyle = '#f3e3c3'; ctx.font = '900 92px "Playfair Display"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('PANADERÍA', 540, 452);
      ctx.fillStyle = '#2e3542'; ctx.fillRect(110, 640, 520, 460); ctx.strokeStyle = '#f0ece2'; ctx.lineWidth = 12; ctx.strokeRect(110, 640, 520, 460); // vitrina
      ctx.fillStyle = '#c98f4a'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(180 + i * 75, 1060, 30, 16, 0, 0, PI2); ctx.fill(); }
      ctx.fillStyle = '#4b2f22'; ctx.fillRect(700, 660, 200, 590); ctx.fillStyle = '#c9a65a'; ctx.beginPath(); ctx.arc(870, 960, 10, 0, PI2); ctx.fill(); // puerta
      ctx.fillStyle = '#b3402c'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(90 + i * 100, 560); ctx.lineTo(190 + i * 100, 560); ctx.lineTo(180 + i * 100, 610); ctx.lineTo(100 + i * 100, 610); ctx.closePath(); ctx.fill(); } // toldo
      acera(ctx, 1250, H, { calle: '#3b3e44', acera: '#8d8a84' }); poste(ctx, 980, 1320, 760, true);
    }
  },
  // Calle de barrio con casas de colores, la panadería al fondo y postes (de día; «dia»: false = atardecer/noche)
  calle_barrio: {
    puntos: { acera: [0.3, 0.06], calle: [0.5, 0.3], casa: [0.22, 0.15], panaderia: [0.8, 0.2], centro: [0.5, 0.2], frente: [0.5, 0] }, ventanas: [], oscuridad: 0.28, exterior: true, niebla: 0,
    luces: () => [{ tipo: 'punto', x: 540, y: 500, radio: 1500, color: '#fff3dc', fuerza: 0.8 }],
    pintar(ctx) {
      cielo(ctx, 0, 900, true);
      const casas = [['#e7a3a8', 0, 300, 520], ['#f0d27a', 290, 280, 470], ['#8fc1d4', 560, 260, 540], ['#a6cf98', 810, 300, 500]];
      for (const [c, x, w, h] of casas) casita(ctx, x, 1230, w, h, c, { ventanas: 2 });
      ctx.fillStyle = '#7a2f1f'; ctx.fillRect(830, 660, 260, 60); ctx.fillStyle = '#f3e3c3'; ctx.font = '900 36px Montserrat'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('PANADERÍA', 960, 692);
      ctx.fillStyle = '#2e2a26'; ctx.font = '900 30px Montserrat'; ctx.fillStyle = '#f7f3ea'; ctx.fillRect(40, 860, 140, 50); ctx.fillStyle = '#2d4a7a'; ctx.fillText('OLMO', 110, 886);
      acera(ctx, 1230, H, { calle: '#46494f', acera: '#9b968e' }); poste(ctx, 160, 1300, 720, true); poste(ctx, 760, 1300, 700, true);
    }
  },
  // Esquina de escuela: portón y reja, letrero ESCUELA, paso de cebra en primer plano
  cruce_escuela: {
    puntos: { acera: [0.3, 0.06], porton: [0.5, 0.3], cruce: [0.5, 0.0], calle: [0.75, 0.1], centro: [0.5, 0.2] }, ventanas: [], oscuridad: 0.25, exterior: true, niebla: 0,
    luces: () => [{ tipo: 'punto', x: 540, y: 500, radio: 1500, color: '#fff3dc', fuerza: 0.85 }],
    pintar(ctx) {
      cielo(ctx, 0, 800, true);
      ctx.fillStyle = '#d9c9a5'; ctx.fillRect(0, 520, W, 700); ctx.strokeStyle = LINEA; ctx.lineWidth = 4; ctx.strokeRect(-4, 520, W + 8, 700);
      for (let i = 0; i < 5; i++) { ctx.fillStyle = '#3e5a7a'; ctx.fillRect(60 + i * 200, 620, 120, 120); ctx.strokeStyle = '#f0ece2'; ctx.lineWidth = 6; ctx.strokeRect(60 + i * 200, 620, 120, 120); }
      ctx.fillStyle = '#2f5d3a'; ctx.fillRect(330, 440, 420, 80); ctx.fillStyle = '#f7f3ea'; ctx.font = '900 56px Montserrat'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ESCUELA', 540, 482);
      ctx.fillStyle = '#2a2b2e'; ctx.fillRect(360, 820, 360, 400); ctx.strokeStyle = '#55595f'; ctx.lineWidth = 8; for (let x = 380; x < 720; x += 40) { ctx.beginPath(); ctx.moveTo(x, 820); ctx.lineTo(x, 1220); ctx.stroke(); } // portón
      ctx.strokeStyle = '#3a3d42'; ctx.lineWidth = 6; for (let x = 0; x < W; x += 34) { if (x > 350 && x < 730) continue; ctx.beginPath(); ctx.moveTo(x, 1000); ctx.lineTo(x, 1220); ctx.stroke(); } ctx.fillRect(0, 996, 350, 8); ctx.fillRect(730, 996, 350, 8); // reja
      acera(ctx, 1220, H, { calle: '#4a4d53', acera: '#a39e95', cebra: true });
      ctx.fillStyle = '#1b1d22'; ctx.fillRect(960, 980, 12, 300); ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.moveTo(966, 900); ctx.lineTo(1030, 960); ctx.lineTo(966, 1020); ctx.lineTo(902, 960); ctx.closePath(); ctx.fill(); ctx.strokeStyle = LINEA; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = '#1b1d22'; ctx.beginPath(); ctx.arc(950, 960, 10, 0, PI2); ctx.arc(985, 960, 10, 0, PI2); ctx.fill(); // señal de niños
    }
  },
  // Departamento moderno de día: ventanal con ciudad, sofá gris, plantas, repisas claras
  depto_moderno: {
    puntos: { sofa: [0.45, 0.62], ventana: [0.5, 0.6], centro: [0.5, 0.3], frente: [0.5, 0.03], izq: [0.2, 0.25], der: [0.8, 0.25] }, ventanas: [[120, 300, 840, 640]], oscuridad: 0.32, sinLluvia: true,
    fijos: [{ id: 'reloj_pared', x: 0.86, y: 0.17, escala: 0.8, hora: '2:55', moderno: true }],
    luces: () => [{ tipo: 'rect', x: 120, y: 300, w: 840, h: 640, color: '#eef3fa', fuerza: 0.9, haz: 0.6, inclina: 0.3 }, { tipo: 'punto', x: 540, y: 900, radio: 1200, color: '#f4f1ea', fuerza: 0.5 }],
    pintar(ctx) {
      pared(ctx, { color: '#d9d6cf', piso: '#a98f72', zocalo: '#bdb8ae' });
      cielo(ctx, 300, 940, true); ctx.save(); ctx.beginPath(); ctx.rect(120, 300, 840, 640); ctx.clip(); const r = azar(12); for (let x = 100; x < 980; x += 80 + r() * 60) { const h = 200 + r() * 420; ctx.fillStyle = tono('#8fa0b4', (r() - 0.5) * 0.3); ctx.fillRect(x, 940 - h, 70 + r() * 40, h); } ctx.restore();
      ctx.strokeStyle = '#ece9e2'; ctx.lineWidth = 16; ctx.strokeRect(120, 300, 840, 640); ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(540, 300); ctx.lineTo(540, 940); ctx.stroke();
      ctx.fillStyle = '#7d8590'; ctx.beginPath(); ctx.roundRect(200, 1180, 560, 230, 30); ctx.fill(); ctx.fillStyle = '#8e96a1'; ctx.beginPath(); ctx.roundRect(180, 1330, 600, 110, 24); ctx.fill(); // sofá
      ctx.fillStyle = '#e9e5dc'; ctx.fillRect(820, 1300, 160, 20); ctx.fillStyle = '#3f6e45'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse(90 + Math.sin(i) * 30, 1180 - i * 30, 40, 16, i, 0, PI2); ctx.fill(); } ctx.fillStyle = '#b57a52'; ctx.fillRect(60, 1180, 70, 90); // planta
    }
  },
  // Casa quemada: paredes negras, marcos sin vidrio, cenizas y humo (usa «humo» en la escena)
  casa_quemada: {
    puntos: { frente: [0.5, 0.05], cenizas: [0.5, 0.3], izq: [0.2, 0.15], der: [0.8, 0.15], centro: [0.5, 0.2] }, ventanas: [], oscuridad: 0.4, exterior: true, niebla: 0,
    luces: () => [{ tipo: 'punto', x: 540, y: 400, radio: 1500, color: '#cfd2d6', fuerza: 0.6 }],
    pintar(ctx) {
      const g = ctx.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, '#6d6e70'); g.addColorStop(1, '#a3a39f'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 900);
      ctx.fillStyle = '#26221f'; ctx.beginPath(); ctx.moveTo(60, 1250); ctx.lineTo(60, 520); ctx.lineTo(240, 470); ctx.lineTo(300, 560); ctx.lineTo(420, 430); ctx.lineTo(600, 520); ctx.lineTo(700, 450); ctx.lineTo(1020, 560); ctx.lineTo(1020, 1250); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0d0c0b'; for (const [x, y, w, h] of [[140, 680, 200, 240], [700, 680, 200, 240], [420, 760, 220, 490]]) { ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#3a2f27'; ctx.lineWidth = 10; ctx.strokeRect(x, y, w, h); }
      const r = azar(17); ctx.strokeStyle = '#1a1714'; ctx.lineWidth = 14; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(100 + r() * 880, 480 + r() * 80); ctx.lineTo(100 + r() * 880, 380 + r() * 60); ctx.stroke(); } // vigas quemadas
      ctx.fillStyle = '#4b4743'; ctx.fillRect(0, 1250, W, 670); ctx.fillStyle = 'rgba(30,28,26,0.6)'; for (let i = 0; i < 90; i++) { ctx.beginPath(); ctx.ellipse(r() * W, 1270 + r() * 640, 20 + r() * 60, 6 + r() * 12, 0, 0, PI2); ctx.fill(); } // cenizas
    }
  },
  // Comedor sencillo de noche: mesa con mantel, sillas, lámpara colgante cálida y un aparador
  comedor: {
    puntos: { mesa: [0.5, 0.35], izq: [0.22, 0.25], der: [0.78, 0.25], centro: [0.5, 0.3], frente: [0.5, 0.03] }, ventanas: [[60, 420, 200, 320]], oscuridad: 0.66,
    fijos: [{ id: 'reloj_pared', x: 0.82, y: 0.25, escala: 0.85, hora: '11:59' }],
    luces: () => [{ tipo: 'punto', x: 540, y: 700, radio: 650, color: '#ffc985', fuerza: 0.85 }, { tipo: 'rect', x: 60, y: 420, w: 200, h: 320, color: '#8ea7d6', fuerza: 0.3, haz: 0.4 }],
    pintar(ctx) {
      pared(ctx, { color: '#5a5446', piso: '#3d3026' }); ventanaLluvia(ctx, 60, 420, 200, 320, { cortina: '#5a3c3c' });
      ctx.strokeStyle = '#111'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(540, 0); ctx.lineTo(540, 560); ctx.stroke(); ctx.fillStyle = '#c4934a'; ctx.beginPath(); ctx.moveTo(460, 640); ctx.lineTo(620, 640); ctx.lineTo(580, 560); ctx.lineTo(500, 560); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3b2a1e'; ctx.fillRect(700, 820, 300, 360); ctx.strokeStyle = LINEA; ctx.lineWidth = 4; ctx.strokeRect(700, 820, 300, 360); ctx.beginPath(); ctx.moveTo(850, 820); ctx.lineTo(850, 1180); ctx.stroke(); // aparador
      ctx.fillStyle = '#e6e0d2'; ctx.beginPath(); ctx.moveTo(230, 1200); ctx.lineTo(850, 1200); ctx.lineTo(900, 1330); ctx.lineTo(180, 1330); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#4a3324'; ctx.fillRect(220, 1330, 30, 260); ctx.fillRect(830, 1330, 30, 260); // mesa
      ctx.fillStyle = '#4e3626'; for (const x of [120, 900]) { ctx.fillRect(x, 1120, 40, 330); ctx.fillRect(x - 20, 1300, 100, 22); }
    }
  }
};

/* ---------- objetos ---------- */
// texto escrito con el dedo en un vidrio empañado: capa de vaho y trazos que lo limpian (o.escribe 0–1 o o.tc con o.dur)
// Vidrio empañado: una capa de vaho (lienzo aparte) a la que el dedo le «borra» el texto; por los trazos se ve lo que hay
// detrás. o.escribe 0–1 (o o.dur segundos desde el último «cambia», con o.tc) dibuja el texto de a poco; o.espejo lo invierte.
let VAHO = null;
function vahoTexto(ctx, x, y, w, h, o) {
  const txt = String(o.texto || ''), lineas = txt.split('\n'), prog = o.escribe != null ? o.escribe : o.dur ? clamp((o.tc ?? 99) / o.dur) : 1;
  if (o.marcas) { // marcas viejas de dedo en un vidrio sin vaho: trazos grasosos apenas visibles
    ctx.save(); ctx.translate(x, y); if (o.espejo) ctx.scale(-1, 1); const size = o.tam || Math.min(h * 0.7 / lineas.length, w * 1.2 / Math.max(...lineas.map((l) => l.length)));
    ctx.font = `800 ${size}px Montserrat`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.06; ctx.strokeStyle = 'rgba(225,232,240,0.42)';
    lineas.forEach((l, i) => ctx.strokeText(l, 0, (i - (lineas.length - 1) / 2) * size * 1.05)); ctx.restore(); return;
  }
  if (!VAHO || VAHO.width < w || VAHO.height < h) VAHO = createCanvas(Math.ceil(w), Math.ceil(h));
  const c = VAHO.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, VAHO.width, VAHO.height);
  const a = o.vaho ?? 1, g = c.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, Math.max(w, h) * 0.62); g.addColorStop(0, `rgba(232,238,244,${0.62 * a})`); g.addColorStop(1, `rgba(214,224,234,${0.5 * a})`);
  c.fillStyle = g; c.beginPath(); c.roundRect(0, 0, w, h, 24); c.fill();
  const r = azar(7); c.fillStyle = `rgba(255,255,255,${0.12 * a})`; for (let i = 0; i < 220; i++) { c.beginPath(); c.arc(r() * w, r() * h, 1 + r() * 2.5, 0, PI2); c.fill(); } // gotitas
  const trazos = [];
  if (txt && prog > 0) {
    const size = o.tam || Math.min(h * 0.62 / lineas.length, w * 1.15 / Math.max(...lineas.map((l) => l.length)));
    c.save(); c.translate(w / 2, h / 2); if (o.espejo) c.scale(-1, 1);
    c.font = `300 ${size * 0.85}px Montserrat`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineCap = 'round';
    const anchos = lineas.map((l) => c.measureText(l).width), total = anchos.reduce((p, q) => p + q, 0); let hecho = prog * total;
    lineas.forEach((l, i) => { const ly = (i - (lineas.length - 1) / 2) * size * 1.05, aw = anchos[i], vis = clamp(hecho / aw); hecho -= aw; if (vis <= 0) return;
      c.save(); c.beginPath(); c.rect(-aw / 2 - 30, ly - size, (aw + 60) * vis, size * 2); c.clip();
      c.globalCompositeOperation = 'source-over'; c.lineWidth = size * 0.02 + 8; c.strokeStyle = 'rgba(250,252,255,0.6)'; c.strokeText(l, 0, ly); // borde de agua más claro
      c.globalCompositeOperation = 'destination-out'; c.lineWidth = size * 0.012; c.strokeStyle = 'rgba(0,0,0,0.95)'; c.strokeText(l, 0, ly); c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillText(l, 0, ly);
      const rr = azar(i + 3); c.lineWidth = Math.max(3, size * 0.025); for (let k = 0; k < 5; k++) { const dx = (rr() - 0.5) * aw * 0.8, dy = ly + size * 0.3; c.beginPath(); c.moveTo(dx, dy); c.lineTo(dx + (rr() - 0.5) * 4, dy + size * (0.2 + rr() * 0.35) * vis); c.stroke(); } // gotas que escurren
      c.restore(); trazos.push([l, ly, size]); });
    c.restore();
  }
  ctx.drawImage(VAHO, 0, 0, w, h, x - w / 2, y - h / 2, w, h);
}
// Busto de un personaje de la biblia: cabeza centrada en (x, y), px = escala (como los primeros planos)
function retrato(ctx, S, x, y, px, { expresion = 'serio', mira = 1, sepia = false } = {}) {
  if (!S) return; const m = S.m, pose = preparar(poseBase('de_pie'), S); ctx.save();
  dibujarPersonaje(ctx, S, { pose, expr: EXPRESIONES[expresion] || EXPRESIONES.neutral, mira, mirada: [-0.3, 0], parpadeo: 0, t: 0 }, x, y + (m.muslo + m.pierna + m.torso + m.cuello + m.cabezaH * 0.45) * px, px);
  ctx.restore();
}

export const OBJETOS_BARRIO = {
  // Ventana encendida de un edificio (o.encendida). o.figura: silueta de alguien en la ventana · o.numero: número en el vidrio · o.escritorio: lámpara y escritorio dentro
  ventana_luz(ctx, x, y, s, t, o = {}) {
    const w = 170, h = 210; ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (!o.encendida) { ctx.fillStyle = '#0b1019'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore(); return null; }
    const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#fff3d8'); g.addColorStop(1, '#f0c886'); ctx.fillStyle = g; ctx.fillRect(-w / 2, -h / 2, w, h);
    if (o.escritorio) { ctx.fillStyle = '#5a3f2a'; ctx.fillRect(-w / 2, h * 0.2, w, 14); ctx.fillStyle = '#2a2622'; ctx.fillRect(w * 0.15, -h * 0.05, 6, h * 0.25); ctx.beginPath(); ctx.moveTo(w * 0.05, -h * 0.05); ctx.lineTo(w * 0.35, -h * 0.05); ctx.lineTo(w * 0.28, -h * 0.18); ctx.lineTo(w * 0.12, -h * 0.18); ctx.closePath(); ctx.fill(); }
    if (o.trampilla) { ctx.fillStyle = '#0a0a0c'; ctx.fillRect(-w * 0.42, -h / 2, w * 0.3, 14); }
    if (o.figura) { ctx.fillStyle = 'rgba(14,14,18,0.92)'; ctx.beginPath(); ctx.ellipse(o.figuraX ?? -w * 0.28, -h * 0.12, 14, 18, 0, 0, PI2); ctx.fill(); ctx.beginPath(); ctx.moveTo((o.figuraX ?? -w * 0.28) - 32, h / 2); ctx.quadraticCurveTo((o.figuraX ?? -w * 0.28) - 26, h * 0.02, o.figuraX ?? -w * 0.28, h * 0.02); ctx.quadraticCurveTo((o.figuraX ?? -w * 0.28) + 26, h * 0.02, (o.figuraX ?? -w * 0.28) + 32, h / 2); ctx.fill(); }
    if (o.numero) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.font = `800 ${h * 0.6}px Montserrat`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(120,96,60,0.7)'; ctx.fillText(String(o.numero), 0, 0); }
    ctx.fillStyle = '#15171c'; ctx.fillRect(-4, -h / 2, 8, h); ctx.strokeStyle = '#15171c'; ctx.lineWidth = 10; ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.restore();
    return { tipo: 'punto', x, y, radio: 260 * s, color: '#ffd9a0', fuerza: 0.7 };
  },
  // Marco de ventana grande (va delante de quien está detrás del vidrio): marco, travesaño y alféizar
  marco_ventana(ctx, x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = '#e9e4da'; ctx.lineWidth = 34; ctx.strokeRect(-400, -1080, 800, 1080); ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(-400, -700); ctx.lineTo(400, -700); ctx.stroke(); ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 4; ctx.strokeRect(-383, -1063, 766, 1046); ctx.fillStyle = '#d9d2c3'; ctx.fillRect(-450, 0, 900, 40); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-450, 36, 900, 14); ctx.restore(); },
  // Vidrio empañado con texto escrito con el dedo: o.texto ('7', 'GRACIAS', '2\nMAÑANA'), o.espejo (visto desde el otro lado), o.dur (segundos que tarda en escribirse, desde el último «cambia»), o.marcas (solo marcas viejas, sin vaho), o.w/o.h
  vaho(ctx, x, y, s, t, o = {}) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); vahoTexto(ctx, 0, 0, o.w ?? 740, o.h ?? 1050, o); ctx.restore(); },
  // Trampilla en el techo (vista desde abajo). o.abierta 0–1 baja la escalera plegable; o.pie 0–1: un pie descalzo que baja; o.luz: luz arriba
  trampilla(ctx, x, y, s, t, o = {}) {
    const ab = clamp(o.abierta || 0); ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#2d2a26'; ctx.fillRect(-90, -10, 180, 30); ctx.fillStyle = ab > 0.02 ? '#050506' : '#4e473d'; ctx.fillRect(-80, -6, 160, 22); ctx.strokeStyle = ab > 0.02 ? LINEA : '#8a7d68'; ctx.lineWidth = 5; ctx.strokeRect(-90, -10, 180, 30);
    if (ab > 0.02) {
      ctx.fillStyle = '#4a4036'; ctx.save(); ctx.translate(-80, 14); ctx.rotate(ab * 1.3); ctx.fillRect(0, -6, 160, 12); ctx.restore(); // tapa
      const L = 520 * ab; ctx.strokeStyle = '#6b5a46'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(-40, 14); ctx.lineTo(-60, 14 + L); ctx.moveTo(40, 14); ctx.lineTo(60, 14 + L); ctx.stroke();
      ctx.lineWidth = 7; for (let k = 60; k < L; k += 70) { const q = k / 520; ctx.beginPath(); ctx.moveTo(-40 - 20 * q, 14 + k); ctx.lineTo(40 + 20 * q, 14 + k); ctx.stroke(); }
      if (o.pie > 0) { const py = 14 + 380 * o.pie; ctx.fillStyle = '#16181c'; ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(8, 0); ctx.lineTo(10, py - 20); ctx.lineTo(-18, py - 20); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#8c6e58'; ctx.beginPath(); ctx.ellipse(2, py - 8, 26, 12, 0.1, 0, PI2); ctx.fill(); ctx.strokeStyle = LINEA; ctx.lineWidth = 2; ctx.stroke(); }
    }
    ctx.restore();
    return ab > 0.02 && o.luz ? { tipo: 'punto', x, y: y + 20 * s, radio: 260 * s, color: '#d9c7a0', fuerza: 0.5 * ab } : null;
  },
  // Patrulla de policía (de lado). o.luces: torreta encendida
  patrulla(ctx, x, y, s, t, o = {}) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.mira === 'izq' ? -1 : 1), s);
    ctx.fillStyle = '#e9ecef'; ctx.beginPath(); ctx.roundRect(-260, -150, 520, 110, 26); ctx.fill(); ctx.fillStyle = '#1b2a4a'; ctx.fillRect(-260, -110, 520, 34); ctx.fillStyle = '#e9ecef'; ctx.beginPath(); ctx.moveTo(-150, -150); ctx.lineTo(-100, -230); ctx.lineTo(120, -230); ctx.lineTo(180, -150); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#26303d'; ctx.beginPath(); ctx.moveTo(-130, -152); ctx.lineTo(-92, -216); ctx.lineTo(0, -216); ctx.lineTo(0, -152); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(14, -152); ctx.lineTo(14, -216); ctx.lineTo(112, -216); ctx.lineTo(160, -152); ctx.closePath(); ctx.fill();
    const on = o.luces && Math.floor(t * 4) % 2; ctx.fillStyle = o.luces ? (on ? '#ff3030' : '#3060ff') : '#6a2a2a'; ctx.fillRect(-40, -252, 80, 22);
    ctx.fillStyle = '#121316'; for (const wx of [-160, 160]) { ctx.beginPath(); ctx.arc(wx, -40, 50, 0, PI2); ctx.fill(); ctx.fillStyle = '#6a6e75'; ctx.beginPath(); ctx.arc(wx, -40, 20, 0, PI2); ctx.fill(); ctx.fillStyle = '#121316'; }
    ctx.fillStyle = '#e9ecef'; ctx.font = '900 34px Montserrat'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.save(); if (o.mira === 'izq') ctx.scale(-1, 1); ctx.fillText('POLICÍA', 0, -93); ctx.restore();
    ctx.restore();
    return o.luces ? { tipo: 'punto', x, y: y - 240 * s, radio: 500 * s, color: on ? '#ff3030' : '#3060ff', fuerza: 0.6 } : null;
  },
  // Camioneta (de lado). o.cruza: segundos que tarda en cruzar la pantalla desde el último «cambia» (con barrido); sin cruza, quieta en x
  camioneta(ctx, x, y, s, t, o = {}) {
    let cx = x; if (o.cruza) { const k = (o.tc ?? 99) / o.cruza; if (k > 1.2) return null; cx = lerp(-700, W + 700, clamp(k)) * (o.mira === 'izq' ? -1 : 1) + (o.mira === 'izq' ? W : 0); }
    const dibujo = (dx, a) => { ctx.save(); ctx.globalAlpha = a; ctx.translate(cx + dx, y); ctx.scale(s * (o.mira === 'izq' ? -1 : 1), s);
      ctx.fillStyle = o.color || '#eceef0'; ctx.beginPath(); ctx.roundRect(-320, -250, 640, 210, 24); ctx.fill(); ctx.fillStyle = '#29313c'; ctx.fillRect(160, -230, 130, 90); ctx.fillRect(-280, -230, 400, 70);
      ctx.fillStyle = '#121316'; for (const wx of [-200, 200]) { ctx.beginPath(); ctx.arc(wx, -40, 56, 0, PI2); ctx.fill(); } ctx.fillStyle = '#f5e7a8'; ctx.fillRect(300, -120, 20, 30); ctx.restore(); };
    if (o.cruza) for (let k = 3; k >= 1; k--) dibujo(-k * 70 * (o.mira === 'izq' ? -1 : 1), 0.12);
    dibujo(0, 1); return null;
  },
  // Pelota de fútbol. o.rueda: segundos que tarda en cruzar desde x hasta o.hasta (desde el último «cambia») · o.aplastada
  pelota(ctx, x, y, s, t, o = {}) {
    let px = x; if (o.rueda && o.hasta != null) px = lerp(x, o.hasta * W, clamp((o.tc ?? 99) / o.rueda));
    ctx.save(); ctx.translate(px, y); ctx.scale(s, s);
    if (o.aplastada) { ctx.fillStyle = '#e8e8e8'; ctx.beginPath(); ctx.ellipse(0, -8, 52, 10, 0, 0, PI2); ctx.fill(); ctx.strokeStyle = LINEA; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#1b1d22'; ctx.fillRect(-14, -12, 16, 6); ctx.restore(); return null; }
    ctx.rotate(o.rueda ? (px - x) / 34 : 0); ctx.fillStyle = '#f0f0f0'; ctx.beginPath(); ctx.arc(0, -34, 34, 0, PI2); ctx.fill(); ctx.strokeStyle = LINEA; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#1b1d22'; ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = i * PI2 / 5 - Math.PI / 2; ctx.lineTo(Math.cos(a) * 12, -34 + Math.sin(a) * 12); } ctx.closePath(); ctx.fill(); ctx.restore(); return null;
  },
  // Radio de madera antigua con dial verde. o.encendida · o.voz (id del personaje que habla por ella: el dial y la rejilla laten con su voz) · o.nivel 0–1 (lo pone el motor) · o.debil (brillo bajo)
  radio(ctx, x, y, s, t, o = {}) {
    const on = !!o.encendida, nv = o.nivel || 0, br = on ? (o.debil ? 0.45 : 0.8) + nv * 0.6 : 0; ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#5a3a22'; ctx.beginPath(); ctx.moveTo(-120, 0); ctx.lineTo(-120, -150); ctx.quadraticCurveTo(-120, -230, 0, -232); ctx.quadraticCurveTo(120, -230, 120, -150); ctx.lineTo(120, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = LINEA; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#3b2616'; ctx.beginPath(); ctx.moveTo(-96, -60); ctx.lineTo(-96, -146); ctx.quadraticCurveTo(-96, -206, 0, -208); ctx.quadraticCurveTo(96, -206, 96, -146); ctx.lineTo(96, -60); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = `rgba(${on ? '200,160,100' : '110,80,50'},0.8)`; ctx.lineWidth = 3; for (let k = -80; k <= 80; k += 14) { ctx.beginPath(); ctx.moveTo(k, -196 + Math.abs(k) * 0.3 - nv * 4); ctx.lineTo(k, -70); ctx.stroke(); } // rejilla
    ctx.fillStyle = on ? `rgba(120,255,150,${0.55 + 0.4 * br})` : '#22301f'; ctx.beginPath(); ctx.roundRect(-70, -50, 100, 30, 6); ctx.fill(); ctx.fillStyle = '#0c1a0f'; for (let k = 0; k < 6; k++) ctx.fillRect(-62 + k * 16, -44, 2, 18); ctx.fillStyle = '#ff5a3a'; ctx.fillRect(-60 + ((t * 3) % 1) * 0 + 40, -48, 3, 26); // dial
    ctx.fillStyle = '#c8b27a'; for (const kx of [60, 92]) { ctx.beginPath(); ctx.arc(kx, -35, 12, 0, PI2); ctx.fill(); ctx.strokeStyle = LINEA; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.restore();
    return on ? { tipo: 'punto', x: x - 20 * s, y: y - 40 * s, radio: (260 + 240 * nv) * s, color: '#6dff9a', fuerza: 0.35 + 0.5 * br } : null;
  },
  // Foto enmarcada con el retrato de un personaje de la biblia (o.retrato = id; el motor pasa o.S)
  foto_marco(ctx, x, y, s, t, o = {}) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#3a2616'; ctx.fillRect(-70, -200, 140, 200); ctx.fillStyle = '#d9cfb8'; ctx.fillRect(-56, -186, 112, 172);
    ctx.save(); ctx.beginPath(); ctx.rect(-56, -186, 112, 172); ctx.clip(); const gf = ctx.createLinearGradient(0, -186, 0, -14); gf.addColorStop(0, '#9b8a6c'); gf.addColorStop(1, '#6f604a'); ctx.fillStyle = gf; ctx.fillRect(-56, -186, 112, 172); retrato(ctx, o.S, 2, -120, 2.4, { expresion: o.expresion || 'serio', mira: -1 });
    ctx.globalCompositeOperation = 'color'; ctx.fillStyle = 'rgba(150,118,72,0.75)'; ctx.fillRect(-56, -186, 112, 172); ctx.globalCompositeOperation = 'source-over'; ctx.restore();
    ctx.strokeStyle = LINEA; ctx.lineWidth = 3; ctx.strokeRect(-70, -200, 140, 200); ctx.restore(); return null;
  },
  // Reloj de pared con agujas (o.hora '11:59'); o.moderno: reloj blanco liso
  reloj_pared(ctx, x, y, s, t, o = {}) {
    const [hh, mm] = String(o.hora || '12:00').split(':').map(Number); ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = o.moderno ? '#f4f4f2' : '#4a3020'; ctx.beginPath(); ctx.arc(0, 0, 70, 0, PI2); ctx.fill(); ctx.strokeStyle = LINEA; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = o.moderno ? '#ffffff' : '#efe6cf'; ctx.beginPath(); ctx.arc(0, 0, 58, 0, PI2); ctx.fill();
    ctx.fillStyle = '#222'; for (let i = 0; i < 12; i++) { const a = i * PI2 / 12; ctx.fillRect(Math.cos(a) * 48 - 2, Math.sin(a) * 48 - 2, 4, 4); }
    const ah = ((hh % 12) + mm / 60) / 12 * PI2 - Math.PI / 2, am = mm / 60 * PI2 - Math.PI / 2; ctx.strokeStyle = '#111'; ctx.lineCap = 'round'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ah) * 28, Math.sin(ah) * 28); ctx.stroke(); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(am) * 44, Math.sin(am) * 44); ctx.stroke();
    ctx.restore(); return null;
  },
  // Estufa de gas vieja con perillas; o.cerrada: la llave del gas cerrada (perilla girada) · o.fuga: olor a gas (ondas verdosas)
  estufa(ctx, x, y, s, t, o = {}) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#d8d4c8'; ctx.fillRect(-170, -260, 340, 260); ctx.strokeStyle = LINEA; ctx.lineWidth = 4; ctx.strokeRect(-170, -260, 340, 260);
    ctx.fillStyle = '#2a2b2e'; ctx.fillRect(-170, -276, 340, 20); for (const bx of [-90, 90]) { ctx.strokeStyle = '#151618'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(bx, -266, 34, Math.PI, PI2); ctx.stroke(); }
    ctx.fillStyle = '#3a3b3e'; ctx.fillRect(-140, -190, 280, 150); ctx.fillStyle = '#5a5b60'; ctx.fillRect(-120, -170, 240, 18);
    for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(-105 + i * 70, -225); ctx.fillStyle = '#efefef'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, PI2); ctx.fill(); ctx.stroke(); ctx.rotate(o.cerrada ? Math.PI / 2 : 0); ctx.fillStyle = '#222'; ctx.fillRect(-2, -12, 4, 12); ctx.restore(); }
    if (o.fuga) { ctx.strokeStyle = 'rgba(180,220,160,0.25)'; ctx.lineWidth = 4; for (let k = 0; k < 4; k++) { const f = (t * 0.4 + k / 4) % 1; ctx.beginPath(); ctx.arc(150, -300 - f * 200, 30 + f * 40, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } }
    ctx.restore(); return null;
  },
  // Llamas en una ventana o en el piso (sin personas): o.w, o.alto · da luz naranja que parpadea
  fuego(ctx, x, y, s, t, o = {}) {
    const w = o.w ?? 200, al = o.alto ?? 220; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) { const fx = (i / 8 - 0.5) * w, ff = 0.6 + 0.4 * Math.sin(t * (7 + i) + i * 1.7), hh = al * (0.5 + 0.5 * ff);
      const g = ctx.createLinearGradient(0, 0, 0, -hh); g.addColorStop(0, 'rgba(255,170,40,0.85)'); g.addColorStop(0.6, 'rgba(255,90,20,0.6)'); g.addColorStop(1, 'rgba(255,60,10,0)'); ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(fx - w / 9, 0); ctx.quadraticCurveTo(fx - w / 12, -hh * 0.6, fx + Math.sin(t * 5 + i) * 10, -hh); ctx.quadraticCurveTo(fx + w / 12, -hh * 0.6, fx + w / 9, 0); ctx.closePath(); ctx.fill(); }
    ctx.restore(); return { tipo: 'punto', x, y: y - al * 0.4 * s, radio: (w + 400) * s, color: '#ff8a2a', fuerza: 0.75 + 0.15 * Math.sin(t * 13), parpadeo: 'vela' };
  },
  // Camión de bomberos (de lado), con torreta
  camion_bomberos(ctx, x, y, s, t, o = {}) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.mira === 'izq' ? -1 : 1), s); ctx.fillStyle = '#b3241c'; ctx.beginPath(); ctx.roundRect(-420, -300, 840, 260, 20); ctx.fill(); ctx.fillStyle = '#26303d'; ctx.fillRect(250, -280, 140, 100);
    ctx.fillStyle = '#d9d9d9'; ctx.fillRect(-400, -330, 600, 16); for (let k = -380; k < 180; k += 50) ctx.fillRect(k, -346, 8, 30); ctx.fillStyle = '#f2f2f2'; ctx.fillRect(-400, -130, 640, 14);
    ctx.fillStyle = '#121316'; for (const wx of [-280, 0, 300]) { ctx.beginPath(); ctx.arc(wx, -40, 56, 0, PI2); ctx.fill(); }
    const on = Math.floor(t * 4) % 2; ctx.fillStyle = on ? '#ff3030' : '#ffb0a0'; ctx.fillRect(290, -322, 70, 22); ctx.restore();
    return { tipo: 'punto', x: x + 320 * s * (o.mira === 'izq' ? -1 : 1), y: y - 330 * s, radio: 520 * s, color: on ? '#ff3030' : '#ff9a80', fuerza: 0.55 };
  },
  // Taza (sobre una mesa). o.humo: vapor que sube
  taza(ctx, x, y, s, t, o = {}) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = o.color || '#e9e4d8'; ctx.beginPath(); ctx.roundRect(-26, -54, 52, 54, 8); ctx.fill(); ctx.strokeStyle = LINEA; ctx.lineWidth = 3; ctx.stroke(); ctx.beginPath(); ctx.arc(30, -30, 13, -1.2, 1.2); ctx.stroke(); ctx.fillStyle = '#3a2418'; ctx.beginPath(); ctx.ellipse(0, -52, 22, 5, 0, 0, PI2); ctx.fill();
    if (o.humo) { ctx.strokeStyle = 'rgba(235,235,240,0.5)'; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (let k = 0; k < 3; k++) { const f = (t * 0.5 + k / 3) % 1; ctx.globalAlpha = 1 - f; ctx.beginPath(); ctx.moveTo(-10 + k * 10, -60 - f * 90); ctx.bezierCurveTo(-24 + k * 10, -80 - f * 90, 6 + k * 10, -100 - f * 90, -10 + k * 10, -130 - f * 90); ctx.stroke(); } ctx.globalAlpha = 1; } ctx.restore(); return null; },
  // Capa fina de harina en el piso con huellas descalzas (o.huellas: 0–1 cuántas se ven; o.hacia: dirección de los pasos ±1)
  harina(ctx, x, y, s, t, o = {}) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = 'rgba(240,236,226,0.82)'; ctx.beginPath(); ctx.ellipse(0, 0, 300, 90, 0, 0, PI2); ctx.fill(); const r = azar(5); ctx.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 80; i++) { ctx.beginPath(); ctx.arc((r() - 0.5) * 560, (r() - 0.5) * 150, 2 + r() * 4, 0, PI2); ctx.fill(); }
    const n = Math.round(8 * clamp(o.huellas ?? 0)), dir = o.hacia ?? 1;
    for (let i = 0; i < n; i++) { const px = dir * (-250 + i * 64), py = (i % 2 ? 20 : -20); ctx.save(); ctx.translate(px, py); ctx.rotate(dir > 0 ? 0 : Math.PI); ctx.fillStyle = 'rgba(60,48,40,0.55)'; ctx.beginPath(); ctx.ellipse(0, 0, 22, 10, 0, 0, PI2); ctx.fill(); for (let d = 0; d < 5; d++) { ctx.beginPath(); ctx.arc(26, -8 + d * 4, 3, 0, PI2); ctx.fill(); } ctx.restore(); }
    ctx.restore(); return null;
  },
  // Cartera de cuero en el piso
  cartera(ctx, x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#5a3420'; ctx.beginPath(); ctx.roundRect(-60, -40, 120, 40, 8); ctx.fill(); ctx.strokeStyle = LINEA; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#e8e2d2'; ctx.fillRect(-30, -50, 60, 14); ctx.restore(); return null; },
  // Dibujo de crayones en una hoja (en el piso o en la mano): o.tema 'radio'
  dibujo(ctx, x, y, s, t, o = {}) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-0.15); ctx.fillStyle = '#f6f3ea'; ctx.fillRect(-80, -12, 160, 12); ctx.fillStyle = '#f6f3ea'; ctx.beginPath(); ctx.moveTo(-90, 0); ctx.lineTo(90, 0); ctx.lineTo(70, -60); ctx.lineTo(-70, -60); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#8a4a22'; ctx.lineWidth = 4; ctx.strokeRect(-30, -52, 60, 40); ctx.fillStyle = '#3fbf5f'; ctx.fillRect(-18, -24, 24, 8); ctx.restore(); return null; },
  // Lámpara de escritorio encendida (luz cálida)
  lampara(ctx, x, y, s, t, o = {}) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#16181c'; ctx.fillRect(-4, -130, 8, 130); ctx.fillRect(-30, -6, 60, 6); ctx.fillStyle = '#c9a56a'; ctx.beginPath(); ctx.moveTo(-50, -130); ctx.lineTo(50, -130); ctx.lineTo(30, -180); ctx.lineTo(-30, -180); ctx.closePath(); ctx.fill(); ctx.restore(); return o.apagada ? null : { tipo: 'punto', x, y: y - 120 * s, radio: 480 * s, color: '#ffc27a', fuerza: 0.75 }; }
};
export { retrato, relojDigital };
