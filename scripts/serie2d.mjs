#!/usr/bin/env node
// Series del motor 2D en la publicación automática (serie2d.yml): UNA parte por día, en el orden de historias2d/cola.json,
// la misma parte en las 4 redes, cada red a su hora (filas de «programacion» con la pieza «serie2d»). El estado y las
// reglas (no saltar ni repetir partes) están en scripts/lib/serie2d-cola.mjs.
//   node scripts/serie2d.mjs --render                 render de la madrugada: decide la parte de hoy, la renderiza, la
//                                                      comprime (≤ 24 MB) y la deja en el almacén (Vercel Blob o Supabase)
//   node scripts/serie2d.mjs --publicar --redes fb,ig  publica la parte del día en esas redes (si aún no hay video, lo hace)
//   node scripts/serie2d.mjs --cola                    cuántos días de cola quedan y qué salió en cada red
// --tipo sketch: lo mismo con los sketches de comedia (sketch2d.yml): uno por día de historias2d/cola-sketches.json, con su
// propio estado; lo marcado en «publicados» no se repite en esa red
//   node scripts/serie2d.mjs --tipo sketch --telegram --cuantos 7   renderiza y manda por Telegram los próximos 7 que falten
//                                                      en TikTok, con su texto y su fecha, para programarlos a mano. El render
//                                                      del día también manda el suyo si no se había mandado
// --dry-run: todo en local (estado en out/serie2d-estado.json, sin subir ni publicar nada) · --fecha AAAA-MM-DD ·
// --parte slug#n (con --render --dry-run: renderiza esa parte) · --redes fb,ig,tt,yt
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';
import './lib/env-file.mjs';
import { parseCli } from './lib/cli.mjs';
import { ROOT } from './lib/node-env.mjs';
import { cargar } from './lib/motor2d/guion.mjs';
import { renderParte } from './motor2d.mjs';
import { publicarEnlace } from './lib/video-link.mjs';
import { anotarFormato, anotarUrl } from './lib/envios.mjs';
import { publishReel, facebookReady } from './facebook.mjs';
import { publishInstagramSeguro, instagramReady } from './instagram.mjs';
import { publishVideo } from './publish.mjs';
import { logUpload } from './tiktok-status.mjs';
import { subirYouTube, youtubeReady } from './lib/youtube.mjs';
import { mandarVideoATelegram, mandarDescripcion } from './lib/tg-video.mjs';
import { avisoExtra } from './lib/video3d-cola.mjs';
import { cargarProgramacion } from './lib/programacion.mjs';
import { delDia, ahoraHN, minutos } from './lib/horario.mjs';
import {
  COLAS, DIR, REDES, MAX_SEG, AVISO_DIAS, leerCola, partesDeCola, parteDelDia, pendientesDeRed, diasRestantes, salidas,
  leerEstado, guardarEstado, cambiarEstado, hoyHN, textoPost, tituloYouTube, etiquetas, nombreDe,
  leerPublicados, leerFechas, aMano, enBanco, COLA_TELEGRAM, faltaTelegram, fechasPrevistas, fechaLarga, horaTikTok
} from './lib/serie2d-cola.mjs';

const o = parseCli({
  render: { type: 'boolean', default: false }, publicar: { type: 'boolean', default: false }, cola: { type: 'boolean', default: false }, telegram: { type: 'boolean', default: false }, cuantos: { type: 'string', default: '7' },
  redes: { type: 'string', default: '' }, fecha: { type: 'string' }, parte: { type: 'string' }, tipo: { type: 'string', default: 'serie' }, 'dry-run': { type: 'boolean', default: false }
});
const C = COLAS[o.tipo]; if (!C) { console.error(`--tipo es ${Object.keys(COLAS).join(' o ')}`); process.exit(1); }
const esSketch = C.tipo === 'sketch', seco = o['dry-run'], local = { local: seco, cola: C }, fecha = o.fecha || hoyHN();
const SALIDA = path.join(ROOT, 'out', C.pieza);
const log = (m) => process.stderr.write(m);
const NOMBRE = { fb: 'Facebook', ig: 'Instagram', tt: 'TikTok', yt: 'YouTube' };
const publicados = leerPublicados(DIR, C);
const partes = () => partesDeCola(leerCola(DIR, C), publicados, leerFechas(DIR, C));
// Los sketches escritos que esperan aprobación, para el aviso de cola corta
const banco = () => { if (!esSketch) return ''; const b = enBanco(); return b.length ? ` En el banco esperan ${b.length}: ${b.map((s) => s.replace('sketch-', '')).join(', ')}.` : ' El banco está vacío: hay que escribir más.'; };

// Comprime a ≤ 24 MB (H.264 en dos pasadas, AAC 128k): IG, FB y TikTok suben más rápido y fallan menos. Con ~1,8 Mbps
// los subtítulos y el dibujo plano se ven igual que el original (revisado a ojo con la parte de 99,6 s)
export function comprimir(entrada, salida, duracion, { mb = 24 } = {}) {
  const kbps = Math.max(900, Math.min(2800, Math.floor((mb * 8e6) / duracion / 1000 - 128 - 40)));
  const pass = path.join(path.dirname(salida), `pasada-${process.pid}`);
  const comun = ['-hide_banner', '-loglevel', 'error', '-y', '-i', entrada, '-c:v', 'libx264', '-preset', 'medium', '-b:v', `${kbps}k`, '-passlogfile', pass];
  const r1 = spawnSync(ffmpegPath, [...comun, '-pass', '1', '-an', '-f', 'null', '-']);
  if (r1.status !== 0) throw new Error(`ffmpeg (pasada 1): ${String(r1.stderr).slice(-300)}`);
  const r2 = spawnSync(ffmpegPath, [...comun, '-maxrate', `${Math.round(kbps * 1.5)}k`, '-bufsize', `${kbps * 2}k`, '-pass', '2', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-movflags', '+faststart', salida]);
  for (const f of fs.readdirSync(path.dirname(salida)).filter((x) => x.startsWith(path.basename(pass)))) fs.rmSync(path.join(path.dirname(salida), f), { force: true });
  if (r2.status !== 0) throw new Error(`ffmpeg (pasada 2): ${String(r2.stderr).slice(-300)}`);
  return { kbps, mb: +(fs.statSync(salida).size / 1e6).toFixed(1) };
}

const enlaceVivo = async (d) => { if (!d?.url) return false; if (d.url.startsWith('file://')) return !!d.archivo && fs.existsSync(d.archivo); try { const r = await fetch(d.download || d.url, { method: 'HEAD', signal: AbortSignal.timeout(15000) }); return r.ok; } catch { return false; } };
const resumenCola = (estado) => { const n = diasRestantes(partes(), estado, fecha); return `${n} día${n === 1 ? '' : 's'}`; };

// ---------- sketches por Telegram (TikTok se sube a mano) ----------
const localTg = { local: seco, cola: COLA_TELEGRAM };
const enviados = async () => (await leerEstado(localTg)).enviados || {};
// El video, y aparte el texto para copiar con la fecha y la hora sugeridas. Nada de esto rompe la corrida: si Telegram
// falla no se anota y lo reintenta la siguiente
async function mandarSketch(item, file, para) {
  try {
    const cuando = `${fechaLarga(para)}, ${horaTikTok()}`, texto = textoPost(item);
    if (seco) log(`[dry-run] Telegram: ${item.slug} (${path.basename(file)}) · TikTok: ${cuando}\n${texto}\n\n`);
    else if (!(await mandarVideoATelegram(file, `🎬 <b>${item.titulo.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</b>\n📱 Para TikTok: ${cuando}`, { duracion: item.duracion }))) return false;
    else await mandarDescripcion(texto, `${item.titulo} · TikTok: ${cuando}`);
    await cambiarEstado((e) => { e.enviados = { ...(e.enviados || {}), [item.slug]: { at: new Date().toISOString(), para } }; }, localTg);
    log(`Telegram: ${item.titulo} enviado (${cuando})\n`); return true;
  } catch (e) { log(`Aviso: Telegram: ${e.message}\n`); return false; }
}
async function asegurarVideo() {
  const d = await prepararVideo();
  if (d && esSketch) try {
    if (faltaTelegram(d.slug, { publicados, estado: await leerEstado(local), enviados: await enviados() })) await mandarSketch(d, await archivoDe({ ...d, fecha }), fecha);
  } catch (e) { log(`Aviso: Telegram: ${e.message}\n`); }
  return d;
}
async function mandarTanda(n) {
  const estado = await leerEstado(local), ya = await enviados(), ps = partes(), fechas = fechasPrevistas(ps, estado, fecha);
  const faltan = ps.filter((p) => fechas[p.clave] && faltaTelegram(p.slug, { publicados, estado, enviados: ya })), lista = faltan.slice(0, n), hechos = [];
  for (const p of lista) {
    try {
      const dia = Object.entries(estado.dias).find(([, x]) => x.clave === p.clave && x.url), vivo = dia && await enlaceVivo(dia[1]);
      const { final, datos } = vivo ? { final: await archivoDe({ ...dia[1], fecha: dia[0] }), datos: { duracion: dia[1].duracion } } : await renderizar(p.slug, 1);
      hechos.push({ slug: p.slug, para: fechas[p.clave], enviado: await mandarSketch({ ...p, duracion: datos.duracion }, final, fechas[p.clave]) });
    } catch (e) { log(`Aviso: ${p.slug}: ${e.message}\n`); hechos.push({ slug: p.slug, enviado: false, error: e.message.slice(0, 200) }); }
  }
  if (!lista.length) { log('No hay sketches pendientes de mandar\n'); avisoExtra(`📭 Sketches: no queda ninguno por mandar para TikTok.${banco()}`); }
  const mal = hechos.filter((h) => !h.enviado); if (mal.length) avisoExtra(`⚠️ Sketches: no llegaron por Telegram ${mal.map((h) => h.slug).join(', ')}. Vuelve a lanzar la tanda: solo manda los que faltan.`);
  console.log(JSON.stringify({ hechos, quedan_por_mandar: faltan.length - hechos.filter((h) => h.enviado).length }, null, 2));
}

// Renderiza y comprime una parte: { final, datos }
async function renderizar(slug, parte) {
  const ti = Date.now(), { mp4, meta } = await renderParte(cargar(path.join(DIR, `${slug}.json`)), parte, { salida: SALIDA });
  const final = path.join(SALIDA, `${slug}-parte-${parte}-redes.mp4`), c = comprimir(mp4, final, meta.duracion);
  fs.rmSync(mp4, { force: true }); // el original (~100 MB) no va a los artefactos de la corrida
  log(`Comprimido: ${c.mb} MB (${c.kbps} kbps) · ${meta.duracion} s · render ${Math.round((Date.now() - ti) / 60000)} min\n`);
  return { final, datos: { duracion: meta.duracion, mb: c.mb, render_s: Math.round((Date.now() - ti) / 1000), voz_respaldo: !!meta.voz_respaldo } };
}

// La parte de hoy con su video en el almacén: la decide (una vez), la renderiza si hace falta y la sube
async function prepararVideo() {
  let estado = await leerEstado(local);
  let { item, nueva } = parteDelDia(partes(), estado, fecha);
  if (o.parte && seco) { item = partes().find((p) => p.clave === o.parte || (esSketch && p.slug === o.parte)); if (!item) throw new Error(`No existe la parte ${o.parte} en la cola`); nueva = !estado.dias[fecha]; }
  if (!item) { avisoExtra(esSketch ? `📭 Sketches: la cola está vacía (${fecha}); hoy no sale ninguno.${banco()}` : `📭 Series 2D: la cola está vacía (${fecha}); hoy no sale ninguna parte. Agrega una serie a historias2d/cola.json.`); log('Cola vacía\n'); return null; }
  if (nueva || (o.parte && seco)) {
    // El avance del día se guarda UNA vez, antes de renderizar: un render de respaldo o una red que llega tarde ven la misma parte
    estado = await cambiarEstado((e) => { e.dias[fecha] = { clave: item.clave, slug: item.slug, parte: item.parte, partes: item.partes, titulo: item.titulo, gancho: item.gancho, final: item.final, ...(esSketch ? { tipo: 'sketch', descripcion: item.descripcion } : {}), ...(item.hashtags ? { hashtags: item.hashtags } : {}), ...(item.fija ? { fija: item.fija } : {}), asignada: new Date().toISOString(), redes: {} }; }, local);
    log(`Parte de ${fecha}: ${item.titulo} ${item.parte}/${item.partes} (${item.clave})\n`);
  }
  const d = estado.dias[fecha];
  if (await enlaceVivo(d)) { log(`Ya está lista: ${nombreDe(d)} (${d.mb} MB)\n`); return d; }
  // La misma parte ya renderizada otro día (no salió en ninguna red y se repite): se reusa su video si sigue en el almacén
  const otro = Object.values(estado.dias).find((x) => x !== d && x.clave === d.clave && x.url);
  if (otro && await enlaceVivo(otro)) {
    estado = await cambiarEstado((e) => { Object.assign(e.dias[fecha], { url: otro.url, download: otro.download, duracion: otro.duracion, mb: otro.mb }); }, local);
    log(`Reuso el video de otro día de ${d.clave}\n`); return estado.dias[fecha];
  }
  const { final, datos } = await renderizar(d.slug, d.parte);
  if (datos.voz_respaldo) avisoExtra(`⚠️ ${C.nombre}: «${d.titulo}»${esSketch ? '' : ` parte ${d.parte}`} salió con la voz de respaldo (Kokoro no respondió).`);
  if (seco) {
    estado = await cambiarEstado((e) => { Object.assign(e.dias[fecha], datos, { url: `file://${final}`, archivo: final }); }, local);
    return estado.dias[fecha];
  }
  const enlace = await publicarEnlace(final, { days: 3 });
  estado = await cambiarEstado((e) => { Object.assign(e.dias[fecha], datos, { url: enlace.url, download: enlace.downloadUrl, render_at: new Date().toISOString() }); }, local);
  const quedan = diasRestantes(partes(), estado, fecha);
  if (quedan - 1 <= AVISO_DIAS) avisoExtra(`📚 ${C.nombre}: después de hoy quedan ${Math.max(0, quedan - 1)} día(s) de cola. ${C.pedir}${banco()}`);
  return estado.dias[fecha];
}

// El MP4 de un día, en local (las redes que suben archivo lo necesitan; Instagram usa la URL)
async function archivoDe(d) {
  if (d.archivo && fs.existsSync(d.archivo)) return d.archivo;
  fs.mkdirSync(SALIDA, { recursive: true });
  const f = path.join(SALIDA, `${d.slug}-parte-${d.parte}-${d.fecha}.mp4`);
  if (!fs.existsSync(f)) { const r = await fetch(d.download || d.url); if (!r.ok) throw new Error(`No se pudo bajar el video (${r.status})`); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); }
  anotarUrl(d.url, f); // Instagram publica por URL: así cuenta como el mismo video (scripts/lib/envios.mjs)
  return f;
}

// Publica un día en una red; devuelve lo que se guarda en dias[fecha].redes[red]
async function publicarEn(red, d, file) {
  const texto = textoPost(d), at = new Date().toISOString();
  if (d.duracion > MAX_SEG[red]) {
    const motivo = `dura ${Math.round(d.duracion)} s y ${NOMBRE[red]} acepta hasta ${MAX_SEG[red]} s por la API`;
    avisoExtra(`⚠️ ${C.nombre}: «${d.titulo}»${esSketch ? '' : ` parte ${d.parte}`} no va a ${NOMBRE[red]}: ${motivo}.`);
    return { ok: false, omitido: true, status: 'omitido', motivo, at };
  }
  if (seco) { log(`[dry-run] ${NOMBRE[red]}: ${d.clave} (${path.basename(file)})\n${red === 'yt' ? `Título: ${tituloYouTube(d)}\n` : ''}${texto}\n\n`); return { ok: true, status: 'dry-run', at }; }
  try {
    if (red === 'fb') {
      if (!facebookReady()) return { ok: false, status: 'sin-credenciales', at };
      const r = await publishReel({ video: file, description: texto });
      return { ok: ['published', 'processing'].includes(r.status) || r.duplicado === true, status: r.status, id: r.video_id || r.anterior?.post_id || null, url: r.permalink || null, at };
    }
    if (red === 'ig') {
      if (!(await instagramReady())) return { ok: false, status: 'sin-credenciales', at };
      const r = await publishInstagramSeguro({ tipo: 'reel', url: d.url, caption: texto });
      return { ok: r.status === 'published' || r.duplicado === true, status: r.status, id: r.media_id || null, url: r.permalink || null, error: r.error || undefined, at };
    }
    if (red === 'tt') {
      // Borrador: el dueño termina la publicación en la app con la descripción que le llega por Telegram
      const r = await publishVideo({ video: file, mode: 'draft', coverMs: 0 });
      logUpload({ at, title: esSketch ? d.titulo : `${d.titulo} · Parte ${d.parte}`, publish_id: r.publish_id || null, status: r.status, run: process.env.GITHUB_RUN_ID || null });
      return { ok: ['SEND_TO_USER_INBOX', 'PUBLISH_COMPLETE'].includes(r.status) || r.duplicado === true, status: r.status, id: r.publish_id || null, at };
    }
    if (red === 'yt') {
      if (!youtubeReady()) return { ok: false, status: 'sin-credenciales', at };
      const r = await subirYouTube({ file, titulo: tituloYouTube(d), descripcion: `${texto}\n\n🔔 Sigue a Potter Play: ${esSketch ? 'un sketch nuevo' : 'una parte nueva'} cada día.`, etiquetas: [...etiquetas(d), esSketch ? 'humor hondureño' : 'historias de suspenso', 'shorts', 'potter play'] });
      return { ok: !!r.id || r.duplicado === true, status: r.estado || r.status, id: r.id || null, url: r.url || null, studio: r.studio || null, at };
    }
  } catch (e) {
    log(`Aviso: ${NOMBRE[red]}: ${e.message}\n`);
    // TikTok con 5 borradores pendientes: el aviso de Telegram lleva el enlace para subirlo a mano; no se reintenta
    // otro día (saldría dos veces si ya lo subiste tú)
    if (red === 'tt' && /spam_risk|too_many_pending/i.test(e.message)) return { ok: false, omitido: true, status: 'LIMIT', error: e.message.slice(0, 300), at };
    return { ok: false, status: 'error', error: e.message.slice(0, 300), at };
  }
  return { ok: false, status: 'red-desconocida', at };
}

// Redes de hoy cuya hora de «serie2d» ya pasó y que todavía no tienen la parte de hoy: el relojero solo lanza el último
// pendiente de cada workflow, así que una red atrasada se recupera en la corrida siguiente
async function redesVencidas(estado) {
  if (seco) return [];
  try {
    await cargarProgramacion();
    const ahora = ahoraHN().min, hoy = estado.dias[fecha];
    return [...new Set(delDia(fecha).filter((s) => s.pieza === C.pieza && minutos(s.hora) <= ahora).flatMap((s) => (s.inputs?.redes || '').split(',').filter(Boolean)))]
      .filter((r) => !hoy?.redes?.[r]?.ok && !hoy?.redes?.[r]?.omitido);
  } catch (e) { log(`Aviso: programación: ${e.message}\n`); return []; }
}

async function publicar() {
  const pedidas = o.redes.split(',').map((x) => x.trim()).filter((x) => REDES.includes(x));
  if (!pedidas.length) throw new Error('--redes vacío: di en qué redes (fb,ig,tt,yt)');
  let estado = await leerEstado(local);
  const vencidas = await redesVencidas(estado), redes = REDES.filter((r) => pedidas.includes(r) || vencidas.includes(r));
  // Sin nada pendiente y sin video de hoy (el render de la madrugada falló o no corrió): se hace ahora. Si hay algo
  // pendiente (una red que llega tarde, pasada la medianoche), sale eso y la parte nueva espera a su render
  if (!redes.some((r) => pendientesDeRed(estado, r, fecha).length) && !(await enlaceVivo(estado.dias[fecha]))) {
    log('No hay video de hoy en el almacén: lo hago ahora\n'); await asegurarVideo(); estado = await leerEstado(local);
  }
  if (vencidas.some((r) => !pedidas.includes(r))) log(`También publico en ${vencidas.filter((r) => !pedidas.includes(r)).map((r) => NOMBRE[r]).join(', ')}: su hora ya pasó y no la tenía\n`);
  const hechos = [], porTelegram = esSketch ? await enviados() : {};
  for (const red of redes) for (const d of pendientesDeRed(estado, red, fecha)) {
    // Ya salió a mano en esta red (o, en TikTok, se mandó por Telegram para subirlo a mano): se anota como omitido (no se
    // repite, y no cuenta como publicado por el sistema)
    const manual = aMano(publicados, d.slug, red) ? 'a-mano' : red === 'tt' && porTelegram[d.slug] ? 'telegram' : null;
    if (manual) {
      estado = await cambiarEstado((e) => { e.dias[d.fecha].redes = { ...(e.dias[d.fecha].redes || {}), [red]: { ok: false, omitido: true, status: manual, at: new Date().toISOString() } }; }, local);
      log(`${NOMBRE[red]}: ${nombreDe(d)} va a mano (${manual}); no se repite\n`); continue;
    }
    if (!seco && !(await enlaceVivo(d))) { log(`Aviso: el video de ${d.clave} (${d.fecha}) ya no está en el almacén\n`); continue; }
    anotarFormato({ formato: C.pieza, subformato: d.slug, guion_id: d.clave, titulo: esSketch ? d.titulo : `${d.titulo} · Parte ${d.parte}`, duracion: d.duracion, parte: d.parte, fecha_parte: d.fecha });
    const file = await archivoDe(d), r = await publicarEn(red, d, file);
    estado = await cambiarEstado((e) => { e.dias[d.fecha].redes = { ...(e.dias[d.fecha].redes || {}), [red]: r }; }, local);
    hechos.push({ red, clave: d.clave, fecha: d.fecha, ...r });
    log(`${NOMBRE[red]}: ${nombreDe(d)} → ${r.status}${r.ok ? '' : r.omitido ? ' (omitido)' : ' (NO salió)'}\n`);
  }
  if (!hechos.length) log(`Nada que publicar en ${redes.map((r) => NOMBRE[r]).join(', ')}: ya tienen la parte de hoy\n`);
  // Para el aviso de Telegram (borrador de TikTok con su descripción, YouTube privado): mismo formato que los demás videos
  const porClave = Object.groupBy(hechos, (h) => h.clave);
  for (const [clave, hs] of Object.entries(porClave)) {
    const d = Object.values(estado.dias).find((x) => x.clave === clave), tt = hs.find((h) => h.red === 'tt'), yt = hs.find((h) => h.red === 'yt');
    const meta = { kind: C.pieza, title: esSketch ? d.titulo : `${d.titulo} · Parte ${d.parte}`, duration: d.duracion, videoUrl: d.url, videoDownload: d.download, post: { text: textoPost(d) }, createdAt: new Date().toISOString(),
      ...(tt ? { tiktok: [{ status: tt.status, publish_id: tt.id, fail_reason: tt.error || null }] } : {}), ...(yt?.ok && yt.status === 'private' ? { youtube: { id: yt.id, studio: yt.studio } } : yt && !yt.ok && !yt.omitido ? { youtube: { error: yt.error || yt.status } } : {}) };
    if (!seco) { fs.mkdirSync(path.join(ROOT, 'out'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'out', `${C.pieza}-${clave.replace('#', '-')}.json`), JSON.stringify(meta, null, 2) + '\n'); }
  }
  const quedan = diasRestantes(partes(), estado, fecha);
  console.log(JSON.stringify({ fecha, hechos: hechos.map(({ red, clave, status, ok, omitido, motivo }) => ({ red, clave, status, ok, ...(omitido ? { omitido, motivo } : {}) })), cola: `${quedan} ${esSketch ? 'sketch(es)' : 'parte(s)'} por salir (contando la de hoy si aún no salió en ninguna red)` }, null, 2));
}

async function mostrarCola() {
  const estado = await leerEstado(local), ps = partes(), hechas = salidas(estado), previstas = fechasPrevistas(ps, estado, fecha);
  console.log(`Cola de ${esSketch ? 'sketches' : 'series 2D'} (${fecha}): quedan ${resumenCola(estado)} contando hoy si aún no salió`);
  for (const p of ps) {
    const dias = Object.entries(estado.dias).filter(([, d]) => d.clave === p.clave);
    const redes = REDES.map((r) => { const x = dias.map(([, d]) => d.redes?.[r]).find((v) => v?.ok || v?.omitido); return `${r}:${x?.ok ? '✓' : x?.omitido || aMano(publicados, p.slug, r) ? '–' : '·'}`; }).join(' ');
    console.log(`${hechas.has(p.clave) ? '✓' : ' '} ${p.clave.padEnd(24)} ${(dias.map(([f]) => f).join(',') || previstas[p.clave] || 'perdido').padEnd(12)} ${redes}${p.fija ? '  (día fijo)' : ''}`);
  }
}

if (o.cola) await mostrarCola();
else if (o.render) { const d = await asegurarVideo(); console.log(JSON.stringify(d ? { fecha, clave: d.clave, duracion: d.duracion, mb: d.mb, url: d.url, cola: resumenCola(await leerEstado(local)) } : { fecha, cola: 'vacía' }, null, 2)); }
else if (o.publicar) await publicar();
else if (o.telegram && esSketch) await mandarTanda(Math.max(1, Math.min(10, Number(o.cuantos) || 7)));
else { console.error('Uso: node scripts/serie2d.mjs --render | --publicar --redes fb,ig,tt,yt | --cola | --tipo sketch --telegram --cuantos 7  [--tipo sketch] [--dry-run] [--fecha AAAA-MM-DD]'); process.exit(1); }
