// Iluminación y atmósfera: capa de oscuridad con luces que la «recortan» (lámpara, ventana con haz de luna, linterna,
// faros, vela, pantalla), relámpago, lluvia (afuera o detrás del vidrio), niebla, polvo, viñeta, grano y tono frío.
import { createCanvas } from '@napi-rs/canvas';
import { W, H, PI2, azar, clamp, ruido1, rgba } from './util.mjs';

let L = null, Lc = null;
function capa() { if (!L) { L = createCanvas(W, H); Lc = L.getContext('2d'); } return Lc; }

// Intensidad de una luz que parpadea
export function parpadeo(modo, t, semilla = 1) {
  if (!modo) return 1;
  if (modo === 'vela') return 0.82 + 0.18 * ruido1(t * 9, semilla);
  if (modo === 'falla') { const n = ruido1(t * 2.3, semilla); return n > 0.8 ? (Math.floor(t * 24) % 2 ? 0.15 : 0.9) : n > 0.74 ? 0.35 : 1; }
  if (modo === 'vaiven') return 0.8 + 0.2 * Math.sin(t * 2.1);
  if (modo === 'tv') return 0.55 + 0.45 * ruido1(t * 6, semilla);
  if (modo === 'apagada') return 0;
  return 1;
}

// Relámpago: dos destellos y una cola. Devuelve 0–1
export function relampago(lista, t) {
  let I = 0;
  for (const t0 of lista || []) { const a = t - t0; if (a < 0 || a > 1.2) continue; I = Math.max(I, a < 0.07 ? 1 : a < 0.12 ? 0.25 : a < 0.2 ? 0.75 : 0.75 * Math.exp(-(a - 0.2) * 5)); }
  return I;
}

function forma(c, l, k, recorte) {
  const f = clamp(l.fuerza ?? 0.7) * k;
  if (f <= 0.01) return;
  if (l.tipo === 'punto') {
    const g = c.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.radio); g.addColorStop(0, recorte ? `rgba(0,0,0,${f})` : rgba(l.color, 0.22 * f)); g.addColorStop(0.45, recorte ? `rgba(0,0,0,${f * 0.55})` : rgba(l.color, 0.08 * f)); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(l.x - l.radio, l.y - l.radio, l.radio * 2, l.radio * 2);
  } else if (l.tipo === 'cono') {
    const a = l.angulo, ap = l.apertura || 0.35, R = l.alcance || 800;
    const g = c.createRadialGradient(l.x, l.y, 0, l.x, l.y, R); g.addColorStop(0, recorte ? `rgba(0,0,0,${f})` : rgba(l.color, 0.32 * f)); g.addColorStop(0.6, recorte ? `rgba(0,0,0,${f * 0.6})` : rgba(l.color, 0.12 * f)); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(l.x, l.y); c.arc(l.x, l.y, R, a - ap, a + ap); c.closePath(); c.fill();
    if (!recorte) { const g2 = c.createRadialGradient(l.x, l.y, 0, l.x, l.y, 70); g2.addColorStop(0, rgba(l.color, 0.6 * f)); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(l.x - 70, l.y - 70, 140, 140); }
  } else if (l.tipo === 'rect') { // ventana: su vidrio y un haz que cae hacia el piso
    c.fillStyle = recorte ? `rgba(0,0,0,${f})` : rgba(l.color, 0.12 * f); c.fillRect(l.x, l.y, l.w, l.h);
    if (l.haz) {
      const hz = l.haz * f, dx = l.inclina ?? -0.35, y1 = Math.min(H, l.y + l.h + 900);
      const g = c.createLinearGradient(0, l.y, 0, y1); g.addColorStop(0, recorte ? `rgba(0,0,0,${hz})` : rgba(l.color, 0.1 * hz)); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(l.x, l.y + l.h * 0.2); c.lineTo(l.x + l.w, l.y + l.h * 0.2); c.lineTo(l.x + l.w + (y1 - l.y) * dx + 200, y1); c.lineTo(l.x + (y1 - l.y) * dx - 100, y1); c.closePath(); c.fill();
    }
  }
}

// Oscurece el cuadro y recorta las luces. cam = (ctx) => aplica la transformación de cámara (mundo → pantalla)
export function iluminar(ctx, { cam, luces, oscuridad = 0.6, t = 0, flash = 0, tinte = '#040713' }) {
  const c = capa(), osc = clamp(oscuridad * (1 - flash * 0.85));
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
  c.fillStyle = rgba(tinte, osc); c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'destination-out'; cam(c);
  luces.forEach((l, i) => forma(c, l, parpadeo(l.parpadeo, t, i + 1), true));
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over';
  ctx.drawImage(L, 0, 0);
  // Brillo de color (suma)
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; cam(ctx); luces.forEach((l, i) => forma(ctx, l, parpadeo(l.parpadeo, t, i + 1), false)); ctx.restore();
  if (flash > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(150,175,230,${0.35 * flash})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
}

/* ---------- lluvia ---------- */
const GOTAS = (() => { const r = azar(17); return Array.from({ length: 260 }, () => ({ x: r(), y: r(), l: 40 + r() * 60, v: 1900 + r() * 900, a: 0.12 + r() * 0.22, z: r() })); })();
export function lluviaAfuera(ctx, t, fuerza = 1, viento = 0.18) {
  ctx.save(); ctx.lineCap = 'round';
  const n = Math.floor(GOTAS.length * clamp(fuerza, 0, 1));
  for (let i = 0; i < n; i++) { const g = GOTAS[i], y = ((g.y * (H + 200) + t * g.v) % (H + 200)) - 100, x = ((g.x * (W + 300) + y * viento) % (W + 300)) - 150;
    ctx.strokeStyle = `rgba(190,205,235,${g.a})`; ctx.lineWidth = 1.5 + g.z * 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + g.l * viento, y + g.l); ctx.stroke(); }
  // salpicaduras en el piso
  const r = azar(Math.floor(t * 12)); ctx.strokeStyle = 'rgba(190,205,235,0.25)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26 * fuerza; i++) { const x = r() * W, y = 1300 + r() * 600; ctx.beginPath(); ctx.ellipse(x, y, 8 + r() * 6, 2.5, 0, 0, PI2); ctx.stroke(); }
  ctx.restore();
}
// Detrás del vidrio (en coordenadas del mundo): rayas y gotas que resbalan
export function lluviaVentana(ctx, rects, t, fuerza = 1) {
  for (const [x, y, w, h] of rects) {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.lineCap = 'round';
    for (let i = 0; i < GOTAS.length * fuerza * 0.6; i++) { const g = GOTAS[i], yy = y + ((g.y * (h + 100) + t * g.v * 0.7) % (h + 100)) - 50, xx = x + g.x * w + (yy - y) * 0.12;
      ctx.strokeStyle = `rgba(170,190,225,${g.a * 0.9})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + 6, yy + g.l * 0.6); ctx.stroke(); }
    const r = azar(x + 3); ctx.fillStyle = 'rgba(200,215,240,0.35)';
    for (let i = 0; i < 40; i++) { const gx = x + r() * w, v = 20 + r() * 90, gy = y + ((r() * h + t * v * (r() < 0.3 ? 1 : 0.05)) % h); ctx.beginPath(); ctx.ellipse(gx, gy, 3 + r() * 4, 4 + r() * 6, 0, 0, PI2); ctx.fill(); }
    ctx.restore();
  }
}

/* ---------- niebla y polvo ---------- */
let NIEBLA = null;
function texturaNiebla() {
  if (NIEBLA) return NIEBLA;
  NIEBLA = createCanvas(W * 2, 700); const c = NIEBLA.getContext('2d'), r = azar(23);
  for (let i = 0; i < 70; i++) { const x = r() * W * 2, y = 200 + r() * 400, rr = 120 + r() * 260, g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, 'rgba(170,185,210,0.16)'); g.addColorStop(1, 'rgba(170,185,210,0)'); c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  return NIEBLA;
}
export function niebla(ctx, t, { fuerza = 1, y = 1250, velocidad = 30 } = {}) {
  const tx = texturaNiebla(), off = (t * velocidad) % W;
  ctx.save(); ctx.globalAlpha = clamp(fuerza); ctx.drawImage(tx, -off, y - 400); ctx.drawImage(tx, -off + W * 2, y - 400); ctx.globalAlpha = clamp(fuerza * 0.6); ctx.drawImage(tx, -((off * 1.7) % W) - 300, y - 150); ctx.restore();
}
export function polvo(ctx, t, rect) {
  const r = azar(31), [x, y, w, h] = rect; ctx.save(); ctx.fillStyle = 'rgba(230,225,210,0.5)';
  for (let i = 0; i < 60; i++) { const px = x + ((r() * w + Math.sin(t * 0.3 + i) * 40) % w), py = y + ((r() * h + t * (6 + r() * 10)) % h); ctx.globalAlpha = 0.3 + 0.4 * Math.sin(t + i); ctx.beginPath(); ctx.arc(px, py, 1.5 + r() * 2, 0, PI2); ctx.fill(); }
  ctx.restore();
}

/* ---------- acabado: viñeta, grano, tono ---------- */
let VIN = null; const GRANOS = [];
export function acabado(ctx, { vineta = 0.6, grano = 0.07, frame = 0, tonoFrio = 0.22 } = {}) {
  if (tonoFrio > 0) { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(40,70,140,${tonoFrio})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (!VIN) { VIN = createCanvas(W, H); const c = VIN.getContext('2d'), g = c.createRadialGradient(W / 2, H * 0.45, H * 0.22, W / 2, H * 0.5, H * 0.72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  if (vineta > 0) { ctx.save(); ctx.globalAlpha = clamp(vineta); ctx.drawImage(VIN, 0, 0); ctx.restore(); }
  if (grano > 0) {
    if (!GRANOS.length) for (let k = 0; k < 4; k++) { const g = createCanvas(W / 3, H / 3), c = g.getContext('2d'), img = c.createImageData(g.width, g.height), r = azar(100 + k); for (let i = 0; i < img.data.length; i += 4) { const v = r() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; } c.putImageData(img, 0, 0); GRANOS.push(g); }
    ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = grano; ctx.drawImage(GRANOS[frame % 4], 0, 0, W, H); ctx.restore();
  }
}

// Humo que sube desde abajo (incendios, cenizas): bocanadas grises que crecen y se desvanecen. fuerza 0–1 (o true)
// o { fuerza, x, y, ancho, color }: sale de un punto (una ventana, una chimenea) en vez de toda la base del cuadro
export function humo(ctx, t, op = 1) {
  const o = typeof op === 'object' ? op : { fuerza: op === true ? 1 : op }, f = clamp(o.fuerza ?? 1), r = azar(57);
  const x0 = o.x != null ? o.x * W : W / 2, y0 = o.y != null ? o.y * H : H + 100, ancho = o.ancho ?? (o.x != null ? 160 : W * 1.1), col = o.color || '#5a5856';
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const vel = 0.06 + r() * 0.05, fase = (r() + t * vel) % 1, dx = (r() - 0.5) * ancho, deriva = Math.sin(t * 0.4 + i) * 40 + fase * 160;
    const px = x0 + dx + deriva, py = y0 - fase * (o.y != null ? 900 : 1700), rad = 80 + fase * (o.x != null ? 260 : 420);
    const g = ctx.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, rgba(col, 0.42 * f * Math.sin(fase * Math.PI))); g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g; ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
  }
  ctx.restore();
}
