// Vistas de Reels de Facebook e Instagram con las métricas que Meta todavía entrega (Graph API, v26 por defecto).
// Lo que se aprendió (2026-12-14):
// - Meta retiró las impresiones y el alcance de publicaciones y Reels (15-06-2026, en todas las versiones) y los «plays»
//   de Instagram (plays, ig_reels_aggregated_all_plays_count, 21-04-2025). Pedir un nombre retirado en una lista
//   «metric=a,b,c» puede tumbar TODA la consulta (#100), así que cada métrica va en su propia consulta.
// - Las métricas que siguen pueden venir en 0 aunque el Reel tenga vistas (pasó con todos los Reels de Facebook en la
//   corrida del 14-12-2026): se piden varias candidatas y se toma la mayor, no la primera que aparece.
// - Un error o una respuesta vacía NO es 0: da null y quien llama no pisa lo que ya tenía guardado.
// Los errores se escriben en la consola (una vez por métrica y mensaje) para verlos en el registro de la corrida.
import { graph } from '../facebook.mjs';

// Facebook (Reels de la página, sobre el video_id): «Reproducciones» del Reel; total_video_views como respaldo
export const FB_REEL = ['blue_reels_play_count', 'fb_reels_total_plays', 'total_video_views', 'post_video_views'];
// Instagram (sobre el media_id): «views» es la métrica vigente; «reach» (cuentas) solo como piso si views no llega.
// crossposted_views/facebook_views solo existen si el Reel se compartió a Facebook (aquí no: se sube aparte)
export const IG_REEL = ['views', 'reach'];

const muertas = new Set();      // métricas que Meta dijo que no existen (#100): no se vuelven a pedir en esta corrida
const avisados = new Set();
export const errores = { fb: 0, ig: 0 };
function avisar(red, metrica, e) {
  errores[red]++;
  if (e.code === 100 && /metric|valid/i.test(e.message)) muertas.add(`${red}:${metrica}`);
  const k = `${red}:${metrica}:${e.code}`;
  if (!avisados.has(k)) { avisados.add(k); console.error(`Aviso: ${red === 'fb' ? 'Facebook' : 'Instagram'} ${metrica}: ${e.message}`); }
}

// El número de una fila de insights: el mayor de sus valores (lifetime trae uno; algunas traen varios) o total_value
function numero(m) {
  const vs = [...(m?.values || []).map((x) => x?.value), m?.total_value?.value].filter((v) => typeof v === 'number' || (typeof v === 'string' && /^\d+$/.test(v))).map(Number);
  return vs.length ? Math.max(...vs) : null;
}
// De una lista de filas, las que interesan: { nombre: número }
export function valores(ins = [], nombres) {
  const out = {};
  for (const m of ins) if (nombres.includes(m.name)) { const n = numero(m); if (n != null) out[m.name] = Math.max(out[m.name] ?? 0, n); }
  return out;
}
const mayor = (vals) => { let best = null; for (const [k, v] of Object.entries(vals)) if (!best || v > best.vistas) best = { vistas: v, metrica: k }; return best; };

// Vistas de un Reel de Facebook (video_id). Primero la consulta sin «metric» (Meta devuelve su juego por defecto); si
// nada de eso pasa de 0, una consulta por métrica candidata. → { vistas, metrica, ins } o { vistas: null } si no hay dato
export async function vistasReelFb(id) {
  let ins = [];
  try { ins = (await graph('GET', `/${id}/video_insights`, {})).data || []; } catch (e) { avisar('fb', 'video_insights', e); }
  const vals = valores(ins, FB_REEL);
  if (!(mayor(vals)?.vistas > 0)) {
    for (const metrica of FB_REEL) {
      if (metrica in vals || muertas.has(`fb:${metrica}`)) continue; // ya vino en el juego por defecto, o no existe
      try {
        const d = (await graph('GET', `/${id}/video_insights`, { metric: metrica })).data || [];
        ins.push(...d.filter((m) => !ins.some((x) => x.name === m.name)));
        Object.assign(vals, valores(d, [metrica]));
      } catch (e) { avisar('fb', metrica, e); }
    }
  }
  const best = mayor(vals);
  return best ? { ...best, todas: vals, ins } : { vistas: null, todas: vals, ins };
}

// Vistas de un Reel de Instagram (media_id): views y, si no llega o da 0, reach. → { vistas, metrica } o { vistas: null }
let mostrado = false;
export async function vistasReelIg(id) {
  const vals = {};
  for (const metrica of IG_REEL) {
    if (metrica !== 'views' && vals.views > 0) break;
    if (muertas.has(`ig:${metrica}`)) continue;
    try {
      const d = await graph('GET', `/${id}/insights`, { metric: metrica });
      Object.assign(vals, valores(d.data || [], [metrica]));
      // Una respuesta sin el número que se pidió: se muestra una vez entera para ver qué forma trae
      if (metrica === 'views' && !(vals.views > 0) && !mostrado) { mostrado = true; console.error(`Instagram ${id} views sin número: ${JSON.stringify(d).slice(0, 400)}`); }
    } catch (e) { avisar('ig', metrica, e); }
  }
  const best = mayor(vals);
  return best ? { ...best, todas: vals } : { vistas: null, todas: vals };
}
