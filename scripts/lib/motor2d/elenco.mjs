// Elenco de los sketches: personajes inventados que se reutilizan (ELENCO) y un creador que arma personajes nuevos desde
// una semilla (crearPersonaje), sin IA. En un guion, un personaje puede ser:
//   "chepe": { "elenco": "chepe" }                                              uno del catálogo, igual en todos los videos
//   "tia":   { "crear": { "genero": "f", "edad": "mayor", "oficio": "maestra" } }  uno nuevo; siempre el mismo para la misma
//                                                                               «semilla» (por defecto, guion + id)
//   "tia":   { "elenco": "rosa", "ropa": { "color": "#2f7fd1" } }                 con algún rasgo cambiado a mano
// o su descripción completa, como siempre. Documentación: docs/motor-2d.md («Elenco»).
import { azar, hash, rgb } from './util.mjs';

/* ---------- catálogo ---------- */
// Los 13 primeros son los de los primeros sketches, tal cual: no cambies su aspecto (elenco.test.mjs lo comprueba)
export const ELENCO = {
  chepe: { oficio: 'desempleado', nombre: 'Chepe', genero: 'm', edad: 'joven', piel: '#c79468', complexion: 'delgado', ojos: '#4a2c18', pelo: { estilo: 'despeinado', color: '#231510' },
    ropa: { tipo: 'camiseta', color: '#2f7fd1', interior: '#ffffff', pantalon: '#5a4636', zapatos: '#f07f2e', manga: 'corta' },
    voz: { voz: 'kokoro:em_alex', tono: 1.5, velocidad: 1.08 }, subtitulo: '#9ED8FF' },
  mirna: { oficio: 'pulpera', nombre: 'Doña Mirna', genero: 'f', edad: 'mayor', piel: '#d6a67c', complexion: 'robusto', ojos: '#3a2416', pelo: { estilo: 'corto', color: '#5a4a48' }, accesorios: ['tubos', 'aretes'],
    ropa: { tipo: 'delantal', color: '#e86aa0', interior: '#fff1c9', pantalon: '#7a4fa0', zapatos: '#3a2a2a', manga: 'corta' },
    voz: { voz: 'kokoro:ef_dora', tono: -1.5, velocidad: 1.1 }, subtitulo: '#FFC2DC' },
  wilmer: { oficio: 'repartidor', nombre: 'Wilmer', genero: 'm', edad: 'joven', piel: '#c98f62', ojos: '#4a2c18', pelo: { estilo: 'despeinado', color: '#1d1210' }, accesorios: ['barba_corta'],
    ropa: { tipo: 'camiseta', color: '#ffffff', interior: '#2f7fd1', pantalon: '#3f6fa8', manga: 'corta' },
    voz: { voz: 'kokoro:em_santa', tono: 0.5, velocidad: 1.1 }, subtitulo: '#9ED8FF' },
  karla: { oficio: 'estilista', nombre: 'Karla', genero: 'f', edad: 'joven', piel: '#dcae86', ojos: '#3a2416', pelo: { estilo: 'suelto', color: '#3a1d14' }, accesorios: ['aretes'],
    ropa: { tipo: 'vestido', color: '#e8493f', pantalon: '#e8493f', zapatos: '#f2c230', manga: 'corta' },
    voz: { voz: 'kokoro:ef_dora', tono: 1.8, velocidad: 1.12 }, subtitulo: '#FFC2DC' },
  oscar: { oficio: 'oficinista', nombre: 'Óscar', genero: 'm', edad: 'adulto', piel: '#cb9a70', complexion: 'medio', ojos: '#4a2c18', pelo: { estilo: 'corto', color: '#8f8a86' }, accesorios: ['barba', 'ojeras'],
    ropa: { tipo: 'camiseta', color: '#3aa66b', interior: '#f7cf2d', pantalon: '#4a5670', zapatos: '#5a3420', manga: 'corta' },
    voz: { voz: 'kokoro:em_alex', tono: 0, velocidad: 1.12 }, subtitulo: '#A8F0C0' },
  cajera: { oficio: 'cajera', nombre: 'La cajera', genero: 'f', edad: 'joven', piel: '#e0b48c', ojos: '#3a2416', pelo: { estilo: 'cola', color: '#2a1712' }, accesorios: ['aretes', 'lapiz_oreja'],
    ropa: { tipo: 'blusa', color: '#f07f2e', pantalon: '#2f4a6f' },
    voz: { voz: 'kokoro:ef_dora', tono: 2, velocidad: 1.1 }, subtitulo: '#FFD0A0' },
  senora: { oficio: 'jubilada', nombre: 'La señora de la preguntita', genero: 'f', edad: 'mayor', piel: '#c9976e', complexion: 'robusto', altura: 0.9, ojos: '#3a2416', pelo: { estilo: 'rizado', color: '#b9b2ae' }, accesorios: ['collar', 'aretes'],
    ropa: { tipo: 'vestido', color: '#e86aa0', pantalon: '#e86aa0', zapatos: '#5a3420', manga: 'corta' },
    voz: { voz: 'kokoro:ef_dora', tono: -2.5, velocidad: 1.05 }, subtitulo: '#FFC2DC' },
  cobrador: { oficio: 'cobrador', nombre: 'El cobrador', genero: 'm', edad: 'joven', piel: '#b98559', complexion: 'delgado', ojos: '#4a2c18', pelo: { estilo: 'corto', color: '#1d1210' }, accesorios: ['gorra_reves'], colores: { gorra_reves: '#d3392f' },
    ropa: { tipo: 'camiseta', color: '#f2b51d', interior: '#2a1a18', pantalon: '#3f6fa8', zapatos: '#ffffff', manga: 'corta' },
    voz: { voz: 'kokoro:em_alex', tono: 2.5, velocidad: 1.18 }, subtitulo: '#FFE27A' },
  rosa: { oficio: 'vendedora', nombre: 'Doña Rosa', genero: 'f', edad: 'mayor', piel: '#cf9d74', complexion: 'robusto', altura: 0.92, ojos: '#3a2416', pelo: { estilo: 'moño', color: '#6b5a55' }, accesorios: ['aretes'],
    ropa: { tipo: 'vestido', color: '#8d5bc2', pantalon: '#8d5bc2', zapatos: '#5a3420', manga: 'corta' },
    voz: { voz: 'kokoro:ef_dora', tono: -2, velocidad: 1.08 }, subtitulo: '#E3CCFF' },
  tono: { oficio: 'oficinista', nombre: 'Toño', genero: 'm', edad: 'adulto', piel: '#d4a67e', complexion: 'medio', ojos: '#4a2c18', pelo: { estilo: 'raya', color: '#3a2018' }, accesorios: ['corbata', 'lentes'], colores: { corbata: '#2f7fd1' },
    ropa: { tipo: 'camisa', color: '#ffffff', pantalon: '#5a4636', zapatos: '#2a1a18' },
    voz: { voz: 'kokoro:em_santa', tono: -1.5, velocidad: 1.1 }, subtitulo: '#9ED8FF' },
  nelson: { oficio: 'oficinista', nombre: 'Nelson', genero: 'm', edad: 'joven', piel: '#c99a72', complexion: 'delgado', ojos: '#4a2c18', pelo: { estilo: 'raya', color: '#20130f' }, accesorios: ['mochila', 'ojeras'], colores: { mochila: '#e8493f' },
    ropa: { tipo: 'camisa', color: '#8fd0ee', pantalon: '#3c4a63', zapatos: '#5a3420' },
    voz: { voz: 'kokoro:em_alex', tono: 1.5, velocidad: 1.1 }, subtitulo: '#9ED8FF' },
  jefe: { oficio: 'jefe', nombre: 'El licenciado', genero: 'm', edad: 'adulto', piel: '#dbb08a', complexion: 'robusto', ojos: '#3a2416', pelo: { estilo: 'calvo', color: '#3a2a24' }, accesorios: ['bigote', 'corbata', 'lentes'],
    ropa: { tipo: 'camisa', color: '#ffffff', pantalon: '#4a3b5c', zapatos: '#2a1a18' },
    voz: { voz: 'kokoro:em_santa', tono: -3, velocidad: 1.05 }, subtitulo: '#FFD9A0' },
  abuela: { oficio: 'jubilada', nombre: 'La abuela', genero: 'f', edad: 'mayor', piel: '#cf9d74', complexion: 'medio', altura: 0.84, ojos: '#3a2416', pelo: { estilo: 'moño', color: '#d9d4d0' }, accesorios: ['aretes', 'lentes_redondos'],
    ropa: { tipo: 'vestido', color: '#8d5bc2', pantalon: '#8d5bc2', zapatos: '#5a3420' },
    voz: { voz: 'kokoro:ef_dora', tono: -2, velocidad: 1 }, subtitulo: '#E3CCFF' },
  lupe: { oficio: 'cocinera', nombre: 'Lupe', genero: 'f', edad: 'adulto', piel: '#b98559', complexion: 'robusto', ojos: '#3a2416', pelo: { estilo: 'recogido', color: '#20130f' }, accesorios: ['panuelo', 'aretes'], colores: { panuelo: '#e8493f' },
    ropa: { tipo: 'delantal', color: '#f4f0e6', interior: '#23a6a6', pantalon: '#3f6fa8', zapatos: '#5a3420', manga: 'corta' },
    voz: { voz: 'kokoro:ef_dora', tono: 0, velocidad: 1.12 }, subtitulo: '#FFD0A0' },
  tulio: { oficio: 'jubilado', nombre: 'Don Tulio', genero: 'm', edad: 'mayor', piel: '#c79468', complexion: 'medio', ojos: '#4a2c18', pelo: { estilo: 'corto', color: '#d9d4d0' }, accesorios: ['sombrero', 'bigote'], colores: { sombrero: '#e2cfa0' },
    ropa: { tipo: 'camisa', color: '#6bb39a', pantalon: '#5a4636', zapatos: '#2a1a18', manga: 'corta' },
    voz: { voz: 'kokoro:em_santa', tono: -4, velocidad: 1.04 }, subtitulo: '#A8F0C0' },
  maritza: { oficio: 'maestra', nombre: 'Maritza', genero: 'f', edad: 'adulto', piel: '#dcae86', complexion: 'medio', ojos: '#3a2416', pelo: { estilo: 'flequillo', color: '#4a2418' }, accesorios: ['lentes', 'aretes'],
    ropa: { tipo: 'cardigan', color: '#2f7fd1', interior: '#ffe08a', pantalon: '#3c4a63', zapatos: '#5a3420' },
    voz: { voz: 'kokoro:ef_dora', tono: 0.6, velocidad: 1.08 }, subtitulo: '#BFE3FF' }
};

/* ---------- lo que combina el creador ---------- */
export const EDADES_CREAR = ['joven', 'adulto', 'mayor']; // sin menores: los sketches llevan doble sentido
const PIELES_C = ['#e0b48c', '#dcae86', '#d4a67e', '#cb9a70', '#c08a60', '#b98559', '#a8764c', '#8d5f3c'];
const COLORES = ['#2f7fd1', '#e8493f', '#3aa66b', '#f2b51d', '#8d5bc2', '#f07f2e', '#23a6a6', '#e86aa0', '#8fd0ee', '#f4f0e6', '#a3c644', '#7a4a2c'];
const PANTALONES = ['#3f6fa8', '#5a4636', '#3c4a63', '#4a5670', '#4a3b5c', '#2f4a3c'];
const ZAPATOS = ['#5a3420', '#2a1a18', '#ffffff', '#3a2a2a'];
const NEGROS = ['#1d1210', '#231510', '#3a2018', '#4a2418', '#2a1712'], CANAS = ['#d9d4d0', '#b9b2ae', '#8f8a86', '#6b5a55'];
const SUBTITULOS = ['#9ED8FF', '#FFC2DC', '#A8F0C0', '#E3CCFF', '#FFD0A0', '#C9F5F2', '#FFB3A8', '#D8F09A', '#F4F0E6'];
const PELO = {
  m: { joven: ['despeinado', 'corto', 'raya', 'rizado', 'rapado'], adulto: ['corto', 'raya', 'rizado', 'calvo', 'rapado'], mayor: ['corto', 'calvo', 'raya'] },
  f: { joven: ['suelto', 'cola', 'ondulado', 'flequillo', 'rizado'], adulto: ['recogido', 'ondulado', 'flequillo', 'cola', 'corto'], mayor: ['moño', 'corto', 'rizado', 'recogido'] }
};
const NOMBRES = { m: ['Beto', 'Neto', 'Rolando', 'Chus', 'Elmer', 'Mincho', 'Danilo', 'Fito'], f: ['Reina', 'Dunia', 'Suyapa', 'Nohemy', 'Xiomara', 'Lesbia', 'Yolani', 'Mirian'] };
// Kokoro solo tiene una voz femenina en español: a dos mujeres las distingue el tono
const VOCES = {
  m: { joven: [['em_alex', 1, 3], ['em_santa', 0.5, 2]], adulto: [['em_alex', -1.5, 0.5], ['em_santa', -2, 0]], mayor: [['em_santa', -4.5, -2.5], ['em_alex', -4, -2.5]] },
  f: { joven: [['ef_dora', 1.2, 3]], adulto: [['ef_dora', -0.8, 1]], mayor: [['ef_dora', -3.5, -1.5]] }
};
// Ropa y accesorios de cada oficio (m y f donde cambia). «fijo»: color de la ropa que hace reconocible el oficio
export const OFICIOS = {
  vendedor: { ropa: ['delantal'], acc: ['panuelo'] }, pulpero: { ropa: ['delantal'], acc: ['lapiz_oreja'] }, cocinero: { ropa: ['delantal'], acc: ['panuelo'], fijo: '#f4f0e6' },
  oficinista: { ropa: { m: ['camisa'], f: ['blusa', 'cardigan'] }, acc: { m: ['corbata'], f: ['aretes'] } }, cajero: { ropa: { m: ['camisa', 'chaleco'], f: ['blusa'] }, acc: ['lapiz_oreja'] },
  jefe: { ropa: { m: ['camisa', 'chaqueta'], f: ['chaqueta'] }, acc: { m: ['corbata', 'lentes'], f: ['collar', 'lentes'] } }, abogado: { ropa: ['chaqueta'], acc: { m: ['corbata'], f: ['collar'] } },
  maestro: { ropa: ['cardigan', 'sueter'], acc: ['lentes'] }, estudiante: { ropa: ['sudadera', 'camiseta'], acc: ['mochila'] }, guardia: { ropa: ['uniforme'], acc: ['gorra', 'radio_hombro'], fijo: '#3c4a63' },
  taxista: { ropa: ['camisa'], acc: ['gorra'] }, cobrador: { ropa: ['camiseta'], acc: ['gorra_reves'] }, repartidor: { ropa: ['camiseta'], acc: ['casco'] }, albañil: { ropa: ['camiseta', 'mezclilla'], acc: ['casco'] },
  medico: { ropa: ['bata'], acc: ['lentes'], fijo: '#f4f0e6' }, enfermero: { ropa: ['uniforme'], acc: ['reloj'], fijo: '#8fd0ee' }, agricultor: { ropa: ['camisa', 'mezclilla'], acc: ['sombrero'] }, mesero: { ropa: ['chaleco'], acc: ['reloj'] },
  estilista: { ropa: { m: ['camiseta'], f: ['vestido', 'blusa'] }, acc: { m: ['bigote'], f: ['aretes'] } }, barbero: { ropa: ['delantal'], acc: ['barba_corta'] }, jubilado: { ropa: { m: ['camisa', 'chaleco'], f: ['vestido', 'cardigan'] }, acc: { m: ['bigote'], f: ['lentes_redondos'] } },
  desempleado: { ropa: ['camiseta'], acc: [] }, casa: { ropa: { m: ['camiseta'], f: ['vestido', 'delantal'] }, acc: { m: [], f: ['tubos'] } }
};
const SIN_GENERO = { vendedora: 'vendedor', pulpera: 'pulpero', cocinera: 'cocinero', cajera: 'cajero', jefa: 'jefe', abogada: 'abogado', licenciado: 'jefe', licenciada: 'jefe', maestra: 'maestro', profesor: 'maestro', profesora: 'maestro', medica: 'medico', doctor: 'medico', doctora: 'medico', enfermera: 'enfermero', agricultora: 'agricultor', mesera: 'mesero', jubilada: 'jubilado', desempleada: 'desempleado', cobradora: 'cobrador', repartidora: 'repartidor', 'ama de casa': 'casa', 'albañila': 'albañil', barbera: 'barbero' };
const sinTilde = (s) => String(s || '').toLocaleLowerCase('es').replace(/[áéíóú]/g, (c) => 'aeiou'['áéíóú'.indexOf(c)]).trim();
export const oficioDe = (o) => { const s = sinTilde(o); return SIN_GENERO[s] || s; };

/* ---------- ¿se distinguen? ---------- */
const lejos = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
const CABEZA = ['gorra', 'gorra_reves', 'casco', 'sombrero', 'panuelo', 'tubos'];
const tocado = (p) => (p.accesorios || []).find((a) => CABEZA.includes(a)) || '';
const vozDe = (p) => (typeof p.voz === 'string' ? { voz: p.voz, tono: 0 } : { voz: p.voz?.voz || '', tono: p.voz?.tono || 0 });
export const mismaVoz = (a, b) => { const x = vozDe(a), y = vozDe(b); return !!x.voz && x.voz === y.voz && Math.abs(x.tono - y.tono) < 1.5; };
const mismoSubtitulo = (a, b) => !!a.subtitulo && !!b.subtitulo && lejos(a.subtitulo, b.subtitulo) < 40;
// Dos personajes se distinguen si la ropa es de otro color, la silueta de la cabeza cambia, y no comparten ni la voz ni
// el color del subtítulo. Devuelve lo que los confunde ([] = se distinguen)
export function confusiones(a, b) {
  const r = [];
  if (lejos(a.ropa?.color || '#3e4c63', b.ropa?.color || '#3e4c63') < 85) r.push('ropa');
  if ((a.genero || 'm') === (b.genero || 'm') && a.pelo?.estilo === b.pelo?.estilo && tocado(a) === tocado(b)) r.push('pelo');
  if (mismaVoz(a, b)) r.push('voz'); if (mismoSubtitulo(a, b)) r.push('subtítulo');
  return r;
}
export const distinguibles = (a, b) => !confusiones(a, b).length;

// Hay una sola voz de mujer y dos de hombre: si ya la usa otro, se corre el tono lo justo para que no suenen igual
function correrVoz(voz, otros) {
  for (const d of [0, 1.5, -1.5, 2, -2, 2.5, -2.5, 3, -3]) { const v = { ...voz, tono: +(voz.tono + d).toFixed(1) }; if (Math.abs(v.tono) <= 5 && !otros.some((o) => mismaVoz({ voz: v }, o))) return v; }
  return voz;
}

/* ---------- crear ---------- */
// rasgos: { genero: 'm'|'f', edad: joven|adulto|mayor, oficio, nombre } (lo que falte lo decide la semilla). ocupados: los
// demás personajes del guion. Determinista: con la misma semilla y los mismos rasgos sale siempre el mismo; solo si se
// confunde con uno de «ocupados» se prueba la combinación siguiente
export function crearPersonaje(rasgos = {}, { semilla = 'elenco', ocupados = [] } = {}) {
  let mejor = null;
  for (let k = 0; k < 80; k++) {
    const p = armar(rasgos, `${semilla}:${k}`, k < 20); p.voz = correrVoz(p.voz, ocupados); const malo = ocupados.reduce((s, o) => s + confusiones(p, o).length, 0);
    if (!malo) return p;
    if (!mejor || malo < mejor.malo) mejor = { p, malo };
  }
  return mejor.p;
}
// uniforme: respeta el color y el tocado propios del oficio; se sueltan si ya hay otro igual en la escena (dos guardias)
function armar(q, semilla, uniforme = true) {
  const r = azar(hash(semilla)); for (let i = 0; i < 3; i++) r();
  const de = (l) => l[Math.floor(r() * l.length)], entre = (a, b) => +(a + (b - a) * r()).toFixed(1);
  const genero = q.genero || de(['m', 'f']), edad = q.edad || de(EDADES_CREAR), f = genero === 'f', O = OFICIOS[oficioDe(q.oficio)];
  const por = (v) => (Array.isArray(v) ? v : v?.[genero] || []);
  const tipo = de(O ? por(O.ropa) : f ? ['blusa', 'vestido', 'camiseta'] : ['camiseta', 'camisa']);
  const color = (uniforme && O?.fijo) || de(COLORES), interior = de(COLORES.filter((c) => lejos(c, color) > 120)), pantalon = tipo === 'vestido' ? color : de(PANTALONES.filter((c) => lejos(c, color) > 40));
  const acc = new Set((O ? por(O.acc) : []).filter((a) => uniforme || !CABEZA.includes(a))); if (f) acc.add('aretes');
  let estilo = de(PELO[genero][edad]); if (acc.has('tubos')) estilo = 'corto';
  if (!f && !acc.has('bigote')) { const b = r(); if (b < 0.25) acc.add('bigote'); else if (b < 0.5 && edad !== 'mayor') acc.add('barba_corta'); }
  if (!acc.has('lentes') && !acc.has('lentes_redondos') && r() < 0.2) acc.add('lentes');
  const [voz, t0, t1] = de(VOCES[genero][edad]), colores = {};
  for (const a of ['panuelo', 'gorra_reves', 'mochila', 'corbata']) if (acc.has(a)) colores[a] = de(COLORES.filter((c) => lejos(c, color) > 120));
  if (acc.has('sombrero')) colores.sombrero = de(['#e2cfa0', '#8a5a34', '#f4f0e6']);
  return {
    nombre: q.nombre || de(NOMBRES[genero]), ...(q.oficio ? { oficio: q.oficio } : {}), genero, edad, piel: de(PIELES_C), complexion: de(['delgado', 'medio', 'medio', 'robusto']), altura: +((f ? 0.9 : 0.95) + r() * 0.08).toFixed(2), ojos: f ? '#3a2416' : '#4a2c18',
    pelo: { estilo, color: edad === 'mayor' ? de(CANAS) : de(NEGROS) },
    ropa: { tipo, color, interior, pantalon, zapatos: de(ZAPATOS), ...(['camiseta', 'delantal', 'vestido', 'uniforme'].includes(tipo) || (tipo === 'camisa' && r() < 0.4) ? { manga: 'corta' } : {}) },
    accesorios: [...acc], ...(Object.keys(colores).length ? { colores } : {}),
    voz: { voz: `kokoro:${voz}`, tono: entre(t0, t1), velocidad: +(edad === 'mayor' ? 1.03 + r() * 0.06 : 1.08 + r() * 0.07).toFixed(2) }, subtitulo: de(SUBTITULOS)
  };
}

/* ---------- del guion a personajes completos ---------- */
const mezclarDef = (base, extra) => { const o = structuredClone(base); for (const [k, v] of Object.entries(extra)) o[k] = v && typeof v === 'object' && !Array.isArray(v) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) ? { ...o[k], ...v } : v; return o; };
// Cambia en «g.personajes» cada { elenco } y { crear } por su descripción completa. Lo escrito a mano no se toca. A uno
// del catálogo se le respeta el aspecto; si comparte voz o color de subtítulo con otro del guion, se corre solo eso.
// Devuelve { errores, avisos }
export function resolverElenco(g) {
  const errores = [], avisos = [], P = g.personajes, listos = [];
  if (!P || typeof P !== 'object') return { errores, avisos };
  const ids = Object.keys(P), es = (id, k) => P[id] && typeof P[id] === 'object' && P[id][k] != null;
  for (const id of ids) if (P[id] && !es(id, 'elenco') && !es(id, 'crear')) listos.push(P[id]);
  for (const id of ids.filter((x) => es(x, 'elenco'))) {
    const { elenco, crear, ...extra } = P[id]; void crear;
    if (!Object.hasOwn(ELENCO, elenco)) { errores.push(`Personaje ${id}: «${elenco}» no está en el elenco (${Object.keys(ELENCO).join(', ')}).`); delete P[id].elenco; continue; }
    const p = mezclarDef(ELENCO[elenco], extra);
    if (!extra.subtitulo && listos.some((o) => mismoSubtitulo(p, o))) p.subtitulo = SUBTITULOS.find((s) => !listos.some((o) => mismoSubtitulo({ subtitulo: s }, o))) || p.subtitulo;
    if (!extra.voz && listos.some((o) => mismaVoz(p, o))) p.voz = correrVoz(p.voz, listos);
    const gemelo = listos.find((o) => { const c = confusiones(p, o); return c.includes('ropa') && c.includes('pelo'); });
    if (gemelo) avisos.push(`Personaje ${id}: se parece mucho a «${gemelo.nombre || '?'}» (misma ropa y mismo pelo); cambia uno o ponle otro color de ropa.`);
    P[id] = p; listos.push(p);
  }
  for (const id of ids.filter((x) => es(x, 'crear'))) {
    const { crear: pedido, ...extra } = P[id], q = pedido === true ? {} : pedido, donde = `Personaje ${id}`;
    if (typeof q !== 'object') { errores.push(`${donde}: «crear» lleva { genero, edad, oficio }.`); P[id] = extra; continue; }
    if (q.genero && !['m', 'f'].includes(q.genero)) errores.push(`${donde}: «genero» es m o f.`);
    if (q.edad && !EDADES_CREAR.includes(q.edad)) errores.push(`${donde}: «edad» es ${EDADES_CREAR.join(', ')} (los sketches no llevan menores).`);
    if (errores.some((e) => e.startsWith(donde))) { P[id] = extra; continue; }
    if (q.oficio && !OFICIOS[oficioDe(q.oficio)]) avisos.push(`${donde}: el oficio «${q.oficio}» no tiene ropa propia (hay ${Object.keys(OFICIOS).join(', ')}); sale con ropa de calle.`);
    const { semilla, ...rasgos } = q;
    P[id] = mezclarDef(crearPersonaje(rasgos, { semilla: semilla ?? `${g.slug || g.titulo || ''}:${id}`, ocupados: listos }), extra); listos.push(P[id]);
  }
  return { errores, avisos };
}
