// Cómo empieza, qué dice a la mitad y cómo cierra un video de retos (plan del 2026-12-22). Solo decide y arma datos: no
// dibuja ni publica (el dibujo está en quiz-video.mjs; lo llama curiosidades-video.mjs).
//
// Medido el 2026-12-22: en TikTok los retos se ven 5–9 s de 59 y en Facebook 2–5 s; casi todos se van durante la portada
// de 5 s. En Instagram el mismo video retiene 15–24 s. Por eso hay dos arranques:
//   clasico  portada de 3,5 s como máximo, con una sola frase y en movimiento, y después el primer reto (Instagram)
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

// Portada del arranque clásico: 3,5 s como máximo; la frase (hiloCorto con INICIO_MAX) se dice en 3,1 s o menos
export const PORTADA_MAX = 3.5, INICIO_MAX = 44;
// El bot de comentarios (scripts/comentarios.mjs) solo publica las respuestas en Facebook e Instagram. Si el video va también a
// TikTok, a YouTube o al perfil, prometerlas «en los comentarios» sería mentira: se enseñan en el propio video
export const respuestaEnVideo = ({ tiktok = 'no', youtube = 'no', perfil = false } = {}) => !!perfil || tiktok !== 'no' || youtube !== 'no';

// ---------- los tres momentos de tono ----------
// Red para el tono (tono.mjs): da frases catrachas en TikTok y quita las groserías en YouTube. Solo si la corrida va a una red;
// si va a varias y una es YouTube, manda YouTube (es la única que limita anuncios por el lenguaje)
export function redTono({ facebook = 'no', instagram = 'no', tiktok = 'no', youtube = 'no', perfil = false } = {}) {
  if (perfil) return 'facebook';
  const redes = Object.entries({ facebook, instagram, tiktok, youtube }).filter(([, v]) => v !== 'no').map(([r]) => r);
  return redes.length === 1 ? redes[0] : redes.includes('youtube') ? 'youtube' : undefined;
}
export const VOZ_CPS = 16; // letras por segundo de la voz del narrador (medido: 15–18)
// El hilo del video (inicio, medio y final son la misma broma) y su petición, con la clave que lo da: la descripción usa esa
// misma. En el arranque rápido el gancho se dice en 2 o 3 s, así que se prueban claves vecinas hasta que el inicio quepa en
// «maxInicio» letras; si ninguno cabe, queda el más corto
export function hiloCorto(clave, op = {}, { maxInicio = Infinity } = {}) {
  let corto = null;
  for (let i = 0; i < 80; i++) {
    const k = i ? `${clave}|${i}` : clave, m = { clave: k, ...momentosDe(k, op) };
    if (m.inicio.length <= maxInicio) return m;
    if (!corto || m.inicio.length < corto.inicio.length) corto = m;
  }
  return corto;
}

// ---------- la mitad ----------
// La ronda donde va el remate: la que cierra la primera mitad, nunca la primera ni la última
export const rondaDelMedio = (n) => (n < 3 ? -1 : Math.min(n - 2, Math.max(1, Math.ceil(n / 2) - 1)));
// Cuándo entra el remate en su ronda: al acabarse el reloj (no quita tiempo de pensar); si la ronda revela la respuesta con
// una animación, cuando termina de revelarla
export const inicioRemate = (e) => (e.revelaEnRonda || e.revelaTras || (e.piensa != null && e.sinReloj && e.fijo) || e.piensa == null ? Math.max(e.dur - 0.25, 0.5) : (e.escribe || 0) + e.piensa + (e.muestra ? 1.1 : 0.2));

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
