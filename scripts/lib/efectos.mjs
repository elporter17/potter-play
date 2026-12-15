// Efectos para los retos en video (2026-12-14): curvas de suavizado, trayectorias, partículas (confeti y chispas),
// temblor de cámara, foco, destellos y revelaciones. Todo es determinista: cada cuadro depende solo del tiempo y de una
// semilla, así la vista previa (--still) y el video dan lo mismo. Los usa scripts/lib/quiz-video.mjs, que los pasa a
// los retos (scripts/lib/retos/*.mjs) dentro de A (A.confeti, A.temblor, A.suave…). Respetan el globalAlpha que ya
// tenga el contexto (el fundido de salida de la escena).
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, u) => a + (b - a) * u;
// Suavizados: smoothstep, smootherstep, elástico (rebota al llegar) y una campana (sube y baja: 0 → 1 → 0)
export const suave = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const suave5 = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
export const elastico = (x) => { x = clamp(x); return x === 0 || x === 1 ? x : 2 ** (-10 * x) * Math.sin((x * 10 - 0.75) * (2 * Math.PI / 3)) + 1; };
export const campana = (x) => { x = clamp(x); return Math.sin(Math.PI * x); };
// Tramo: 0 antes de a, 1 después de b, suave en medio
export const tramo = (t, a, b) => suave((t - a) / Math.max(1e-6, b - a));

// Números al azar con semilla (mulberry32): azarDe(7)() da siempre la misma serie
export function azarDe(semilla = 1) {
  let s = (Math.floor(semilla * 9973) ^ 0x9e3779b9) >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// Ruido suave de −1 a 1 (suma de senos con fases de la semilla): para temblores y bamboleos
export function ruido(t, semilla = 0) {
  const a = semilla * 1.618;
  return (Math.sin(t * 1.0 + a) * 0.5 + Math.sin(t * 2.37 + a * 2.1) * 0.3 + Math.sin(t * 5.13 + a * 3.7) * 0.2);
}

// ---------- curvas y trayectorias ----------
export function bezier(p0, p1, p2, p3, u) {
  const v = 1 - u;
  return [v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0], v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1]];
}
// Arco de a hasta b que sube «alto» píxeles en el medio (lanzar algo de un lado a otro)
export const arco = (a, b, alto, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - alto * campana(u)];
// Curva suave que pasa por todos los puntos (Catmull-Rom) → polilínea densa [[x, y], …]
export function curva(puntos, porTramo = 16) {
  if (puntos.length < 3) return puntos.map((p) => [...p]);
  const out = [], P = (i) => puntos[Math.max(0, Math.min(puntos.length - 1, i))];
  for (let i = 0; i < puntos.length - 1; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    for (let k = 0; k < porTramo; k++) {
      const u = k / porTramo, u2 = u * u, u3 = u2 * u;
      out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * u3)));
    }
  }
  out.push([...puntos.at(-1)]);
  return out;
}
// Largos acumulados de una polilínea (se guarda en la misma lista, para no recalcular en cada cuadro)
function acumulado(poly) {
  if (poly._acum) return poly._acum;
  const acc = [0];
  for (let i = 1; i < poly.length; i++) acc.push(acc[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]));
  Object.defineProperty(poly, '_acum', { value: acc, enumerable: false });
  return acc;
}
export const largo = (poly) => acumulado(poly).at(-1);
// Punto a la fracción u (0 a 1) del largo de la polilínea, con el ángulo de la dirección
export function puntoEn(poly, u) {
  const acc = acumulado(poly), L = acc.at(-1) * clamp(u);
  let i = 1; while (i < acc.length - 1 && acc[i] < L) i++;
  const a = poly[i - 1], b = poly[i], k = (L - acc[i - 1]) / Math.max(1e-6, acc[i] - acc[i - 1]);
  return { x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), ang: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}
// Traza (sin pintar) el pedazo de la polilínea entre u0 y u1: después se hace ctx.stroke() con el estilo que se quiera
export function trazo(ctx, poly, u0 = 0, u1 = 1) {
  const acc = acumulado(poly), L = acc.at(-1), a = L * clamp(u0), b = L * clamp(u1);
  ctx.beginPath(); if (b <= a) return;
  const p0 = puntoEn(poly, u0); ctx.moveTo(p0.x, p0.y);
  for (let i = 1; i < poly.length; i++) if (acc[i] > a && acc[i] < b) ctx.lineTo(poly[i][0], poly[i][1]);
  const p1 = puntoEn(poly, u1); ctx.lineTo(p1.x, p1.y);
}

// ---------- partículas ----------
const COLORES_CONFETI = ['#ff4d6d', '#ffd60a', '#2fbf71', '#3d8bff', '#b06bff', '#ff9500', '#ffffff'];
// Confeti que sale de (x, y) y cae: rt = segundos desde el estallido. dir y abanico en radianes (por defecto hacia
// arriba y en todas direcciones); fuerza escala la velocidad
export function confeti(ctx, x, y, rt, { n = 70, semilla = 1, colores = COLORES_CONFETI, fuerza = 1, dur = 2.4, dir = -Math.PI / 2, abanico = Math.PI * 2, g = 1500, tam = 18 } = {}) {
  if (rt < 0 || rt > dur) return;
  const r = azarDe(semilla), base = ctx.globalAlpha, k = 2.2; // k: resistencia del aire
  ctx.save();
  for (let i = 0; i < n; i++) {
    const ang = dir + (r() - 0.5) * abanico, v = (500 + 900 * r()) * fuerza, w = (r() - 0.5) * 18, giro = r() * 6, c = colores[Math.floor(r() * colores.length)];
    const s = tam * (0.6 + 0.8 * r()), retraso = r() * 0.08, t = rt - retraso; if (t <= 0) continue;
    const d = (1 - Math.exp(-k * t)) / k;
    const px = x + Math.cos(ang) * v * d + Math.sin(t * 3 + i) * 12, py = y + Math.sin(ang) * v * d + 0.5 * g * t * t * 0.45;
    ctx.globalAlpha = base * clamp((dur - rt) / (dur * 0.35));
    ctx.translate(px, py); ctx.rotate(giro + w * t); ctx.scale(1, Math.cos(t * (6 + i % 5)));
    ctx.fillStyle = c; if (i % 3 === 0) { ctx.beginPath(); ctx.arc(0, 0, s * 0.4, 0, Math.PI * 2); ctx.fill(); } else ctx.fillRect(-s / 2, -s * 0.3, s, s * 0.6);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  ctx.restore();
}
// Chispas: rayitas que salen en estrella y se apagan rápido (para un acierto o una revelación)
export function chispas(ctx, x, y, rt, { n = 18, semilla = 3, color = '#fff6c2', r0 = 30, r1 = 260, dur = 0.7, ancho = 6 } = {}) {
  if (rt < 0 || rt > dur) return;
  const r = azarDe(semilla), u = rt / dur, base = ctx.globalAlpha;
  ctx.save(); ctx.strokeStyle = color; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r() * 0.3, largoR = r1 * (0.6 + 0.4 * r()), d0 = r0 + largoR * suave(u) * 0.75, d1 = r0 + largoR * suave(Math.min(1, u * 1.4));
    ctx.globalAlpha = base * (1 - u); ctx.lineWidth = ancho * (1 - u * 0.7);
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * d0, y + Math.sin(a) * d0); ctx.lineTo(x + Math.cos(a) * d1, y + Math.sin(a) * d1); ctx.stroke();
  }
  ctx.restore();
}
// Onda: un anillo que crece y se desvanece
export function onda(ctx, x, y, rt, { color = '#fff', r0 = 40, r1 = 320, dur = 0.6, ancho = 10 } = {}) {
  if (rt < 0 || rt > dur) return;
  const u = suave(rt / dur), base = ctx.globalAlpha;
  ctx.save(); ctx.globalAlpha = base * (1 - rt / dur); ctx.strokeStyle = color; ctx.lineWidth = ancho * (1 - u * 0.6);
  ctx.beginPath(); ctx.arc(x, y, lerp(r0, r1, u), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
}
// Destello de pantalla completa (blanco por defecto) que dura dur segundos
export function destello(ctx, rt, { dur = 0.35, color = '#fff', max = 0.7, W = 1080, H = 1920 } = {}) {
  if (rt < 0 || rt > dur) return;
  ctx.save(); ctx.globalAlpha *= max * (1 - rt / dur); ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); ctx.restore();
}
// Halo de luz que late (detrás de algo importante)
export function brillo(ctx, x, y, r, t, { color = '255,230,120', fuerza = 0.55 } = {}) {
  const k = 1 + 0.08 * Math.sin(t * 5), g = ctx.createRadialGradient(x, y, 0, x, y, r * k);
  g.addColorStop(0, `rgba(${color},${fuerza})`); g.addColorStop(1, `rgba(${color},0)`);
  ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * k, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
// Revelación completa: onda + chispas + confeti, todo desde (x, y). rt = segundos desde que se revela
export function revelar(ctx, rt, x, y, { color = '#2fbf71', semilla = 1, confetiN = 60, fuerza = 1 } = {}) {
  onda(ctx, x, y, rt, { color, r1: 300 * fuerza, ancho: 12 });
  onda(ctx, x, y, rt - 0.12, { color: '#fff', r1: 220 * fuerza, ancho: 6 });
  chispas(ctx, x, y, rt, { semilla, r1: 240 * fuerza });
  if (confetiN) confeti(ctx, x, y, rt, { n: confetiN, semilla: semilla + 11, fuerza: 0.8 * fuerza });
}

// ---------- cámara ----------
// Temblor: dibuja fn() movido unos píxeles (amp) con un ruido rápido; amp 0 = quieto
export function temblor(ctx, amp, t, fn, { freq = 26, semilla = 5, giro = 0.004 } = {}) {
  if (amp <= 0.01) return fn();
  ctx.save();
  ctx.translate(540, 960); ctx.rotate(ruido(t * freq, semilla + 2) * giro * amp / 10); ctx.translate(-540, -960);
  ctx.translate(ruido(t * freq, semilla) * amp, ruido(t * freq, semilla + 7) * amp);
  fn(); ctx.restore();
}
// Envolvente de una sacudida: 1 al golpe (t0) y baja a 0 en dur segundos
export const sacudida = (t, t0, dur = 0.4) => (t < t0 || t > t0 + dur ? 0 : (1 - (t - t0) / dur) ** 2);
// Foco: oscurece todo menos un círculo (x, y, r); con suavidad en el borde
export function foco(ctx, x, y, r, { oscuro = 0.78, W = 1080, H = 1920, borde = 40 } = {}) {
  ctx.save();
  const g = ctx.createRadialGradient(x, y, Math.max(1, r - borde), x, y, r + borde);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${oscuro})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}
// Acercamiento: dibuja fn() con zoom z alrededor de (x, y), llevando ese punto hacia (hx, hy)
export function zoom(ctx, z, x, y, fn, hx = x, hy = y) {
  ctx.save(); ctx.translate(hx, hy); ctx.scale(z, z); ctx.translate(-x, -y); fn(); ctx.restore();
}
// Entrada genérica: desliza desde un lado (o desde abajo) con fundido; fn() dibuja en su lugar final
export function entrar(ctx, u, fn, { dx = 0, dy = 80, escala: s0 = 1 } = {}) {
  if (u <= 0.001) return;
  const e = 1 - (1 - clamp(u)) ** 3, base = ctx.globalAlpha;
  ctx.save(); ctx.globalAlpha = base * clamp(u * 1.6);
  ctx.translate((1 - e) * dx, (1 - e) * dy);
  if (s0 !== 1) { const s = lerp(s0, 1, e); ctx.translate(540, 960); ctx.scale(s, s); ctx.translate(-540, -960); }
  fn(); ctx.restore();
}
// Máquina de escribir: el pedazo del texto que ya se ve (cps = letras por segundo)
export const escribir = (texto, t, cps = 28) => String(texto).slice(0, Math.max(0, Math.floor(t * cps)));
