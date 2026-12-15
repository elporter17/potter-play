// Utilidades del motor 2D (historias y series de suspenso): matemática, curvas, azar con semilla y colores.
export const W = 1080, H = 1920, FPS = 30, SR = 44100;
// Zona segura de textos: y 170–1430 (abajo lo tapa la interfaz de Facebook/TikTok) y x sin la columna de botones de la derecha
export const SEGURA = { x0: 70, x1: 930, y0: 170, y1: 1430 };
export const PI2 = Math.PI * 2;
export const RAD = Math.PI / 180;

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = (x) => 1 - (1 - clamp(x)) ** 3;
export const easeInOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; };
export const suave = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

// Azar determinista: el mismo guion da siempre el mismo video
export function azar(semilla = 1) {
  let a = (Math.abs(Math.floor(semilla)) || 1) >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
// Ruido suave 1D (para parpadeos de luz, temblores, viento)
export function ruido1(x, semilla = 0) {
  const r = (i) => { let h = Math.imul((i | 0) ^ (semilla * 374761393), 668265263); h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const i = Math.floor(x), f = x - i; return lerp(r(i), r(i + 1), suave(f));
}

/* ---------- color ---------- */
export function rgb(hex) {
  const h = String(hex).replace('#', ''); const n = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
}
export const hex = ([r, g, b]) => '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
// k > 0 aclara, k < 0 oscurece
export function tono(c, k) { const [r, g, b] = rgb(c); return k >= 0 ? hex([r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k]) : hex([r * (1 + k), g * (1 + k), b * (1 + k)]); }
export function mezcla(a, b, k) { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => lerp(v, B[i], k))); }
export const rgba = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
// Paleta fría de suspenso: todo color de ropa/piel pasa un poco hacia el azul noche
export const FRIO = '#1c2a44';
export const enfriar = (c, k = 0.18) => mezcla(c, FRIO, k);
