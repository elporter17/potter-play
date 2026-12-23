// Cómo empieza, qué dice a la mitad y cómo cierra un video de retos (plan del 2026-12-22). Solo decide y arma datos: no
// dibuja ni publica (el dibujo está en quiz-video.mjs; lo llama curiosidades-video.mjs).
//
// Medido el 2026-12-22: en TikTok los retos se ven 5–9 s de 59 y en Facebook 2–5 s; casi todos se van durante la portada
// de 5 s. En Instagram el mismo video retiene 15–24 s. Por eso hay dos arranques:
//   clasico  portada, «subimos el nivel» y después el primer reto (Instagram)
//   rapido   sin portada: el primer reto está en pantalla desde el cuadro 0, con el gancho encima ~1,3 s (TikTok y Facebook)
import { momentosDe } from './tono.mjs';

// La corrida hace UN video para todas las redes que pide. Si entre ellas está Instagram manda el clásico (ahí no se toca lo
// que retiene); si no, y va a TikTok, a Facebook o al perfil personal de Facebook (--perfil), el rápido. El plan publica
// cada red a su hora, así que casi siempre es una red por corrida. --arranque rapido|clasico lo fuerza
export function arranqueDe({ arranque = 'auto', facebook = 'no', instagram = 'no', tiktok = 'no', perfil = false } = {}) {
  if (arranque === 'rapido' || arranque === 'clasico') return arranque;
  if (arranque !== 'auto') throw new Error('--arranque debe ser auto, rapido o clasico');
  if (perfil) return 'rapido';
  if (instagram !== 'no') return 'clasico';
  return tiktok !== 'no' || facebook !== 'no' ? 'rapido' : 'clasico';
}

// ---------- los tres momentos de tono ----------
const PIDE = /s[ií]gue(nos|me)?\b|\blikes?\b|suscr[ií]b/i;
// Sin las frases que piden seguir: la petición va una sola vez, en «pedir»
export const sinPedir = (t) => (String(t || '').match(/[^.!?…]+[.!?…]*/g) || []).filter((f) => !PIDE.test(f)).join('').trim();
// Respaldo si el tono todavía no trae un remate (una muletilla como «Y ojo:») o su cierre pide seguir en la misma frase
const RESPALDO = {
  reto: {
    medio: ['Tu cerebro ya pidió vacaciones.', 'Si vas perdiendo, échale la culpa al wifi.', 'Aquí es donde la mayoría empieza a mentir.', 'Respira, que ya perdiste cosas peores.', 'Vas a la mitad. Tu autoestima, no sé.'],
    final: ['Si las sacaste todas, no eres genio: hiciste trampa.', 'Si no sacaste ninguna, no se lo digas a nadie.', '¿Seguro que no viste las respuestas antes?']
  },
  eleccion: {
    medio: ['Así de indeciso, por eso sigues soltero.', 'Elige con calma, igual te vas a arrepentir.', 'Lo pensaste mucho. Sospechoso.', 'Ninguna es buena, así es la vida.'],
    final: ['Si elegiste todo rápido, me preocupas.', '¿Cambiarías alguna? Yo también mentiría.', 'Con esas respuestas, yo tampoco dormiría tranquilo.']
  },
  truco: {
    medio: ['Tranquilo, lo demás que piensas no lo cuento.', 'Qué silencio hay ahí adentro.'],
    final: ['¿Magia o matemática? Duerme con esa duda.', 'Y sí, también vi lo otro que estabas pensando.']
  },
  dato: {
    medio: ['Con esto ya puedes caer mal en una fiesta.', 'Y tú gastando memoria en contraseñas.'],
    final: ['Ya sabes algo nuevo. Servir, no te va a servir.', '¿Los sabías todos o estás fingiendo?']
  }
};
const hash = (t) => [...String(t)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 17);
const de = (l, h) => l[h % l.length];
export const VOZ_CPS = 16; // letras por segundo de la voz del narrador (medido: 15–18)

// → { clave, inicio, medio, final, pedir }. Prueba claves vecinas hasta dar con frases que quepan: «maxInicio» letras al
// inicio (en el arranque rápido el gancho se dice en menos de 2 s), 52 a la mitad y 64 al final
export function momentosCortos(clave, op = {}, { maxInicio = Infinity } = {}) {
  const r = RESPALDO[op.tipo] || RESPALDO.dato, h = hash(clave), variantes = Array.from({ length: 60 }, (_, i) => (i ? `${clave}|${i}` : clave));
  const lista = variantes.map((k) => ({ clave: k, ...momentosDe(k, op) }));
  const ini = lista.find((m) => m.inicio.length <= maxInicio) || lista.reduce((a, b) => (b.inicio.length < a.inicio.length ? b : a));
  const medio = lista.map((m) => String(m.medio || '').trim()).find((t) => t && !/[:,]$/.test(t) && t.length <= 52 && !PIDE.test(t));
  const final = lista.map((m) => (PIDE.test(m.final) ? '' : String(m.final || '').trim())).find((t) => t && t.length <= 64);
  return { clave: ini.clave, inicio: ini.inicio, medio: medio || de(r.medio, h >>> 3), final: final || de(r.final, h >>> 6), pedir: ini.pedir, emoji: ini.emoji };
}

// ---------- la mitad ----------
// La ronda donde va el remate: la que cierra la primera mitad, nunca la primera ni la última
export const rondaDelMedio = (n) => (n < 3 ? -1 : Math.min(n - 2, Math.max(1, Math.ceil(n / 2) - 1)));
// Cuándo entra el remate en su ronda: al acabarse el reloj (no quita tiempo de pensar); si la ronda revela la respuesta con
// una animación, cuando termina de revelarla
export const inicioRemate = (e) => (e.revelaEnRonda || (e.piensa != null && e.sinReloj && e.fijo) || e.piensa == null ? Math.max(e.dur - 0.25, 0.5) : (e.escribe || 0) + e.piensa + 0.2);

// ---------- el arranque rápido ----------
const CUADRO = 1 / 30, aCuadro = (t) => Math.round(t / CUADRO) * CUADRO;
export const GANCHO_MIN = 1.3, GANCHO_MAX = 2.2;
// El primer reto se ve ya «puesto» mientras dura el gancho y después sigue desde ahí. T: segundos de gancho; desde: en qué
// momento de su animación se congela. hora(lt): del segundo real al de la ronda
export function tiempoArranque(e, { voz = 0, propia = false } = {}) {
  const desde = aCuadro(e.arranqueEn ?? (e.tipo === 'debate' ? e.escribe + 0.14 : e.fijo || e.relojDesde || e.tipo === 'memoria' ? 0.6 : 1.1));
  // Si la ronda habla, espera a que termine el gancho; si no, el gancho puede seguir sonando sobre el primer reto
  const T = aCuadro(propia && voz ? Math.min(GANCHO_MAX, Math.max(GANCHO_MIN, voz + 0.1)) : GANCHO_MIN);
  const lento = Math.min(0.12, desde);
  return { T, desde, corre: T - desde, hora: (lt) => (lt < T ? desde - lento * (1 - lt / T) : desde + lt - T) };
}
