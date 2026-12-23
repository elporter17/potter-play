// Sonido de los sketches, todo sintetizado aquí: efectos de comedia (redoble con platillo, trombón triste, disco que se
// raya, resorte, pito de carro…), ambientes de día (banco, bus, pulpería) y una pista cómica de pizzicato que se calla
// del todo en las pausas. Determinista: el mismo guion suena siempre igual.
import { SR, azar, clamp } from './util.mjs';

const blanco = (r) => r() * 2 - 1, hz = (m) => 440 * 2 ** ((m - 69) / 12), TAU = Math.PI * 2;
// Suma en buf la función f(x segundos) durante d segundos desde t
function suma(buf, t, d, f) { const s = Math.floor(t * SR), n = Math.floor(d * SR); for (let i = Math.max(0, -s); i < n && s + i < buf.length; i++) buf[s + i] += f(i / SR); }
const pasaAltos = (c = 0.9) => { let a = 0, p = 0; return (v) => { a = c * (a + v - p); p = v; return a; }; };
const pasaBajos = (c) => { let a = 0; return (v) => (a += c * (v - a)); };
function tambor(buf, t, f0, v) { let fase = 0; suma(buf, t, 0.3, (x) => { fase += TAU * (f0 + f0 * 0.9 * Math.exp(-x / 0.03)) / SR; return v * 0.7 * Math.sin(fase) * Math.exp(-x / 0.09); }); }
function pizz(buf, t, m, v = 1, cae = 0.16) { const f = hz(m); suma(buf, t, 0.5, (x) => v * 0.3 * Math.min(1, x / 0.002) * Math.exp(-x / cae) * (Math.sin(TAU * f * x) + 0.45 * Math.sin(TAU * 2 * f * x) * Math.exp(-x / 0.06) + 0.22 * Math.sin(TAU * 3 * f * x) * Math.exp(-x / 0.03))); }
function madera(buf, t, f, v) { suma(buf, t, 0.08, (x) => v * 0.3 * Math.sin(TAU * f * x) * Math.exp(-x / 0.014)); }

export const SONIDOS_COMICOS = {
  // «Ba-dum-tss»: dos tambores y platillo
  redoble(buf, t, v = 1, r = azar(201)) { tambor(buf, t, 150, v); tambor(buf, t + 0.15, 105, v); const hp = pasaAltos(0.6); suma(buf, t + 0.34, 1.1, (x) => v * 0.34 * hp(blanco(r)) * Math.exp(-x / 0.32)); tambor(buf, t + 0.34, 62, v * 0.9); },
  // Trombón triste: tres notas que bajan y una larga que tiembla
  trombon(buf, t, v = 1) { const N = [[0, 58, 0.26], [0.28, 57, 0.26], [0.56, 56, 0.26], [0.84, 55, 0.95]]; for (const [d, m, l] of N) { let fase = 0; const lp = pasaBajos(0.12); suma(buf, t + d, l, (x) => { const vib = l > 0.5 ? 0.35 * Math.sin(TAU * 5.5 * x) * Math.min(1, x / 0.2) - x * 0.8 : 0; fase = (fase + hz(m + vib) / SR) % 1; const wah = 0.35 + 0.65 * Math.min(1, x / 0.09); return v * 0.42 * lp(fase * 2 - 1) * wah * Math.min(1, x / 0.02) * Math.min(1, (l - x) / 0.06); }); } },
  // Disco que se raya: todo se detiene
  rayon(buf, t, v = 1, r = azar(203)) { let fase = 0; const hp = pasaAltos(0.75); suma(buf, t, 0.42, (x) => { const k = x / 0.42, f = 500 + 1900 * Math.abs(Math.sin(k * Math.PI * 1.5)); fase += TAU * f / SR; return v * (0.2 * hp(blanco(r)) + 0.16 * Math.sin(fase + 2 * blanco(r))) * Math.min(1, x / 0.01) * (1 - k) ** 0.6; }); },
  // Resorte
  resorte(buf, t, v = 1) { let fase = 0; suma(buf, t, 0.6, (x) => { fase += TAU * (170 + 330 * x + 90 * Math.sin(TAU * 13 * x)) / SR; return v * 0.3 * (Math.sin(fase) + 0.3 * Math.sin(2 * fase)) * Math.min(1, x / 0.005) * Math.exp(-x / 0.24); }); },
  // Burbuja que sale (aparece algo)
  plop(buf, t, v = 1) { let fase = 0; suma(buf, t, 0.13, (x) => { fase += TAU * (320 + 5200 * x) / SR; return v * 0.42 * Math.sin(fase) * Math.exp(-x / 0.04) * Math.min(1, x / 0.003); }); },
  // Barrido de aire (cambio brusco de cámara)
  zas(buf, t, v = 1, r = azar(207)) { let a = 0, b = 0; suma(buf, t - 0.12, 0.34, (x) => { const k = x / 0.34, c = 0.05 + 0.4 * Math.sin(Math.PI * k); a += c * (blanco(r) - a); b += c * 0.5 * (a - b); return v * 0.7 * (a - b) * Math.sin(Math.PI * k) ** 2; }); },
  // Golpe seco del zoom: bombo + madera
  impacto(buf, t, v = 1) { tambor(buf, t, 70, v * 1.3); madera(buf, t, 620, v * 0.8); },
  // Tres golpes de orquesta barata: «tan, tan, TAN»
  tantan(buf, t, v = 1) { [[0, 0.8, 0.2], [0.24, 0.9, 0.2], [0.48, 1.1, 0.9]].forEach(([d, k, l], i) => { for (const m of i === 2 ? [38, 50, 53, 56] : [38, 50, 53, 57]) { let fase = 0; const lp = pasaBajos(0.2); suma(buf, t + d, l, (x) => { fase = (fase + hz(m) / SR) % 1; return v * k * 0.12 * lp(fase * 2 - 1) * Math.min(1, x / 0.006) * Math.exp(-x / (l * 0.5)); }); } tambor(buf, t + d, 60, v * 0.6 * k); }); },
  // Caja registradora
  caja(buf, t, v = 1, r = azar(211)) { const hp = pasaAltos(0.7); suma(buf, t, 0.09, (x) => v * 0.35 * hp(blanco(r)) * Math.exp(-x / 0.02)); for (const f of [2093, 2637, 4186]) suma(buf, t + 0.09, 0.9, (x) => v * 0.09 * Math.sin(TAU * f * x) * Math.exp(-x / 0.28)); },
  // Campanita (turno del banco, idea)
  campanita(buf, t, v = 1) { [[0, 880], [0.2, 660]].forEach(([d, f]) => suma(buf, t + d, 0.8, (x) => v * 0.2 * (Math.sin(TAU * f * x) + 0.3 * Math.sin(TAU * 3 * f * x) * Math.exp(-x / 0.08)) * Math.min(1, x / 0.004) * Math.exp(-x / 0.25))); },
  // Pito de bus (dos pitazos)
  pito(buf, t, v = 1) { for (const [d, l] of [[0, 0.16], [0.24, 0.42]]) { let a = 0, b = 0; const lp = pasaBajos(0.25); suma(buf, t + d, l, (x) => { a = (a + 349 / SR) % 1; b = (b + 440 / SR) % 1; return v * 0.2 * lp((a > 0.5 ? 1 : -1) + (b > 0.5 ? 1 : -1)) * Math.min(1, x / 0.01) * Math.min(1, (l - x) / 0.02); }); } },
  // Grillos en el silencio incómodo (o.dur)
  grillitos(buf, t, v = 1, r, o = {}) { const dur = o?.dur ?? 1.2; for (let c = 0.05; c < dur - 0.2; c += 0.55) for (let k = 0; k < 3; k++) suma(buf, t + c + k * 0.075, 0.05, (x) => v * 0.13 * Math.sin(TAU * 4300 * x) * Math.sin(Math.PI * x / 0.05)); },
  // Campanitas que suben (la mentira perfecta, el milagro)
  brillo(buf, t, v = 1) { [72, 76, 79, 84, 88, 91].forEach((m, i) => suma(buf, t + i * 0.055, 0.7, (x) => v * 0.1 * Math.sin(TAU * hz(m) * x) * Math.exp(-x / 0.22))); },
  // Cachetada / palmada
  palmada(buf, t, v = 1, r = azar(217)) { const hp = pasaAltos(0.5); suma(buf, t, 0.14, (x) => v * 0.8 * hp(blanco(r)) * Math.exp(-x / 0.022)); },
  // Frenazo del bus: chillido de llantas
  frenazo(buf, t, v = 1, r = azar(219)) { let fase = 0; suma(buf, t, 0.8, (x) => { fase += TAU * (1150 - 350 * x + 60 * blanco(r)) / SR; return v * 0.13 * Math.sin(fase) * Math.min(1, x / 0.03) * Math.min(1, (0.8 - x) / 0.2); }); },
  // El sistema que se cae: tonos digitales que bajan
  sistema(buf, t, v = 1) { [784, 587, 392, 196].forEach((f, i) => suma(buf, t + i * 0.12, 0.13, (x) => v * 0.12 * Math.sign(Math.sin(TAU * f * x)) * Math.min(1, (0.13 - x) / 0.02))); },
  // Perro que ladra: dos ladridos (o.veces)
  ladrido(buf, t, v = 1, r = azar(227), o = {}) { for (let k = 0; k < (o?.veces ?? 2); k++) { let fase = 0; const lp = pasaBajos(0.22), l = 0.2; suma(buf, t + k * 0.36, l, (x) => { const q = x / l; fase = (fase + (300 + 380 * Math.sin(Math.PI * Math.min(1, q * 1.5)) - 120 * q) / SR) % 1; return v * 0.75 * lp((fase * 2 - 1) * 0.8 + 0.7 * blanco(r)) * Math.min(1, x / 0.012) * (1 - q) ** 0.8; }); } }
};

export const AMBIENTES_COMICOS = {
  // Murmullo de gente (banco)
  murmullo(buf, a, b, v = 1, r = azar(221)) { const l1 = pasaBajos(0.06), l2 = pasaBajos(0.02); let s1 = 0; suma(buf, a, b - a, (x) => { const w = blanco(r), y = l1(w); s1 = y - l2(w); return v * 0.2 * s1 * (0.55 + 0.45 * Math.sin(x * 9.1 + 2 * Math.sin(x * 2.3))); }); },
  // Motor de bus viejo por dentro
  bus(buf, a, b, v = 1, r = azar(223)) { const lp = pasaBajos(0.015); let f = 0; suma(buf, a, b - a, (x) => { f += TAU * (41 + 3 * Math.sin(x * 0.9)) / SR; return v * (0.07 * Math.sin(f) + 0.04 * Math.sin(f * 2.02) + 0.25 * lp(blanco(r)) * (0.8 + 0.2 * Math.sin(x * 27))); }); }
};

// Pista cómica: bajo de pizzicato que camina, acordes cortos a contratiempo, madera y un motivo travieso que se repite.
// intensidad(t) < 0 = silencio total (pausa cómica); la pista se retoma en el tiempo donde va
export function pistaComica(buf, dur, { semilla = 7, SR: sr = SR, volumen = 1, intensidad = () => 0.4 } = {}) {
  const r = azar(semilla), bpm = 112 + Math.floor(r() * 10), c = 60 / bpm / 2, raiz = 43 + Math.floor(r() * 5), tmp = new Float32Array(buf.length);
  const prog = [[0, [0, 4, 7]], [0, [0, 4, 7]], [5, [0, 4, 7]], [7, [0, 4, 10]]], motivos = [[0, null, 4, 5, 7, null, 4, null], [9, 7, null, 4, null, 2, 0, null], [0, 0, null, 3, 4, null, 7, null], [12, null, 11, null, 9, 7, null, null]];
  const orden = [0, 1, 2, 3].sort(() => r() - 0.5);
  for (let k = 0, t = 0; t < dur; k++, t = k * c) {
    const comp = Math.floor(k / 8), p = k % 8, [g, ac] = prog[comp % 4], v = volumen * (0.7 + 0.5 * Math.max(0, intensidad(t)));
    if (p % 4 === 0) pizz(tmp, t, raiz + g + (p === 4 ? -5 : 0), v * 1.25, 0.24);
    if (p % 4 === 2) for (const n of ac) pizz(tmp, t, raiz + 24 + g + n, v * 0.36, 0.09);
    if (p === 6 && comp % 2) madera(tmp, t, 900, v * 0.8); if (p === 7 && comp % 2) madera(tmp, t, 1200, v * 0.8);
    const m = motivos[orden[Math.floor(comp / 2) % 4]][p]; if (m != null && comp % 4 !== 3) pizz(tmp, t, raiz + 24 + m, v * 0.62, 0.13);
  }
  let g = 1; for (let i = 0; i < buf.length; i++) { const obj = i % 64 ? null : (intensidad(i / sr) < 0 ? 0 : 1); if (obj != null) buf._g = obj; g += (clamp(buf._g) - g) * 0.0012; buf[i] += tmp[i] * g; }
  delete buf._g;
}
