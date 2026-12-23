// Formato de guion del motor 2D (serie en partes o historia de una sola parte): validación y compilación a una línea
// de tiempo (voz real por línea, palabras con tiempo, acciones de personajes, cámara, efectos y sonido).
// Documentación del formato: docs/motor-2d.md
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { expandir } from './corto.mjs';
import { POSES_TODAS, EXPRESIONES, CICLOS } from './poses.mjs';
import { normalizar, PELOS, ROPAS, ACCESORIOS, EDADES, PIELES } from './personaje.mjs';
import { FONDOS, NOMBRES_OBJETOS } from './fondos.mjs';
import { NOMBRES_SONIDOS, AMBIENTES, cambiarTono, recortar, filtrarVoz, FILTROS_VOZ } from './sonido.mjs';
import { PANTALLAS, INSERTOS } from './pantallas.mjs';
import { EMOTES } from './comedia.mjs';
import { SR, hash, azar } from './util.mjs';
import { narrar, hayVozLocal, VOZ_DEFECTO } from '../voz.mjs';

export const DURACION_MIN = 60;
// Sketch (comedia de una sola parte): 30–45 s, voz seguida, sin portada, sin pastilla y sin tarjeta final
export const DURACION_SKETCH = [30, 45];
export const TIPOS = ['serie', 'historia', 'sketch'];
export const limites = (g) => (g.tipo === 'sketch' ? DURACION_SKETCH : [DURACION_MIN, Infinity]);
// Ritmo por defecto: silencio antes y después de cada línea, cola de la escena y segundos por palabra (para estimar sin voz)
const RITMO = { normal: { primera: 0, antes: 0.28, pausa: 0.3, cola: 0.6, palabra: 0.4, extra: 0.2 }, sketch: { primera: 0, antes: 0.04, pausa: 0.12, cola: 0.12, palabra: 0.31, extra: 0.25 } };
const ritmoDe = (g) => (g.tipo === 'sketch' ? RITMO.sketch : RITMO.normal);
export const TRANSICIONES = ['corte', 'flash', 'negro', 'fundido', 'iris'];
export const PLANOS = { general: 1, completo: 1.12, medio: 1.75, primer: 2.6, detalle: 3.4, dos: 1.3, busto: 2.05 };
export const EFECTOS = ['relampago', 'sacudida', 'apagon', 'encender', 'flash', 'golpe', 'puerta', 'subida', 'corte', 'incendio', 'zoom_seco', 'rayas'];
export const MIRADAS = ['frente', 'camara', 'izq', 'der', 'arriba', 'abajo'];

const palabrasDe = (s) => String(s).trim().split(/\s+/).filter(Boolean);

/* ---------- normalizar: serie o historia → episodios ---------- */
export function cargar(archivo) {
  const g = JSON.parse(fs.readFileSync(archivo, 'utf8'));
  if (!g.slug) g.slug = path.basename(archivo).replace(/\.json$/, '');
  if (!g.tipo) g.tipo = g.episodios ? 'serie' : 'historia';
  expandir(g); // elenco y formato corto de sketch → guion detallado
  if ((g.tipo === 'historia' || g.tipo === 'sketch') && !g.episodios) g.episodios = [{ parte: 1, titulo: g.titulo, gancho: g.gancho, portada: g.portada, descripcion: g.descripcion, hashtags: g.hashtags, escenas: g.escenas }];
  return g;
}

/* ---------- validación ---------- */
// Devuelve { errores, avisos }. Revisa personajes, poses, expresiones, fondos, objetos, efectos, sonidos, cámara y duración estimada.
export function validar(g) {
  const E = [...(g._errores || [])], A = [...(g._avisos || [])], ids = new Set(Object.keys(g.personajes || {}));
  if (!g.titulo) E.push('Falta «titulo».');
  if (!TIPOS.includes(g.tipo)) E.push(`«tipo» debe ser serie, historia o sketch (es «${g.tipo}»).`);
  const R = ritmoDe(g), sketch = g.tipo === 'sketch', [min, max] = limites(g);
  if (sketch && g.episodios?.length > 1) E.push('Un sketch tiene una sola parte.');
  if (!Array.isArray(g.episodios) || !g.episodios.length) E.push('No hay episodios ni escenas.');
  const voz = (v, donde) => { if (!v) return; const s = typeof v === 'string' ? v : v.voz; if (s && !/^(kokoro|piper|sapi):.+/.test(s)) E.push(`${donde}: voz «${s}» no es kokoro:…, piper:… ni sapi:….`); };
  voz(g.narrador, 'narrador');
  for (const [id, p] of Object.entries(g.personajes || {})) {
    if (id === 'narrador') E.push('«narrador» no puede ser un personaje.');
    if (p.edad && !EDADES[p.edad]) E.push(`Personaje ${id}: edad «${p.edad}» no existe (${Object.keys(EDADES).join(', ')}).`);
    const pelo = typeof p.pelo === 'string' ? p.pelo : p.pelo?.estilo; if (pelo && !PELOS.includes(pelo)) E.push(`Personaje ${id}: pelo «${pelo}» no existe (${PELOS.join(', ')}).`);
    if (p.ropa?.tipo && !ROPAS.includes(p.ropa.tipo)) E.push(`Personaje ${id}: ropa «${p.ropa.tipo}» no existe (${ROPAS.join(', ')}).`);
    for (const a of p.accesorios || []) if (!ACCESORIOS.includes(a)) E.push(`Personaje ${id}: accesorio «${a}» no existe (${ACCESORIOS.join(', ')}).`);
    if (p.piel && !PIELES[p.piel] && !/^#[0-9a-f]{6}$/i.test(p.piel)) E.push(`Personaje ${id}: piel «${p.piel}» (usa ${Object.keys(PIELES).join(', ')} o #rrggbb).`);
    voz(p.voz, `Personaje ${id}`);
  }
  const partes = (g.episodios || []).map((e) => e.parte);
  partes.forEach((p, i) => { if (p !== i + 1) E.push(`Los episodios deben ir numerados 1..N en orden (el ${i + 1}.º dice parte ${p}).`); });
  for (const ep of g.episodios || []) {
    const P = `Parte ${ep.parte}`;
    for (const k of ['sello', 'cierre']) if (ep[k] && /[←-⇿≈\p{Extended_Pictographic}]/u.test(ep[k])) E.push(`${P}: «${k}» tiene flechas, ≈ o emojis.`);
    if (!ep.gancho) E.push(`${P}: falta «gancho» (texto de los primeros 3 s).`);
    else if (palabrasDe(ep.gancho).length > 12) A.push(`${P}: el gancho tiene ${palabrasDe(ep.gancho).length} palabras; mejor ≤ 10 para leerlo en 3 s.`);
    if (!Array.isArray(ep.escenas) || !ep.escenas.length) { E.push(`${P}: no tiene escenas.`); continue; }
    let palabras = 0, pausas = 0, dichas = 0;
    ep.escenas.forEach((es, k) => {
      const S = `${P}, escena ${k + 1}`;
      const enEscena = new Set(), fondoDe = {};
      // Una «vista»: fondo con objetos, actores y cámara, o un inserto a pantalla completa
      const vista = (v, S) => {
        if (v.inserto) { if (!INSERTOS.includes(v.inserto.tipo)) E.push(`${S}: inserto «${v.inserto.tipo}» no existe (${INSERTOS.join(', ')}).`); if (v.inserto.pantalla && !PANTALLAS.includes(v.inserto.pantalla)) E.push(`${S}: pantalla «${v.inserto.pantalla}» no existe (${PANTALLAS.join(', ')}).`); if (v.inserto.mano && !ids.has(v.inserto.mano)) E.push(`${S}: la mano del inserto es de «${v.inserto.mano}», que no está en «personajes».`); }
        else if (!FONDOS[v.fondo]) E.push(`${S}: fondo «${v.fondo}» no existe (${Object.keys(FONDOS).join(', ')}).`);
        for (const o of v.objetos || []) if (!NOMBRES_OBJETOS.includes(o.id)) E.push(`${S}: objeto «${o.id}» no existe (${NOMBRES_OBJETOS.join(', ')}).`);
        for (const a of v.actores || []) { if (!ids.has(a.id)) E.push(`${S}: el actor «${a.id}» no está en «personajes».`); enEscena.add(a.id); fondoDe[a.id] = v.fondo; revisarEstado(a, S, a.id, E, v.fondo); }
        camara(v.camara, S, new Set((v.actores || []).map((a) => a.id)), E);
      };
      const subs = es.repaso || es.dividida;
      if (subs) { if (!Array.isArray(subs) || !subs.length) E.push(`${S}: «${es.repaso ? 'repaso' : 'dividida'}» debe ser una lista de vistas.`); else { if (es.dividida && subs.length !== 2) E.push(`${S}: «dividida» lleva exactamente 2 vistas (izquierda y derecha).`); subs.forEach((v, i) => vista(v, `${S}, ${es.repaso ? 'repaso' : 'mitad'} ${i + 1}`)); } }
      else { vista(es, S); if (es.reflejo) vista(es.reflejo, `${S}, reflejo`); if (es.inserto?.vista) vista(es.inserto.vista, `${S}, foto`); if (es.inserto?.tipo === 'foto' && !es.inserto.vista) E.push(`${S}: el inserto «foto» necesita «vista» (lo que se ve en la foto).`); }
      if (es.transicion && !TRANSICIONES.includes(es.transicion)) E.push(`${S}: transición «${es.transicion}» no existe (${TRANSICIONES.join(', ')}).`);
      if (es.ambiente && !AMBIENTES[es.ambiente]) E.push(`${S}: ambiente «${es.ambiente}» no existe (${Object.keys(AMBIENTES).join(', ')}).`);
      if (!Array.isArray(es.lineas) || !es.lineas.length) A.push(`${S}: no tiene líneas (solo dura su «cola»).`);
      for (const [j, l] of (es.lineas || []).entries()) {
        const L = `${S}, línea ${j + 1}`;
        if (l.silencio != null) { if (!(l.silencio > 0 && l.silencio <= 4)) E.push(`${L}: «silencio» va en segundos (0 a 4).`); if (l.texto) E.push(`${L}: una pausa («silencio») no lleva texto.`); }
        else if (!l.texto || !String(l.texto).trim()) E.push(`${L}: sin texto.`);
        if (l.quien && l.quien !== 'narrador' && !ids.has(l.quien)) E.push(`${L}: «${l.quien}» no es narrador ni un personaje.`);
        if (l.quien && l.quien !== 'narrador' && !l.fuera && !enEscena.has(l.quien)) A.push(`${L}: habla «${l.quien}» pero no está en «actores» de la escena (no se le moverá la boca).`);
        if (l.filtro && !FILTROS_VOZ.includes(l.filtro)) E.push(`${L}: filtro «${l.filtro}» no existe (${FILTROS_VOZ.join(', ')}).`);
        if (/[←-⇿≈\p{Extended_Pictographic}]/u.test(l.texto || '')) E.push(`${L}: el texto tiene flechas, ≈ o emojis (salen como cuadros en los subtítulos).`);
        const np = palabrasDe(l.texto || '').length;
        if (sketch) { palabras += np / (l.velocidad ?? vozDe(g, l.quien).velocidad); if (np) dichas++; pausas += l.silencio ?? (l.pausa ?? R.pausa) + (l.antes ?? (j ? R.antes : R.primera)); }
        else { palabras += np; pausas += (l.pausa ?? 0.3) + (l.antes ?? 0.25) + (l.silencio ?? 0); }
        for (const ac of l.acciones || []) {
          const T = `${L}, acción`;
          if (typeof ac.en === 'string' && ac.en.startsWith('@') && !palabrasDe(l.texto || '').some((w) => limpia(w) === limpia(ac.en.slice(1)))) E.push(`${T}: «${ac.en}» no es una palabra de la línea.`);
          if (ac.quien) { if (!enEscena.has(ac.quien)) E.push(`${T}: «${ac.quien}» no está en «actores» de la escena.`); revisarEstado(ac, T, ac.quien, E, fondoDe[ac.quien]); }
          if (ac.emote && !(EMOTES.includes(ac.emote) && ac.quien)) E.push(`${T}: «emote» lleva «quien» y uno de estos: ${EMOTES.join(', ')} (es «${ac.emote}»).`);
          if (ac.efecto && !EFECTOS.includes(ac.efecto)) E.push(`${T}: efecto «${ac.efecto}» no existe (${EFECTOS.join(', ')}).`);
          if (ac.sonido && !NOMBRES_SONIDOS.includes(ac.sonido)) E.push(`${T}: sonido «${ac.sonido}» no existe (${NOMBRES_SONIDOS.join(', ')}).`);
          if (ac.camara) camara(ac.camara, T, enEscena, E);
          if (ac.mitad != null && !(es.dividida && [0, 1].includes(ac.mitad))) E.push(`${T}: «mitad» (0 o 1) solo vale en una escena «dividida».`);
          if (ac.pantalla && (!es.inserto || !PANTALLAS.includes(ac.pantalla))) E.push(`${T}: «pantalla» solo vale en una escena con inserto (${PANTALLAS.join(', ')}).`);
          if (ac.cambia) { const vs = [es, es.reflejo, ...(es.dividida || [])].filter(Boolean), hay = new Set(vs.flatMap((v) => [...(FONDOS[v.fondo]?.fijos || []), ...(v.objetos || [])]).map((o) => o.id)); for (const id of Object.keys(ac.cambia)) if (!hay.has(id)) E.push(`${T}: «cambia» apunta a «${id}», que no es un objeto de la escena.`); }
        }
      }
      pausas += es.cola ?? R.cola;
      if (es.video && es.video.hora && !/^\d\d:\d\d(:\d\d)?$/.test(es.video.hora)) E.push(`${S}: «video.hora» va como 03:16:58.`);
      if (es.rotulo && /[←-⇿≈\p{Extended_Pictographic}]/u.test(es.rotulo)) E.push(`${S}: el rótulo tiene flechas, ≈ o emojis.`);
    });
    const est = palabras * R.palabra + dichas * R.extra + pausas + (sketch ? 0 : g.tipo === 'serie' ? 3.2 : 2.4);
    ep._estimado = est;
    if (est < min) E.push(`${P}: dura unos ${est.toFixed(0)} s estimados; el mínimo es ${min} s (agrega ~${Math.ceil((min - est) / R.palabra)} palabras).`);
    if (est > max) E.push(`${P}: dura unos ${est.toFixed(0)} s estimados; el máximo de un sketch es ${max} s (quita ~${Math.ceil((est - max) / R.palabra)} palabras).`);
    if (sketch) revisarSketch(ep, P, E, A);
  }
  return { errores: E, avisos: A };
}
// Reglas propias del sketch: conflicto desde la primera línea, una sola petición de «like y seguir» y nada de pedir comentarios
function revisarSketch(ep, P, E, A) {
  const ls = ep.escenas.flatMap((e) => e.lineas || []), con = ls.filter((l) => l.texto), pide = con.filter((l) => /(?<!\p{L})like(?!\p{L})/iu.test(l.texto) && /(?<!\p{L})(s[ií]g(a|an|ue|uen)(nos|me|l[ao]s?)?|segu(í|i|ime|inos|il[ao]s?|ir|irnos))(?!\p{L})/iu.test(l.texto));
  if (!ls[0]?.texto || (ls[0].antes ?? 0) > 0.3) E.push(`${P}: el sketch arranca con alguien hablando (la primera línea lleva texto y «antes» ≤ 0,3).`);
  if (pide.length !== 1) E.push(`${P}: la petición de like y seguir va una sola vez, dicha por un personaje (hay ${pide.length}).`);
  else if (con.indexOf(pide[0]) < con.length / 3) E.push(`${P}: la petición de like y seguir va después de haber dado risa, no al principio.`);
  for (const l of con) if (/(?<!\p{L})(coment(a|á|en|e|ame|anos|enme)(?!\p{L})|etiquet|compart(e|í|an|ilo|elo|ime)(?!\p{L})|m[aá]nd(á|a|e|en)sel[oa])/iu.test(l.texto)) E.push(`${P}: «${l.texto}» pide comentar, etiquetar o compartir.`);
  if (new Set(con.map((l) => l.quien || 'narrador')).size < 2) A.push(`${P}: habla un solo personaje; la comedia de situación funciona mejor con dos.`);
}
const limpia = (w) => String(w).toLocaleLowerCase('es').replace(/[^\p{L}\p{N}]/gu, '');
function revisarEstado(o, donde, id, E, fondo) {
  if (o.pose && !POSES_TODAS.includes(o.pose)) E.push(`${donde}: pose «${o.pose}» de ${id} no existe (${POSES_TODAS.join(', ')}).`);
  if (o.luego && !POSES_TODAS.includes(o.luego)) E.push(`${donde}: pose «${o.luego}» (luego) de ${id} no existe.`);
  if (o.expresion && !EXPRESIONES[o.expresion]) E.push(`${donde}: expresión «${o.expresion}» de ${id} no existe (${Object.keys(EXPRESIONES).join(', ')}).`);
  if (o.mirada && !MIRADAS.includes(o.mirada) && typeof o.mirada !== 'string') E.push(`${donde}: mirada «${o.mirada}» no válida.`);
  for (const k of ['x', 'a']) if (typeof o[k] === 'string' && !FONDOS[fondo]?.puntos?.[o[k]]) E.push(`${donde}: el punto «${o[k]}» no existe en el fondo «${fondo}» (${Object.keys(FONDOS[fondo]?.puntos || {}).join(', ')}).`);
}
function camara(c, donde, actores, E) {
  if (!c) return;
  if (c.plano && !PLANOS[c.plano]) E.push(`${donde}: plano «${c.plano}» no existe (${Object.keys(PLANOS).join(', ')}).`);
  for (const k of ['a', 'sigue']) if (typeof c[k] === 'string' && !actores.has(c[k])) E.push(`${donde}: la cámara apunta a «${c[k]}», que no está en la escena.`);
}

/* ---------- voz ---------- */
function vozDe(g, quien) {
  const v = quien === 'narrador' || !quien ? g.narrador : g.personajes?.[quien]?.voz;
  const o = typeof v === 'string' ? { voz: v } : { ...(v || {}) };
  return { voz: o.voz || process.env.VOZ || VOZ_DEFECTO, tono: o.tono || 0, velocidad: o.velocidad || 1, filtro: o.filtro || null };
}
// Si Kokoro no está en esta máquina y es Windows, se usa SAPI (solo para probar). Devuelve el motor real usado.
export function motorDeVoz(spec, { respaldo = process.env.MOTOR2D_RESPALDO ?? 'sapi:Microsoft Sabina Desktop' } = {}) {
  if (hayVozLocal(spec.voz)) return spec;
  if (respaldo && hayVozLocal(respaldo)) {
    // Para que el narrador y los personajes no suenen iguales con una sola voz del sistema, el respaldo cambia el tono
    const base = /em_santa/.test(spec.voz) ? -6 : /^kokoro:[ab]m_|^kokoro:em_/.test(spec.voz) ? -3 : 1;
    return { ...spec, voz: respaldo, tono: spec.tono + base, respaldo: true };
  }
  return null;
}
// «pronunciar»: { "3:17": "tres diecisiete" } → lo que dice la voz; el subtítulo conserva el texto escrito
// En los sketches se sesea («decime» → «desime»): la voz local lee el español con la z de España y aquí los personajes son hondureños
const sesear = (x) => x.replace(/c(?=[eiéí])/g, 's').replace(/C(?=[eiéí])/g, 'S').replace(/z/g, 's').replace(/Z/g, 'S');
export function pronunciado(g, texto) { let x = String(texto); for (const [a, b] of Object.entries(g.pronunciar || {})) x = x.split(a).join(b); return g.tipo === 'sketch' ? sesear(x) : x; }
function sintetizar(lineas, g, cacheDir, log) {
  const grupos = new Map();
  for (const l of lineas) { if (!l.texto) continue; const base = vozDe(g, l.quien); if (l.velocidad) base.velocidad = l.velocidad; if (l.tono != null) base.tono += l.tono; const sp = motorDeVoz(base); l.vozUsada = sp; if (!sp) continue; const k = JSON.stringify([sp.voz, sp.velocidad]); if (!grupos.has(k)) grupos.set(k, { sp, ls: [] }); grupos.get(k).ls.push(l); }
  fs.mkdirSync(cacheDir, { recursive: true });
  for (const { sp, ls } of grupos.values()) {
    const falta = [];
    for (const l of ls) { const f = path.join(cacheDir, crypto.createHash('sha1').update(JSON.stringify([sp, pronunciado(g, l.texto)])).digest('hex').slice(0, 16) + '.f32'); l._cache = f; if (fs.existsSync(f)) { const b = fs.readFileSync(f); l.audio = new Float32Array(b.buffer, b.byteOffset, b.length / 4); } else falta.push(l); }
    if (!falta.length) continue;
    log(`Voz ${sp.voz}${sp.respaldo ? ' (respaldo local)' : ''}: ${falta.length} línea(s)…\n`);
    const r = narrar(falta.map((l) => pronunciado(g, l.texto)), { SR, voz: sp.voz, velocidad: sp.velocidad, log });
    if (!r) continue;
    falta.forEach((l, i) => { let a = recortar(r[i]); a = cambiarTono(a, sp.tono); l.audio = new Float32Array(a); fs.writeFileSync(l._cache, Buffer.from(l.audio.buffer)); });
  }
}

/* ---------- palabras con tiempo (sin Whisper): sílabas + pausas detectadas en la envolvente ---------- */
let PRON = {};
function silabas(w) { for (const [a, b] of Object.entries(PRON)) if (w.includes(a)) w = w.split(a).join(b); const m = limpia(w).match(/[aeiouáéíóúü]+/g); return Math.max(1, m ? m.length : 1); }
function segmentosVoz(a) {
  const paso = Math.floor(SR / 100), n = Math.floor(a.length / paso), e = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * paso; j < (i + 1) * paso; j++) s += a[j] * a[j]; e[i] = Math.sqrt(s / paso); }
  const tope = [...e].sort((x, y) => x - y)[Math.floor(n * 0.9)] || 1, voz = Array.from(e, (v) => v > tope * 0.12);
  const seg = []; let ini = -1, sil = 0;
  for (let i = 0; i <= n; i++) { if (i < n && voz[i]) { if (ini < 0) ini = i; sil = 0; } else if (ini >= 0) { sil++; if (sil >= 12 || i === n) { seg.push([ini / 100, (i - sil + 1) / 100]); ini = -1; sil = 0; } } }
  return seg.length ? seg : [[0, a.length / SR]];
}
function tiempos(texto, dur, audio) {
  const ws = palabrasDe(texto), frases = []; let cur = [];
  ws.forEach((w) => { cur.push(w); if (/[.,;:!?…]["»”)]*$/u.test(w)) { frases.push(cur); cur = []; } });
  if (cur.length) frases.push(cur);
  const reparte = (lista, a, b) => { const tot = lista.reduce((s, w) => s + silabas(w) + 0.4, 0); let t = a; return lista.map((w) => { const d = (b - a) * (silabas(w) + 0.4) / tot, o = { w, start: t, end: t + d }; t += d; return o; }); };
  if (!audio) { // sin voz: reparto con pausas en la puntuación
    const out = []; let t = 0; const unidad = dur / Math.max(1, ws.reduce((s, w) => s + silabas(w) + 0.4, 0) + frases.length * 0.8);
    for (const f of frases) { const d = f.reduce((s, w) => s + (silabas(w) + 0.4) * unidad, 0); out.push(...reparte(f, t, t + d)); t += d + unidad * 0.8; }
    return out;
  }
  const seg = segmentosVoz(audio);
  if (seg.length === frases.length) return frases.flatMap((f, i) => reparte(f, seg[i][0], seg[i][1]));
  return reparte(ws, seg[0][0], seg.at(-1)[1]);
}

/* ---------- compilar un episodio ---------- */
// → { dur, escenas, lineas, efectos, ambientes, intensidad, personajes, ep }
export function compilar(g, n, { voz = true, cacheDir, log = (m) => process.stderr.write(m), soloEscenas = null } = {}) {
  let ep = g.episodios[n - 1]; if (!ep) throw new Error(`No existe la parte ${n}.`);
  const fragmento = !!soloEscenas;
  const R = ritmoDe(g), sketch = g.tipo === 'sketch';
  if (fragmento) ep = { ...ep, portada: null, escenas: soloEscenas.map((i) => { const es = ep.escenas[i - 1]; if (!es) throw new Error(`La parte ${n} no tiene escena ${i}.`); return es; }) };
  const personajes = Object.fromEntries(Object.entries(g.personajes || {}).map(([id, d]) => [id, normalizar(id, d, { comico: sketch })]));
  const lineas = [];
  ep.escenas.forEach((es, k) => (es.lineas || []).forEach((l, j) => lineas.push({ ...l, quien: l.quien || 'narrador', escena: k, j })));
  PRON = g.pronunciar || {};
  if (voz) sintetizar(lineas, g, cacheDir, log);
  for (const l of lineas) { const fl = l.filtro || (l.quien !== 'narrador' && vozDe(g, l.quien).filtro); if (l.audio && fl) l.audio = filtrarVoz(l.audio, fl); }
  const usoRespaldo = lineas.some((l) => l.vozUsada?.respaldo), sinVoz = lineas.some((l) => l.texto && !l.audio);
  const escenas = []; let t = 0;
  for (const [k, es] of ep.escenas.entries()) {
    const tr = es.transicion || (k === 0 ? 'corte' : 'negro'), ini = t;
    t += sketch ? (k === 0 ? 0.06 : tr === 'corte' || tr === 'flash' ? 0.03 : 0.5) : k === 0 ? 0.25 : tr === 'corte' ? 0.25 : tr === 'flash' ? 0.3 : 0.7;
    const ls = lineas.filter((l) => l.escena === k);
    for (const l of ls) {
      if (l.silencio != null) { l.ini = t; l.fin = t + l.silencio; l.palabras = []; l.texto = ''; t = l.fin; continue; } // pausa cómica: nadie habla y la música se corta
      t += l.antes ?? (l === ls[0] ? R.primera : R.antes);
      const d = l.audio ? l.audio.length / SR : palabrasDe(l.texto).length * R.palabra + R.extra;
      l.ini = t; l.fin = t + d; l.palabras = tiempos(l.texto, d, l.audio).map((w) => ({ ...w, start: w.start + t, end: w.end + t }));
      t = l.fin + (l.pausa ?? R.pausa);
    }
    t += es.cola ?? R.cola;
    escenas.push({ k, spec: es, ini, fin: t, transicion: tr, fondo: FONDOS[es.fondo] });
  }
  const finHistoria = t, tarjeta = sketch ? 0 : fragmento ? 0.4 : g.tipo === 'serie' ? 3.2 : 2.4, dur = finHistoria + tarjeta;
  // Acciones → eventos con tiempo absoluto
  const efectos = [], relampagos = [], eventos = [];
  const tiempoDe = (l, en) => {
    if (en == null) return l.ini;
    if (typeof en === 'number') return l.ini + en;
    if (en === 'fin') return l.fin;
    if (/^\d+(\.\d+)?%$/.test(en)) return l.ini + (l.fin - l.ini) * parseFloat(en) / 100;
    if (en.startsWith('@')) { const w = l.palabras.find((p) => limpia(p.w) === limpia(en.slice(1))); return w ? w.start : l.ini; }
    return l.ini;
  };
  const r = azar(hash(g.slug + n));
  for (const l of lineas) for (const ac of l.acciones || []) {
    const ta = tiempoDe(l, ac.en);
    eventos.push({ ...ac, t: ta, escena: l.escena });
    if (ac.sonido) efectos.push({ ...ac, t: ta, nombre: ac.sonido, v: ac.volumen ?? 1 });
    if (ac.efecto === 'relampago') { relampagos.push(ta); efectos.push({ t: ta + 0.5 + r() * 0.9, nombre: 'trueno', v: 0.9 }); }
    if (ac.efecto === 'golpe') efectos.push({ t: ta, nombre: 'golpe', v: 1 });
    if (ac.efecto === 'corte' && ac.silencioso !== true) efectos.push({ t: ta, nombre: 'corte', v: 0.7 });
    if (ac.efecto === 'incendio') { efectos.push({ t: ta, nombre: 'estallido', v: 1 }); efectos.push({ t: ta + 0.3, nombre: 'fuego', v: 0.8, dur: 4 }); }
    if (ac.efecto === 'subida') efectos.push({ t: ta + 2, nombre: 'subida', v: 1 });
    if (ac.efecto === 'puerta' && ac.abrir !== 0) efectos.push({ t: ta, nombre: 'puerta', v: 0.8 });
  }
  if (ep.portada?.relampago) { relampagos.push(0.02); efectos.push({ t: 0.6, nombre: 'trueno', v: 0.8 }); }
  if (!fragmento && !sketch) efectos.push({ t: finHistoria + 0.05, nombre: 'cierre', v: 0.9 });
  // Ambiente por escena (+ lluvia) y música (intensidad por escena, con rampa)
  const ambientes = [];
  for (const e of escenas) {
    const sp = e.spec, a = e.ini, b = e.fin + (e === escenas.at(-1) ? tarjeta : 0.3);
    ambientes.push({ a, b, tipo: sp.ambiente || e.fondo?.ambiente || ({ cuarto_noche: 'cuarto', sala: 'cuarto',  dormitorio: 'cuarto', estudio: 'cuarto', pasillo: 'cuarto', cocina: 'zumbido', escalera: 'cuarto', ventana_lluvia: 'cuarto', oficina: 'zumbido', hospital: 'monitor', atico: 'viento', casa_noche: 'grillos', bosque: 'viento', carretera: 'viento', sotano: 'zumbido' })[sp.fondo] || 'cuarto', v: 0.9 });
    if (sp.lluvia) ambientes.push({ a, b, tipo: 'lluvia', v: typeof sp.lluvia === 'number' ? sp.lluvia : 1 });
  }
  const niveles = escenas.map((e) => ({ a: e.ini, b: e.fin, v: e.spec.musica === 'silencio' ? -1 : e.spec.musica ?? 0.35 }));
  const cambiosMusica = eventos.filter((e) => e.musica != null).map((e) => ({ t: e.t, v: e.musica === 'silencio' ? -1 : e.musica }));
  const mudos = lineas.filter((l) => l.silencio != null && l.musica !== true).map((l) => [l.ini, l.fin]);
  const intensidad = (tt) => {
    if (mudos.some(([a, b]) => tt >= a && tt < b)) return -1;
    if (tt > finHistoria) return 0.9;
    let v = niveles.find((x) => tt >= x.a && tt < x.b)?.v ?? 0.3;
    for (const c of cambiosMusica) if (tt >= c.t && c.t >= (niveles.find((x) => tt >= x.a && tt < x.b)?.a ?? 0)) v = c.v;
    return v;
  };
  return { fragmento, g, ep, n, dur, finHistoria, tarjeta, escenas, lineas, eventos, efectos, relampagos, ambientes, intensidad, personajes, usoRespaldo, sinVoz };
}

export const CICLO = (p) => !!CICLOS[p];
