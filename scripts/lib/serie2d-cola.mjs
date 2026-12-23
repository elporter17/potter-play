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
//   · Un sketch puede tener fecha fija («fechas» de su archivo: { slug: 'AAAA-MM-DD' }): sale solo ese día, delante de los
//     demás, que rellenan los días libres. Si ese día se pierde (entero o en una red), ahí no sale: nunca tarde.
// Los sketches de comedia usan esta misma cola con otro nombre (COLAS.sketch): su lista es historias2d/cola-sketches.json,
// cada sketch es una sola parte («slug#1») y su estado va en kv «sketch2d:estado». Las funciones usan la cola de las series
// si no se les dice otra.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './node-env.mjs';
import { db, directo } from './db.mjs';
import { HASHTAGS_SKETCH } from './motor2d/corto.mjs';

export const DIR = path.join(ROOT, 'historias2d');
export const REDES = ['fb', 'ig', 'tt', 'yt'];
export const CLAVE_KV = 'serie2d:estado';
export const COLAS = {
  serie: { tipo: 'serie', pieza: 'serie2d', nombre: 'Series 2D', archivo: 'cola.json', lista: 'series', kv: CLAVE_KV, pedir: 'Pídeme otra serie para no quedarnos sin partes.' },
  sketch: { tipo: 'sketch', pieza: 'sketch2d', nombre: 'Sketches', archivo: 'cola-sketches.json', lista: 'sketches', kv: 'sketch2d:estado', pedir: 'Aprueba más del banco para no quedarnos sin sketches.' }
};
// Facebook solo acepta Reels de 3 a 90 s por la API (Reels Publishing API); Instagram hasta 15 min; YouTube Shorts hasta
// 3 min; TikTok (borrador) hasta 10 min. SERIE2D_FB_MAX_SEG (variable del repo) cambia el de Facebook para probar
export const MAX_SEG = { fb: Number(process.env.SERIE2D_FB_MAX_SEG) || 90, ig: 900, yt: 180, tt: 600 };
export const AVISO_DIAS = 3; // con tantos días de cola o menos, aviso por Telegram para pedir más series
export const DIAS_ATRAS = 2; // cuántos días atrás recupera una red que no publicó
export const hoyHN = (d = new Date()) => new Date(d.getTime() - 6 * 3600e3).toISOString().slice(0, 10);
export const sumarDias = (fecha, n) => new Date(Date.parse(`${fecha}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

// ---------- la cola ----------
const leerArchivo = (dir, C) => JSON.parse(fs.readFileSync(path.join(dir, C.archivo), 'utf8'));
export function leerCola(dir = DIR, C = COLAS.serie) {
  return (leerArchivo(dir, C)[C.lista] || []).map((slug) => ({ ...JSON.parse(fs.readFileSync(path.join(dir, `${slug}.json`), 'utf8')), slug }));
}
// Lo que ya salió por fuera del sistema (subido o programado a mano): { slug: ['tt', …] } en «publicados» del archivo de
// la cola. En esas redes no se publica; si está en todas, se salta entero
export const leerPublicados = (dir = DIR, C = COLAS.serie) => leerArchivo(dir, C).publicados || {};
// Días fijos (propósitos el 1 de enero, Reyes el 5…): { slug: 'AAAA-MM-DD' }
export const leerFechas = (dir = DIR, C = COLAS.serie) => leerArchivo(dir, C).fechas || {};
export const horaTikTok = (dir = DIR) => leerArchivo(dir, COLAS.sketch).horaTikTok || '20:45';
export const aMano = (publicados, slug, red) => (publicados[slug] || []).includes(red);
// Sketches escritos que aún no están en la cola (esperan aprobación)
export const enBanco = (dir = DIR) => { const c = leerArchivo(dir, COLAS.sketch).sketches; return fs.readdirSync(dir).filter((f) => /^sketch-.*\.json$/.test(f)).map((f) => f.slice(0, -5)).filter((s) => !c.includes(s)); };
// Las partes en orden de salida: [{ clave, slug, parte, partes, titulo, gancho, final, fija? }] (fija: su único día)
export function partesDeCola(series, publicados = {}, fechas = {}) {
  return series.filter((g) => !REDES.every((r) => aMano(publicados, g.slug, r))).flatMap((g) => {
    if (g.tipo === 'sketch') return [{ clave: `${g.slug}#1`, tipo: 'sketch', slug: g.slug, parte: 1, partes: 1, titulo: g.titulo, gancho: g.gancho || '', descripcion: g.descripcion || g.gancho || '', hashtags: g.hashtags || HASHTAGS_SKETCH, final: true, ...(fechas[g.slug] ? { fija: fechas[g.slug] } : {}) }];
    const eps = [...(g.episodios || [])].sort((a, b) => a.parte - b.parte);
    return eps.map((e) => ({ clave: `${g.slug}#${e.parte}`, slug: g.slug, parte: e.parte, partes: eps.length, titulo: g.titulo, gancho: e.gancho || '', final: e.parte === eps.length, ...(e.hashtags?.length ? { hashtags: e.hashtags } : {}) }));
  });
}

// ---------- el estado ----------
const ok = (r) => !!r && (r.ok || r.omitido);
// Claves que ya salieron en alguna red (lo omitido a propósito, como Facebook con más de 90 s, no cuenta como salido)
export const salidas = (estado) => new Set(Object.values(estado.dias || {}).filter((d) => Object.values(d.redes || {}).some((r) => r?.ok)).map((d) => d.clave));
// Claves que una red ya tiene (publicadas u omitidas a propósito)
export const deRed = (estado, red) => new Set(Object.values(estado.dias || {}).filter((d) => ok(d.redes?.[red])).map((d) => d.clave));

// La parte de «fecha»: la ya asignada, la que tiene ese día fijo o la primera sin fecha de la cola que no salió. { item, nueva } (item null = cola vacía)
export function parteDelDia(partes, estado, fecha) {
  const ya = estado.dias?.[fecha];
  if (ya) return { item: partes.find((p) => p.clave === ya.clave) || ya, nueva: false };
  const hechas = salidas(estado);
  const libres = partes.filter((p) => !hechas.has(p.clave));
  return { item: libres.find((p) => p.fija === fecha) || libres.find((p) => !p.fija) || null, nueva: true };
}
// Lo que tiene que publicar «red» en «fecha»: los días asignados de los últimos DIAS_ATRAS días con video listo, que esa
// red aún no tenga, en orden y sin repetir clave. Uno con día fijo no se recupera después de su día
export function pendientesDeRed(estado, red, fecha, dias = DIAS_ATRAS) {
  const tiene = deRed(estado, red), vistos = new Set();
  return Object.keys(estado.dias || {}).filter((f) => f <= fecha && f >= sumarDias(fecha, -dias)).sort()
    .map((f) => ({ fecha: f, ...estado.dias[f] }))
    .filter((d) => d.url && !(d.fija && d.fija < fecha) && !tiene.has(d.clave) && !vistos.has(d.clave) && vistos.add(d.clave));
}
// Días de cola que quedan contando el de hoy si aún no salió (cada parte es un día; una con día fijo ya pasado no cuenta)
export function diasRestantes(partes, estado, fecha) {
  const hechas = salidas(estado), hoy = estado.dias?.[fecha];
  return partes.filter((p) => !(p.fija && p.fija < fecha)).filter((p) => !hechas.has(p.clave) || (hoy && p.clave === hoy.clave && !hechas.has(hoy.clave))).length;
}

// ---------- sketches por Telegram, para subirlos a TikTok a mano ----------
// Qué se mandó va aparte (kv «sketch2d:telegram»: { enviados: { slug: { at, para } } }): la tanda semanal puede correr a la
// vez que una publicación y no debe pisar su estado
export const COLA_TELEGRAM = { ...COLAS.sketch, pieza: 'sketch2d-telegram', kv: 'sketch2d:telegram' };
// ¿Hace falta mandarlo? No, si ya consta en TikTok (a mano o por el sistema) o ya se mandó
export const faltaTelegram = (slug, { publicados = {}, estado, enviados = {} }) => !aMano(publicados, slug, 'tt') && !enviados[slug] && !deRed(estado, 'tt').has(`${slug}#1`);
// El día que le toca a cada uno si la cola sigue su orden: { clave: fecha }. Los de día fijo van en el suyo (si ya pasó o
// ese día es de otro, no están) y los demás en los días libres
export function fechasPrevistas(partes, estado, fecha) {
  const hechas = salidas(estado), hoy = estado.dias?.[fecha], out = {}; let f = hoy && hechas.has(hoy.clave) ? sumarDias(fecha, 1) : fecha;
  if (hoy && !hechas.has(hoy.clave)) { out[hoy.clave] = fecha; f = sumarDias(fecha, 1); }
  const faltan = partes.filter((p) => !hechas.has(p.clave) && !out[p.clave]), tomados = new Set();
  for (const p of faltan) if (p.fija && p.fija >= f && !tomados.has(p.fija)) { out[p.clave] = p.fija; tomados.add(p.fija); }
  for (const p of faltan) if (!p.fija) { while (tomados.has(f)) f = sumarDias(f, 1); out[p.clave] = f; f = sumarDias(f, 1); }
  return out;
}
const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const fechaLarga = (f) => { const d = new Date(`${f}T12:00:00Z`); return `${DIAS_SEMANA[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`; };

// Supabase (kv) en las corridas; un archivo local si no hay base (pruebas en la PC) o en --dry-run
const archivoLocal = (C) => path.join(ROOT, 'out', `${C.pieza}-estado.json`);
export const ARCHIVO_LOCAL = archivoLocal(COLAS.serie);
const conBase = () => directo() || !!process.env.TELEGRAM_BOT_TOKEN;
export async function leerEstado({ local = false, cola = COLAS.serie } = {}) {
  if (!local && conBase()) { const e = await db('kv-leer', { clave: cola.kv }); return { dias: {}, ...(e || {}) }; }
  try { return { dias: {}, ...JSON.parse(fs.readFileSync(archivoLocal(cola), 'utf8')) }; } catch { return { dias: {} }; }
}
export async function guardarEstado(estado, { local = false, cola = COLAS.serie } = {}) {
  if (!local && conBase()) return db('kv-guardar', { clave: cola.kv, valor: estado });
  fs.mkdirSync(path.dirname(archivoLocal(cola)), { recursive: true }); fs.writeFileSync(archivoLocal(cola), JSON.stringify(estado, null, 2) + '\n');
}
// Leer, cambiar y guardar (las corridas van en fila en la cola «daily-tiktok» de GitHub: no se pisan)
export async function cambiarEstado(fn, opts) { const e = await leerEstado(opts); await fn(e); await guardarEstado(e, opts); return e; }

// ---------- textos por red ----------
// Series: los hashtags de cada episodio (una comedia no es de terror); si no trae, estos
export const HASHTAGS = (n) => ['suspenso', 'misterio', 'historiasdeterror', `parte${n}`];
// Los nombres de una pieza en avisos y registros: «La llamada parte 2» o, si es un sketch, solo el título
export const nombreDe = (d) => (d.tipo === 'sketch' ? d.titulo : `${d.titulo} parte ${d.parte}`);
export const etiquetas = (d) => (d.tipo === 'sketch' ? d.hashtags || HASHTAGS_SKETCH : d.hashtags?.length ? d.hashtags : HASHTAGS(d.parte));
const etiquetaParte = (p) => `Parte ${p.parte}${p.final ? ' · Final' : ` de ${p.partes}`}`;
// Facebook, Instagram y TikTok (este último lo pega el dueño en el borrador): título, parte, gancho y hashtags
export function textoPost(p) {
  if (p.tipo === 'sketch') return `${p.titulo}\n\n${p.descripcion}\n\n${etiquetas(p).map((t) => `#${t}`).join(' ')}`;
  const gancho = String(p.gancho || '').trim().replace(/[.…]*$/, '');
  return `${p.titulo} · ${etiquetaParte(p)}\n\n${gancho}…${p.final ? '' : `\n\nLa parte ${p.parte + 1} sale mañana.`}\n\n${etiquetas(p).map((t) => `#${t}`).join(' ')}`;
}
// YouTube: título corto con «Parte N» y #Shorts (máximo 100 caracteres)
export function tituloYouTube(p) {
  const fin = p.tipo === 'sketch' ? ' #Shorts' : ` · Parte ${p.parte}${p.final ? ' (final)' : ''} #Shorts`;
  return `${p.titulo.slice(0, 100 - fin.length)}${fin}`;
}
