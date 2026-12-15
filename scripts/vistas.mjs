#!/usr/bin/env node
// Vistas de lo publicado (tabla «envios» de Supabase, últimos 30 días para que las cifras maduren) y su suma por video
// (tabla «videos»): así el bot muestra qué videos tuvieron pocas vistas y se decide qué formatos hacer más. Una vez al
// día (vistas.yml, lo lanza el relojero).
// Facebook e Instagram: scripts/lib/metricas.mjs (varias métricas, la mayor) · YouTube: viewCount. TikTok no da vistas
// de los borradores por la API (docs/TIKTOK-VISTAS.md).
// Reglas: un error o una respuesta vacía no se guarda (no es 0), y una cifra nunca baja (las vistas son acumuladas: si
// Meta devuelve menos de lo que ya estaba, se conserva lo guardado).
//   node --env-file=.env scripts/vistas.mjs [--dias 30]
import { parseCli } from './lib/cli.mjs';
import { db } from './lib/db.mjs';
import { facebookReady } from './facebook.mjs';
import { vistasReelFb, vistasReelIg, errores } from './lib/metricas.mjs';
import { api as yt, youtubeReady } from './lib/youtube.mjs';

const o = parseCli({ dias: { type: 'string', default: '30' } });
const num = (x) => (typeof x === 'number' ? x : +x || 0);

async function vistasDe(e) {
  if (e.red === 'fb' && facebookReady() && e.tipo === 'reel') return vistasReelFb(e.post_id);
  if (e.red === 'ig' && facebookReady()) return vistasReelIg(e.post_id); // views también sirve para imágenes y carruseles
  if (e.red === 'yt' && youtubeReady()) {
    const j = await yt('/videos', { query: { part: 'statistics', id: e.post_id } }).catch((err) => { console.error(`Aviso: YouTube ${e.post_id}: ${err.message}`); return null; });
    return { vistas: j?.items?.[0] ? num(j.items[0].statistics?.viewCount) : null, metrica: 'viewCount' };
  }
  return { vistas: null };
}

async function main() {
  const envios = (await db('envios-lista', { dias: +o.dias })) || [];
  const cuenta = {}; // por red: medidos, sin dato, ceros, conservados (Meta dio menos que lo guardado), por métrica
  for (const e of envios) {
    if (!e.post_id) continue;
    const c = (cuenta[e.red] ||= { medidos: 0, sinDato: 0, ceros: 0, conservados: 0, metricas: {} });
    const r = await vistasDe(e);
    if (r.vistas == null) { c.sinDato++; continue; }
    let v = Math.round(r.vistas);
    if (e.vistas != null && e.vistas > v) { c.conservados++; v = e.vistas; }
    if (v === 0) c.ceros++;
    c.medidos++; c.metricas[r.metrica] = (c.metricas[r.metrica] || 0) + 1;
    if (v !== e.vistas || !e.vistas_al || Date.now() - Date.parse(e.vistas_al) > 20 * 3600e3) await db('envio-vistas', { id: e.id, vistas: v });
    e.vistas = v;
  }
  console.log(`Envíos de los últimos ${o.dias} días: ${envios.length}`);
  for (const [red, c] of Object.entries(cuenta)) console.log(`  ${red}: ${c.medidos} medidos (${c.ceros} en 0), ${c.sinDato} sin dato, ${c.conservados} con la cifra anterior (Meta dio menos) · métricas ${JSON.stringify(c.metricas)}`);
  if (errores.fb || errores.ig) console.log(`  Errores de la Graph API: Facebook ${errores.fb}, Instagram ${errores.ig} (detalle arriba)`);
  // Suma por video (misma huella), por red
  const videos = (await db('videos-lista', { dias: +o.dias + 1, limite: 1000 })) || [];
  let n = 0;
  for (const v of videos) {
    const suyos = envios.filter((e) => e.huella === v.huella && e.vistas != null);
    if (!suyos.length) continue;
    const vistas = {};
    for (const e of suyos) vistas[e.red] = (vistas[e.red] || 0) + e.vistas;
    await db('video-vistas', { id: v.id, vistas }); n++;
  }
  console.log(`Videos actualizados: ${n} de ${videos.length}`);
}

main().catch((e) => { console.error(`Error: ${e.message}`); process.exit(1); });
