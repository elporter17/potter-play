// Cola de las series del motor 2D (historias2d/cola.json): UNA parte por día, en orden, la misma en las 4 redes, cada
// red a su hora (filas de «programacion» con la pieza «serie2d»). El estado vive en Supabase (kv «serie2d:estado», por
// /api/datos desde GitHub Actions) y no en data/, para que todas las corridas vean lo mismo:
//   { dias: { 'AAAA-MM-DD': { clave: 'slug#n', slug, parte, partes, titulo, url, download, duracion, mb,
//                             redes: { fb: { ok, omitido?, status, id?, at }, … } } } }
// Reglas:
//   · La parte de un día se decide UNA vez (la primera corrida del día, render o publicación) y queda en dias[fecha].
//   · Es la primera parte de la cola que todavía no salió en ninguna red: si un día no salió en ningún lado, al día
//     siguiente se intenta la misma (no se salta); si salió en al menos una red, sigue la próxima.
//   · Cada red publica las partes asignadas de los últimos días que ELLA aún no tiene, en orden (normalmente solo la de
//     hoy; si su reloj falló ayer, primero la de ayer). Nunca publica dos veces la misma parte.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './node-env.mjs';
import { db, directo } from './db.mjs';

export const DIR = path.join(ROOT, 'historias2d');
export const REDES = ['fb', 'ig', 'tt', 'yt'];
export const CLAVE_KV = 'serie2d:estado';
// Facebook solo acepta Reels de 3 a 90 s por la API (Reels Publishing API); Instagram hasta 15 min; YouTube Shorts hasta
// 3 min; TikTok (borrador) hasta 10 min. SERIE2D_FB_MAX_SEG (variable del repo) cambia el de Facebook para probar
export const MAX_SEG = { fb: Number(process.env.SERIE2D_FB_MAX_SEG) || 90, ig: 900, yt: 180, tt: 600 };
export const AVISO_DIAS = 3; // con tantos días de cola o menos, aviso por Telegram para pedir más series
export const DIAS_ATRAS = 2; // cuántos días atrás recupera una red que no publicó
export const hoyHN = (d = new Date()) => new Date(d.getTime() - 6 * 3600e3).toISOString().slice(0, 10);
export const sumarDias = (fecha, n) => new Date(Date.parse(`${fecha}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

// ---------- la cola ----------
export function leerCola(dir = DIR) {
  const { series = [] } = JSON.parse(fs.readFileSync(path.join(dir, 'cola.json'), 'utf8'));
  return series.map((slug) => JSON.parse(fs.readFileSync(path.join(dir, `${slug}.json`), 'utf8')));
}
// Las partes en orden de salida: [{ clave, slug, parte, partes, titulo, gancho, final }]
export function partesDeCola(series) {
  return series.flatMap((g) => {
    const eps = [...(g.episodios || [])].sort((a, b) => a.parte - b.parte);
    return eps.map((e) => ({ clave: `${g.slug}#${e.parte}`, slug: g.slug, parte: e.parte, partes: eps.length, titulo: g.titulo, gancho: e.gancho || '', final: e.parte === eps.length }));
  });
}

// ---------- el estado ----------
const ok = (r) => !!r && (r.ok || r.omitido);
// Claves que ya salieron en alguna red (lo omitido a propósito, como Facebook con más de 90 s, no cuenta como salido)
export const salidas = (estado) => new Set(Object.values(estado.dias || {}).filter((d) => Object.values(d.redes || {}).some((r) => r?.ok)).map((d) => d.clave));
// Claves que una red ya tiene (publicadas u omitidas a propósito)
export const deRed = (estado, red) => new Set(Object.values(estado.dias || {}).filter((d) => ok(d.redes?.[red])).map((d) => d.clave));

// La parte de «fecha»: la ya asignada o la primera de la cola que no salió. { item, nueva } (item null = cola vacía)
export function parteDelDia(partes, estado, fecha) {
  const ya = estado.dias?.[fecha];
  if (ya) return { item: partes.find((p) => p.clave === ya.clave) || ya, nueva: false };
  const hechas = salidas(estado);
  return { item: partes.find((p) => !hechas.has(p.clave)) || null, nueva: true };
}
// Lo que tiene que publicar «red» en «fecha»: los días asignados de los últimos DIAS_ATRAS días con video listo, que esa
// red aún no tenga, en orden y sin repetir clave
export function pendientesDeRed(estado, red, fecha, dias = DIAS_ATRAS) {
  const tiene = deRed(estado, red), vistos = new Set();
  return Object.keys(estado.dias || {}).filter((f) => f <= fecha && f >= sumarDias(fecha, -dias)).sort()
    .map((f) => ({ fecha: f, ...estado.dias[f] }))
    .filter((d) => d.url && !tiene.has(d.clave) && !vistos.has(d.clave) && vistos.add(d.clave));
}
// Días de cola que quedan contando el de hoy si aún no salió (cada parte es un día)
export function diasRestantes(partes, estado, fecha) {
  const hechas = salidas(estado), hoy = estado.dias?.[fecha];
  return partes.filter((p) => !hechas.has(p.clave) || (hoy && p.clave === hoy.clave && !hechas.has(hoy.clave))).length;
}

// Supabase (kv) en las corridas; un archivo local si no hay base (pruebas en la PC) o en --dry-run
export const ARCHIVO_LOCAL = path.join(ROOT, 'out', 'serie2d-estado.json');
const conBase = () => directo() || !!process.env.TELEGRAM_BOT_TOKEN;
export async function leerEstado({ local = false } = {}) {
  if (!local && conBase()) { const e = await db('kv-leer', { clave: CLAVE_KV }); return { dias: {}, ...(e || {}) }; }
  try { return { dias: {}, ...JSON.parse(fs.readFileSync(ARCHIVO_LOCAL, 'utf8')) }; } catch { return { dias: {} }; }
}
export async function guardarEstado(estado, { local = false } = {}) {
  if (!local && conBase()) return db('kv-guardar', { clave: CLAVE_KV, valor: estado });
  fs.mkdirSync(path.dirname(ARCHIVO_LOCAL), { recursive: true }); fs.writeFileSync(ARCHIVO_LOCAL, JSON.stringify(estado, null, 2) + '\n');
}
// Leer, cambiar y guardar (las corridas van en fila en la cola «daily-tiktok» de GitHub: no se pisan)
export async function cambiarEstado(fn, opts) { const e = await leerEstado(opts); await fn(e); await guardarEstado(e, opts); return e; }

// ---------- textos por red ----------
export const HASHTAGS = (n) => ['suspenso', 'misterio', 'historiasdeterror', `parte${n}`];
const etiquetaParte = (p) => `Parte ${p.parte}${p.final ? ' · Final' : ` de ${p.partes}`}`;
// Facebook, Instagram y TikTok (este último lo pega el dueño en el borrador): título, parte, gancho y hashtags
export function textoPost(p) {
  const gancho = String(p.gancho || '').trim().replace(/[.…]*$/, '');
  return `${p.titulo} · ${etiquetaParte(p)}\n\n${gancho}…${p.final ? '' : `\n\nLa parte ${p.parte + 1} sale mañana.`}\n\n${HASHTAGS(p.parte).map((t) => `#${t}`).join(' ')}`;
}
// YouTube: título corto con «Parte N» y #Shorts (máximo 100 caracteres)
export function tituloYouTube(p) {
  const fin = ` · Parte ${p.parte}${p.final ? ' (final)' : ''} #Shorts`;
  return `${p.titulo.slice(0, 100 - fin.length)}${fin}`;
}
