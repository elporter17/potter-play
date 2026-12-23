// Fondos de escena paramétricos (dibujados en código) para historias de suspenso: 12 lugares, cada uno con su luz
// por defecto, ventanas (por donde entran la lluvia y el relámpago) y puntos con nombre donde se paran los personajes.
// Mundo = el cuadro de 1080×1920 con la cámara en 1×. El piso va de y ≈ 1180 (fondo) a 1920; un personaje con z = 0
// pisa en y = 1700 y con z = 1 en y = 1330 (más chico).
import { W, H, PI2, azar, tono, rgba, lerp } from './util.mjs';

export const PISO = { y0: 1700, y1: 1330, s0: 1, s1: 0.62 };
export const pisoY = (z) => lerp(PISO.y0, PISO.y1, z);
export const escalaZ = (z) => lerp(PISO.s0, PISO.s1, z);
const LINEA = 'rgba(6,8,14,0.85)';

/* ---------- piezas comunes ---------- */
function cuarto(ctx, { pared = '#3f4a5c', piso = '#3a2f2a', techo = null, horizonte = 1180, tablas = true, zocalo = '#2a2f3a', papel = null, semilla = 1 }) {
  const g = ctx.createLinearGradient(0, 0, 0, horizonte); g.addColorStop(0, tono(pared, -0.35)); g.addColorStop(1, pared);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, horizonte);
  if (papel) { // papel tapiz de rayas tenues
    ctx.fillStyle = rgba(papel, 0.08); for (let x = 0; x < W; x += 54) ctx.fillRect(x, 0, 18, horizonte);
  }
  if (techo) { ctx.fillStyle = techo; ctx.fillRect(0, 0, W, 120); ctx.fillStyle = LINEA; ctx.fillRect(0, 118, W, 6); }
  const gp = ctx.createLinearGradient(0, horizonte, 0, H); gp.addColorStop(0, tono(piso, -0.3)); gp.addColorStop(1, piso);
  ctx.fillStyle = gp; ctx.fillRect(0, horizonte, W, H - horizonte);
  if (tablas) { // tablas en perspectiva hacia el punto de fuga
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 3; const fx = W / 2, fy = horizonte - 600;
    for (let i = -14; i <= 14; i++) { const xb = W / 2 + i * 150; const k = (horizonte - fy) / (H - fy); ctx.beginPath(); ctx.moveTo(fx + (xb - fx) * k, horizonte); ctx.lineTo(xb, H); ctx.stroke(); }
    const r = azar(semilla); ctx.strokeStyle = 'rgba(0,0,0,0.15)'; for (let i = 0; i < 18; i++) { const y = horizonte + (H - horizonte) * (r() ** 1.6); ctx.beginPath(); ctx.moveTo(r() * W, y); ctx.lineTo(r() * W, y); ctx.stroke(); }
  }
  ctx.fillStyle = zocalo; ctx.fillRect(0, horizonte - 34, W, 34); ctx.fillStyle = LINEA; ctx.fillRect(0, horizonte - 4, W, 6);
}
export function ventana(ctx, x, y, w, h, { marco = '#2a2622', cielo = ['#0d1526', '#1d2b45'], luna = true, cortinas = '#4a3d4f', estrellas = true, arboles = true } = {}) {
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, cielo[0]); g.addColorStop(1, cielo[1]); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  if (estrellas) { const r = azar(x + y); ctx.fillStyle = 'rgba(220,230,255,0.6)'; for (let i = 0; i < 25; i++) ctx.fillRect(x + r() * w, y + r() * h * 0.6, 2, 2); }
  if (luna) { ctx.fillStyle = 'rgba(210,222,240,0.9)'; ctx.beginPath(); ctx.arc(x + w * 0.7, y + h * 0.25, Math.min(w, h) * 0.1, 0, PI2); ctx.fill(); ctx.fillStyle = 'rgba(210,222,240,0.15)'; ctx.beginPath(); ctx.arc(x + w * 0.7, y + h * 0.25, Math.min(w, h) * 0.22, 0, PI2); ctx.fill(); }
  if (arboles) { ctx.fillStyle = '#070b14'; const r = azar(x * 3 + 7); for (let i = 0; i < 6; i++) { const tx = x + r() * w, th = h * (0.3 + r() * 0.35); ctx.beginPath(); ctx.moveTo(tx - 40, y + h); ctx.lineTo(tx, y + h - th); ctx.lineTo(tx + 40, y + h); ctx.fill(); } ctx.fillRect(x, y + h * 0.88, w, h * 0.12); }
  ctx.restore();
  ctx.strokeStyle = marco; ctx.lineWidth = 22; ctx.strokeRect(x, y, w, h); ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.moveTo(x, y + h * 0.45); ctx.lineTo(x + w, y + h * 0.45); ctx.stroke();
  ctx.fillStyle = tono(marco, 0.1); ctx.fillRect(x - 30, y + h + 6, w + 60, 22);
  if (cortinas) { ctx.fillStyle = cortinas; for (const s of [-1, 1]) { const cx = s < 0 ? x - 40 : x + w + 40; ctx.beginPath(); ctx.moveTo(cx - 60 * s * -1, y - 50); ctx.quadraticCurveTo(cx + 40 * s, y + h * 0.5, cx - 10 * s, y + h + 80); ctx.lineTo(cx + 70 * s, y + h + 80); ctx.lineTo(cx + 80 * s, y - 50); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 3; ctx.stroke(); } ctx.fillStyle = '#1b1712'; ctx.fillRect(x - 120, y - 62, w + 240, 14); }
  return { x, y, w, h };
}
export function puertaDibujo(ctx, x, piso, w, h, { color = '#4a3a2e', abierta = 0, interior = '#04060a', perilla = '#b9a46a' } = {}) {
  ctx.fillStyle = '#1c1612'; ctx.fillRect(x - 16, piso - h - 16, w + 32, h + 16); // marco
  ctx.fillStyle = interior; ctx.fillRect(x, piso - h, w, h);
  const ww = w * Math.cos(abierta * Math.PI * 0.45); // la hoja se cierra en perspectiva
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, piso - h); ctx.lineTo(x + ww, piso - h + abierta * 30); ctx.lineTo(x + ww, piso - abierta * 18); ctx.lineTo(x, piso); ctx.closePath(); ctx.fill(); ctx.strokeStyle = LINEA; ctx.lineWidth = 3; ctx.stroke();
  if (ww > w * 0.3) { ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 4; ctx.strokeRect(x + ww * 0.15, piso - h + 50, ww * 0.7, h * 0.33); ctx.strokeRect(x + ww * 0.15, piso - h * 0.52, ww * 0.7, h * 0.38); ctx.fillStyle = perilla; ctx.beginPath(); ctx.arc(x + ww * 0.85, piso - h * 0.48, 9, 0, PI2); ctx.fill(); }
}
function cuadroPared(ctx, x, y, w, h, c = '#2b3440') { ctx.fillStyle = '#1c1712'; ctx.fillRect(x - 10, y - 10, w + 20, h + 20); ctx.fillStyle = c; ctx.fillRect(x, y, w, h); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * 0.45, w * 0.18, h * 0.24, 0, 0, PI2); ctx.fill(); ctx.fillRect(x + w * 0.3, y + h * 0.65, w * 0.4, h * 0.35); }
function estante(ctx, x, y, w, h, semilla = 3) {
  ctx.fillStyle = '#2d241d'; ctx.fillRect(x, y, w, h); const r = azar(semilla), cols = ['#5b2f2f', '#2f4b5b', '#4b5b2f', '#5b4b2f', '#3d3d4d', '#6a5a48'];
  for (let f = 0; f < 4; f++) { const yy = y + 20 + f * (h - 30) / 4, hh = (h - 30) / 4 - 14; ctx.fillStyle = '#1a140f'; ctx.fillRect(x + 10, yy + hh, w - 20, 10); let xx = x + 16; while (xx < x + w - 30) { const bw = 14 + r() * 18, bh = hh * (0.7 + r() * 0.3); ctx.fillStyle = cols[Math.floor(r() * cols.length)]; ctx.fillRect(xx, yy + hh - bh, bw, bh); xx += bw + 2; if (r() < 0.12) xx += 30; } }
}
function cama(ctx, x, piso, w = 520) { ctx.fillStyle = '#2a1f19'; ctx.fillRect(x, piso - 330, 40, 330); ctx.fillStyle = '#c9ccd4'; ctx.fillRect(x + 30, piso - 180, w, 70); ctx.fillStyle = '#3a4866'; ctx.beginPath(); ctx.roundRect(x + 150, piso - 200, w - 110, 110, 20); ctx.fill(); ctx.fillStyle = '#e3e5ea'; ctx.beginPath(); ctx.roundRect(x + 50, piso - 215, 120, 60, 22); ctx.fill(); ctx.fillStyle = '#211812'; ctx.fillRect(x + 30, piso - 110, w, 30); ctx.fillRect(x + w + 10, piso - 220, 30, 220); ctx.fillRect(x + 40, piso - 80, 20, 80); ctx.fillRect(x + w - 10, piso - 80, 20, 80); }
function escritorio(ctx, x, piso, w = 460, { laptop = true, lampara = true } = {}) {
  ctx.fillStyle = '#3a2c22'; ctx.fillRect(x, piso - 300, w, 26); ctx.fillStyle = '#2a2019'; ctx.fillRect(x + 14, piso - 274, 24, 274); ctx.fillRect(x + w - 38, piso - 274, 24, 274); ctx.fillRect(x + w * 0.55, piso - 274, w * 0.45 - 14, 150);
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 3; ctx.strokeRect(x + w * 0.55, piso - 274, w * 0.45 - 14, 75);
  if (laptop) { ctx.fillStyle = '#16181d'; ctx.beginPath(); ctx.moveTo(x + w * 0.35, piso - 300); ctx.lineTo(x + w * 0.42, piso - 440); ctx.lineTo(x + w * 0.46, piso - 440); ctx.lineTo(x + w * 0.4, piso - 300); ctx.fill(); ctx.fillRect(x + w * 0.2, piso - 308, w * 0.22, 8); }
  if (lampara) { ctx.strokeStyle = '#1c1d22'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x + w * 0.85, piso - 300); ctx.lineTo(x + w * 0.8, piso - 420); ctx.lineTo(x + w * 0.68, piso - 470); ctx.stroke(); ctx.fillStyle = '#1c1d22'; ctx.beginPath(); ctx.moveTo(x + w * 0.62, piso - 500); ctx.lineTo(x + w * 0.74, piso - 470); ctx.lineTo(x + w * 0.62, piso - 420); ctx.closePath(); ctx.fill(); ctx.fillRect(x + w * 0.78, piso - 306, 60, 8); }
}
function arbolSilueta(ctx, x, base, h, color, r) {
  ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineWidth = h * 0.05; ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x + (r() - 0.5) * 20, base - h); ctx.stroke();
  const rama = (x0, y0, a, l, wdt, n) => { if (n <= 0 || l < 8) return; const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; ctx.lineWidth = wdt; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); rama(x1, y1, a - 0.3 - r() * 0.4, l * 0.7, wdt * 0.65, n - 1); rama(x1, y1, a + 0.3 + r() * 0.4, l * 0.7, wdt * 0.65, n - 1); };
  for (let i = 0; i < 5; i++) rama(x, base - h * (0.45 + i * 0.11), -Math.PI / 2 + (r() - 0.5) * 1.6, h * 0.22, h * 0.025, 4);
}
function cieloNoche(ctx, y1, { luna = [0.72, 0.16], nubes = true, semilla = 2 } = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, y1); g.addColorStop(0, '#05080f'); g.addColorStop(1, '#1a2740'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, y1);
  const r = azar(semilla); ctx.fillStyle = 'rgba(220,230,255,0.7)'; for (let i = 0; i < 80; i++) ctx.fillRect(r() * W, r() * y1 * 0.7, r() < 0.2 ? 3 : 2, 2);
  if (luna) { const [lx, ly] = luna, gr = ctx.createRadialGradient(lx * W, ly * H, 10, lx * W, ly * H, 260); gr.addColorStop(0, 'rgba(200,215,240,0.35)'); gr.addColorStop(1, 'rgba(200,215,240,0)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, y1); ctx.fillStyle = '#dfe6f2'; ctx.beginPath(); ctx.arc(lx * W, ly * H, 62, 0, PI2); ctx.fill(); ctx.fillStyle = 'rgba(150,160,180,0.35)'; ctx.beginPath(); ctx.arc(lx * W - 18, ly * H - 10, 14, 0, PI2); ctx.arc(lx * W + 20, ly * H + 16, 9, 0, PI2); ctx.fill(); }
  if (nubes) { ctx.fillStyle = 'rgba(30,40,60,0.75)'; for (let i = 0; i < 7; i++) { const cx = r() * W, cy = r() * y1 * 0.5, s = 80 + r() * 140; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse(cx + k * s * 0.4, cy + Math.sin(k) * 12, s * 0.5, s * 0.22, 0, 0, PI2); ctx.fill(); } } }
}

/* ---------- catálogo ---------- */
// pintar(ctx, o): parte fija (se guarda en caché) · ventanas: rectángulos con lluvia/relámpago · luces: luz por defecto
// puntos: { nombre: [x 0-1, z 0-1] } · exterior: lluvia en toda la pantalla · oscuridad: cuánta sombra hay por defecto
export const FONDOS = {
  dormitorio: {
    puntos: { cama: [0.3, 0.4], puerta: [0.86, 0.75], ventana: [0.5, 0.95], centro: [0.5, 0.3], esquina: [0.12, 0.9] },
    ventanas: [[380, 420, 320, 440]], oscuridad: 0.62,
    luces: () => [{ tipo: 'rect', x: 380, y: 420, w: 320, h: 440, color: '#9fb6e0', fuerza: 0.5, haz: 0.35 }, { tipo: 'punto', x: 140, y: 1030, radio: 300, color: '#ffc27a', fuerza: 0.55 }],
    pintar(ctx) { cuarto(ctx, { pared: '#3b4760', piso: '#3a2c25', papel: '#a8b8d8' }); ventana(ctx, 380, 420, 320, 440); puertaDibujo(ctx, 860, 1180, 190, 470); cuadroPared(ctx, 120, 560, 150, 190); cama(ctx, 40, 1400, 560);
      ctx.fillStyle = '#2b2119'; ctx.fillRect(70, 1050, 150, 130); ctx.fillStyle = '#c9b48a'; ctx.beginPath(); ctx.moveTo(105, 1050); ctx.lineTo(185, 1050); ctx.lineTo(165, 990); ctx.lineTo(125, 990); ctx.fill(); ctx.fillStyle = '#1c1612'; ctx.fillRect(140, 1010, 10, 40); }
  },
  estudio: {
    puntos: { escritorio: [0.38, 0.25], silla: [0.3, 0.25], ventana: [0.72, 0.95], puerta: [0.1, 0.8], centro: [0.5, 0.3] },
    ventanas: [[600, 380, 360, 480]], oscuridad: 0.66,
    luces: () => [{ tipo: 'punto', x: 520, y: 1150, radio: 420, color: '#ffcf8a', fuerza: 0.85 }, { tipo: 'rect', x: 600, y: 380, w: 360, h: 480, color: '#9fb6e0', fuerza: 0.4, haz: 0.3 }, { tipo: 'punto', x: 420, y: 1110, radio: 170, color: '#9fd0ff', fuerza: 0.35 }],
    pintar(ctx) { cuarto(ctx, { pared: '#36405a', piso: '#33281f' }); ventana(ctx, 600, 380, 360, 480, { cortinas: '#3c3443' }); estante(ctx, 40, 360, 300, 760, 5); puertaDibujo(ctx, -40, 1180, 150, 470); escritorio(ctx, 300, 1450, 520); cuadroPared(ctx, 880, 960, 110, 130, '#3a2f2f'); }
  },
  pasillo: {
    puntos: { fondo: [0.5, 1], centro: [0.5, 0.4], puerta_izq: [0.25, 0.7], puerta_der: [0.75, 0.7], frente: [0.5, 0] },
    ventanas: [[470, 760, 140, 220]], oscuridad: 0.72,
    luces: () => [{ tipo: 'rect', x: 470, y: 760, w: 140, h: 220, color: '#9fb6e0', fuerza: 0.6, haz: 0.5 }, { tipo: 'punto', x: 540, y: 260, radio: 380, color: '#ffd08a', fuerza: 0.45, parpadeo: 'falla' }],
    pintar(ctx) {
      const fx = 540, fy = 900, cx0 = 420, cx1 = 660, cy0 = 700, cy1 = 1140;
      ctx.fillStyle = '#2c3446'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#3a4459'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cx0, cy0); ctx.lineTo(cx0, cy1); ctx.lineTo(0, H); ctx.fill(); ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(cx1, cy0); ctx.lineTo(cx1, cy1); ctx.lineTo(W, H); ctx.fill();
      ctx.fillStyle = '#20252f'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(cx1, cy0); ctx.lineTo(cx0, cy0); ctx.fill();
      const gp = ctx.createLinearGradient(0, cy1, 0, H); gp.addColorStop(0, '#1e1712'); gp.addColorStop(1, '#3a2b20'); ctx.fillStyle = gp; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(cx0, cy1); ctx.lineTo(cx1, cy1); ctx.lineTo(W, H); ctx.fill();
      ctx.fillStyle = '#7b2f2f'; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.moveTo(300, H); ctx.lineTo(500, cy1); ctx.lineTo(580, cy1); ctx.lineTo(780, H); ctx.fill(); ctx.globalAlpha = 1; // alfombra
      ctx.fillStyle = '#323a4c'; ctx.fillRect(cx0, cy0, cx1 - cx0, cy1 - cy0); ventana(ctx, 470, 760, 140, 220, { cortinas: null, arboles: false });
      for (const [k, s] of [[0.25, -1], [0.55, -1], [0.25, 1], [0.55, 1]]) { // puertas laterales en perspectiva
        const xa = s < 0 ? lerp(0, cx0, k) : lerp(W, cx1, k), xb = s < 0 ? lerp(0, cx0, k + 0.18) : lerp(W, cx1, k + 0.18), ya0 = lerp(0, cy0, k) + lerp(H, cy1, k) * 0, yb = lerp(H, cy1, k), yb2 = lerp(H, cy1, k + 0.18);
        const ht = (yb - lerp(0, cy0, k)) * 0.62, ht2 = (yb2 - lerp(0, cy0, k + 0.18)) * 0.62; void ya0;
        ctx.fillStyle = '#3d2e24'; ctx.beginPath(); ctx.moveTo(xa, yb); ctx.lineTo(xa, yb - ht); ctx.lineTo(xb, yb2 - ht2); ctx.lineTo(xb, yb2); ctx.fill(); ctx.strokeStyle = LINEA; ctx.lineWidth = 5; ctx.stroke();
      }
      ctx.fillStyle = '#c9c2a8'; ctx.beginPath(); ctx.ellipse(540, 230, 60, 18, 0, 0, PI2); ctx.fill(); void fx; void fy;
    }
  },
  cocina: {
    puntos: { mesa: [0.55, 0.2], fregadero: [0.3, 0.9], refri: [0.85, 0.85], puerta: [0.08, 0.8], centro: [0.5, 0.35] },
    ventanas: [[230, 520, 280, 300]], oscuridad: 0.68,
    luces: () => [{ tipo: 'punto', x: 760, y: 500, radio: 420, color: '#cfe0ff', fuerza: 0.22 }, { tipo: 'rect', x: 230, y: 520, w: 280, h: 300, color: '#9fb6e0', fuerza: 0.45, haz: 0.3 }, { tipo: 'punto', x: 860, y: 1020, radio: 160, color: '#bfe8ff', fuerza: 0.4 }],
    pintar(ctx) { cuarto(ctx, { pared: '#3f4d55', piso: '#2e3236', tablas: false });
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 3; for (let y = 1180; y < H; y += 70) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); } for (let x = -400; x < W + 400; x += 140) { ctx.beginPath(); ctx.moveTo(540 + (x - 540) * 0.45, 1180); ctx.lineTo(x, H); ctx.stroke(); }
      ctx.fillStyle = '#5a6a72'; for (let x = 0; x < W; x += 60) for (let y = 860; y < 1040; y += 60) { ctx.fillStyle = (x / 60 + y / 60) % 2 ? '#56656d' : '#4f5d65'; ctx.fillRect(x, y, 58, 58); }
      ctx.fillStyle = '#2e2620'; ctx.fillRect(0, 380, 620, 120); ctx.fillRect(0, 1040, 680, 140); ctx.fillStyle = '#6f6a62'; ctx.fillRect(0, 1030, 690, 22);
      ventana(ctx, 230, 520, 280, 300, { cortinas: null }); ctx.fillStyle = '#9aa3a8'; ctx.fillRect(300, 1012, 140, 20);
      ctx.fillStyle = '#c4c8cc'; ctx.beginPath(); ctx.roundRect(780, 560, 230, 620, 16); ctx.fill(); ctx.strokeStyle = LINEA; ctx.lineWidth = 4; ctx.stroke(); ctx.beginPath(); ctx.moveTo(780, 790); ctx.lineTo(1010, 790); ctx.stroke(); ctx.fillStyle = '#888'; ctx.fillRect(800, 700, 10, 60); ctx.fillRect(800, 840, 10, 80);
      ctx.fillStyle = '#3a2c22'; ctx.fillRect(380, 1500, 460, 26); ctx.fillStyle = '#2a2019'; ctx.fillRect(400, 1526, 22, 230); ctx.fillRect(800, 1526, 22, 230);
      ctx.fillStyle = '#c4b9a4'; ctx.beginPath(); ctx.roundRect(520, 1462, 56, 40, 6); ctx.fill(); }
  },
  escalera: {
    puntos: { abajo: [0.2, 0.1], arriba: [0.78, 1], medio: [0.5, 0.55], frente: [0.6, 0] },
    ventanas: [[700, 260, 200, 300]], oscuridad: 0.74,
    luces: () => [{ tipo: 'rect', x: 700, y: 260, w: 200, h: 300, color: '#9fb6e0', fuerza: 0.55, haz: 0.45 }, { tipo: 'punto', x: 150, y: 1150, radio: 360, color: '#ffc27a', fuerza: 0.3 }],
    escalones: { x0: 180, y0: 1700, x1: 880, y1: 650, n: 14 },
    pintar(ctx) { cuarto(ctx, { pared: '#3a4256', piso: '#2e241e', horizonte: 1700 }); ventana(ctx, 700, 260, 200, 300, { cortinas: null }); cuadroPared(ctx, 140, 560, 130, 170);
      const E = this.escalones, n = E.n;
      for (let i = 0; i < n; i++) { const k = i / n, x = lerp(E.x0, E.x1, k), y = lerp(E.y0, E.y1, k), dx = (E.x1 - E.x0) / n, dy = (E.y1 - E.y0) / n;
        ctx.fillStyle = '#3d2e24'; ctx.fillRect(x - 60, y + dy, dx + 260, -dy); ctx.fillStyle = '#4e3b2d'; ctx.fillRect(x - 60, y + dy - 10, dx + 260, 14); ctx.fillStyle = LINEA; ctx.fillRect(x - 60, y + dy - 12, dx + 260, 3); }
      ctx.fillStyle = '#24190f'; ctx.beginPath(); ctx.moveTo(E.x0 - 60, E.y0); ctx.lineTo(E.x1 - 60, E.y1); ctx.lineTo(E.x1 + 300, E.y1); ctx.lineTo(W, E.y1); ctx.lineTo(W, E.y0); ctx.closePath(); ctx.globalAlpha = 0.0; ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = '#2a1d14'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(E.x0 - 40, E.y0 - 260); ctx.lineTo(E.x1 - 40, E.y1 - 260); ctx.stroke(); ctx.lineWidth = 7;
      for (let i = 0; i <= n; i++) { const k = i / n, x = lerp(E.x0, E.x1, k) - 30, y = lerp(E.y0, E.y1, k); ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x, y - 260); ctx.stroke(); }
      ctx.fillStyle = '#04060b'; ctx.fillRect(E.x1 + 20, E.y1 - 420, 200, 410); // arriba: una puerta abierta a lo oscuro
    }
  },
  ventana_lluvia: {
    puntos: { ventana: [0.5, 0.2], izq: [0.2, 0.1], der: [0.8, 0.1] },
    ventanas: [[150, 260, 780, 1100]], oscuridad: 0.66, lluviaVentana: true,
    luces: () => [{ tipo: 'rect', x: 150, y: 260, w: 780, h: 1100, color: '#9fb6e0', fuerza: 0.55, haz: 0.5 }],
    pintar(ctx) { cuarto(ctx, { pared: '#323b4f', piso: '#2b221c', horizonte: 1500 }); ventana(ctx, 150, 260, 780, 1100, { cortinas: '#3b3346' });
      ctx.fillStyle = '#4a5a40'; ctx.beginPath(); ctx.ellipse(800, 1350, 70, 26, 0, 0, PI2); ctx.fill(); ctx.fillStyle = '#5a3c2c'; ctx.fillRect(770, 1350, 60, 40); }
  },
  oficina: {
    puntos: { escritorio: [0.35, 0.2], ventana: [0.6, 0.95], centro: [0.5, 0.4], pasillo: [0.9, 0.7] },
    ventanas: [[80, 330, 920, 520]], oscuridad: 0.7,
    luces: () => [{ tipo: 'punto', x: 420, y: 1150, radio: 380, color: '#a8d4ff', fuerza: 0.6 }, { tipo: 'punto', x: 800, y: 180, radio: 300, color: '#dfe9ff', fuerza: 0.35, parpadeo: 'falla' }, { tipo: 'rect', x: 80, y: 330, w: 920, h: 520, color: '#8ea7d6', fuerza: 0.3, haz: 0.2 }],
    pintar(ctx) { cuarto(ctx, { pared: '#384354', piso: '#2a2e36', techo: '#232833', tablas: false });
      const g = ctx.createLinearGradient(0, 330, 0, 850); g.addColorStop(0, '#060a14'); g.addColorStop(1, '#16203a'); ctx.fillStyle = g; ctx.fillRect(80, 330, 920, 520);
      const r = azar(9); for (let i = 0; i < 14; i++) { const bx = 80 + i * 68 + r() * 20, bh = 120 + r() * 360; ctx.fillStyle = '#0b1120'; ctx.fillRect(bx, 850 - bh, 60, bh); for (let k = 0; k < 30; k++) if (r() < 0.35) { ctx.fillStyle = r() < 0.7 ? 'rgba(255,214,140,0.65)' : 'rgba(170,210,255,0.6)'; ctx.fillRect(bx + 6 + (k % 4) * 13, 850 - bh + 10 + Math.floor(k / 4) * 22, 7, 10); } }
      ctx.strokeStyle = '#1a1e26'; ctx.lineWidth = 14; ctx.strokeRect(80, 330, 920, 520); for (const x of [310, 540, 770]) { ctx.beginPath(); ctx.moveTo(x, 330); ctx.lineTo(x, 850); ctx.stroke(); }
      for (const x of [200, 540, 880]) { ctx.fillStyle = '#c9d4e0'; ctx.fillRect(x - 90, 40, 180, 14); }
      ctx.fillStyle = '#4a5160'; ctx.fillRect(0, 1060, 1080, 120); ctx.fillStyle = '#3b414e'; for (const x of [0, 360, 720]) ctx.fillRect(x + 4, 980, 352, 84);
      escritorio(ctx, 150, 1460, 560, { lampara: false }); ctx.fillStyle = '#111318'; ctx.fillRect(330, 1010, 190, 130); ctx.fillStyle = '#7fb6ff'; ctx.fillRect(342, 1020, 166, 108); ctx.fillStyle = '#111318'; ctx.fillRect(410, 1140, 30, 30); }
  },
  hospital: {
    puntos: { cama: [0.42, 0.45], puerta: [0.88, 0.8], centro: [0.5, 0.25], ventana: [0.2, 0.95] },
    ventanas: [[70, 380, 260, 380]], oscuridad: 0.58,
    luces: () => [{ tipo: 'punto', x: 540, y: 160, radio: 520, color: '#d8ffe8', fuerza: 0.5, parpadeo: 'falla' }, { tipo: 'punto', x: 760, y: 1000, radio: 140, color: '#7dffb0', fuerza: 0.45 }, { tipo: 'rect', x: 70, y: 380, w: 260, h: 380, color: '#9fb6e0', fuerza: 0.35, haz: 0.25 }],
    pintar(ctx) { cuarto(ctx, { pared: '#4f6660', piso: '#3c4846', techo: '#2c3836', tablas: false, zocalo: '#2f3c3a' });
      ctx.fillStyle = '#d8e0dc'; ctx.fillRect(420, 70, 200, 16); ventana(ctx, 70, 380, 260, 380, { cortinas: null });
      ctx.fillStyle = '#6d8a7e'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(620 + i * 40, 300); ctx.quadraticCurveTo(640 + i * 40, 800, 610 + i * 40, 1180); ctx.lineTo(650 + i * 40, 1180); ctx.quadraticCurveTo(680 + i * 40, 800, 660 + i * 40, 300); ctx.fill(); }
      ctx.fillStyle = '#8a959a'; ctx.fillRect(600, 290, 300, 10);
      ctx.fillStyle = '#9aa6aa'; ctx.fillRect(220, 1330, 600, 24); ctx.fillStyle = '#e4e9ea'; ctx.beginPath(); ctx.roundRect(230, 1270, 580, 70, 18); ctx.fill(); ctx.fillStyle = '#9ab3c4'; ctx.fillRect(400, 1262, 400, 80);
      ctx.strokeStyle = '#8a959a'; ctx.lineWidth = 8; ctx.strokeRect(230, 1200, 580, 70); for (const x of [250, 790]) { ctx.beginPath(); ctx.moveTo(x, 1354); ctx.lineTo(x, 1480); ctx.stroke(); }
      ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(900, 1500); ctx.lineTo(900, 760); ctx.lineTo(960, 760); ctx.stroke(); ctx.fillStyle = 'rgba(200,230,240,0.7)'; ctx.beginPath(); ctx.roundRect(935, 770, 50, 80, 10); ctx.fill();
      ctx.fillStyle = '#121a18'; ctx.fillRect(700, 920, 140, 110); ctx.strokeStyle = '#7dffb0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(710, 980); for (let x = 0; x < 120; x += 10) ctx.lineTo(712 + x, x % 40 === 20 ? 940 : 980); ctx.stroke(); }
  },
  atico: {
    puntos: { cajas: [0.25, 0.5], ventana: [0.5, 1], centro: [0.5, 0.3], trampilla: [0.8, 0.2] },
    ventanas: [[440, 520, 200, 200]], oscuridad: 0.74,
    luces: () => [{ tipo: 'punto', x: 540, y: 620, radio: 420, color: '#a9bde0', fuerza: 0.6 }, { tipo: 'rect', x: 470, y: 560, w: 140, h: 120, color: '#a9bde0', fuerza: 0.3, haz: 0.5 }],
    pintar(ctx) { ctx.fillStyle = '#2d2722'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#3a3029'; ctx.beginPath(); ctx.moveTo(0, 1250); ctx.lineTo(540, 300); ctx.lineTo(W, 1250); ctx.fill();
      ctx.strokeStyle = '#1c1611'; for (let i = 0; i < 8; i++) { ctx.lineWidth = 26; const k = i / 7; ctx.beginPath(); ctx.moveTo(lerp(-200, 540, k * 0.2), lerp(1500, 300, 0.05)); ctx.moveTo(540, 300); ctx.lineTo(lerp(-500, 1580, k), 1250 + Math.abs(k - 0.5) * 900); ctx.stroke(); }
      ctx.fillStyle = '#2c231c'; ctx.fillRect(0, 1250, W, H - 1250); ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3; for (let x = -600; x < W + 600; x += 120) { ctx.beginPath(); ctx.moveTo(540 + (x - 540) * 0.4, 1250); ctx.lineTo(x, H); ctx.stroke(); }
      ctx.fillStyle = '#0c1220'; ctx.beginPath(); ctx.arc(540, 620, 100, 0, PI2); ctx.fill(); ctx.strokeStyle = '#1c1611'; ctx.lineWidth = 18; ctx.stroke(); ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(440, 620); ctx.lineTo(640, 620); ctx.moveTo(540, 520); ctx.lineTo(540, 720); ctx.stroke();
      const caja = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y - h, w, h); ctx.fillStyle = tono(c, -0.2); ctx.fillRect(x, y - h, w, 16); ctx.strokeStyle = LINEA; ctx.lineWidth = 3; ctx.strokeRect(x, y - h, w, h); ctx.fillStyle = 'rgba(220,210,180,0.5)'; ctx.fillRect(x + w * 0.4, y - h, w * 0.2, h); };
      caja(40, 1500, 240, 170, '#6a5238'); caja(80, 1330, 180, 140, '#5c4630'); caja(260, 1480, 160, 120, '#725a3e');
      ctx.fillStyle = '#b8b4aa'; ctx.beginPath(); ctx.moveTo(720, 1480); ctx.quadraticCurveTo(700, 1180, 820, 1130); ctx.quadraticCurveTo(940, 1150, 960, 1480); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 4; ctx.stroke(); // mueble tapado con sábana
      ctx.strokeStyle = '#1a1410'; ctx.lineWidth = 6; ctx.strokeRect(780, 1600, 220, 160); }
  },
  casa_noche: {
    exterior: true, puntos: { puerta: [0.47, 0.75], jardin: [0.3, 0.1], cerca: [0.8, 0.05], camino: [0.5, 0.2] },
    ventanas: [], oscuridad: 0.55,
    luces: () => [{ tipo: 'punto', x: 760, y: 820, radio: 260, color: '#ffc27a', fuerza: 0.7 }, { tipo: 'punto', x: 760, y: 280, radio: 600, color: '#b8c8ea', fuerza: 0.3 }],
    pintar(ctx) { cieloNoche(ctx, 1300, { luna: [0.72, 0.13] });
      const r = azar(4); ctx.fillStyle = '#0a0f18'; for (let i = 0; i < 9; i++) arbolSilueta(ctx, r() * W, 1250, 400 + r() * 300, '#0a0f18', r);
      ctx.fillStyle = '#232a36'; ctx.fillRect(180, 640, 720, 620); ctx.fillStyle = '#161b24'; ctx.beginPath(); ctx.moveTo(130, 660); ctx.lineTo(540, 330); ctx.lineTo(950, 660); ctx.fill(); ctx.fillRect(700, 380, 70, 180);
      ctx.fillStyle = '#ffcf7a'; ctx.fillRect(680, 760, 150, 170); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(752, 760, 6, 170); ctx.fillRect(680, 840, 150, 6);
      ctx.fillStyle = '#0b0f16'; ctx.fillRect(260, 760, 150, 170); ctx.fillRect(420, 440, 120, 130);
      ctx.fillStyle = '#2c2119'; ctx.fillRect(470, 960, 140, 300); ctx.fillStyle = '#b9a46a'; ctx.beginPath(); ctx.arc(590, 1110, 7, 0, PI2); ctx.fill();
      const gp = ctx.createLinearGradient(0, 1250, 0, H); gp.addColorStop(0, '#0e1610'); gp.addColorStop(1, '#1d2a1e'); ctx.fillStyle = gp; ctx.fillRect(0, 1250, W, H - 1250);
      ctx.fillStyle = '#2d2b2a'; ctx.beginPath(); ctx.moveTo(480, 1260); ctx.lineTo(600, 1260); ctx.lineTo(800, H); ctx.lineTo(280, H); ctx.fill();
      ctx.strokeStyle = '#1b1a19'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(0, 1500); ctx.lineTo(W, 1500); ctx.moveTo(0, 1440); ctx.lineTo(W, 1440); ctx.stroke(); for (let x = 20; x < W; x += 70) if (x < 260 || x > 820) { ctx.beginPath(); ctx.moveTo(x, 1540); ctx.lineTo(x, 1400); ctx.stroke(); }
      arbolSilueta(ctx, 90, 1600, 1100, '#05080d', azar(11)); }
  },
  bosque: {
    exterior: true, puntos: { sendero: [0.5, 0.3], claro: [0.5, 0.8], arbol: [0.2, 0.2], lejos: [0.6, 1] },
    ventanas: [], oscuridad: 0.72,
    luces: () => [{ tipo: 'punto', x: 700, y: 260, radio: 700, color: '#a9bde0', fuerza: 0.3 }],
    pintar(ctx) { cieloNoche(ctx, 1300, { luna: [0.65, 0.12], nubes: true, semilla: 7 });
      const r = azar(3);
      for (const [n, col, y, hmin] of [[14, '#121a26', 1180, 500], [10, '#0c121b', 1260, 800], [6, '#070b11', 1400, 1200]]) for (let i = 0; i < n; i++) { const x = r() * W; ctx.fillStyle = col; ctx.fillRect(x - 12 - hmin * 0.02, y - hmin - r() * 300, 24 + hmin * 0.04, hmin + 400); arbolSilueta(ctx, x, y, hmin + r() * 300, col, r); }
      const gp = ctx.createLinearGradient(0, 1250, 0, H); gp.addColorStop(0, '#0c130e'); gp.addColorStop(1, '#18221a'); ctx.fillStyle = gp; ctx.fillRect(0, 1250, W, H - 1250);
      ctx.fillStyle = '#2a2620'; ctx.beginPath(); ctx.moveTo(500, 1250); ctx.quadraticCurveTo(420, 1500, 250, H); ctx.lineTo(820, H); ctx.quadraticCurveTo(620, 1500, 580, 1250); ctx.fill();
      ctx.fillStyle = '#0b120c'; for (let i = 0; i < 40; i++) { const x = r() * W, y = 1300 + r() * 600; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 8, y - 30 - r() * 30); ctx.lineTo(x + 16, y); ctx.fill(); } }
  },
  carretera: {
    exterior: true, puntos: { orilla: [0.15, 0.2], centro: [0.5, 0.3], lejos: [0.5, 1], farola: [0.82, 0.4] },
    ventanas: [], oscuridad: 0.66,
    luces: () => [{ tipo: 'cono', x: 905, y: 690, angulo: Math.PI / 2 + 0.05, apertura: 0.55, alcance: 1100, color: '#ffc985', fuerza: 0.75, parpadeo: 'falla' }],
    pintar(ctx) { cieloNoche(ctx, 1150, { luna: [0.25, 0.14], semilla: 5 });
      const r = azar(8); for (let i = 0; i < 12; i++) arbolSilueta(ctx, r() * W, 1150, 300 + r() * 250, '#070b12', r);
      ctx.fillStyle = '#0d140f'; ctx.fillRect(0, 1150, W, H - 1150);
      ctx.fillStyle = '#25272c'; ctx.beginPath(); ctx.moveTo(520, 1150); ctx.lineTo(560, 1150); ctx.lineTo(1000, H); ctx.lineTo(80, H); ctx.fill();
      ctx.fillStyle = '#c9b96a'; for (let k = 0; k < 9; k++) { const a = (k / 9) ** 2, b = ((k + 0.5) / 9) ** 2, ya = lerp(1150, H, a), yb = lerp(1150, H, b), wa = lerp(2, 18, a), wb = lerp(2, 18, b); ctx.beginPath(); ctx.moveTo(540 - wa / 2, ya); ctx.lineTo(540 + wa / 2, ya); ctx.lineTo(540 + wb / 2, yb); ctx.lineTo(540 - wb / 2, yb); ctx.fill(); }
      ctx.strokeStyle = '#8a8c90'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(500, 1140); ctx.lineTo(40, H - 120); ctx.stroke();
      ctx.strokeStyle = '#15171b'; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(930, 1500); ctx.lineTo(930, 660); ctx.quadraticCurveTo(930, 640, 900, 650); ctx.stroke(); ctx.fillStyle = '#20232a'; ctx.beginPath(); ctx.ellipse(905, 670, 40, 16, 0, 0, PI2); ctx.fill(); ctx.fillStyle = '#ffdca0'; ctx.fillRect(880, 678, 50, 8); }
  },
  sotano: {
    puntos: { escalera: [0.8, 0.6], centro: [0.45, 0.3], rincon: [0.12, 0.9], caldera: [0.3, 0.8] },
    ventanas: [[120, 240, 220, 110]], oscuridad: 0.84,
    luces: () => [{ tipo: 'punto', x: 520, y: 260, radio: 420, color: '#ffd08a', fuerza: 0.55, parpadeo: 'vaiven' }, { tipo: 'rect', x: 120, y: 240, w: 220, h: 110, color: '#9fb6e0', fuerza: 0.4, haz: 0.4 }],
    pintar(ctx) { cuarto(ctx, { pared: '#3a3936', piso: '#2a2826', tablas: false, zocalo: '#262420' });
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 3; for (let y = 60; y < 1180; y += 60) for (let x = (y / 60) % 2 ? 0 : 60; x < W; x += 120) ctx.strokeRect(x, y, 120, 60);
      ventana(ctx, 120, 240, 220, 110, { cortinas: null, luna: false, arboles: false }); ctx.strokeStyle = '#1a1814'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(520, 0); ctx.lineTo(520, 230); ctx.stroke(); ctx.fillStyle = '#e8d8a8'; ctx.beginPath(); ctx.arc(520, 250, 22, 0, PI2); ctx.fill();
      ctx.fillStyle = '#4a4440'; ctx.beginPath(); ctx.roundRect(160, 800, 300, 380, 20); ctx.fill(); ctx.fillStyle = '#2a2622'; ctx.fillRect(210, 1000, 200, 80); ctx.strokeStyle = '#3a3430'; ctx.lineWidth = 30; ctx.beginPath(); ctx.moveTo(300, 800); ctx.lineTo(300, 0); ctx.stroke();
      ctx.fillStyle = '#3b2c22'; for (let i = 0; i < 9; i++) ctx.fillRect(760 + i * 34, 1180 - i * 120, 160, 20); }
  }
};
export const NOMBRES_FONDOS = Object.keys(FONDOS);

// Muebles y objetos sueltos que el guion pone en una escena (x 0-1, z 0-1, escala opcional)
export const OBJETOS = {
  silla(ctx, x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#2d2219'; ctx.fillRect(-150, -300, 300, 24); ctx.fillRect(-140, -276, 20, 276); ctx.fillRect(120, -276, 20, 276); ctx.fillRect(-150, -620, 24, 340); ctx.fillRect(-150, -620, 60, 24); ctx.restore(); },
  mesa(ctx, x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#3a2c22'; ctx.fillRect(-260, -500, 520, 30); ctx.fillStyle = '#2a2019'; ctx.fillRect(-240, -470, 26, 470); ctx.fillRect(214, -470, 26, 470); ctx.restore(); },
  caja(ctx, x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#6a5238'; ctx.fillRect(-110, -170, 220, 170); ctx.strokeStyle = LINEA; ctx.lineWidth = 4; ctx.strokeRect(-110, -170, 220, 170); ctx.fillStyle = 'rgba(220,210,180,0.5)'; ctx.fillRect(-20, -170, 40, 170); ctx.restore(); },
  carta(ctx, x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-0.2); ctx.fillStyle = '#e2dccb'; ctx.fillRect(-60, -12, 120, 80); ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(-60, -12, 120, 80); ctx.beginPath(); ctx.moveTo(-60, -12); ctx.lineTo(0, 30); ctx.lineTo(60, -12); ctx.stroke(); ctx.fillStyle = '#7a1f1f'; ctx.beginPath(); ctx.arc(0, 30, 9, 0, PI2); ctx.fill(); ctx.restore(); },
  vela(ctx, x, y, s, t = 0) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#e9e2cf'; ctx.fillRect(-14, -90, 28, 90); const f = 1 + 0.15 * Math.sin(t * 23) + 0.1 * Math.sin(t * 37); ctx.fillStyle = '#ffcf6b'; ctx.beginPath(); ctx.ellipse(0, -108, 9, 18 * f, 0, 0, PI2); ctx.fill(); ctx.restore(); return { tipo: 'punto', x, y: y - 108 * s, radio: 360 * s, color: '#ffb35c', fuerza: 0.85, parpadeo: 'vela' }; },
  reloj(ctx, x, y, s, t = 0) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#d9d2bf'; ctx.beginPath(); ctx.arc(0, 0, 70, 0, PI2); ctx.fill(); ctx.strokeStyle = '#1b140e'; ctx.lineWidth = 10; ctx.stroke(); ctx.lineWidth = 6; const sg = Math.floor(t) * PI2 / 60; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(2.9) * 40, -Math.cos(2.9) * 40); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(sg) * 58, -Math.cos(sg) * 58); ctx.stroke(); ctx.restore(); },
  telefono_mesa(ctx, x, y, s, t = 0, o = {}) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#111317'; ctx.fillRect(-30, -8, 60, 8); const on = o.encendido; ctx.fillStyle = on ? '#9fd3ff' : '#1a1d24'; ctx.fillRect(-26, -7, 52, 5); ctx.restore(); return on ? { tipo: 'punto', x, y: y - 10 * s, radio: 220 * s, color: '#8fc8ff', fuerza: 0.6 } : null; },
  coche(ctx, x, y, s, t = 0, o = {}) { ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.flip ? -1 : 1), s); ctx.fillStyle = '#1b1f27'; ctx.beginPath(); ctx.moveTo(-320, -60); ctx.lineTo(-300, -170); ctx.lineTo(-150, -180); ctx.lineTo(-90, -290); ctx.lineTo(160, -290); ctx.lineTo(250, -180); ctx.lineTo(330, -160); ctx.lineTo(330, -60); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#0b0e14'; ctx.fillRect(-70, -270, 210, 85); ctx.fillStyle = '#0a0a0a'; ctx.beginPath(); ctx.arc(-200, -50, 58, 0, PI2); ctx.arc(210, -50, 58, 0, PI2); ctx.fill(); ctx.fillStyle = '#fff2c8'; ctx.fillRect(310, -150, 22, 30); ctx.fillStyle = '#9b1a1a'; ctx.fillRect(-326, -150, 14, 30); ctx.restore();
    return o.luces === false ? null : { tipo: 'cono', x: x + 330 * s * (o.flip ? -1 : 1), y: y - 135 * s, angulo: o.flip ? Math.PI - 0.08 : 0.08, apertura: 0.32, alcance: 1300 * s, color: '#fff0c0', fuerza: 0.85 }; },
  farola(ctx, x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#15171b'; ctx.fillRect(-8, -900, 16, 900); ctx.fillRect(-60, -900, 70, 16); ctx.fillStyle = '#ffdca0'; ctx.fillRect(-70, -884, 40, 10); ctx.restore(); return { tipo: 'cono', x: x - 50 * s, y: y - 874 * s, angulo: Math.PI / 2, apertura: 0.5, alcance: 950 * s, color: '#ffc985', fuerza: 0.7 }; },
  espejo(ctx, x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#1c1712'; ctx.beginPath(); ctx.ellipse(0, -500, 130, 190, 0, 0, PI2); ctx.fill(); const g = ctx.createLinearGradient(-100, -680, 100, -320); g.addColorStop(0, '#5e7088'); g.addColorStop(1, '#1d2533'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -500, 112, 172, 0, 0, PI2); ctx.fill(); ctx.restore(); }
};
export const NOMBRES_OBJETOS = Object.keys(OBJETOS);
// Puerta suelta que se puede abrir con la acción { "efecto": "puerta", "abrir": 1 } (o.abierta 0–1)
OBJETOS.puerta = (ctx, x, y, s, t, o = {}) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); puertaDibujo(ctx, -95, 0, 190, 470, { abierta: o.abierta || 0, interior: o.luz ? '#c9a870' : '#04060a' }); ctx.restore(); return o.luz && o.abierta > 0.05 ? { tipo: 'rect', x: x - 95 * s, y: y - 470 * s, w: 190 * s, h: 470 * s, color: '#ffcf8a', fuerza: 0.8 * o.abierta, haz: 0.5 * o.abierta, inclina: 0.25 } : null; };
NOMBRES_OBJETOS.push('puerta');
// Fondos y objetos del departamento (fondos-depto.mjs). «pasillo» del departamento reemplaza al genérico.
import { FONDOS_DEPTO, OBJETOS_DEPTO } from './fondos-depto.mjs';
import { FONDOS_BARRIO, OBJETOS_BARRIO } from './fondos-barrio.mjs';
import { FONDOS_DIA, OBJETOS_DIA } from './fondos-dia.mjs';
import { FONDOS_OFICIO, OBJETOS_OFICIO } from './fondos-oficio.mjs';
Object.assign(FONDOS, FONDOS_DEPTO, FONDOS_BARRIO, FONDOS_DIA, FONDOS_OFICIO);
Object.assign(OBJETOS, OBJETOS_DEPTO, OBJETOS_BARRIO, OBJETOS_DIA, OBJETOS_OFICIO);
// Objetos de hospital y recepción (objetos-hospital.mjs)
import { OBJETOS_HOSPITAL } from './objetos-hospital.mjs';
Object.assign(OBJETOS, OBJETOS_HOSPITAL);
NOMBRES_FONDOS.splice(0, NOMBRES_FONDOS.length, ...Object.keys(FONDOS));
NOMBRES_OBJETOS.splice(0, NOMBRES_OBJETOS.length, ...Object.keys(OBJETOS));
// Objetos para enredos (objetos-enredo.mjs): ataúd abierto, televisor, zapatos y sobre
import { OBJETOS_ENREDO } from './objetos-enredo.mjs';
Object.assign(OBJETOS, OBJETOS_ENREDO);
NOMBRES_OBJETOS.push(...Object.keys(OBJETOS_ENREDO));
