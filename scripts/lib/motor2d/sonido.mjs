// Sonido del motor 2D, todo sintetizado aquí (sin bancos de sonido de terceros): ambientes (lluvia, viento, cuarto,
// hospital, oficina), efectos (trueno, golpe de tensión, puerta que cruje, toques, pasos, teléfono, reloj, latido,
// susurro, subida) y la mezcla final con la voz (la música y el ambiente bajan cuando alguien habla).
import { SR, azar, clamp } from './util.mjs';
import { pistaSuspenso } from '../musica.mjs';
import { SONIDOS_COMICOS, AMBIENTES_COMICOS, pistaComica } from './sonido-comico.mjs';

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
  reloj(buf, t, v = 0.4, r = azar(19), o = {}) { const dur = o?.dur ?? 4; for (let k = 0; k < dur; k++) { const s = Math.floor((t + k) * SR), n = Math.floor(0.03 * SR); for (let i = 0; i < n && s + i < buf.length; i++) buf[s + i] += v * ruidoBlanco(r) * Math.exp(-i / SR / 0.004) * (k % 2 ? 0.7 : 1); } },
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
  // Tono de llamada (el mismo en toda la serie): frase de marimba que se repite. o.grave = semitonos hacia abajo,
  // o.veces = repeticiones, o.distorsion 0–1 (la parte 4 lo pide distorsionado)
  tono_llamada(buf, t, v = 1, r, o = {}) {
    const notas = [76, 79, 83, 81, 79, 76, 74, 76], paso = 0.19, k = 2 ** (-(o?.grave || 0) / 12), dist = o?.distorsion || 0;
    for (let rep = 0; rep < (o?.veces ?? 2); rep++) notas.forEach((m, j) => {
      const s0 = Math.floor((t + rep * 1.95 + j * paso) * SR), n = Math.floor(0.5 * SR), f0 = 440 * 2 ** ((m - 69) / 12) * k;
      for (let i = 0; i < n && s0 + i < buf.length; i++) { if (s0 + i < 0) continue; const x = i / SR; let y = (Math.sin(2 * Math.PI * f0 * x) + 0.35 * Math.sin(2 * Math.PI * f0 * 4.01 * x) * Math.exp(-x / 0.03)) * Math.exp(-x / 0.16) * Math.min(1, x / 0.003);
        if (dist) y = Math.tanh(y * (1 + 6 * dist)) * (0.7 + 0.3 * Math.sin(2 * Math.PI * 7 * x));
        buf[s0 + i] += v * 0.2 * y; }
    });
  },
  // Un zumbido de celular sobre madera
  vibra(buf, t, v = 1) { const s = Math.floor(t * SR), n = Math.floor(0.55 * SR);
    for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR; buf[s + i] += v * 0.26 * (Math.sign(Math.sin(2 * Math.PI * 150 * x)) * 0.5 + Math.sin(2 * Math.PI * 300 * x) * 0.5) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 21 * x)) * Math.min(1, x / 0.02) * Math.min(1, (0.55 - x) / 0.03); } },
  // Contestar: clic + la línea que se abre (siseo grave)
  contestar(buf, t, v = 1, r = azar(61)) { SONIDOS.toc(buf, t, v * 0.25, r); const s = Math.floor(t * SR), n = Math.floor(1.4 * SR); let lp = 0;
    for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR; lp += 0.06 * (ruidoBlanco(r) - lp); buf[s + i] += v * 0.35 * lp * Math.min(1, x / 0.05) * Math.exp(-x / 0.9); } },
  // Cuatro pasos lentos y apagados (como oídos por el teléfono o desde otro cuarto)
  pasos(buf, t, v = 1, r = azar(67)) { for (let k = 0; k < 4; k++) { const s = Math.floor((t + k * 0.62) * SR), n = Math.floor(0.25 * SR); let lp = 0, lp2 = 0;
    for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR, w = ruidoBlanco(r); lp += 0.05 * (w - lp); lp2 += 0.2 * (lp - lp2); buf[s + i] += v * (k % 2 ? 0.8 : 1) * (0.7 * Math.sin(2 * Math.PI * 62 * x) * Math.exp(-x / 0.03) + 2.2 * lp2 * Math.exp(-x / 0.05)); } } },
  // Respiración (entra y sale) por el teléfono
  respiracion(buf, t, v = 1, r = azar(71)) { const s = Math.floor(t * SR), n = Math.floor(2.6 * SR); let bp = 0, bp2 = 0;
    for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR, w = ruidoBlanco(r); bp += 0.18 * (w - bp); bp2 += 0.18 * (bp - bp2); const ciclo = Math.max(0, Math.sin(Math.PI * x / 1.3)) ** 2; buf[s + i] += v * 0.3 * (bp - bp2 * 0.8) * ciclo; } },
  // Estática (radio / video / el otro que se desvanece)
  estatica(buf, t, v = 1, r = azar(73), o = {}) { const d = o?.dur ?? 1.2, s = Math.floor(t * SR), n = Math.floor(d * SR); let hp = 0, prev = 0;
    for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR, w = ruidoBlanco(r); hp = 0.7 * (hp + w - prev); prev = w; buf[s + i] += v * 0.22 * hp * (0.6 + 0.4 * (r() < 0.02 ? 1 : 0.5)) * Math.min(1, x / 0.03) * Math.min(1, (d - x) / 0.15); } },
  // Zumbido de refrigerador durante o.dur segundos (puntual, a diferencia del ambiente)
  zumbido(buf, t, v = 1, r, o = {}) { const d = o?.dur ?? 3, s0 = Math.floor(t * SR), n = Math.floor(d * SR); for (let i = 0; i < n && s0 + i < buf.length; i++) { const x = i / SR; buf[s0 + i] += v * 0.03 * (Math.sin(2 * Math.PI * 118 * x) + 0.6 * Math.sin(2 * Math.PI * 236 * x) + 0.3 * Math.sin(2 * Math.PI * 354 * x)) * Math.min(1, x / 0.4, (d - x) / 0.4); } },
  // Golpe final de la tarjeta «Parte N+1»
  cierre(buf, t, v = 1) { SONIDOS.subida(buf, t, v * 0.8); SONIDOS.golpe(buf, t, v); },
  // Chirrido de un dedo sobre vidrio mojado (o.dur segundos): fricción a tirones con tono agudo que sube y baja
  chirrido(buf, t, v = 1, r = azar(71), o = {}) {
    const dur = o?.dur ?? 1, s = Math.floor(t * SR), n = Math.floor(dur * SR); let fase = 0;
    for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR, f = 1250 + 380 * Math.sin(x * 5.3) + 160 * Math.sin(x * 17) + 60 * ruidoBlanco(r); fase += 2 * Math.PI * f / SR;
      const tiron = Math.max(0, Math.sin(fase / 23)) ** 0.5; buf[s + i] += v * 0.07 * (Math.sin(fase) + 0.4 * Math.sin(fase * 2.01)) * tiron * Math.min(1, x / 0.05) * Math.min(1, (dur - x) / 0.08); }
  },
  // Cortinilla de noticiero: tres notas de campana (o.grave: una octava abajo, más siniestra)
  cortinilla(buf, t, v = 1, r, o = {}) {
    const notas = [[0, 784], [0.22, 659], [0.44, 988]], k = o?.grave ? 0.5 : 1;
    for (const [d, f0] of notas) { const s = Math.floor((t + d) * SR), n = Math.floor(1.3 * SR), f = f0 * k;
      for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR; buf[s + i] += v * 0.16 * (Math.sin(2 * Math.PI * f * x) + 0.35 * Math.sin(2 * Math.PI * f * 2.76 * x) * Math.exp(-x / 0.2)) * Math.min(1, x / 0.004) * Math.exp(-x / 0.45); } }
  },
  // Clic seco (perilla, interruptor, dial)
  clic(buf, t, v = 1, r = azar(73)) { const s = Math.floor(t * SR), n = Math.floor(0.05 * SR); let hp = 0, p = 0; for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR, w = ruidoBlanco(r); hp = 0.7 * (hp + w - p); p = w; buf[s + i] += v * (0.7 * hp * Math.exp(-x / 0.004) + 0.3 * Math.sin(2 * Math.PI * 2400 * x) * Math.exp(-x / 0.01)); } },
  // Crujido de madera (trampilla, escalera plegable): tirones graves e irregulares
  crujido(buf, t, v = 1, r = azar(79), o = {}) {
    const dur = o?.dur ?? 1.4, s = Math.floor(t * SR), n = Math.floor(dur * SR); let fase = 0, lp = 0;
    for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR, f = 140 + 70 * Math.sin(x * 2.1) + 30 * Math.sin(x * 13); fase += 2 * Math.PI * f / SR; lp += 0.1 * (ruidoBlanco(r) - lp);
      const pulso = (Math.sin(fase * 0.25) > 0.6 ? 1 : 0.15); buf[s + i] += v * 0.3 * (Math.sin(fase) * 0.6 + lp) * pulso * Math.min(1, x / 0.1) * Math.min(1, (dur - x) / 0.25); }
  },
  // Campanadas de reloj de pared (o.veces, cada 1,1 s)
  campanadas(buf, t, v = 1, r, o = {}) { const veces = o?.veces ?? 3; for (let k = 0; k < veces; k++) { const s = Math.floor((t + k * 1.1) * SR), n = Math.floor(2.2 * SR);
    for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR; buf[s + i] += v * 0.18 * (Math.sin(2 * Math.PI * 392 * x) + 0.6 * Math.sin(2 * Math.PI * 784.6 * x) * Math.exp(-x / 0.5) + 0.3 * Math.sin(2 * Math.PI * 1083 * x) * Math.exp(-x / 0.3)) * Math.min(1, x / 0.003) * Math.exp(-x / 0.9); } } },
  // Sirena que sube y baja durante o.dur segundos, lejos
  sirena(buf, t, v = 1, r, o = {}) { const dur = o?.dur ?? 4, s = Math.floor(t * SR), n = Math.floor(dur * SR); let fase = 0;
    for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR; fase += 2 * Math.PI * (700 + 350 * Math.sin(2 * Math.PI * 0.45 * x)) / SR; buf[s + i] += v * 0.06 * (Math.sin(fase) + 0.3 * Math.sin(fase * 2)) * Math.min(1, x / 0.6) * Math.min(1, (dur - x) / 0.6); } },
  // Fuego: chasquidos y soplido grave durante o.dur segundos
  fuego(buf, t, v = 1, r = azar(83), o = {}) { const dur = o?.dur ?? 5, s = Math.floor(t * SR), n = Math.floor(dur * SR); let lp = 0;
    for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR, w = ruidoBlanco(r); lp += 0.02 * (w - lp); buf[s + i] += v * (0.35 * lp + (r() < 0.0009 ? (r() - 0.5) * 1.4 : 0)) * Math.min(1, x / 0.5) * Math.min(1, (dur - x) / 0.8); } },
  // Estallido sordo (gas que se enciende): golpe de aire grave, sin metal
  estallido(buf, t, v = 1, r = azar(89)) { const s = Math.floor(t * SR), n = Math.floor(3 * SR); let lp = 0, lp2 = 0, fase = 0;
    for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR, w = ruidoBlanco(r); lp += 0.05 * (w - lp); lp2 += 0.01 * (lp - lp2); fase += 2 * Math.PI * (30 + 60 * Math.exp(-x / 0.2)) / SR;
      buf[s + i] += v * (1.1 * Math.sin(fase) * Math.exp(-x / 0.7) + 7 * lp2 * Math.exp(-x / 1.1) + 0.3 * lp * Math.exp(-x / 0.15)); } },
  // Corte de luz: chispazo y zumbido eléctrico que se apaga
  corte(buf, t, v = 1, r = azar(97)) { const s = Math.floor(t * SR), n = Math.floor(0.7 * SR); let hp = 0, p = 0;
    for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR, w = ruidoBlanco(r); hp = 0.8 * (hp + w - p); p = w; buf[s + i] += v * (0.35 * hp * Math.exp(-x / 0.03) + 0.12 * Math.sign(Math.sin(2 * Math.PI * 120 * x)) * Math.exp(-x / 0.25) * (x < 0.5 ? 1 : 0)); } },
  // Frenazo y paso rápido de un vehículo (o.dur)
  vehiculo(buf, t, v = 1, r = azar(101), o = {}) { const dur = o?.dur ?? 1.6, s = Math.floor(t * SR), n = Math.floor(dur * SR); let lp = 0, fase = 0;
    for (let i = 0; i < n && s + i < buf.length; i++) { const x = i / SR, k = x / dur, w = ruidoBlanco(r); lp += 0.06 * (w - lp); fase += 2 * Math.PI * (90 - 40 * k) / SR; const cerca = Math.exp(-((k - 0.5) ** 2) / 0.03);
      buf[s + i] += v * cerca * (0.5 * lp + 0.25 * Math.sin(fase)) + v * 0.05 * Math.sin(2 * Math.PI * (1900 - 300 * k) * x) * (k < 0.3 ? 1 - k / 0.3 : 0); } }
};
Object.assign(SONIDOS, SONIDOS_COMICOS);
export const NOMBRES_SONIDOS = Object.keys(SONIDOS);

/* ---------- ambientes (se suman bajo todo, por escena) ---------- */
export const AMBIENTES = {
  lluvia(buf, a, b, v = 1, r = azar(41)) { let lp = 0, lp2 = 0; for (let i = Math.floor(a * SR); i < Math.min(buf.length, b * SR); i++) { const w = ruidoBlanco(r); lp += 0.35 * (w - lp); lp2 += 0.05 * (lp - lp2); buf[i] += v * (0.09 * (lp - lp2 * 0.6) + (r() < 0.0015 ? (r() - 0.5) * 0.25 : 0)); } },
  viento(buf, a, b, v = 1, r = azar(43)) { let lp = 0; for (let i = Math.floor(a * SR); i < Math.min(buf.length, b * SR); i++) { const t = i / SR, w = ruidoBlanco(r), c = 0.004 + 0.01 * (0.5 + 0.5 * Math.sin(t * 0.7 + Math.sin(t * 0.23) * 3)); lp += c * (w - lp); buf[i] += v * lp * 1.6; } },
  cuarto(buf, a, b, v = 1, r = azar(47)) { let lp = 0; for (let i = Math.floor(a * SR); i < Math.min(buf.length, b * SR); i++) { lp += 0.01 * (ruidoBlanco(r) - lp); buf[i] += v * (lp * 0.5 + 0.004 * Math.sin(2 * Math.PI * 60 * i / SR)); } },
  zumbido(buf, a, b, v = 1) { for (let i = Math.floor(a * SR); i < Math.min(buf.length, b * SR); i++) { const t = i / SR; buf[i] += v * 0.012 * (Math.sin(2 * Math.PI * 120 * t) + 0.5 * Math.sin(2 * Math.PI * 240 * t)); } },
  monitor(buf, a, b, v = 1) { for (let t = a + 0.3; t < b; t += 1.1) { const s = Math.floor(t * SR), n = Math.floor(0.12 * SR); for (let i = 0; i < n && s + i < buf.length; i++) buf[s + i] += v * 0.08 * Math.sin(2 * Math.PI * 980 * i / SR) * Math.min(1, (n - i) / 300); } AMBIENTES.zumbido(buf, a, b, v * 0.6); },
  grillos(buf, a, b, v = 1, r = azar(53)) { for (let t = a; t < b; t += 0.5 + r() * 0.7) { const s = Math.floor(t * SR), n = Math.floor(0.12 * SR), f = 4200 + r() * 400; for (let i = 0; i < n && s + i < buf.length; i++) buf[s + i] += v * 0.025 * Math.sin(2 * Math.PI * f * i / SR) * (Math.sin(2 * Math.PI * 30 * i / SR) > 0 ? 1 : 0); } },
  // Calle de barrio de día: rumor de tráfico lejano, algún pájaro
  calle(buf, a, b, v = 1, r = azar(59)) { let lp = 0; for (let i = Math.floor(a * SR); i < Math.min(buf.length, b * SR); i++) { lp += 0.006 * (ruidoBlanco(r) - lp); buf[i] += v * lp * 0.6; }
    for (let t = a + 0.7; t < b; t += 1.6 + r() * 2.5) { const s = Math.floor(t * SR), n = Math.floor(0.09 * SR), f = 3200 + r() * 1200; for (let i = 0; i < n && s + i < buf.length; i++) buf[s + i] += v * 0.02 * Math.sin(2 * Math.PI * (f + 900 * i / n) * i / SR) * Math.sin(Math.PI * i / n); } },
  silencio() {}
};
Object.assign(AMBIENTES, AMBIENTES_COMICOS);
// Ambiente por defecto de cada fondo (más «lluvia» si la escena tiene lluvia)
export const AMBIENTE_FONDO = { sala_ventanal: 'cuarto', edificio_noche: 'viento', ventana_cerca: 'viento', porteria: 'cuarto', depto_vacio: 'viento', entretecho: 'viento', calle_noche: 'viento', sala_vieja: 'cuarto', cocina_vieja: 'zumbido', panaderia: 'calle', calle_barrio: 'calle', cruce_escuela: 'calle', depto_moderno: 'calle', casa_quemada: 'viento', comedor: 'cuarto', dormitorio: 'cuarto', estudio: 'cuarto', pasillo: 'cuarto', cocina: 'zumbido', escalera: 'cuarto', ventana_lluvia: 'cuarto', oficina: 'zumbido', hospital: 'monitor', atico: 'viento', casa_noche: 'grillos', bosque: 'viento', carretera: 'viento', sotano: 'zumbido' };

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

/* ---------- filtros de voz ---------- */
// telefono: banda de 300–3400 Hz con algo de saturación · pared: apagada (desde otro cuarto) · eco: ecos que se apagan
export function filtrarVoz(x, tipo) {
  if (!tipo || !x) return x;
  const y = new Float32Array(x.length + (tipo === 'eco' || tipo === 'pared' ? Math.floor(0.9 * SR) : 0));
  const lp = (c) => { let a = 0; return (v) => (a += c * (v - a)); }, hp = (c) => { let a = 0, p = 0; return (v) => { a = c * (a + v - p); p = v; return a; }; };
  if (tipo === 'telefono') { const f1 = hp(0.96), f2 = lp(0.38), f3 = lp(0.38); for (let i = 0; i < x.length; i++) y[i] = Math.tanh(f3(f2(f1(x[i]))) * 2.6) * 0.55; }
  else if (tipo === 'pared') { const f1 = lp(0.07), f2 = lp(0.07); for (let i = 0; i < x.length; i++) y[i] = f2(f1(x[i])) * 1.9; for (const [d, g] of [[0.045, 0.35], [0.11, 0.2], [0.19, 0.12]]) { const D = Math.floor(d * SR); for (let i = 0; i + D < y.length && i < x.length; i++) y[i + D] += y[i] * g; } }
  else if (tipo === 'casete') {
    const f1 = hp(0.93), f2 = lp(0.3), f3 = lp(0.3); let pos = 0, sem = 12345; const rnd = () => ((sem = (sem * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    let corte = 0;
    for (let i = 0; i < x.length; i++) {
      pos += 1 + 0.009 * Math.sin(2 * Math.PI * 0.55 * i / SR) + 0.003 * Math.sin(2 * Math.PI * 5.1 * i / SR);
      const j = Math.min(x.length - 2, Math.floor(pos)), fr = pos - j, v = pos < x.length - 1 ? x[j] * (1 - fr) + x[j + 1] * fr : 0;
      if (corte <= 0 && rnd() < 0.6 / SR) corte = Math.floor(SR * (0.03 + rnd() * 0.08)); const g = corte-- > 0 ? 0.25 : 1;
      y[i] = Math.tanh(f3(f2(f1(v))) * 3.2) * 0.5 * g + (rnd() - 0.5) * 0.035;
    }
  }
  else if (tipo === 'radio') { // AM: banda de 300–3000 Hz, algo saturada, con estática suave y un zumbido de válvulas
    const f1 = hp(0.955), f2 = lp(0.34), f3 = lp(0.34); let sem = 777, nz = 0; const rnd = () => ((sem = (sem * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (let i = 0; i < x.length; i++) { nz += 0.5 * ((rnd() - 0.5) - nz); const crac = rnd() < 3 / SR ? (rnd() - 0.5) * 0.5 : 0;
      y[i] = Math.tanh(f3(f2(f1(x[i]))) * 2.2) * 0.6 + nz * 0.05 * (0.7 + 0.3 * Math.sin(2 * Math.PI * 0.3 * i / SR)) + crac + 0.006 * Math.sin(2 * Math.PI * 100 * i / SR); } }
  else if (tipo === 'eco') { y.set(x); for (const [d, g] of [[0.16, 0.42], [0.33, 0.26], [0.5, 0.14]]) { const D = Math.floor(d * SR); for (let i = 0; i < x.length && i + D < y.length; i++) y[i + D] += x[i] * g; } }
  else return x;
  return y;
}
export const FILTROS_VOZ = ['telefono', 'pared', 'eco', 'casete', 'radio'];

/* ---------- mezcla ---------- */
// voces: [{ t, audio }] · efectos: [{ t, nombre, v }] · ambientes: [{ a, b, tipo, v }] · intensidad(t) para la música
export function mezclar({ dur, voces, efectos, ambientes, intensidad, semilla = 7, musica = true, comica = false }) {
  const n = Math.ceil(dur * SR), voz = new Float32Array(n), fondo = new Float32Array(n), mus = new Float32Array(n);
  for (const v of voces) { const s = Math.floor(v.t * SR); for (let i = 0; i < v.audio.length && s + i < n; i++) if (s + i >= 0) voz[s + i] += v.audio[i] * (v.v ?? 1); }
  for (const a of ambientes) (AMBIENTES[a.tipo] || AMBIENTES.silencio)(fondo, a.a, a.b, (a.v ?? 1) * 0.8);
  for (const e of efectos) if (SONIDOS[e.nombre]) SONIDOS[e.nombre](fondo, e.t, e.v ?? 1, undefined, e);
  if (musica && comica) pistaComica(mus, dur, { semilla, SR, intensidad, volumen: 0.75 });
  else if (musica) pistaSuspenso(mus, dur, { semilla, SR, intensidad, volumen: 0.8 });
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
