// Sonido del motor 2D, todo sintetizado aquí (sin bancos de sonido de terceros): ambientes (lluvia, viento, cuarto,
// hospital, oficina), efectos (trueno, golpe de tensión, puerta que cruje, toques, pasos, teléfono, reloj, latido,
// susurro, subida) y la mezcla final con la voz (la música y el ambiente bajan cuando alguien habla).
import { SR, azar, clamp } from './util.mjs';
import { pistaSuspenso } from '../musica.mjs';

const ruidoBlanco = (r) => r() * 2 - 1;
function env(x, a, d) { return Math.min(1, x / Math.max(1e-4, a)) * Math.exp(-x / d); }

export const SONIDOS = {
  // Trueno: chasquido + retumbo grave largo
  trueno(buf, t, v = 1, r = azar(3)) {
    const s = Math.floor(t * SR), n = Math.floor(4.5 * SR); let lp = 0, lp2 = 0;
    for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR, w = ruidoBlanco(r); lp += 0.02 * (w - lp); lp2 += 0.004 * (lp - lp2);
      const crack = x < 0.25 ? w * Math.exp(-x / 0.05) * 0.5 : 0, ret = lp2 * 14 * (0.6 + 0.4 * Math.sin(x * 7 + Math.sin(x * 3))) * Math.exp(-x / 1.6) * Math.min(1, x / 0.15);
      buf[s + i] += v * (crack * 0.6 + ret); }
  },
  // Golpe de tensión: sub que cae + ruido metálico
  golpe(buf, t, v = 1, r = azar(5)) {
    const s = Math.floor(t * SR), n = Math.floor(2.4 * SR); let fase = 0, hp = 0, prev = 0;
    for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR, f = 38 + 80 * Math.exp(-x / 0.12); fase += 2 * Math.PI * f / SR; const w = ruidoBlanco(r); hp = 0.9 * (hp + w - prev); prev = w;
      buf[s + i] += v * (0.9 * Math.sin(fase) * Math.exp(-x / 0.9) + 0.18 * hp * Math.exp(-x / 0.35) + 0.12 * Math.sin(2 * Math.PI * 1661 * x) * Math.exp(-x / 0.6) * Math.sin(2 * Math.PI * 7 * x)); }
  },
  // Subida (riser) de 2 s que termina justo en t
  subida(buf, t, v = 1, r = azar(9)) {
    const d = 2, s = Math.floor((t - d) * SR), n = Math.floor(d * SR); let bp = 0, fase = 0;
    for (let i = 0; i < n; i++) { if (s + i < 0 || s + i >= buf.length) continue; const x = i / n, w = ruidoBlanco(r); bp += (0.02 + 0.3 * x) * (w - bp); fase += 2 * Math.PI * (200 + 900 * x * x) / SR;
      buf[s + i] += v * x * x * (0.25 * bp + 0.08 * Math.sin(fase)); }
  },
  // Puerta que cruje: fricción con tono que sube y baja
  puerta(buf, t, v = 1, r = azar(11)) {
    const s = Math.floor(t * SR), n = Math.floor(1.6 * SR); let fase = 0;
    for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR, f = 280 + 140 * Math.sin(x * 4.2) + 40 * Math.sin(x * 31); fase += 2 * Math.PI * f / SR;
      const pulso = 0.5 + 0.5 * Math.sign(Math.sin(fase * 0.5)); buf[s + i] += v * 0.16 * (Math.sin(fase) * pulso + 0.3 * ruidoBlanco(r)) * Math.min(1, x / 0.1) * Math.min(1, (1.6 - x) / 0.3); }
  },
  // Tres toques en una puerta
  toques(buf, t, v = 1, r = azar(13)) { for (const d of [0, 0.32, 0.64]) SONIDOS.toc(buf, t + d, v, r); },
  toc(buf, t, v = 1, r = azar(13)) {
    const s = Math.floor(t * SR), n = Math.floor(0.25 * SR); let lp = 0;
    for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR, w = ruidoBlanco(r); lp += 0.15 * (w - lp); buf[s + i] += v * (0.8 * Math.sin(2 * Math.PI * 110 * x) * Math.exp(-x / 0.03) + 0.6 * lp * Math.exp(-x / 0.02)); }
  },
  // Un paso (madera)
  paso(buf, t, v = 0.5, r = azar(17)) {
    const s = Math.floor(t * SR), n = Math.floor(0.18 * SR); let lp = 0;
    for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR, w = ruidoBlanco(r); lp += 0.08 * (w - lp); buf[s + i] += v * (0.5 * Math.sin(2 * Math.PI * 75 * x) * Math.exp(-x / 0.025) + 1.2 * lp * Math.exp(-x / 0.035)); }
  },
  // Teléfono que vibra (dos zumbidos)
  telefono(buf, t, v = 1) {
    for (const d of [0, 0.75]) { const s = Math.floor((t + d) * SR), n = Math.floor(0.45 * SR);
      for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR; buf[s + i] += v * 0.22 * Math.sign(Math.sin(2 * Math.PI * 160 * x)) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 23 * x)) * Math.min(1, x / 0.02) * Math.min(1, (0.45 - x) / 0.02); } }
  },
  // Tic-tac de reloj durante «dur» segundos
  reloj(buf, t, v = 0.4, r = azar(19), dur = 4) { for (let k = 0; k < dur; k++) { const s = Math.floor((t + k) * SR), n = Math.floor(0.03 * SR); for (let i = 0; i < n && s + i < buf.length; i++) buf[s + i] += v * ruidoBlanco(r) * Math.exp(-i / SR / 0.004) * (k % 2 ? 0.7 : 1); } },
  // Latido aislado (pum-pum)
  latido(buf, t, v = 1) { for (const [d, k] of [[0, 1], [0.2, 0.6]]) { const s = Math.floor((t + d) * SR), n = Math.floor(0.35 * SR); let fase = 0; for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR; fase += 2 * Math.PI * (40 + 50 * Math.exp(-x / 0.04)) / SR; buf[s + i] += v * k * 0.9 * Math.sin(fase) * env(x, 0.004, 0.12); } } },
  // Susurro: ruido filtrado con forma de sílabas
  susurro(buf, t, v = 1, r = azar(23)) {
    const s = Math.floor(t * SR), n = Math.floor(1.8 * SR); let bp = 0, bp2 = 0;
    for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR, w = ruidoBlanco(r); bp += 0.25 * (w - bp); bp2 += 0.25 * (bp - bp2); buf[s + i] += v * 0.35 * (bp - bp2) * Math.max(0, Math.sin(x * 11) * Math.sin(x * 2.3)) * Math.min(1, (1.8 - x) / 0.3); }
  },
  // Golpe seco (algo que cae)
  caida(buf, t, v = 1, r = azar(29)) { SONIDOS.toc(buf, t, v * 1.2, r); SONIDOS.toc(buf, t + 0.14, v * 0.5, r); },
  // Vidrio que se rompe
  vidrio(buf, t, v = 1, r = azar(31)) {
    const s = Math.floor(t * SR), n = Math.floor(1.2 * SR); let hp = 0, prev = 0;
    for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR, w = ruidoBlanco(r); hp = 0.95 * (hp + w - prev); prev = w; let tin = 0; for (const f of [2310, 3170, 4420]) tin += Math.sin(2 * Math.PI * f * x) * (r() < 0.002 ? 1 : 0.3); buf[s + i] += v * (0.4 * hp * Math.exp(-x / 0.12) + 0.05 * tin * Math.exp(-x / 0.4)); }
  },
  // Golpe final de la tarjeta «Parte N+1»
  cierre(buf, t, v = 1) { SONIDOS.subida(buf, t, v * 0.8); SONIDOS.golpe(buf, t, v); }
};
export const NOMBRES_SONIDOS = Object.keys(SONIDOS);

/* ---------- ambientes (se suman bajo todo, por escena) ---------- */
export const AMBIENTES = {
  lluvia(buf, a, b, v = 1, r = azar(41)) { let lp = 0, lp2 = 0; for (let i = Math.floor(a * SR); i < Math.min(buf.length, b * SR); i++) { const w = ruidoBlanco(r); lp += 0.35 * (w - lp); lp2 += 0.05 * (lp - lp2); buf[i] += v * (0.09 * (lp - lp2 * 0.6) + (r() < 0.0015 ? (r() - 0.5) * 0.25 : 0)); } },
  viento(buf, a, b, v = 1, r = azar(43)) { let lp = 0; for (let i = Math.floor(a * SR); i < Math.min(buf.length, b * SR); i++) { const t = i / SR, w = ruidoBlanco(r), c = 0.004 + 0.01 * (0.5 + 0.5 * Math.sin(t * 0.7 + Math.sin(t * 0.23) * 3)); lp += c * (w - lp); buf[i] += v * lp * 1.6; } },
  cuarto(buf, a, b, v = 1, r = azar(47)) { let lp = 0; for (let i = Math.floor(a * SR); i < Math.min(buf.length, b * SR); i++) { lp += 0.01 * (ruidoBlanco(r) - lp); buf[i] += v * (lp * 0.5 + 0.004 * Math.sin(2 * Math.PI * 60 * i / SR)); } },
  zumbido(buf, a, b, v = 1) { for (let i = Math.floor(a * SR); i < Math.min(buf.length, b * SR); i++) { const t = i / SR; buf[i] += v * 0.012 * (Math.sin(2 * Math.PI * 120 * t) + 0.5 * Math.sin(2 * Math.PI * 240 * t)); } },
  monitor(buf, a, b, v = 1) { for (let t = a + 0.3; t < b; t += 1.1) { const s = Math.floor(t * SR), n = Math.floor(0.12 * SR); for (let i = 0; i < n && s + i < buf.length; i++) buf[s + i] += v * 0.08 * Math.sin(2 * Math.PI * 980 * i / SR) * Math.min(1, (n - i) / 300); } AMBIENTES.zumbido(buf, a, b, v * 0.6); },
  grillos(buf, a, b, v = 1, r = azar(53)) { for (let t = a; t < b; t += 0.5 + r() * 0.7) { const s = Math.floor(t * SR), n = Math.floor(0.12 * SR), f = 4200 + r() * 400; for (let i = 0; i < n && s + i < buf.length; i++) buf[s + i] += v * 0.025 * Math.sin(2 * Math.PI * f * i / SR) * (Math.sin(2 * Math.PI * 30 * i / SR) > 0 ? 1 : 0); } },
  silencio() {}
};
// Ambiente por defecto de cada fondo (más «lluvia» si la escena tiene lluvia)
export const AMBIENTE_FONDO = { dormitorio: 'cuarto', estudio: 'cuarto', pasillo: 'cuarto', cocina: 'zumbido', escalera: 'cuarto', ventana_lluvia: 'cuarto', oficina: 'zumbido', hospital: 'monitor', atico: 'viento', casa_noche: 'grillos', bosque: 'viento', carretera: 'viento', sotano: 'zumbido' };

/* ---------- voz: cambio de tono sin cambiar la duración (WSOLA sencillo) ---------- */
function remuestrear(x, r) { const out = new Float32Array(Math.floor(x.length / r)); for (let i = 0; i < out.length; i++) { const p = i * r, k = Math.floor(p), f = p - k; out[i] = x[k] * (1 - f) + (x[k + 1] ?? 0) * f; } return out; }
function estirar(x, factor) { // factor > 1 alarga
  const N = 1024, Hs = 512, Ha = Hs / factor, tol = 256, win = new Float32Array(N).map((_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
  const out = new Float32Array(Math.ceil(x.length * factor) + N), norm = new Float32Array(out.length); let prevOff = 0;
  for (let k = 0; k * Hs + N < out.length; k++) {
    const ideal = Math.round(k * Ha); if (ideal + N + tol >= x.length) break;
    let best = ideal, bc = -Infinity;
    if (k > 0) for (let d = -tol; d <= tol; d += 8) { const p = ideal + d; if (p < 0) continue; let c = 0; for (let i = 0; i < N; i += 8) c += x[p + i] * x[prevOff + Hs + i]; if (c > bc) { bc = c; best = p; } }
    for (let i = 0; i < N; i++) { out[k * Hs + i] += x[best + i] * win[i]; norm[k * Hs + i] += win[i]; }
    prevOff = best;
  }
  for (let i = 0; i < out.length; i++) if (norm[i] > 1e-3) out[i] /= norm[i];
  return out.subarray(0, Math.ceil(x.length * factor));
}
export function cambiarTono(x, semitonos = 0) {
  if (!semitonos) return x; const r = 2 ** (semitonos / 12);
  return estirar(remuestrear(x, r), r);
}
// Recorta silencio al principio y al final (umbral relativo)
export function recortar(x, umbral = 0.02) {
  let a = 0, b = x.length - 1; while (a < b && Math.abs(x[a]) < umbral) a++; while (b > a && Math.abs(x[b]) < umbral) b--;
  return x.subarray(Math.max(0, a - Math.floor(0.02 * SR)), Math.min(x.length, b + Math.floor(0.06 * SR)));
}
// Envolvente por cuadro (0–1) de una señal
export function envolvente(x, fps = 30) {
  const paso = SR / fps, n = Math.ceil(x.length / paso), e = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; const a = Math.floor(i * paso), b = Math.min(x.length, Math.floor((i + 1) * paso)); for (let j = a; j < b; j++) s += x[j] * x[j]; e[i] = Math.sqrt(s / Math.max(1, b - a)); }
  const orden = [...e].sort((p, q) => p - q), tope = orden[Math.floor(orden.length * 0.9)] || 1;
  return e.map((v) => clamp(v / tope));
}

/* ---------- mezcla ---------- */
// voces: [{ t, audio }] · efectos: [{ t, nombre, v }] · ambientes: [{ a, b, tipo, v }] · intensidad(t) para la música
export function mezclar({ dur, voces, efectos, ambientes, intensidad, semilla = 7, musica = true }) {
  const n = Math.ceil(dur * SR), voz = new Float32Array(n), fondo = new Float32Array(n), mus = new Float32Array(n);
  for (const v of voces) { const s = Math.floor(v.t * SR); for (let i = 0; i < v.audio.length && s + i < n; i++) if (s + i >= 0) voz[s + i] += v.audio[i] * (v.v ?? 1); }
  for (const a of ambientes) (AMBIENTES[a.tipo] || AMBIENTES.silencio)(fondo, a.a, a.b, (a.v ?? 1) * 0.8);
  for (const e of efectos) if (SONIDOS[e.nombre]) SONIDOS[e.nombre](fondo, e.t, e.v ?? 1);
  if (musica) pistaSuspenso(mus, dur, { semilla, SR, intensidad, volumen: 0.8 });
  // Agachar música y ambiente bajo la voz (seguidor de envolvente con ataque rápido y salida lenta)
  const out = new Float32Array(n); let seg = 0;
  for (let i = 0; i < n; i++) { const a = Math.abs(voz[i]); seg = a > seg ? seg + (a - seg) * 0.01 : seg * 0.99993; const k = 1 - 0.5 * clamp(seg * 4); out[i] = voz[i] + (mus[i] * 0.55 + fondo[i] * 0.8) * k + fondo[i] * 0.2 * (1 - k); }
  let pico = 0; for (const v of out) pico = Math.max(pico, Math.abs(v)); if (pico > 0.98) for (let i = 0; i < n; i++) out[i] *= 0.98 / pico;
  return out;
}
export function wav16(x) {
  const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(clamp(x[i], -1, 1) * 32767), 44 + i * 2);
  return b;
}
