// Fondos del departamento (primera serie: «Llamada de las 3:17») y objetos que cambian durante la escena
// (reloj digital, celular, laptop, cámara de seguridad). Se suman a FONDOS y OBJETOS de fondos.mjs.
// «fijos»: objetos que el fondo trae siempre (la escena puede cambiarlos usando el mismo id en «objetos»).
import { W, H, PI2, azar, tono } from './util.mjs';

const LINEA = 'rgba(6,8,14,0.85)';

function pared(ctx, { color = '#313b52', piso = '#2e241f', horizonte = 1180, zocalo = '#22262f' } = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, horizonte); g.addColorStop(0, tono(color, -0.4)); g.addColorStop(1, color); ctx.fillStyle = g; ctx.fillRect(0, 0, W, horizonte);
  const r = azar(91); ctx.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < 60; i++) ctx.fillRect(r() * W, r() * horizonte, 80 + r() * 160, 2 + r() * 3); // textura de pintura vieja
  const gp = ctx.createLinearGradient(0, horizonte, 0, H); gp.addColorStop(0, tono(piso, -0.35)); gp.addColorStop(1, piso); ctx.fillStyle = gp; ctx.fillRect(0, horizonte, W, H - horizonte);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 3; const fx = W / 2, fy = horizonte - 700;
  for (let i = -12; i <= 12; i++) { const xb = W / 2 + i * 170, k = (horizonte - fy) / (H - fy); ctx.beginPath(); ctx.moveTo(fx + (xb - fx) * k, horizonte); ctx.lineTo(xb, H); ctx.stroke(); }
  ctx.fillStyle = zocalo; ctx.fillRect(0, horizonte - 30, W, 30); ctx.fillStyle = LINEA; ctx.fillRect(0, horizonte - 4, W, 6);
}
function ventanaLluvia(ctx, x, y, w, h, { cortina = '#33303f', persiana = false } = {}) {
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#0a1222'); g.addColorStop(1, '#16223a'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  const r = azar(x + y); ctx.fillStyle = '#060a12'; // edificios de enfrente con alguna ventana encendida
  for (let bx = x - 20; bx < x + w; bx += 70 + r() * 50) { const bh = h * (0.35 + r() * 0.4), bw = 60 + r() * 40; ctx.fillStyle = '#070b14'; ctx.fillRect(bx, y + h - bh, bw, bh); for (let k = 0; k < 5; k++) if (r() < 0.25) { ctx.fillStyle = r() < 0.5 ? 'rgba(255,210,140,0.55)' : 'rgba(150,190,255,0.4)'; ctx.fillRect(bx + 8 + r() * (bw - 20), y + h - bh + 10 + r() * (bh - 30), 9, 12); } }
  ctx.restore();
  ctx.strokeStyle = '#1d1a17'; ctx.lineWidth = 18; ctx.strokeRect(x, y, w, h); ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  if (persiana) { ctx.fillStyle = 'rgba(20,22,28,0.92)'; for (let yy = y; yy < y + h * 0.55; yy += 16) ctx.fillRect(x, yy, w, 11); }
  ctx.fillStyle = '#2a2622'; ctx.fillRect(x - 24, y + h + 4, w + 48, 18);
  if (cortina) { ctx.fillStyle = cortina; ctx.beginPath(); ctx.moveTo(x - 70, y - 40); ctx.quadraticCurveTo(x - 10, y + h * 0.5, x - 50, y + h + 90); ctx.lineTo(x + 40, y + h + 90); ctx.quadraticCurveTo(x + 50, y + h * 0.4, x + 30, y - 40); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#17130f'; ctx.fillRect(x - 100, y - 52, w + 200, 12); }
}
function cuadro(ctx, x, y, w, h) { ctx.fillStyle = '#16120e'; ctx.fillRect(x - 9, y - 9, w + 18, h + 18); const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#3b4659'); g.addColorStop(1, '#232a37'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w * 0.35, y + h * 0.45); ctx.lineTo(x + w * 0.6, y + h * 0.7); ctx.lineTo(x + w * 0.8, y + h * 0.35); ctx.lineTo(x + w, y + h); ctx.fill(); }

/* ---------- 7 segmentos (reloj digital) ---------- */
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
function digito(ctx, d, x, y, w, h, gr) {
  const on = SEG[d] || '', t = gr, P = { a: [x + t, y, w - 2 * t, t], d: [x + t, y + h - t, w - 2 * t, t], g: [x + t, y + h / 2 - t / 2, w - 2 * t, t], f: [x, y + t, t, h / 2 - t * 1.2], b: [x + w - t, y + t, t, h / 2 - t * 1.2], e: [x, y + h / 2 + t * 0.2, t, h / 2 - t * 1.2], c: [x + w - t, y + h / 2 + t * 0.2, t, h / 2 - t * 1.2] };
  for (const k of 'abcdefg') { ctx.fillStyle = on.includes(k) ? '#ff2a2a' : 'rgba(255,40,40,0.07)'; ctx.fillRect(...P[k]); }
}
export function relojDigital(ctx, hora, x, y, alto) { // dígitos rojos centrados en (x, y)
  const s = String(hora), w = alto * 0.55, gap = alto * 0.16, ancho = [...s].reduce((a, c) => a + (c === ':' ? alto * 0.25 : w + gap), -gap);
  let xx = x - ancho / 2; ctx.save(); ctx.shadowColor = 'rgba(255,30,30,0.9)'; ctx.shadowBlur = alto * 0.35;
  for (const c of s) { if (c === ':') { ctx.fillStyle = '#ff2a2a'; ctx.fillRect(xx + alto * 0.06, y - alto * 0.22, alto * 0.11, alto * 0.11); ctx.fillRect(xx + alto * 0.06, y + alto * 0.12, alto * 0.11, alto * 0.11); xx += alto * 0.25; continue; } digito(ctx, c, xx, y - alto / 2, w, alto, alto * 0.11); xx += w + gap; }
  ctx.restore();
}

export const FONDOS_DEPTO = {
  // Dormitorio a oscuras: cama de lado (el personaje se sienta en el borde, punto «cama»), mesa de noche con reloj rojo,
  // ventana con lluvia y la puerta del pasillo entreabierta (objeto «puerta», se abre/cierra con el efecto «puerta»)
  cuarto_noche: {
    puntos: { cama: [0.42, 0.14], borde_cama: [0.3, 0.14], mesa: [0.74, 0.2], puerta: [0.86, 0.62], ventana: [0.25, 0.72], centro: [0.5, 0.3], frente: [0.55, 0] },
    ventanas: [[110, 420, 300, 420]], oscuridad: 0.68,
    fijos: [{ id: 'puerta', x: 0.885, y: 1180 / 1920, escala: 1.02, abierta: 0.5 }, { id: 'reloj_digital', x: 0.785, y: 1352 / 1920, escala: 0.78, hora: '3:17' }],
    luces: () => [{ tipo: 'rect', x: 110, y: 420, w: 300, h: 420, color: '#9fb6e0', fuerza: 0.42, haz: 0.32, inclina: 0.3 }],
    pintar(ctx) {
      pared(ctx, { color: '#2e3850', piso: '#2b221d' });
      ventanaLluvia(ctx, 110, 420, 300, 420); cuadro(ctx, 520, 600, 150, 190);
      // Cama vista de lado: cabecera a la izquierda, colchón, cobija arrugada, almohada
      ctx.fillStyle = '#21180f'; ctx.fillRect(-10, 1010, 62, 600); ctx.fillStyle = '#2a1f16'; ctx.fillRect(-10, 1000, 70, 22);
      ctx.fillStyle = '#5b6474'; ctx.beginPath(); ctx.moveTo(40, 1265); ctx.lineTo(650, 1265); ctx.lineTo(700, 1420); ctx.lineTo(40, 1420); ctx.closePath(); ctx.fill(); // colchón (arriba)
      ctx.fillStyle = '#c8ccd3'; ctx.beginPath(); ctx.roundRect(58, 1222, 170, 78, 30); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#34405a'; ctx.beginPath(); ctx.moveTo(250, 1262); ctx.quadraticCurveTo(420, 1236, 640, 1270); ctx.lineTo(706, 1430); ctx.quadraticCurveTo(470, 1450, 240, 1436); ctx.closePath(); ctx.fill(); // cobija
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 4; for (const [a, b] of [[300, 1300], [420, 1330], [540, 1290]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo(a + 60, b + 40, a + 30, b + 110); ctx.stroke(); }
      ctx.fillStyle = '#aab0bb'; ctx.fillRect(40, 1420, 670, 46); // costado del colchón
      ctx.fillStyle = '#1e160f'; ctx.fillRect(30, 1466, 690, 120); ctx.fillRect(50, 1586, 26, 50); ctx.fillRect(680, 1586, 26, 50); // base y patas
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(30, 1466, 690, 14);
      // Mesa de noche (encima van el reloj y el celular, que son objetos)
      ctx.fillStyle = '#2c2117'; ctx.fillRect(712, 1360, 192, 240); ctx.fillStyle = '#36291d'; ctx.fillRect(702, 1350, 212, 16); ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 3; ctx.strokeRect(728, 1400, 160, 80); ctx.fillStyle = '#8a7a5a'; ctx.fillRect(799, 1434, 18, 8); ctx.fillRect(720, 1600, 20, 36); ctx.fillRect(876, 1600, 20, 36);
    }
  },
  // Pasillo estrecho: la puerta del cuarto al fondo y la luz de la calle que entra por una rendija
  pasillo: {
    puntos: { fondo: [0.5, 1], centro: [0.5, 0.45], puerta_cuarto: [0.5, 0.98], rendija: [0.6, 0.6], frente: [0.5, 0], izq: [0.3, 0.5], der: [0.7, 0.5] },
    ventanas: [], oscuridad: 0.8,
    luces: () => [{ tipo: 'rect', x: 664, y: 690, w: 16, h: 330, color: '#c9d8ff', fuerza: 0.9, haz: 0.9, inclina: -0.55 }, { tipo: 'punto', x: 540, y: 1140, radio: 160, color: '#ffcf8a', fuerza: 0.18 }],
    pintar(ctx) {
      const cx0 = 400, cx1 = 680, cy0 = 640, cy1 = 1150;
      ctx.fillStyle = '#262d3d'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#323b50'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cx0, cy0); ctx.lineTo(cx0, cy1); ctx.lineTo(0, H); ctx.fill();
      ctx.fillStyle = '#2b3347'; ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(cx1, cy0); ctx.lineTo(cx1, cy1); ctx.lineTo(W, H); ctx.fill();
      ctx.fillStyle = '#1b2029'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(cx1, cy0); ctx.lineTo(cx0, cy0); ctx.fill();
      const gp = ctx.createLinearGradient(0, cy1, 0, H); gp.addColorStop(0, '#1a140f'); gp.addColorStop(1, '#35281e'); ctx.fillStyle = gp; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(cx0, cy1); ctx.lineTo(cx1, cy1); ctx.lineTo(W, H); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 3; for (let i = 1; i < 7; i++) { const k = i / 7; ctx.beginPath(); ctx.moveTo(cx0 + (cx1 - cx0) * k, cy1); ctx.lineTo(k * W, H); ctx.stroke(); }
      ctx.fillStyle = '#2f374a'; ctx.fillRect(cx0, cy0, cx1 - cx0, cy1 - cy0); // pared del fondo
      // Puerta del cuarto al fondo (cerrada, con luz roja del reloj por debajo)
      ctx.fillStyle = '#17120d'; ctx.fillRect(468, 840, 144, 312); ctx.fillStyle = '#3a2c21'; ctx.fillRect(478, 850, 124, 300); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 3; ctx.strokeRect(490, 870, 100, 110); ctx.strokeRect(490, 1000, 100, 130);
      ctx.fillStyle = '#a89566'; ctx.beginPath(); ctx.arc(588, 1010, 5, 0, PI2); ctx.fill(); ctx.fillStyle = 'rgba(255,60,50,0.55)'; ctx.fillRect(480, 1146, 120, 4);
      // Rendija: ventanita con persiana casi cerrada en la pared del fondo
      ctx.fillStyle = '#0a0e18'; ctx.fillRect(650, 680, 30, 350); ctx.fillStyle = '#b9c8ec'; ctx.fillRect(664, 690, 6, 330);
      // Puertas laterales en perspectiva y un perchero con abrigo
      for (const [k, s] of [[0.18, -1], [0.5, 1]]) { const xa = s < 0 ? k * cx0 : W - k * (W - cx1), xb = s < 0 ? (k + 0.2) * cx0 : W - (k + 0.2) * (W - cx1), y0 = k * cy0, ya = H - k * (H - cy1), yb = H - (k + 0.2) * (H - cy1), y0b = (k + 0.2) * cy0;
        ctx.fillStyle = '#35281f'; ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(xa, y0 + (ya - y0) * 0.33); ctx.lineTo(xb, y0b + (yb - y0b) * 0.33); ctx.lineTo(xb, yb); ctx.closePath(); ctx.fill(); ctx.strokeStyle = LINEA; ctx.lineWidth = 5; ctx.stroke(); }
      ctx.fillStyle = '#15171c'; ctx.fillRect(200, 760, 10, 520); ctx.fillStyle = '#2a2f3c'; ctx.beginPath(); ctx.moveTo(205, 790); ctx.quadraticCurveTo(150, 900, 170, 1080); ctx.lineTo(250, 1080); ctx.quadraticCurveTo(260, 900, 205, 790); ctx.fill();
    }
  },
  // Sala: sofá, mesa con laptop, cámara de seguridad en un estante (luz roja), ventana con lluvia
  sala: {
    puntos: { sofa: [0.42, 0.22], sofa_izq: [0.3, 0.22], sofa_der: [0.56, 0.22], estante: [0.86, 0.6], centro: [0.5, 0.35], ventana: [0.2, 0.8], frente: [0.5, 0] },
    ventanas: [[90, 440, 280, 380]], oscuridad: 0.7,
    fijos: [{ id: 'laptop', x: 0.5, y: 1560 / 1920, escala: 1, encendida: true }, { id: 'camara_seguridad', x: 0.86, y: 790 / 1920, escala: 1 }],
    luces: () => [{ tipo: 'rect', x: 90, y: 440, w: 280, h: 380, color: '#9fb6e0', fuerza: 0.38, haz: 0.3, inclina: 0.25 }, { tipo: 'punto', x: 980, y: 1080, radio: 260, color: '#ffc27a', fuerza: 0.42 }],
    pintar(ctx) {
      pared(ctx, { color: '#38404f', piso: '#2d241e' });
      ventanaLluvia(ctx, 90, 440, 280, 380, { persiana: true }); cuadro(ctx, 470, 560, 200, 140);
      // Estante con libros y la lámpara de pie
      ctx.fillStyle = '#2a2018'; ctx.fillRect(760, 800, 240, 18); ctx.fillRect(760, 960, 240, 18); const r = azar(7); let xx = 774; while (xx < 980) { const bw = 14 + r() * 16, bh = 70 + r() * 60; ctx.fillStyle = ['#5b2f2f', '#2f4b5b', '#4b5b2f', '#3d3d4d'][Math.floor(r() * 4)]; ctx.fillRect(xx, 960 - bh, bw, bh); xx += bw + 3; }
      ctx.fillStyle = '#18191d'; ctx.fillRect(976, 1000, 8, 320); ctx.fillStyle = '#c6b38a'; ctx.beginPath(); ctx.moveTo(940, 1000); ctx.lineTo(1020, 1000); ctx.lineTo(1000, 940); ctx.lineTo(960, 940); ctx.closePath(); ctx.fill();
      // Sofá (los personajes se sientan en «sofa»)
      ctx.fillStyle = '#3c4659'; ctx.beginPath(); ctx.roundRect(110, 1150, 700, 200, 30); ctx.fill(); ctx.fillStyle = '#465269'; ctx.beginPath(); ctx.roundRect(130, 1330, 660, 110, 20); ctx.fill();
      ctx.fillStyle = '#333c4e'; ctx.beginPath(); ctx.roundRect(70, 1230, 90, 270, 28); ctx.fill(); ctx.beginPath(); ctx.roundRect(760, 1230, 90, 270, 28); ctx.fill();
      ctx.fillStyle = '#2b3344'; ctx.fillRect(130, 1430, 660, 70); ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(460, 1335); ctx.lineTo(460, 1440); ctx.stroke();
      // Mesa de centro
      ctx.fillStyle = '#3a2c22'; ctx.fillRect(330, 1560, 420, 24); ctx.fillStyle = '#2a2019'; ctx.fillRect(350, 1584, 20, 150); ctx.fillRect(710, 1584, 20, 150);
    }
  }
};

// Objetos con estado (o: parámetros de la escena y de las acciones; o.ts = segundos desde que empezó la escena)
export const OBJETOS_DEPTO = {
  reloj_digital(ctx, x, y, s, t, o = {}) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#111216'; ctx.beginPath(); ctx.roundRect(-74, -58, 148, 58, 8); ctx.fill(); ctx.strokeStyle = LINEA; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#050608'; ctx.fillRect(-64, -50, 128, 42);
    relojDigital(ctx, o.hora || '3:17', 0, -29, 32); ctx.restore();
    return { tipo: 'punto', x, y: y - 30 * s, radio: 150 * s, color: '#ff2a2a', fuerza: 0.5 };
  },
  // Celular sobre la mesa: o.encendido (pantalla), o.vibra (tiembla a pulsos)
  celular(ctx, x, y, s, t, o = {}) {
    const pulso = o.vibra && (t % 1.3) < 0.55, dx = pulso ? Math.sin(t * 95) * 3 : 0, on = o.encendido || pulso;
    ctx.save(); ctx.translate(x + dx * s, y); ctx.scale(s, s); ctx.fillStyle = '#0c0d10'; ctx.beginPath(); ctx.roundRect(-38, -12, 76, 12, 4); ctx.fill();
    ctx.fillStyle = on ? '#a8d4ff' : '#1a1d24'; ctx.fillRect(-32, -11, 64, 4); ctx.restore();
    return on ? { tipo: 'punto', x, y: y - 14 * s, radio: 260 * s, color: '#8fc8ff', fuerza: 0.7 } : null;
  },
  laptop(ctx, x, y, s, t, o = {}) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#17191e'; ctx.beginPath(); ctx.moveTo(-90, 0); ctx.lineTo(90, 0); ctx.lineTo(80, -12); ctx.lineTo(-80, -12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#121418'; ctx.beginPath(); ctx.moveTo(-78, -12); ctx.lineTo(78, -12); ctx.lineTo(70, -122); ctx.lineTo(-70, -122); ctx.closePath(); ctx.fill();
    if (o.encendida) { const g = ctx.createLinearGradient(0, -118, 0, -16); g.addColorStop(0, '#2c4a73'); g.addColorStop(1, '#16263d'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-70, -16); ctx.lineTo(70, -16); ctx.lineTo(64, -116); ctx.lineTo(-64, -116); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    return o.encendida ? { tipo: 'punto', x, y: y - 70 * s, radio: 320 * s, color: '#8fb4ff', fuerza: 0.55 } : null;
  },
  camara_seguridad(ctx, x, y, s, t, o = {}) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#d9dade'; ctx.beginPath(); ctx.roundRect(-26, -40, 52, 40, 8); ctx.fill(); ctx.strokeStyle = LINEA; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(0, -22, 12, 0, PI2); ctx.fill(); ctx.fillStyle = '#2a3a55'; ctx.beginPath(); ctx.arc(0, -22, 6, 0, PI2); ctx.fill();
    const on = o.grabando !== false && Math.floor(t * 1.2) % 2 === 0; ctx.fillStyle = on ? '#ff2626' : '#4a1010'; ctx.beginPath(); ctx.arc(17, -33, 3.5, 0, PI2); ctx.fill(); ctx.restore();
    return on ? { tipo: 'punto', x: x + 17 * s, y: y - 33 * s, radio: 50 * s, color: '#ff2626', fuerza: 0.6 } : null;
  }
};
