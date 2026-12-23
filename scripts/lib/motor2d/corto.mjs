// Formato corto de sketch: el guion dice qué pasa («chepe (suplica): Doña Mirna, fíeme un cartón…») y este módulo pone lo
// demás: lugar de cada quien, cámara, poses, caras, reacciones, pausas, zoom al giro y al remate y sonidos. El resultado es
// un guion detallado normal, que valida y renderiza el mismo motor. Documentación: docs/motor-2d.md («Formato corto»).
//   { "tipo": "sketch", "titulo", "gancho", "descripcion", "fondo": "pulperia", "personajes": ["chepe", "mirna"], "lineas": ["chepe (suplica): …"] }
// Determinista: el mismo guion da siempre el mismo video.
import { FONDOS } from './fondos.mjs';
import { OBJETOS_MANO } from './comedia.mjs';
import { CICLOS } from './poses.mjs';
import { resolverElenco, oficioDe } from './elenco.mjs';
import { azar, hash, H } from './util.mjs';
import { PLANOS } from './guion.mjs';

export const HASHTAGS_SKETCH = ['honduras', 'humorcatracho', 'catrachos', 'comedia', 'sketch'];
const PRONUNCIAR = { like: 'laik' };

/* ---------- intenciones ---------- */
// expr, pose: de dónde se elige la cara y el gesto de quien habla · mira: a quién mira ('otro' por defecto) · plano: el que
// pide la línea · t: semitonos que cambia la voz · golpe: lo que pasa en la palabra marcada con *asteriscos* (o la última)
// oye: cara de quien escucha (y lo que le sale en la cabeza) · beat: si la línea merece una pausa cómica después
export const INTENCIONES = {
  explica: { expr: ['inocente', 'sonrisa'], pose: ['gesticular', 'pecho'], oye: { expr: ['seco', 'incredulo'] } },
  saludo: { expr: ['sonrisa'], pose: ['saludar'], plano: 'amplio', oye: { expr: ['sonrisa', 'seco'] } },
  pregunta: { expr: ['incredulo', 'confundido'], pose: ['a_mi_que', 'pensar', 'manos_cintura'], oye: { expr: ['inocente', 'seco'] } },
  suplica: { expr: ['inocente', 'pena'], pose: ['rogar', 'pecho'], oye: { expr: ['seco', 'incredulo'] } },
  cuenta: { expr: ['seco'], pose: ['revisar', 'gesticular'], golpe: { sonido: ['caja', 'plop'] }, oye: { expr: ['culpa', 'inocente'] } },
  excusa: { expr: ['inocente', 'culpa'], pose: ['pecho', 'gesticular', 'a_mi_que'], golpe: { mira: 'camara', sonido: ['plop'] }, oye: { expr: ['incredulo'] }, beat: 'grillitos' },
  mentira: { expr: ['inocente'], pose: ['pecho', 'gesticular'], golpe: { expr: 'culpa', mira: 'camara', emote: 'gota', sonido: ['plop'] }, oye: { expr: ['incredulo'] }, beat: 'grillitos' },
  descaro: { expr: ['descaro'], pose: ['a_mi_que', 'manos_cintura', 'dedo_arriba'], golpe: { mira: 'camara' }, oye: { expr: ['incredulo', 'reclamo'] }, beat: 'grillitos' },
  reclamo: { expr: ['reclamo'], pose: ['reclamar', 'manos_cintura', 'brazos_abiertos'], golpe: { emote: 'enojo', sonido: ['impacto'] }, oye: { expr: ['inocente', 'culpa'] } },
  furia: { expr: ['furia'], pose: ['reclamar', 'brazos_abiertos'], t: 1, golpe: { sonido: ['impacto'] }, oye: { expr: ['susto', 'culpa'] } },
  amenaza: { expr: ['furia', 'seco'], pose: ['negar', 'reclamar'], plano: 'primer', golpe: { sonido: ['impacto', 'tantan'] }, oye: { expr: ['susto'], emote: 'gota' } },
  sorpresa: { expr: ['asombro'], pose: ['brazos_abiertos', 'a_mi_que'], plano: 'primer', t: 1, inicio: { efecto: 'rayas', sonido: 'impacto' }, oye: { expr: ['culpa', 'seco'] } },
  susto: { expr: ['susto'], pose: ['asustado', 'a_mi_que'], t: 1, inicio: { emote: 'sorpresa', sonido: 'resorte' }, oye: { expr: ['incredulo'] } },
  duda: { expr: ['confundido', 'pensativo'], pose: ['pensar', 'a_mi_que'], golpe: { emote: 'duda' }, oye: { expr: ['seco'] } },
  sospecha: { expr: ['incredulo'], pose: ['manos_cintura', 'brazos_cruzados'], plano: 'primer', oye: { expr: ['culpa'], emote: 'gota' } },
  seco: { expr: ['seco'], pose: ['manos_cintura', 'brazos_cruzados', 'de_pie'], t: -0.5, oye: { expr: ['incredulo', 'culpa'] } },
  orgullo: { expr: ['orgullo', 'descaro'], pose: ['pecho', 'manos_cintura'], golpe: { sonido: ['brillo'] }, oye: { expr: ['incredulo', 'seco'] } },
  culpa: { expr: ['culpa'], pose: ['a_mi_que', 'manos_bolsillos', 'pecho'], inicio: { emote: 'gota' }, oye: { expr: ['incredulo', 'reclamo'] }, beat: 'grillitos' },
  picaro: { expr: ['picaro'], pose: ['dedo_arriba', 'manos_cintura', 'secreto'], golpe: { expr: 'guino', mira: 'camara' }, oye: { expr: ['asombro', 'incredulo'] }, beat: 'plop' },
  secreto: { expr: ['picaro', 'culpa'], pose: ['secreto'], t: -0.5, oye: { expr: ['asombro', 'pensativo'] } },
  burla: { expr: ['carcajada', 'picaro'], pose: ['señalar', 'manos_cintura'], golpe: { sonido: ['plop'] }, oye: { expr: ['seco', 'pena'] } },
  pena: { expr: ['pena'], pose: ['a_mi_que', 'pecho'], t: -0.5, oye: { expr: ['pena', 'incredulo'] } },
  alivio: { expr: ['alivio', 'sonrisa'], pose: ['pecho'], oye: { expr: ['seco'] } },
  idea: { expr: ['asombro', 'picaro'], pose: ['dedo_arriba'], inicio: { emote: 'idea', sonido: 'campanita' }, oye: { expr: ['incredulo'] } },
  orden: { expr: ['seco', 'decidido'], pose: ['señalar', 'dedo_arriba'], oye: { expr: ['incredulo', 'pena'] } },
  pedir: { expr: ['picaro', 'descaro'], pose: ['secreto'], mira: 'camara', plano: 'busto', palabra: 'like', golpe: { expr: 'guino', sonido: ['campanita'] }, oye: { expr: ['incredulo', 'seco'] } }
};
const ALIAS = { ruego: 'suplica', pide: 'suplica', enojo: 'reclamo', regano: 'reclamo', grito: 'furia', ironia: 'seco', presume: 'orgullo', verguenza: 'culpa', nervios: 'culpa', chisme: 'secreto', coqueteo: 'picaro', tristeza: 'pena', like: 'pedir', lista: 'cuenta', responde: 'explica', dice: 'explica' };
const PLANOS_MANO = ['dos', 'busto', 'primer', 'medio', 'completo', 'general', 'detalle'];

/* ---------- lugar de cada personaje en cada fondo ---------- */
// x, z de cada puesto; «de»: oficios que van ahí aunque hablen después (la pulpera, detrás del mostrador). barra: va agarrado
const FRENTE = { 1: [[0.5, 0.1]], 2: [[0.27, 0.1], [0.73, 0.12]], 3: [[0.2, 0.1], [0.51, 0.24], [0.82, 0.12]], 4: [[0.14, 0.08], [0.38, 0.26], [0.62, 0.1], [0.86, 0.26]] };
const LUGARES = {
  pulperia: { casa: { x: 0.7, z: 0.5, de: ['pulpero', 'vendedor', 'cajero'] }, otros: { 1: [[0.25, 0.12]], 2: [[0.12, 0.2], [0.39, 0.08]], 3: [[0.08, 0.24], [0.28, 0.08], [0.48, 0.2]] } },
  banco: { casa: { x: 0.68, z: 0.62, de: ['cajero', 'jefe', 'oficinista'] }, otros: { 1: [[0.3, 0.16]], 2: [[0.13, 0.1], [0.4, 0.22]], 3: [[0.08, 0.1], [0.26, 0.24], [0.45, 0.12]] } },
  oficina_dia: { casa: { x: 0.76, z: 0.28, de: ['jefe', 'abogado'] }, otros: { 1: [[0.33, 0.18]], 2: [[0.24, 0.2], [0.5, 0.08]], 3: [[0.14, 0.24], [0.34, 0.08], [0.54, 0.2]] } }
};
for (const f of ['puesto_baleadas', 'puesto_frutas']) LUGARES[f] = { ...LUGARES.pulperia, casa: { ...LUGARES.pulperia.casa, de: ['vendedor', 'cocinero', 'pulpero'] } };
const BUS = [[0.24, 0.08, false], [0.47, 0.2, true], [0.76, 0.22, true], [0.93, 0.5, true]];
// Letreros del fondo que la etiqueta del gancho (y 195–365 en pantalla) taparía a medias en la primera toma: «baja», la
// toma baja y el letrero (que empieza en ese y) queda entre la etiqueta y las cabezas; «sube», termina en ese y y queda encima
const LETRERO = { pulperia: { baja: 462 }, puesto_baleadas: { baja: 462 }, puesto_frutas: { baja: 462 }, oficina_dia: { sube: 530 } };
const libra = (fondo, plano) => { const l = LETRERO[fondo], z = PLANOS[plano]; return l && z < 1.5 ? { y: +(((l.baja ?? l.sube) + (H / 2 - (l.baja ? 400 : 196)) / z) / H).toFixed(4) } : {}; };
const FUERTES = new Set(['reclamar', 'brazos_abiertos', 'negar', 'señalar', 'manos_cintura']);

const sinTilde = (s) => s.toLocaleLowerCase('es').replace(/[áéíóúñ]/g, (c) => 'aeioun'['áéíóúñ'.indexOf(c)]);
const limpia = (w) => String(w).toLocaleLowerCase('es').replace(/[^\p{L}\p{N}]/gu, '');
const palabras = (s) => String(s).trim().split(/\s+/).filter(Boolean);
const silabas = (w) => Math.max(1, (limpia(w).match(/[aeiouáéíóúü]+/g) || []).length);
// Momento de la palabra n de un texto: «@palabra» si es la primera vez que sale; si no, el porcentaje por sílabas
function momento(texto, n) {
  const ws = palabras(texto), w = limpia(ws[n]); if (w && ws.findIndex((x) => limpia(x) === w) === n) return `@${w}`;
  const pesos = ws.map((x) => silabas(x) + 0.4), tot = pesos.reduce((a, b) => a + b, 0); return `${Math.round((100 * pesos.slice(0, n).reduce((a, b) => a + b, 0)) / tot)}%`;
}

/* ---------- leer una línea ---------- */
// «quien (intención, modificadores): texto con *golpe*» · «pausa» o «pausa 0.8» · { "linea": "…", …ajustes } · o una línea detallada
export const esCorta = (l) => typeof l === 'string' || (!!l && typeof l === 'object' && (l.linea != null || l.intencion != null));
function leer(l, donde, E, cast) {
  const base = typeof l === 'string' ? { linea: l } : l, { linea, intencion, ...ajuste } = base;
  let s = linea;
  if (s == null) s = `${ajuste.quien || '?'} (${intencion}): ${ajuste.texto || ''}`;
  const pausa = /^\s*pausa(?:\s+([\d.]+))?\s*$/i.exec(s); if (pausa) return { silencio: Number(pausa[1]) || 0.7, ajuste };
  const m = /^\s*([\p{L}\p{N}_-]+)\s*(?:\(([^)]*)\))?\s*:\s*(.+)$/su.exec(s);
  if (!m) { E.push(`${donde}: «${s}» no tiene la forma «personaje (intención): texto».`); return null; }
  const o = { quien: m[1], texto: '', ajuste }; delete ajuste.quien; delete ajuste.texto;
  if (!cast.has(o.quien)) { E.push(`${donde}: «${o.quien}» no está en «personajes» (${[...cast].join(', ')}).`); return null; }
  const ws = palabras(m[3]), g = ws.findIndex((w) => /\*[^*]+\*?/.test(w)); o.texto = ws.join(' ').replace(/\*/g, ''); if (g >= 0) o.golpe = g;
  for (const parte of (m[2] || '').split(',').map((x) => x.trim()).filter(Boolean)) {
    const p = sinTilde(parte), [k, ...r] = parte.split(/\s+/), v = r.join(' '), int = ALIAS[p] || p;
    if (int === 'remate' || int === 'giro') o[int] = true;
    else if (INTENCIONES[int]) { if (o.int) E.push(`${donde}: lleva dos intenciones (${o.int} y ${int}); deja una.`); o.int = int; }
    else if (k === 'a' && v) { if (!cast.has(v)) E.push(`${donde}: le habla a «${v}», que no está en «personajes».`); else o.a = v; }
    else if (k === 'con' && v) { if (!OBJETOS_MANO.includes(v)) E.push(`${donde}: «con ${v}»: en la mano van ${OBJETOS_MANO.join(', ')}.`); else o.con = v; }
    else if (k === 'entra' || k === 'sale') { if (v && !['izq', 'der'].includes(v)) E.push(`${donde}: «${parte}» es ${k} izq o ${k} der.`); o[k] = v || true; }
    else if (p === 'por telefono') o.telefono = true; else if (p === 'fuera') o.fuera = true;
    else if (PLANOS_MANO.includes(p)) o.plano = p; else if (k === 'pausa' && Number(v) > 0) o.pausa = Number(v);
    else E.push(`${donde}: «${parte}» no es una intención (${Object.keys(INTENCIONES).join(', ')}, giro, remate) ni un modificador (a, con, entra, sale, por telefono, fuera, pausa o un plano).`);
  }
  if (!o.int) o.int = /\?["»”)]?$/.test(o.texto) ? 'pregunta' : o.remate ? 'descaro' : o.giro ? 'seco' : /(?<!\p{L})like(?!\p{L})/iu.test(o.texto) ? 'pedir' : 'explica';
  return o;
}

/* ---------- dirigir una escena ---------- */
function dirigir(es, g, donde, { ultima, r }) {
  const E = g._errores, A = g._avisos, P = g.personajes, cast = new Set(Object.keys(P)), F = FONDOS[es.fondo], bus = es.fondo === 'bus';
  const leidas = es.lineas.map((l, i) => (esCorta(l) ? leer(l, `${donde}, línea ${i + 1}`, E, cast) : { detallada: l })).filter(Boolean);
  const { lineas: _l, personajes: _p, actores: aMano = [], camara: camMano, ...resto } = es; void _l; void _p;
  const de = (l) => l[Math.floor(r() * l.length)];

  // Quién está en escena, en orden de aparición, y su puesto
  const porTel = new Set(leidas.filter((l) => l.telefono).map((l) => l.quien)), tel = porTel.size > 0;
  const hablan = [...new Set(leidas.map((l) => l.quien || l.detallada?.quien).filter((q) => q && P[q]))], mudos = es.personajes || (g._unaEscena ? [...cast] : []);
  const ids = [...new Set([...hablan, ...mudos, ...aMano.map((a) => a.id)])].filter((id) => P[id] && !porTel.has(id));
  const L = LUGARES[es.fondo], casa = L && (ids.find((id) => P[id].puesto === 'casa') || ids.find((id) => L.casa.de.includes(oficioDe(P[id].oficio)))), visita = ids.filter((id) => id !== casa), sitio = {};
  if (casa) sitio[casa] = { x: L.casa.x, z: L.casa.z };
  const lista = bus ? BUS : casa && L.otros[visita.length] ? L.otros[visita.length] : FRENTE[Math.min(4, visita.length)] || [];
  if (visita.length > lista.length) A.push(`${donde}: hay ${ids.length} personajes; el formato corto acomoda hasta ${lista.length + (casa ? 1 : 0)}. Ponle x y z a los demás en «actores».`);
  visita.forEach((id, i) => { const [x, z, barra] = lista[i] || [0.5, 0.6]; sitio[id] = { x, z, barra }; });
  for (const id of ids) { // el puesto a mano: un punto del fondo («puesto»: "puerta") o x y z en «actores»
    const pt = F?.puntos?.[P[id].puesto], a = aMano.find((x) => x.id === id) || {}; if (pt) sitio[id] = { x: pt[0], z: pt[1] };
    if (typeof a.x === 'number') sitio[id].x = a.x; else if (F?.puntos?.[a.x]) { sitio[id].x = F.puntos[a.x][0]; sitio[id].z = F.puntos[a.x][1]; } if (a.z != null) sitio[id].z = a.z;
  }
  const X = (id) => sitio[id]?.x ?? 0.5, lado = (id, otro) => (X(otro) >= X(id) ? 'der' : 'izq'), fuera = new Set(), enPantalla = () => ids.filter((id) => !fuera.has(id));

  // Gestos posibles según el lugar: en el bus se agarran de la barra; por teléfono, el celular en la oreja
  const gesto = (id, pose) => (tel ? (FUERTES.has(pose) ? 'al_oido_reclamo' : 'al_oido') : sitio[id]?.barra && !['secreto', 'mostrar', 'revisar', 'boca_tapada'].includes(pose) ? (FUERTES.has(pose) ? 'de_la_barra_grito' : 'de_la_barra') : pose);
  const REPOSO = { reclamo: ['manos_cintura', 'brazos_cruzados'], incredulo: ['brazos_cruzados', 'manos_cintura'], seco: ['manos_cintura', 'de_pie'], culpa: ['manos_bolsillos', 'boca_tapada'], pena: ['de_pie'], susto: ['de_pie', 'encogido'], asombro: ['de_pie', 'a_mi_que'] };
  const pose = {}, mano = {}, dicho = {};
  const ponPose = (id, lista) => { const l = lista.filter((p) => p !== dicho[id]), p = de(l.length ? l : lista); dicho[id] = p; pose[id] = gesto(id, p); return pose[id]; };
  const usados = []; const suena = (l) => { const l2 = l.filter((s) => !usados.slice(-3).includes(s)), s = de(l2.length ? l2 : l); usados.push(s); return s; };

  // Cámara: nunca dos veces seguidas el mismo encuadre; cada tres cortes, un plano abierto para ubicarse
  let cam = null, cerrados = 0;
  // El temblor de cámara enseña el borde del dibujo si la toma ya llega a él: abierta o con alguien pegado a un lado
  const temblor = (plano, a) => (!['busto', 'primer', 'detalle'].includes(plano) || X(a) < 0.3 || X(a) > 0.7 ? { temblor: 0 } : bus ? { temblor: 1.2 } : {}), toma = (plano, a, con) => { cam = { plano, a, con }; cerrados = ['dos', 'completo', 'medio'].includes(plano) ? 0 : cerrados + 1; return { plano, a, ...(con ? { con } : {}), dur: 0, ...temblor(plano, a) }; };
  const abierto = (a, b) => {
    const en = enPantalla().sort((p, q) => X(p) - X(q)); if (en.length < 2) return toma('medio', en[0] || a);
    const [i, d] = b && b !== a && en.includes(b) && en.includes(a) ? [a, b].sort((p, q) => X(p) - X(q)) : [en[0], en.at(-1)];
    return toma(Math.abs(X(d) - X(i)) <= 0.5 ? 'dos' : 'completo', i, d);
  };
  const cerca = (id, pide) => { let p = pide || 'busto'; if (cam && !cam.con && cam.a === id && cam.plano === p) p = p === 'busto' ? 'primer' : 'busto'; return toma(p, id); };

  // Pausas cómicas: las que caben sin pasar de ~37 s (el giro y el remate siempre llevan la suya)
  const dura = leidas.reduce((s, l) => { if (l.silencio) return s + l.silencio; const t = l.texto || l.detallada?.texto; return s + (l.detallada?.silencio || 0) + (t ? palabras(t).length * 0.31 / (P[l.quien]?.voz?.velocidad || 1.1) + 0.41 : 0) + (l.giro ? 0.75 : 0); }, 1);
  const candidatas = leidas.map((l, i) => i).filter((i) => { const l = leidas[i], n = leidas[i + 1]; return l.int && INTENCIONES[l.int].beat && !l.giro && !l.remate && l.pausa == null && i > 0 && i < leidas.length - 2 && n && !n.silencio && !n.detallada?.silencio && n.int !== 'pedir'; });
  const cupo = g._unaEscena ? Math.max(0, Math.min(3, Math.floor((37 - dura) / 0.6))) : 1, beats = new Set();
  for (const i of candidatas) if (beats.size < cupo && !beats.has(i - 1)) beats.add(i);

  // Estado inicial: todos en su puesto, viendo a quien habla primero
  const primero = hablan.find((q) => ids.includes(q)) || ids[0], segundo = ids.find((id) => id !== primero);
  const actores = ids.map((id) => {
    const m = aMano.find((a) => a.id === id) || {}, otro = id === primero ? segundo : primero, l0 = leidas.find((l) => l.quien === id), rep = P[id].lleva ? ['mostrar'] : REPOSO.seco;
    const entra = l0?.entra && (l0.entra === true ? (X(id) < 0.5 ? 'izq' : 'der') : l0.entra), p0 = id === primero && leidas[0].quien === id ? INTENCIONES[leidas[0].int].pose : rep;
    if (entra) fuera.add(id); if (P[id].lleva) mano[id] = P[id].lleva;
    return { id, x: entra ? (entra === 'izq' ? -0.2 : 1.2) : X(id), z: sitio[id].z, pose: ponPose(id, p0), expresion: id === primero ? INTENCIONES[leidas[0]?.int]?.expr[0] || 'neutral' : 'seco', mira: otro ? lado(id, otro) : 'der', mirada: otro || 'camara', ...(mano[id] ? { objeto: mano[id] } : bus ? { objeto: 'nada' } : {}), ...m, ...(m.x != null && !entra ? { x: m.x } : {}) };
  });

  const lineas = []; let ultimoOye = segundo;
  const pausa = (dur, quien, { sonido, expr, emote, todos } = {}) => {
    const ac = []; if (sonido) ac.push({ en: 0, sonido, ...(sonido === 'grillitos' ? { dur } : {}) });
    if (quien && ids.includes(quien)) ac.push({ en: 0, camara: cerca(quien, 'primer'), quien, ...(expr ? { expresion: expr } : {}), mirada: 'camara' });
    if (emote && quien) ac.push({ en: 0.1, quien, emote, dur }); if (todos) for (const id of enPantalla()) if (id !== quien) ac.push({ en: 0, quien: id, mirada: 'camara', expresion: 'seco' });
    return { silencio: dur, acciones: ac };
  };
  leidas.forEach((l, i) => {
    if (l.detallada) { lineas.push(l.detallada); cam = null; if (l.detallada.quien) ultimoOye = l.detallada.quien; return; }
    if (l.silencio) { const p = pausa(l.silencio, enPantalla().includes(ultimoOye) ? ultimoOye : enPantalla()[0], { sonido: suena(['grillitos', 'plop']), expr: 'seco' }); lineas.push({ ...p, ...l.ajuste, acciones: [...p.acciones, ...(l.ajuste.acciones || [])] }); return; }
    const I = INTENCIONES[l.int], q = l.quien, lejos = porTel.has(q) || l.fuera, fin = ultima && i === leidas.length - 1, remate = l.remate || fin, ws = palabras(l.texto), ac = [];
    const aj = l.ajuste, corto = {}; for (const k of ['pose', 'expresion', 'mirada', 'objeto']) if (aj[k] !== undefined) { corto[k] = aj[k]; delete aj[k]; }
    const entra = l.entra && fuera.has(q); if (l.entra) fuera.delete(q);
    // A quién le habla: a quien diga la línea, al último que habló con él o al siguiente que conteste
    const previo = [...leidas.slice(0, i)].reverse().map((x) => x.quien).find((x) => x && x !== q), sigue = leidas.slice(i + 1).map((x) => x.quien).find((x) => x && x !== q);
    const otro = l.a || previo || sigue || ids.find((x) => x !== q), oye = [otro, ...enPantalla()].find((x) => x && x !== q && enPantalla().includes(x)); ultimoOye = oye || q;
    const marca = l.golpe ?? (I.palabra ? Math.max(0, ws.findIndex((w) => limpia(w) === I.palabra)) : ws.length - 1), cuando = momento(l.texto, marca);
    // Encuadre
    let c;
    if (l.plano) c = l.plano === 'dos' || l.plano === 'completo' ? toma(l.plano, q, oye) : toma(l.plano, lejos ? oye : q);
    else if (i === 0 || entra || l.sale) c = abierto(q, i === 0 ? null : oye);
    else if (lejos) c = cam?.plano === 'medio' ? cerca(oye) : cerrados >= 2 ? abierto(oye) : cerca(oye, 'primer');
    else if (I.plano === 'primer' || I.plano === 'busto') c = cerca(q, I.plano);
    else if (I.plano === 'amplio' || cerrados >= 2 || (remate && cerrados > 0)) c = abierto(q, oye);
    else c = cerca(q);
    if (i === 0) c = { ...c, acercar: 0.25, ...libra(es.fondo, c.plano) };
    // Quien habla
    if (!lejos) {
      const lleva = l.con || (P[q].lleva ?? null), suelta = !l.con && mano[q] && mano[q] !== P[q].lleva; if (l.con) mano[q] = l.con; else if (suelta) mano[q] = P[q].lleva || null;
      const p = l.con ? (pose[q] = l.int === 'cuenta' || l.int === 'duda' ? 'revisar' : 'mostrar') : ponPose(q, I.pose), mira = I.mira || (oye || otro ? (enPantalla().includes(otro) ? otro : tel ? 'frente' : oye || 'camara') : 'camara');
      const yo = { quien: q, expresion: de(I.expr), pose: p, mirada: l.int === 'cuenta' && lleva ? 'abajo' : mira, ...(oye && !tel ? { mira: lado(q, oye) } : {}), ...(l.con || suelta ? { objeto: mano[q] || 'nada' } : {}), ...corto };
      if (entra) ac.push({ en: 0, camara: c }, { en: -0.05, ...yo, mira: undefined, a: X(q), pose: 'correr', luego: yo.pose, velocidad: 0.7, sonido: 'zas' });
      else ac.push({ en: 0, camara: c, ...yo });
      if (I.inicio) ac.push({ en: 0.05, quien: q, ...(I.inicio.emote ? { emote: I.inicio.emote, dur: 1.2 } : {}), ...(I.inicio.efecto ? { efecto: I.inicio.efecto, dur: 0.6 } : {}), ...(I.inicio.sonido ? { sonido: suena([I.inicio.sonido]) } : {}) });
      const G = I.golpe; if (G && !(remate && G.sonido)) ac.push({ en: cuando, quien: q, ...(G.expr ? { expresion: G.expr } : {}), ...(G.mira && !remate ? { mirada: G.mira } : {}), ...(G.emote ? { emote: G.emote, dur: 1.2 } : {}), ...(G.sonido ? { sonido: suena(G.sonido) } : {}) });
    } else ac.push({ en: 0, camara: c });
    if (lejos && !lineas.some((x) => x.filtro)) ac.push({ en: -0.05, sonido: 'vibra' });
    // Quien escucha: cara de lo que oye; si estaba a media seña, la suelta
    if (oye) {
      const cara = de(I.oye.expr), quieta = !mano[oye] && (CICLOS[pose[oye]] || FUERTES.has(pose[oye]));
      const p = quieta ? ponPose(oye, REPOSO[cara] || REPOSO.seco) : null;
      ac.push({ en: lejos ? 0.1 : 0.15, quien: oye, expresion: cara, mirada: enPantalla().includes(q) ? q : 'frente', ...(enPantalla().includes(q) ? { mira: lado(oye, q) } : {}), ...(p ? { pose: p } : {}) });
      if (I.oye.emote) ac.push({ en: cuando, quien: oye, emote: I.oye.emote, dur: 1.2 });
    }
    // Línea larga: un corte a mitad, en la puntuación más cercana al centro
    if (ws.length >= 11 && !l.plano && i > 0) {
      const cortes = ws.map((w, k) => (/[.,;:!?…]$/.test(w) && k + 1 < ws.length ? k + 1 : 0)).filter((k) => k >= 4 && ws.length - k >= 2), k = cortes.sort((a, b) => Math.abs(a - ws.length * 0.55) - Math.abs(b - ws.length * 0.55))[0] || Math.round(ws.length * 0.55);
      ac.push({ en: momento(l.texto, k), camara: lejos ? cerca(oye) : cam.con ? cerca(q) : oye && !remate && l.int !== 'pedir' ? abierto(q, oye) : cerca(q) });
    }
    if (l.sale) { const s = l.sale === true ? (X(q) < 0.5 ? 'izq' : 'der') : l.sale; ac.push({ en: 'fin', quien: q, sale: s, pose: 'correr', velocidad: 1.2, sonido: 'zas' }); }
    if (remate) ac.push({ en: 'fin', sonido: ['pena', 'culpa'].includes(l.int) ? 'trombon' : 'redoble' });
    const { acciones: extra = [], camara: camA, ...campos } = aj; if (camA) ac.find((x) => x.camara).camara = { dur: 0, ...camA };
    lineas.push({ quien: q, texto: l.texto, ...(lejos ? { fuera: true, ...(l.telefono ? { filtro: 'telefono' } : {}) } : {}), ...(I.t ? { tono: I.t } : {}), ...(remate ? { antes: 0.12 } : {}), ...(remate || l.giro ? { pausa: 0 } : l.pausa != null ? { pausa: l.pausa } : {}), ...campos, acciones: [...ac.map((x) => JSON.parse(JSON.stringify(x))), ...extra] });
    if (l.sale) fuera.add(q);
    // Lo que sigue a la línea
    if (l.giro && !fin) { const v = oye || q; lineas.push({ silencio: 0.75, acciones: [{ en: 0, sonido: 'rayon' }, { en: 0, camara: abierto(q, oye) }, { en: 0.12, efecto: 'zoom_seco', quien: v, nivel: 2.7, sonido: 'impacto' }, { en: 0.12, quien: v, expresion: 'asombro', mirada: 'camara' }] }); cam = { plano: 'primer', a: v }; cerrados = 1; }
    else if (remate) {
      const v = oye || q, cara = v === q ? 'guino' : de(I.oye.expr.includes('susto') ? ['susto'] : ['asombro', 'seco', 'incredulo']);
      lineas.push({ silencio: fin ? 1.1 : 0.7, acciones: [{ en: 0, camara: abierto(v, l.sale ? null : q) }, { en: 0.15, efecto: 'zoom_seco', quien: v, nivel: 2.5, golpes: fin ? 2 : 1 }, { en: 0.1, quien: v, expresion: cara, mirada: 'camara' }, ...enPantalla().filter((id) => id !== v && id !== q).map((id) => ({ en: 0, quien: id, expresion: 'seco', mirada: 'camara' }))] }); cam = { plano: 'primer', a: v }; cerrados = 1;
    } else if (beats.has(i)) lineas.push(pausa(0.6, oye || q, { sonido: suena([I.beat, 'plop']), expr: de(['seco', 'incredulo']) }));
  });
  // Una toma igual a la anterior no es un corte: se quita (después de un zoom seco sí hace falta, para volver)
  let previa = null;
  for (const l of lineas) for (const a of l.acciones || []) {
    if (a.efecto === 'zoom_seco') previa = null;
    if (!a.camara) continue;
    const k = `${a.camara.plano}:${a.camara.a}:${a.camara.con || ''}`; if (k === previa) delete a.camara; else previa = k;
  }
  for (const l of lineas) if (l.acciones) l.acciones = l.acciones.filter((a) => Object.keys(a).some((k) => k !== 'en'));
  if (ultima && !leidas.some((l) => l.giro)) A.push(`${donde}: ninguna línea lleva «giro»; márcalo para que el motor pare la música y haga el zoom.`);
  const camara0 = camMano || (leidas[0] && !leidas[0].detallada ? undefined : { plano: 'completo', a: primero, ...(segundo ? { con: segundo } : {}) });
  // Nadie va acostado: la cama se dibuja detrás de todos
  const cama = es.fondo === 'cuarto_dia' && !(resto.objetos || []).some((o) => o.id === 'cama_tigre') ? { objetos: [{ id: 'cama_tigre', delante: false }, ...(resto.objetos || [])] } : {};
  return { ...(F && !F.claro ? { oscuridad: 0, dia: true, niebla: 0 } : {}), musica: 0.5, ...resto, ...cama, actores, camara: camara0 || lineas[0].acciones.find((a) => a.camara).camara, lineas };
}

/* ---------- entrada ---------- */
// Completa un guion recién leído (lo llama cargar() en guion.mjs): resuelve el elenco y, si está en formato corto, lo
// convierte en uno detallado. Un guion detallado sin «elenco» ni «crear» sale igual que entró
export function expandir(g) {
  const corta = (e) => Array.isArray(e?.lineas) && e.lineas.some(esCorta), escenas = g.escenas || (g.lineas ? [{ lineas: g.lineas }] : []), hay = g.tipo === 'sketch' && !g.episodios && escenas.some(corta);
  if (Array.isArray(g.personajes)) g.personajes = Object.fromEntries(g.personajes.map((id) => [id, { elenco: id }]));
  const usa = Object.values(g.personajes || {}).some((p) => p && (p.elenco != null || p.crear != null));
  if (!hay && !usa) return g;
  const { errores, avisos } = resolverElenco(g); g._errores = errores; g._avisos = avisos;
  if (!hay) return g;
  if (!g.personajes || typeof g.personajes !== 'object') { g._errores.push('Falta «personajes» (una lista de ids del elenco o { id: { crear | elenco } }).'); g.personajes = {}; }
  const r = azar(hash(g.slug || g.titulo || 'sketch')); g._unaEscena = escenas.length === 1;
  g.pronunciar = { ...PRONUNCIAR, ...(g.pronunciar || {}) }; g.hashtags ||= HASHTAGS_SKETCH; g.ganchoDur ??= 3;
  if (!g.descripcion) g.descripcion = `${g.gancho || g.titulo}. Humor catracho con personajes inventados.`;
  if (g.escenas) g.escenas = escenas; // las escenas sin «fondo» usan el de la raíz
  g.escenas = escenas.map((e, i) => { const es = { fondo: g.fondo, ...(g.objetos && !g.escenas ? { objetos: g.objetos } : {}), ...(g.lineas && g.actores ? { actores: g.actores } : {}), ...e }; return corta(es) ? dirigir(es, g, escenas.length > 1 ? `Escena ${i + 1}` : 'Sketch', { ultima: i === escenas.length - 1, r }) : es; });
  delete g._unaEscena; for (const k of ['lineas', 'fondo', 'objetos', 'actores']) delete g[k];
  return g;
}
