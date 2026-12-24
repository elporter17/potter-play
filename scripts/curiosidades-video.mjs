#!/usr/bin/env node
// Reels de curiosidades y quiz (sin IA), de 50 a 59 s, para Facebook (Reel + historia):
//   top10     «10 cosas que no sabías hace 1 minuto» (10 datos reales, de un tema o mezclados)
//   quiz      «5 preguntas: ¿cuántas aciertas?» (verdadero o falso, un reto y un cálculo mental, con cuenta atrás)
//   banderas  «Adivina las 10 banderas» (de fácil a difícil, tres opciones del mismo continente)
//   node scripts/curiosidades-video.mjs --dry-run --formato quiz        (solo el video, en out/)
//   node scripts/curiosidades-video.mjs --dry-run --formato top10 --still 5   (un cuadro en PNG)
//   … --arranque rapido|clasico   (auto: rápido si va a TikTok o Facebook sin Instagram; ver scripts/lib/arranque.mjs)
//   node scripts/curiosidades-video.mjs --facebook si [--no-historia]   (elige el formato que toca y publica; también como historia salvo --no-historia)
// Datos: data/curiosidades/*.json. Historial (no repetir): data/curiosidades-video-historial.json (estado de Actions).
import { MARCA } from './lib/marca.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCli } from './lib/cli.mjs';
import { setupNode, ROOT } from './lib/node-env.mjs';
import { TEMAS } from './lib/tarjetas.mjs';
import { renderQuiz } from './lib/quiz-video.mjs';
import { publicarEnlace } from './lib/video-link.mjs';
import { publishReel, publishStory, facebookReady } from './facebook.mjs';
import { publishInstagramSeguro, instagramReady } from './instagram.mjs';
import { registrarRespuesta } from './lib/respuestas.mjs';
import { publishVideo } from './publish.mjs';
import { anotarFormato } from './lib/envios.mjs';
import { logUpload } from './tiktok-status.mjs';
import { subirYouTube, youtubeReady } from './lib/youtube.mjs';
import { MELODIA_IDS } from '../src/melodias.js';
import { crearVisual, VISUALES } from './lib/retos-visuales.mjs';
import { crearDebate, quedanDebate } from './lib/debate.mjs';
import { juntarNoticias, N_REEL, misma } from './lib/noticias.mjs';
import { yaSalieronDb, marcarPublicadas } from './lib/db.mjs';
import { cambiosDe, noticiasConCambios, noticiasGuardadas, guardarNoticias, telegram } from './lib/control.mjs';
import { mandarVideoATelegram, mandarDescripcion } from './lib/tg-video.mjs';
import { hoyHN } from './lib/video3d-cola.mjs';
import { ponerFondos, guardarStock } from './lib/stock.mjs';
import { textoConTono, vozConTono, tonoDe, nivelReto } from './lib/tono.mjs';
import { arranqueDe, respuestaEnVideo, PORTADA_MAX, INICIO_MAX, redTono, hiloCorto, rondaDelMedio, inicioRemate } from './lib/arranque.mjs';
import { dichoDe } from './lib/dicho.mjs';
import { avisoExtra } from './lib/video3d-cola.mjs';
import * as GEO from './lib/geo-retos.mjs';
import { RETOS } from './lib/retos/index.mjs';
import { elegirReto } from './lib/rotacion-retos.mjs';
import { crearMemoria, elegir, fresco, unirVistos, podar } from './lib/memoria.mjs';
import { hayArte, fondosVerticales, recortesAlAzar, CIERRE_GTA, CREDITO_GTA } from './lib/gta-arte.mjs';

const DIR = path.join(ROOT, 'data', 'curiosidades');
const HIST = path.join(ROOT, 'data', 'curiosidades-video-historial.json'), HIST_IMG = path.join(ROOT, 'data', 'curiosidades-historial.json');
const leer = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const azar = (a) => a[Math.floor(Math.random() * a.length)];
// Sin llamados a comentar, compartir ni etiquetar (decisión del dueño, 2026-12-14): los textos y cierres preguntan o
// invitan a seguir la cuenta, nunca ordenan «comenta…». (antes: CTA y conCta(), que añadían «💬 Comenta…»)
const mezclar = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const entre = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const OCULTAR = '\n\n.\n.\n.\n\n'; // lo que sigue queda debajo de «Ver más»
// Orden de los formatos (se repite cada 10; con 10 corridas al día que no son noticias, cada día cae en otro orden).
// Las banderas, lo que más vistas tuvo (informe del 2026-11-01), salen 2 de cada 10. Las noticias las pide el
// workflow en sus horarios (--formato noticias).
// Música propia (scripts/lib/musica.mjs) según el formato; dentro de cada lista, al azar
const ESTILO = { debate: ['lofi', 'pop'], comosehace: ['lofi', 'electro', 'pop'], banderas: ['pop', 'dembow', 'electro'], retos: ['electro', 'synthwave'], memoria: ['electro', 'synthwave'], quiz: ['pop', 'electro'], prefieres: ['lofi', 'pop'], emojis: ['dembow', 'pop'], top10: ['lofi', 'pop', 'synthwave'], noticias: ['electro', 'synthwave'] };
// «Cómo se hace» tiene su propio workflow (como-se-hace.yml, 2 al día): no entra en la rotación de los Reels
// Lo que rota en los turnos «variado» (de los retos nuevos, los que existan en scripts/lib/retos)
const VARIADO = ['mixto', 'intruso', 'memoria', 'vasos', 'acertijos', 'retos', 'secuencia', 'logos', 'cuenta', 'colores', // 'honduras' en pausa (2026-12-05)
  'mentalista', 'carta', 'cuerdas', 'simon', 'cronometro', 'escondido', 'sombra', 'ilusion', 'cuentamov']; // retos nuevos para Instagram (2026-12-14); los que no existan se saltan
// 2026-12-15 (dueño): los retos nuevos tienen prioridad en Instagram, donde rinden más y tienen más interacción. En un turno
// «variado» que va SOLO a Instagram (sin Facebook) sale el reto nuevo que hace más tiempo que no sale; en los demás
// turnos (Facebook) rota todo VARIADO como antes, así que reciben más de los viejos.
const RETOS_NUEVOS = ['mentalista', 'carta', 'cuerdas', 'simon', 'cronometro', 'escondido', 'sombra', 'ilusion', 'cuentamov'];
const ROTACION = ['banderas', 'retos', 'quiz', 'prefieres', 'emojis', 'banderas', 'top10', 'retos', 'prefieres', 'memoria'];
const TEMAS_DATOS = ['animales', 'cuerpo', 'ciencia', 'geografia', 'historia', 'comida', 'deportes', 'tecnologia', 'inventos'];

// ---------- banderas ----------
// Países por continente (código ISO; el emoji y el nombre en español salen del código)
const CONTINENTES = {
  america: 'AR BO BR CL CO CR CU DO EC SV GT HN MX NI PA PY PE PR UY VE US CA JM HT TT BS BB BZ GY SR AG DM GD KN LC VC',
  europa: 'ES FR DE IT PT GB IE NL BE CH AT SE NO DK FI PL CZ SK HU RO BG GR HR RS SI BA ME AL MK UA LT LV EE IS LU MT CY MD RU BY AM GE AZ AD LI MC SM VA',
  asia: 'JP CN KR IN PK BD ID PH VN TH MY SG KH LA MM NP LK MN KZ UZ TR IR SA AE QA KW JO LB IQ OM YE BH BT MV BN TL TJ KG TM',
  africa: 'MA DZ TN EG NG GH CI SN CM KE ET TZ UG ZA ZW ZM AO MZ MG CD CG RW ML NE BF SO SD ER DJ LY MR GM GN GW SL LR TG BJ GA GQ CF TD BI MW LS SZ BW NA CV ST KM SC MU',
  oceania: 'AU NZ FJ PG WS TO SB VU KI TV NR PW FM MH'
};
export const FACILES = 'MX AR BR ES US CA JP FR IT DE CO GB PT CN KR CL PE HN'.split(' ');
const MEDIOS = 'BO CR CU DO EC SV GT NI PA PY UY VE IE NL BE CH SE NO GR TR IN AU EG MA ZA RU'.split(' ');
const NOMBRE_FIJO = { CI: 'Costa de Marfil', CD: 'R. D. del Congo', CG: 'Congo', US: 'Estados Unidos', GB: 'Reino Unido' };
const nombres = new Intl.DisplayNames(['es'], { type: 'region' });
const nombrePais = (c) => NOMBRE_FIJO[c] || nombres.of(c);
const bandera = (c) => String.fromCodePoint(...[...c].map((l) => 0x1f1e6 + l.charCodeAt(0) - 65));
const continente = (c) => Object.keys(CONTINENTES).find((k) => CONTINENTES[k].split(' ').includes(c));
const TODOS = Object.values(CONTINENTES).join(' ').split(' ');

// ---------- elegir contenido ----------
export function cargarDatos() {
  return fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).flatMap((f) => leer(path.join(DIR, f), []));
}
// ---------- memoria (2026-12-22, lib/memoria.mjs): nada se repite hasta agotar su banco; después, lo más viejo ----------
// hist.vistos guarda la última vez de cada cosa, por familia (el mismo acertijo en dos bancos cuenta como uno). Las listas
// de antes (hist.retos, hist.emojis…) se siguen escribiendo y sirven de respaldo para lo que salió antes de este cambio.
let MEM = crearMemoria();
export function usarMemoria(hist, ahora = Date.now()) { MEM = crearMemoria(unirVistos(leer(HIST_IMG, {}).vistos, hist.vistos), { ahora }); return MEM; }
const slug = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Bancos con nombre propio en hist. Las capitales salían en dos listas distintas (geo y banderas): ahora es una sola
const bancoDe = (hist, clave) => clave.startsWith('capitales') ? MEM.banco('', [...(hist.capitalesB || []), ...(hist.capitales || [])])
  : clave === 'banderas' ? MEM.banco('bandera:', hist.banderas) : MEM.banco(`${clave}:`, hist[clave]);
const itemDe = (clave, x) => clave.startsWith('capitales') ? { id: x, familia: `capital-${slug(nombrePais(x))}` } : { id: x };
const anotar = (banco, lista) => { lista.forEach((x) => banco.add(x)); return lista; };

// Datos que no salieron hace poco (en videos ni en imágenes), preferidos los cortos (se leen en 5 s)
function disponibles(base, hist, filtro) {
  const usados = new Set([...hist.ids.slice(-Math.min(350, base.length - 60)), ...leer(HIST_IMG, { ids: [] }).ids.slice(-60)]);
  const libres = base.filter((x) => x.dato && !usados.has(x.id) && filtro(x)), v = MEM.banco('', hist.ids);
  const frescos = libres.filter((x) => !v.reciente(x)); // si de un tema quedan pocos sin usar en el mes, entran todos, los más viejos primero
  return elegir(frescos.length >= 20 ? frescos : libres, v, libres.length);
}
function tomar(lista, n, corto) {
  const cortos = lista.filter((x) => x.dato.length <= corto), largos = lista.filter((x) => x.dato.length > corto);
  return [...cortos, ...largos].slice(0, n);
}

// Cálculo mental generado (infinito): tres plantillas con una opción trampa
function calculo() {
  const tipo = entre(0, 2);
  let texto, ok, trampa, explicacion;
  if (tipo === 0) {
    const a = entre(3, 9), b = entre(3, 9), c = entre(4, 20);
    texto = `¿Cuánto es ${c} + ${a} × ${b}?`; ok = c + a * b; trampa = (c + a) * b;
    explicacion = `Primero la multiplicación: ${a} × ${b} = ${a * b}. Después ${c} + ${a * b} = ${ok}.`;
  } else if (tipo === 1) {
    const p = azar([10, 20, 25, 50, 75]), base = azar([40, 60, 80, 120, 160, 200, 240, 300, 400].filter((x) => x * p % 100 === 0));
    texto = `¿Cuánto es el ${p} % de ${base}?`; ok = base * p / 100; trampa = base - ok === ok ? ok + 10 : base - ok;
    explicacion = `${p} % es ${p}/100: ${base} × ${p} ÷ 100 = ${ok}.`;
  } else {
    const u = entre(2, 9), n1 = entre(2, 5), n2 = entre(6, 12);
    texto = `Si ${n1} lápices cuestan ${n1 * u}, ¿cuánto cuestan ${n2}?`; ok = u * n2; trampa = n1 * u + n2;
    explicacion = `Cada lápiz cuesta ${n1 * u} ÷ ${n1} = ${u}. Entonces ${n2} × ${u} = ${ok}.`;
  }
  const ops = new Set([ok, trampa]);
  while (ops.size < 3) { const d = ok + azar([-10, -6, -4, -2, 2, 4, 6, 10]); if (d > 0) ops.add(d); }
  const opciones = mezclar([...ops]);
  return { texto, opciones: opciones.map(String), respuesta: opciones.indexOf(ok), explicacion };
}

// ---------- escenas por formato ----------
const DATO = 5.2, INTRO = 2.6, CIERRE = 3.2;
const introSonidos = [[0, 'whoosh'], [0.05, 'pop'], [0.23, 'pop'], [0.41, 'pop'], [0.59, 'pop']];
// Tic-tac en cada segundo de la cuenta atrás y el sonido de la respuesta
const cuenta = (piensa, fin) => [[0, 'whoosh'], [0.05, 'pop'], ...Array.from({ length: Math.floor(piensa) - 1 }, (_, k) => [piensa - (k + 1), k < 2 ? 'tock' : 'tick']), [piensa, fin]];

function top10(base, hist, temaPedido) {
  // Uno de cada dos va mezclado; los demás, de un tema que rota
  const n = hist.formatos.filter((f) => f === 'top10').length;
  const tema = temaPedido || (n % 2 === 0 ? null : TEMAS_DATOS[Math.floor(n / 2) % TEMAS_DATOS.length]);
  let datos = tomar(disponibles(base, hist, (x) => !tema || x.tema === tema), 10, 115);
  if (datos.length < 10) datos = [...datos, ...tomar(disponibles(base, hist, (x) => !datos.includes(x)), 10 - datos.length, 115)];
  const T = tema ? TEMAS[tema] : null, temaFondo = tema || 'ciencia';
  const escenas = [
    { tipo: 'intro', dur: INTRO, tema: temaFondo, portada: true, consulta: datos[0]?.foto, sonidos: introSonidos, iconos: datos.slice(0, 5).map((d) => d.icono),
      lineas: [{ texto: '10 COSAS', size: 150, color: (T || TEMAS.ciencia).acento }, { texto: 'QUE NO SABÍAS', size: 96 }, { texto: 'HACE 1 MINUTO', size: 96 }, ...(T ? [{ texto: T.nombre.toUpperCase(), size: 50, color: 'rgba(255,255,255,0.8)' }] : [])] },
    ...datos.map((d, i) => ({ tipo: 'dato', dur: DATO, tema: d.tema, idx: i, total: 10, n: i + 1, icono: d.icono, texto: d.dato, consulta: d.foto, sonidos: [[0, 'whoosh'], [0.05, 'pop']] })),
    { tipo: 'cierre', dur: CIERRE, tema: temaFondo, consulta: datos.at(-1)?.foto, sonidos: [[0, 'final']],
      lineas: [{ texto: '¿CUÁNTAS SABÍAS?', size: 110, color: (T || TEMAS.ciencia).acento }, { texto: '¿Cuántas de las 10 ya sabías?', size: 64 }, { texto: `Sigue a ${MARCA} para más`, size: 50, color: 'rgba(255,255,255,0.8)' }] }
  ];
  const tags = ['curiosidades', 'sabiasque', 'datoscuriosos', 'aprende', ...(T ? T.tags : ['cultura']), 'reels', 'potterplay'];
  const texto = `🤯 10 cosas que no sabías hace 1 minuto${T ? ` · ${T.nombre}` : ''}\n\n¿Cuántas de las 10 ya sabías? Seguro hay una que te sorprendió.${OCULTAR}Las 10 de hoy:\n${datos.map((d, i) => `${i + 1}. ${d.dato}`).join('\n')}\n\n${[...new Set(tags)].map((t) => `#${t}`).join(' ')}`;
  anotar(MEM.banco(), datos);
  return { formato: 'top10', titulo: `10 cosas que no sabías${T ? ` · ${T.nombre}` : ''}`, escenas, texto, ids: datos.map((d) => d.id) };
}

// 5 cosas de un tema que nadie te contó (2026-11-09): lo mismo que el carrusel de datos de Facebook, pero en video con
// narrador y gancho (retiene más). Facebook sigue con las imágenes; este va a Instagram, TikTok y YouTube
const TEMA_CORTO = { animales: 'los animales', ciencia: 'el espacio', historia: 'la historia', deportes: 'el fútbol', inventos: 'los inventos', cuerpo: 'tu cuerpo', geografia: 'el mundo', comida: 'la comida', tecnologia: 'la tecnología' };
// «de» + «el espacio» → «del espacio»
const deTema = (t) => TEMA_CORTO[t].startsWith('el ') ? `del ${TEMA_CORTO[t].slice(3)}` : `de ${TEMA_CORTO[t]}`;
function datos5(base, hist, temaPedido) {
  const libres = (t) => disponibles(base, hist, (x) => x.tema === t && x.tipo !== 'reto');
  const ultimo = hist.temas5?.at(-1);
  const cand = Object.keys(TEMA_CORTO).map((t) => [t, libres(t).length]).filter(([t, n]) => n >= 5 && t !== ultimo).sort((a, b) => b[1] - a[1]);
  const tema = temaPedido && TEMA_CORTO[temaPedido] ? temaPedido : cand.length ? azar(cand.slice(0, 4))[0] : azar(Object.keys(TEMA_CORTO));
  const datos = tomar(libres(tema), 5, 120);
  if (datos.length < 5) return null;
  const T = TEMAS[tema] || TEMAS.ciencia, clave = `datos5|${new Date().toISOString().slice(0, 10)}|${tema}`;
  const escenas = [
    { tipo: 'intro', dur: INTRO + 0.6, tema, portada: true, consulta: datos[0].foto, sonidos: introSonidos, iconos: datos.map((d) => d.icono),
      lineas: [{ texto: '5 COSAS', size: 140, color: T.acento }, { texto: deTema(tema).toUpperCase(), size: 110 }, { texto: 'QUE NADIE TE CONTÓ', size: 84 }],
      voz: vozConTono(`Cinco cosas ${deTema(tema)} que nadie te contó.`, clave) },
    ...datos.map((d, i) => ({ tipo: 'dato', dur: DATO, tema, idx: i, total: datos.length, n: i + 1, icono: d.icono, texto: d.dato, consulta: d.foto, sonidos: [[0, 'whoosh'], [0.05, 'pop']],
      voz: d.dato })),
    cierre(tema, '¿CUÁNTAS YA SABÍAS?', `Sigue a ${MARCA} para más`)
  ];
  const texto = `🤯 5 cosas ${deTema(tema)} que nadie te contó. ¿Cuántas ya sabías? 👀${OCULTAR}Las 5:\n${datos.map((d, i) => `${i + 1}. ${d.dato}`).join('\n')}\n\n${tags('curiosidades', 'sabiasque', 'datoscuriosos', 'aprende', ...(T.tags || []))}`;
  anotar(MEM.banco(), datos);
  return { formato: 'datos5', titulo: `5 cosas ${deTema(tema)} que nadie te contó`, escenas, texto, ids: datos.map((d) => d.id), tema5: tema };
}

function quiz(base, hist) {
  const vf = tomar(disponibles(base, hist, (x) => x.falso), 3, 125);
  const [reto] = elegir(base.filter((x) => x.tipo === 'reto'), MEM.banco('', hist.retos));
  const calc = fresco(calculo, MEM.banco('calculo:'), (c) => c.texto);
  anotar(MEM.banco(), [...vf, reto]); MEM.banco('calculo:').add(calc.texto);
  const preguntas = [
    ...vf.slice(0, 2).map((d) => ({ tipo: 'vf', d })), { tipo: 'reto', d: reto }, { tipo: 'vf', d: vf[2] }, { tipo: 'calc', d: calc }
  ];
  const respuestas = [];
  const escenas = [
    { tipo: 'intro', dur: INTRO, tema: 'inventos', portada: true, sonidos: introSonidos, iconos: ['🧠', '✅', '❌', '⏱️'],
      lineas: [{ texto: '5 PREGUNTAS', size: 140, color: TEMAS.inventos.acento }, { texto: '¿CUÁNTAS', size: 110 }, { texto: 'ACIERTAS?', size: 110 }, { texto: 'Cuenta tus puntos ✍️', size: 54, color: 'rgba(255,255,255,0.8)' }] },
    ...preguntas.map((p, i) => {
      const comun = { idx: i, total: 5 };
      if (p.tipo === 'vf') {
        const verdadero = Math.random() < 0.5, piensa = 7;
        respuestas.push(`${i + 1}. ${verdadero ? 'Verdadero' : 'Falso'}: ${p.d.dato}`);
        return { ...comun, tipo: 'vf', dur: piensa + 3.4, piensa, tema: p.d.tema, consulta: p.d.foto, icono: p.d.icono, texto: verdadero ? p.d.dato : p.d.falso, real: p.d.dato, verdadero, sonidos: cuenta(piensa, verdadero ? 'bien' : 'mal') };
      }
      if (p.tipo === 'reto') {
        const piensa = 8;
        respuestas.push(`${i + 1}. ${'ABC'[p.d.respuesta]}) ${p.d.opciones[p.d.respuesta]}. ${p.d.explicacion}`);
        return { ...comun, tipo: 'opciones', dur: piensa + 3.6, piensa, tema: 'matematicas', etiqueta: 'RETO MENTAL 🧠', texto: p.d.pregunta, opciones: p.d.opciones, respuesta: p.d.respuesta, explicacion: p.d.explicacion, sonidos: cuenta(piensa, 'bien') };
      }
      const piensa = 6;
      respuestas.push(`${i + 1}. ${'ABC'[p.d.respuesta]}) ${p.d.opciones[p.d.respuesta]}. ${p.d.explicacion}`);
      return { ...comun, tipo: 'opciones', dur: piensa + 3.2, piensa, tema: 'matematicas', etiqueta: 'CÁLCULO MENTAL ⚡', texto: p.d.texto, opciones: p.d.opciones, respuesta: p.d.respuesta, explicacion: p.d.explicacion, sonidos: cuenta(piensa, 'bien') };
    }),
    { tipo: 'cierre', dur: CIERRE, tema: 'inventos', sonidos: [[0, 'final']],
      lineas: [{ texto: '¿CUÁNTAS ACERTASTE?', size: 104, color: TEMAS.inventos.acento }, { texto: '¿Cuántas de las 5 acertaste?', size: 64 }, { texto: `Sigue a ${MARCA} para más`, size: 50, color: 'rgba(255,255,255,0.8)' }] }
  ];
  const texto = `🧠 5 preguntas: ¿cuántas aciertas?\n\nVerdadero o falso, un reto y cálculo mental, con unos segundos para pensar cada una. ¿Cuántas de las 5 acertaste?${OCULTAR}Respuestas:\n${respuestas.join('\n')}\n\n#quiz #trivia #preguntas #curiosidades #retomental #sabiasque #reels #potterplay`;
  return { formato: 'quiz', titulo: '5 preguntas: ¿cuántas aciertas?', escenas, texto, ids: vf.map((d) => d.id), retos: [reto.id] };
}

function banderasClasica(hist) {
  const ya = new Set();
  const paises = [];
  // 2026-12-05: siempre difíciles → 2 medias, 4 difíciles y 4 GOD. Antes (2026-11-10): «muy fáciles», decían en los comentarios → 2 fáciles, 3 medias, 3 difíciles y 2 GOD (de países que casi
  // nadie conoce), menos tiempo al final y la 9 pixelada
  for (const [lista, n] of [[GEO.MEDIOS.filter((c) => TODOS.includes(c)), 2], [GEO.DIFICILES.filter((c) => TODOS.includes(c)), 4], [GEO.GOD.filter((c) => TODOS.includes(c)), 4]]) {
    for (const c of nuevoUso(hist, 'banderas', lista, n, ya)) { ya.add(c); paises.push(c); }
  }
  const escenas = [
    { tipo: 'intro', dur: INTRO, tema: 'historia', portada: true, sonidos: introSonidos, iconos: mezclar(FACILES).slice(0, 5).map(bandera),
      lineas: [{ texto: 'ADIVINA', size: 120 }, { texto: 'LAS 10', size: 160, color: TEMAS.historia.acento }, { texto: 'BANDERAS', size: 120 }, { texto: 'De fácil a GOD 💀', size: 54, color: 'rgba(255,255,255,0.8)' }] },
    ...paises.map((c, i) => {
      // Dos opciones falsas del mismo continente (más difícil que al azar)
      // Trampa: si la bandera tiene una casi igual (GEO.GEMELAS), esa va de opción falsa
      const gem = mezclar((GEO.GEMELAS.find((g) => g.includes(c)) || []).filter((x) => x !== c && TODOS.includes(x)));
      const otros = [...gem, ...mezclar(CONTINENTES[continente(c)].split(' ').filter((x) => x !== c && !gem.includes(x)))].slice(0, 2);
      const ops = mezclar([c, ...otros]), piensa = [3.5, 3.5, 3.5, 3.5, 3.5, 3, 3, 3, 3.5, 2.5][i];
      return { tipo: 'opciones', dur: piensa + 1.6, piensa, idx: i, total: 10, tema: 'historia', etiqueta: i < 2 ? 'MEDIO 🟡' : i < 6 ? 'DIFÍCIL 🟠' : i < 8 ? 'GOD 💀' : i === 8 ? 'IMPOSIBLE 🔴 · PIXELADA' : 'GOD 💀 · 2 SEGUNDOS',
        geo: { c, modo: i === 8 ? 'pixel' : 'bandera' }, opciones: ops.map(nombrePais), respuesta: ops.indexOf(c), sonidos: cuenta(piensa, 'bien') };
    }),
    { tipo: 'cierre', dur: CIERRE, tema: 'historia', sonidos: [[0, 'final']],
      lineas: [{ texto: '¿CUÁNTAS ADIVINASTE?', size: 100, color: TEMAS.historia.acento }, { texto: '¿Cuántas de las 10 sacaste?', size: 64 }, { texto: `Sigue a ${MARCA} para más`, size: 50, color: 'rgba(255,255,255,0.8)' }] }
  ];
  const texto = `🌎 Adivina las 10 banderas: de fácil a GOD 💀\n\nMenos de 4 segundos por bandera, una pixelada y la última en 2 segundos. Si sacas 10 de 10, eres GOD 💀${OCULTAR}Respuestas:\n${paises.map((c, i) => `${i + 1}. ${bandera(c)} ${nombrePais(c)}`).join('\n')}\n\n#banderas #geografia #quiz #trivia #paises #curiosidades #reels #potterplay`;
  return { formato: 'banderas', variante: 'clasica', titulo: 'Adivina las 10 banderas', escenas, texto, banderas: paises };
}

// ---------- banderas variadas (2026-12-15, pedido del dueño: que no sea siempre el mismo reto) ----------
// Cada video de banderas es de una variante distinta, y una variante no vuelve hasta pasar ~2 días (salen 2 al día):
//  · clasica: 10 banderas de medio a GOD con 3 opciones (la de siempre; la última, 2 segundos);
//  · zoom: solo un pedacito de la bandera que se va alejando;
//  · pixel: pixeladas que se van aclarando;
//  · gris: sin colores, en blanco y negro (al responder se ven en color);
//  · real: «¿cuál es la bandera REAL?» entre la verdadera, una al revés, un espejo y una con colores cambiados;
//  · relampago: 12 banderas con 2 segundos cada una;
//  · gemelas: banderas casi iguales, ¿cuál es cuál?;
//  · capital: ves la bandera y eliges la capital (con la ciudad famosa de trampa);
//  · tapada: un cuadro «?» tapa el centro de la bandera (escudos y estrellas);
//  · mitad: solo la mitad de la bandera, izquierda o derecha;
//  · sinreloj: banderas normales pero sin el reloj en pantalla (el tiempo corre igual).
export const VARIANTES_BANDERAS = ['clasica', 'zoom', 'pixel', 'gris', 'real', 'relampago', 'gemelas', 'capital', 'tapada', 'mitad', 'sinreloj'];
function banderas(hist, emojiFam = '', pedida) {
  const usadas = (hist.banderasVar || []).slice(-4);
  const libres = VARIANTES_BANDERAS.filter((v) => !usadas.includes(v));
  const variante = VARIANTES_BANDERAS.includes(pedida) ? pedida : azar(libres.length ? libres : VARIANTES_BANDERAS);
  if (variante === 'clasica') return banderasClasica(hist);
  const conBandera = (l) => l.filter((c) => GEO.banderaValida(c, emojiFam));
  const ya = new Set(), n = variante === 'relampago' ? 12 : variante === 'real' ? 8 : 10;
  const uno = (lista, k = 1) => nuevoUso(hist, 'banderas', conBandera(lista), k, ya).map((c) => { ya.add(c); return c; });
  const retos = [], usos = {};
  let titulo, lineas, texto0;
  if (variante === 'gemelas') {
    const grupos = nuevoUso(hist, 'gemelas', GEO.GEMELAS.map((g) => g.join('-')), 8).map((g) => g.split('-'));
    usos.gemelas = grupos.map((g) => g.join('-'));
    grupos.forEach((g, i) => retos.push(RETO.gemelas(g, i, grupos.length, i < 3 ? 4.5 : 4)));
    titulo = 'Banderas gemelas: ¿cuál es cuál?';
    lineas = [{ texto: 'BANDERAS', size: 130 }, { texto: 'GEMELAS', size: 150, color: TEMAS.geografia.acento }, { texto: '¿CUÁL ES CUÁL?', size: 96 }];
    texto0 = '👯 Banderas gemelas: casi iguales, pero no. ¿Cuántas distingues? La última es la más perra 👀';
  } else if (variante === 'capital') {
    const lista = nuevoUso(hist, 'capitalesB', GEO.CAPITALES.map((x) => x[0]), 10);
    usos.capitalesB = lista;
    lista.forEach((c, i) => retos.push(RETO.banderaCapital(GEO.CAPITALES.find((x) => x[0] === c), i, lista.length, [4.5, 4.5, 4, 4, 4, 4, 3.5, 3.5, 3.5, 3][i])));
    titulo = 'Ves la bandera: ¿cuál es la capital?';
    lineas = [{ texto: 'BANDERA', size: 130 }, { texto: '¿CAPITAL?', size: 160, color: TEMAS.geografia.acento }, { texto: 'Casi todos dicen la ciudad famosa', size: 50, color: 'rgba(255,255,255,0.85)' }];
    texto0 = '🏛️ Ves la bandera y tienes que decir la capital. Ojo: casi nunca es la ciudad más famosa. ¿Cuántas sacas? 👀';
  } else if (variante === 'real') {
    const lista = [...uno(FACILES, 3), ...uno(GEO.MEDIOS, 4), ...uno(GEO.DIFICILES, 3)];
    for (const c of lista) { const fs = GEO.falsas(c, emojiFam); if (fs && retos.length < n) retos.push(RETO.real(c, fs, retos.length, n, retos.length < 2 ? 5 : 4.5)); }
    titulo = '¿Cuál es la bandera REAL?';
    lineas = [{ texto: '¿CUÁL ES', size: 120 }, { texto: 'LA REAL?', size: 170, color: TEMAS.geografia.acento }, { texto: 'Hay trampas: al revés, espejo y colores', size: 50, color: 'rgba(255,255,255,0.85)' }];
    texto0 = '🪞 ¿Cuál es la bandera REAL? Una está bien y las otras tienen trampa: al revés, en espejo o con los colores cambiados. ¿Cuántas aciertas? 👀';
  } else {
    const modo = { zoom: 'zoom', pixel: 'pixel', gris: 'gris', relampago: 'bandera', tapada: 'tapada', mitad: 'mitad', sinreloj: 'bandera' }[variante];
    const lista = variante === 'relampago' ? [...uno(FACILES, 4), ...uno(GEO.MEDIOS, 5), ...uno(GEO.DIFICILES, 3)]
      : [...uno(FACILES, 2), ...uno(GEO.MEDIOS, 3), ...uno(GEO.DIFICILES, 3), ...uno(GEO.GOD, 2)];
    const lento = [4.5, 4.5, 4, 4, 4, 4, 3.5, 3.5, 3.5, 3];
    const piensas = { zoom: [4.5, 4.5, 4.5, 4, 4, 4, 3.5, 3.5, 3.5, 3], pixel: lento, gris: [4, 4, 4, 4, 3.5, 3.5, 3.5, 3, 3, 3], tapada: lento, mitad: lento, sinreloj: [3.5, 3.5, 3.5, 3.5, 3.5, 3, 3, 3, 3.5, 2.5] }[variante];
    const extra = { zoom: ' · ZOOM', pixel: ' · PIXELADA', gris: ' · SIN COLOR', relampago: ' · RELÁMPAGO ⚡', tapada: ' · TAPADA', mitad: ' · MITAD', sinreloj: ' · SIN RELOJ' }[variante];
    lista.forEach((c, i) => {
      const r = RETO.bandera(c, i, n, variante === 'relampago' ? 2 : piensas[i], modo, extra);
      if (variante === 'mitad') r.escena.geo.lado = Math.random() < 0.5 ? 0 : 1;
      if (variante === 'sinreloj') r.escena.sinReloj = true;
      retos.push(r);
    });
    const T = { zoom: ['ZOOM', 'Solo ves un pedacito'], pixel: ['PIXELADAS', 'Se van aclarando'], gris: ['SIN COLOR', 'Solo la forma y las sombras'], relampago: ['RELÁMPAGO', '2 segundos por bandera'], tapada: ['TAPADA', 'Falta el centro de la bandera'], mitad: ['A MEDIAS', 'Solo ves la mitad'], sinreloj: ['SIN RELOJ', 'El tiempo corre aunque no lo veas'] }[variante];
    titulo = variante === 'relampago' ? 'Adivina las 12 banderas en 2 segundos' : `Adivina las 10 banderas: ${T[0].toLowerCase()}`;
    lineas = [{ texto: 'BANDERAS', size: 130 }, { texto: T[0], size: variante === 'relampago' ? 130 : 150, color: TEMAS.geografia.acento }, { texto: T[1], size: 56, color: 'rgba(255,255,255,0.85)' }];
    texto0 = { zoom: '🔍 Adivina las 10 banderas con zoom: solo ves un pedacito y se va alejando. De fácil a GOD 💀', pixel: '🟦 Adivina las 10 banderas pixeladas: se van aclarando, pero el tiempo corre. De fácil a GOD 💀', gris: '⚫⚪ Adivina las 10 banderas sin colores: solo la forma y las sombras. De fácil a GOD 💀', relampago: '⚡ 12 banderas, 2 segundos cada una. ¿Cuántas sacas? 👀', tapada: '❓ Adivina las 10 banderas con el centro tapado: sin escudos ni estrellas. De fácil a GOD 💀', mitad: '✂️ Adivina las 10 banderas viendo solo la mitad. De fácil a GOD 💀', sinreloj: '⏱️ Adivina las 10 banderas sin reloj: el tiempo corre aunque no lo veas. De fácil a GOD 💀' }[variante];
  }
  const total = retos.length;
  const escenas = [
    { tipo: 'intro', dur: INTRO, tema: 'geografia', portada: true, sonidos: introSonidos, iconos: mezclar(FACILES).slice(0, 5).map(bandera), lineas },
    ...retos.map((r) => r.escena),
    { tipo: 'cierre', dur: CIERRE, tema: 'geografia', sonidos: [[0, 'final']],
      lineas: [{ texto: '¿CUÁNTAS ADIVINASTE?', size: 100, color: TEMAS.geografia.acento }, { texto: `¿Cuántas de las ${total} sacaste?`, size: 64 }, { texto: `Sigue a ${MARCA} para más`, size: 50, color: 'rgba(255,255,255,0.8)' }] }
  ];
  const texto = `${texto0}${OCULTAR}Respuestas:\n${retos.map((r, i) => `${i + 1}. ${r.respuesta}`).join('\n')}\n\n#banderas #geografia #quiz #trivia #paises #curiosidades #reels #potterplay`;
  return { formato: 'banderas', variante, titulo, escenas, texto, banderas: [...ya], usos };
}

// ---------- retos de geografía difíciles (2026-11-10; scripts/lib/geo-retos.mjs) ----------
// «geo» rota entre: mixto (10 retos distintos, de fácil a GOD), siluetas, gemelas y capitales trampa
const VARIANTES_GEO = ['mixto', 'siluetas', 'gemelas', 'mixto', 'capitales'];
const NIVEL = (i, n) => { const k = i / (n - 1); return k < 0.2 ? 'FÁCIL 🟢' : k < 0.5 ? 'MEDIO 🟡' : k < 0.8 ? 'DIFÍCIL 🟠' : i === n - 1 ? 'GOD 💀' : 'IMPOSIBLE 🔴'; };
const RED_GEO = (c) => continente(c) || GEO.continenteDe(c);
// Dos países falsos del mismo continente (si se puede, que también tengan silueta)
function otrosDe(c, { silueta = false } = {}) {
  const cont = continente(c), base = cont ? CONTINENTES[cont].split(' ') : TODOS;
  return mezclar(base.filter((x) => x !== c && (!silueta || GEO.tieneSilueta(x)))).slice(0, 2);
}
// Siluetas que se reconocen (con forma: no islitas de pocos puntos)
const conForma = (c) => {
  const x = GEO.siluetas()[c]; if (!x) return false;
  const pts = x.r.reduce((a, r) => a + r.length, 0), mayor = Math.max(...x.r.map((r) => r.length));
  // Archipiélagos de islitas sueltas (Islas Marshall, Kiribati…) no se reconocen: fuera
  return c !== 'KI' && pts >= 22 && mayor >= pts * 0.45 && x.r.length <= 8;
};
const SIL_FACILES = 'IT CL BR MX US AR JP IN AU ES GB FR CA RU CN EG'.split(' ').filter(conForma);
const SIL_MEDIOS = 'HN CU PE CO VE NO SE GR TR PH ID NZ MG PT DE UA KR VN TH ZA SA IR NG KE'.split(' ').filter(conForma);
const SIL_DIFICILES = GEO.DIFICILES.filter(conForma), SIL_GOD = GEO.GOD.filter(conForma);

// n de la lista (países, grupos…) que nunca salieron o los que hace más tiempo que no salen, y quedan anotados.
// Antes la ventana se medía con el historial de TODAS las banderas: de una lista corta solo recordaba el último video
function nuevoUso(hist, clave, lista, n, ya = new Set()) {
  const b = bancoDe(hist, clave);
  return anotar(b, elegir(lista.filter((x) => !ya.has(x)).map((x) => itemDe(clave, x)), b, n)).map((x) => x.id);
}
// Un reto suelto de cada tipo → { escena, respuesta (para la descripción) }
const RETO = {
  bandera(c, i, n, piensa = 3.5, modo = 'bandera', extra = '') {
    const ops = mezclar([c, ...otrosDe(c)]);
    return { escena: { tipo: 'opciones', dur: piensa + 1.6, piensa, idx: i, total: n, tema: 'geografia', etiqueta: `${NIVEL(i, n)}${extra}`, geo: { c, modo, foco: [0.2 + Math.random() * 0.6, 0.25 + Math.random() * 0.5] }, opciones: ops.map(nombrePais), respuesta: ops.indexOf(c), sonidos: cuenta(piensa, 'bien') }, respuesta: `${bandera(c)} ${nombrePais(c)}` };
  },
  silueta(c, i, n, piensa = 4.5) {
    const ops = mezclar([c, ...otrosDe(c, { silueta: true })]);
    return { escena: { tipo: 'opciones', dur: piensa + 1.8, piensa, idx: i, total: n, tema: 'geografia', etiqueta: `${NIVEL(i, n)} · SILUETA`, pregunta: '¿Qué país es?', geo: { c, modo: 'silueta' }, opciones: ops.map(nombrePais), respuesta: ops.indexOf(c), sonidos: cuenta(piensa, 'bien') }, respuesta: `Silueta: ${nombrePais(c)} ${bandera(c)}` };
  },
  capital([c, ok, ...trampas], i, n, piensa = 4.5) {
    const ops = mezclar([ok, ...trampas.slice(0, 2)]);
    return { escena: { tipo: 'opciones', dur: piensa + 2.2, piensa, idx: i, total: n, tema: 'geografia', etiqueta: `${NIVEL(i, n)} · CAPITAL`, texto: `¿Cuál es la capital de ${nombrePais(c)}? ${bandera(c)}`, opciones: ops, respuesta: ops.indexOf(ok), explicacion: `La capital de ${nombrePais(c)} es ${ok}, no ${trampas[0]}.`, sonidos: cuenta(piensa, 'bien') }, respuesta: `Capital de ${nombrePais(c)}: ${ok}` };
  },
  banderaCapital([c, ok, ...trampas], i, n, piensa = 4.5) {
    const ops = mezclar([ok, ...trampas.slice(0, 2)]);
    return { escena: { tipo: 'opciones', dur: piensa + 2, piensa, idx: i, total: n, tema: 'geografia', etiqueta: `${NIVEL(i, n)} · CAPITAL`, pregunta: '¿Cuál es su capital?', revela: `Es ${ok}`, geo: { c, modo: 'bandera' }, opciones: ops, respuesta: ops.indexOf(ok), sonidos: cuenta(piensa, 'bien') }, respuesta: `${bandera(c)} ${nombrePais(c)}: ${ok}` };
  },
  continente(c, i, n, piensa = 4) {
    const ok = GEO.continenteDe(c), ops = mezclar([ok, ...mezclar(Object.keys(GEO.CONTINENTE_DIFICIL).filter((x) => x !== ok)).slice(0, 2)]);
    return { escena: { tipo: 'opciones', dur: piensa + 1.8, piensa, idx: i, total: n, tema: 'geografia', etiqueta: `${NIVEL(i, n)} · CONTINENTE`, pregunta: '¿De qué continente es?', revela: `Es ${nombrePais(c)}`, geo: { c, modo: 'bandera' }, opciones: ops, respuesta: ops.indexOf(ok), sonidos: cuenta(piensa, 'bien') }, respuesta: `${bandera(c)} ${nombrePais(c)}: ${ok}` };
  },
  gemelas(grupo, i, n, piensa = 4.5) {
    const items = mezclar(grupo).map((c) => ({ c, nota: nombrePais(c) })), k = Math.floor(Math.random() * items.length);
    return { escena: { tipo: 'cuadros', dur: piensa + 2.2, piensa, idx: i, total: n, tema: 'geografia', etiqueta: `${NIVEL(i, n)} · GEMELAS`, pregunta: `¿Cuál es la bandera de ${nombrePais(items[k].c)}?`, items, respuesta: k, sonidos: cuenta(piensa, 'bien') }, respuesta: `Gemelas: ${items.map((x, j) => `${'ABCD'[j]}) ${x.nota}`).join(', ')}` };
  },
  real(c, falsas, i, n, piensa = 5) {
    const NOTA = { espejo: 'ESPEJO', volteada: 'AL REVÉS', giro: 'GIRADA', colores: 'COLORES', colores2: 'COLORES' };
    const items = mezclar([{ c, v: 'real', nota: '✅ REAL' }, ...falsas.map((v) => ({ c, v, nota: NOTA[v] }))]);
    return { escena: { tipo: 'cuadros', dur: piensa + 2.2, piensa, idx: i, total: n, tema: 'geografia', etiqueta: `${NIVEL(i, n)} · ¿CUÁL ES LA REAL?`, pregunta: `¿Cuál es la bandera REAL de ${nombrePais(c)}?`, items, respuesta: items.findIndex((x) => x.v === 'real'), sonidos: cuenta(piensa, 'bien') }, respuesta: `La real de ${nombrePais(c)}: la ${'ABCD'[items.findIndex((x) => x.v === 'real')]}` };
  }
};
function geoVideo(hist, emojiFam, pedida) {
  const variante = VARIANTES_GEO.includes(pedida) ? pedida : VARIANTES_GEO[(hist.geoN || 0) % VARIANTES_GEO.length];
  const ya = new Set(), retos = [], usados = { banderas: [], capitales: [], gemelas: [] };
  const uno = (clave, lista, n = 1) => { const r = nuevoUso(hist, clave, lista, n, ya); r.forEach((x) => { ya.add(x); usados[clave === 'capitales' ? 'capitales' : 'banderas'].push(x); }); return r; };
  const conBandera = (l) => l.filter((c) => GEO.banderaValida(c, emojiFam));
  let titulo, lineas, texto0, n;
  if (variante === 'siluetas') {
    n = 10; titulo = 'Adivina el país por su silueta';
    const lista = [...uno('banderas', SIL_FACILES, 2), ...uno('banderas', SIL_MEDIOS, 3), ...uno('banderas', SIL_DIFICILES, 3), ...uno('banderas', SIL_GOD, 2)];
    lista.forEach((c, i) => retos.push(RETO.silueta(c, i, n, [4.5, 4.5, 4.5, 4, 4, 4, 3.5, 3.5, 3.5, 3][i])));
    lineas = [{ texto: 'ADIVINA', size: 120 }, { texto: 'EL PAÍS', size: 150, color: TEMAS.geografia.acento }, { texto: 'POR SU SILUETA', size: 96 }];
    texto0 = '🗺️ Adivina el país solo por su silueta: de fácil a GOD 💀. ¿Cuántas sacas de 10? 👀';
  } else if (variante === 'gemelas') {
    n = 8; titulo = 'Banderas gemelas: ¿cuál es cuál?';
    const grupos = nuevoUso(hist, 'gemelas', GEO.GEMELAS.map((g) => g.join('-')), n).map((g) => g.split('-'));
    usados.gemelas = grupos.map((g) => g.join('-'));
    grupos.forEach((g, i) => retos.push(RETO.gemelas(g, i, n, i < 3 ? 4.5 : 4)));
    lineas = [{ texto: 'BANDERAS', size: 130 }, { texto: 'GEMELAS', size: 150, color: TEMAS.geografia.acento }, { texto: '¿CUÁL ES CUÁL?', size: 96 }];
    texto0 = '👯 Banderas gemelas: casi iguales, pero no. ¿Cuántas distingues de 8? La última es la más perra 👀';
  } else if (variante === 'capitales') {
    n = 10; titulo = 'Capitales trampa';
    const lista = nuevoUso(hist, 'capitales', GEO.CAPITALES.map((x) => x[0]), n);
    usados.capitales = lista;
    lista.forEach((c, i) => retos.push(RETO.capital(GEO.CAPITALES.find((x) => x[0] === c), i, n, [4.5, 4.5, 4, 4, 4, 4, 3.5, 3.5, 3.5, 3][i])));
    lineas = [{ texto: 'CAPITALES', size: 130, color: TEMAS.geografia.acento }, { texto: 'TRAMPA', size: 150 }, { texto: 'Casi todos dicen la ciudad famosa', size: 50, color: 'rgba(255,255,255,0.85)' }];
    texto0 = '🏛️ Capitales trampa: la respuesta NO es la ciudad más famosa. ¿Cuántas sacas de 10? 👀';
  } else {
    n = 10; titulo = '10 retos de geografía: de fácil a GOD';
    // La que hace más que no sale y a la que se le puedan hacer tres falsas (dibujarlas es lento: se prueban en orden)
    let realDe = null;
    for (const x of elegir([...GEO.MEDIOS, ...FACILES].map((c) => ({ id: c })), bancoDe(hist, 'banderas'), 99)) { const fs = GEO.banderaValida(x.id, emojiFam) && GEO.falsas(x.id, emojiFam); if (fs) { realDe = [uno('banderas', [x.id])[0], fs]; break; } }
    const gem = nuevoUso(hist, 'gemelas', GEO.GEMELAS.map((g) => g.join('-')), 1)[0].split('-'); usados.gemelas = [gem.join('-')];
    const cap = nuevoUso(hist, 'capitales', GEO.CAPITALES.map((x) => x[0]), 1)[0]; usados.capitales = [cap];
    const cont = uno('banderas', conBandera(Object.values(GEO.CONTINENTE_DIFICIL).join(' ').split(' ')))[0];
    retos.push(
      RETO.bandera(uno('banderas', conBandera(FACILES))[0], 0, n, 3),
      RETO.capital(GEO.CAPITALES.find((x) => x[0] === cap), 1, n, 4),
      RETO.gemelas(gem, 2, n, 4),
      RETO.silueta(uno('banderas', SIL_MEDIOS)[0], 3, n, 4),
      RETO.bandera(uno('banderas', conBandera(GEO.MEDIOS))[0], 4, n, 4, 'pixel', ' · PIXELADA'),
      realDe ? RETO.real(realDe[0], realDe[1], 5, n, 4.5) : RETO.bandera(uno('banderas', conBandera(GEO.DIFICILES))[0], 5, n, 3.5),
      RETO.continente(cont, 6, n, 3.5),
      RETO.bandera(uno('banderas', conBandera(GEO.DIFICILES))[0], 7, n, 4, 'zoom', ' · ZOOM'),
      RETO.silueta(uno('banderas', SIL_DIFICILES)[0], 8, n, 3.5),
      RETO.bandera(uno('banderas', conBandera(GEO.GOD))[0], 9, n, 2.5, 'bandera', ' · 2 SEGUNDOS')
    );
    lineas = [{ texto: '10 RETOS', size: 140, color: TEMAS.geografia.acento }, { texto: 'DE GEOGRAFÍA', size: 110 }, { texto: 'De fácil a GOD 💀', size: 60, color: 'rgba(255,255,255,0.85)' }];
    texto0 = '🌎 10 retos de geografía de fácil a GOD 💀: banderas, siluetas, capitales trampa, gemelas, pixelada y una falsa. ¿Hasta qué nivel llegas? 👀';
  }
  const iconos = mezclar(conBandera(FACILES)).slice(0, 5).map(bandera);
  const escenas = [
    { tipo: 'intro', dur: INTRO, tema: 'geografia', portada: true, sonidos: introSonidos, iconos, lineas },
    ...retos.map((r) => r.escena),
    cierre('geografia', '¿CUÁNTAS SACASTE?', `Sigue a ${MARCA} para más`)
  ];
  const texto = `${texto0}${OCULTAR}Respuestas:\n${retos.map((r, i) => `${i + 1}. ${r.respuesta}`).join('\n')}\n\n${tags('geografia', 'banderas', 'paises', 'quiz', 'trivia', 'retos')}`;
  return { formato: 'geo', variante, titulo, escenas, texto, banderas: usados.banderas, geo: usados };
}

// ---------- «¿Cuánto sabes de GTA?» (semana del lanzamiento de GTA VI, 2026-11-11) ----------
// 8 preguntas de data/gta6.json (quiz: cada una sale de un dato con fuente), de fácil a GOD, sin repetir las últimas
function gtaQuiz(hist) {
  const D = leer(path.join(ROOT, 'data', 'gta6.json'), { quiz: [] }), n = 8;
  const usadas = new Set((hist.gtaquiz || []).slice(-Math.max(0, D.quiz.length - n)));
  const qs = mezclar(D.quiz.filter((q) => !usadas.has(q.id))).concat(mezclar(D.quiz)).filter((q, i, a) => a.indexOf(q) === i).slice(0, n);
  const respuestas = [];
  const escenas = [
    { tipo: 'intro', dur: INTRO, tema: 'gta', portada: true, consulta: 'miami ocean drive neon night', sonidos: introSonidos, iconos: ['🌴', '🎮', '🚗', '🌅', '💵'],
      lineas: [{ texto: '¿CUÁNTO SABES', size: 110 }, { texto: 'DE GTA?', size: 170, color: TEMAS.gta.acento }, { texto: '8 preguntas · de fácil a GOD 💀', size: 54, color: 'rgba(255,255,255,0.85)' }] },
    ...qs.map((q, i) => {
      const ops = mezclar([q.ok, ...q.malas]), piensa = i < 6 ? 4 : 3.5;
      respuestas.push(`${i + 1}. ${q.ok}`);
      return { tipo: 'opciones', dur: piensa + 1.9, piensa, idx: i, total: n, tema: 'gta', etiqueta: `${NIVEL(i, n)} · GTA`, texto: `${q.p} ${q.icono}`, opciones: ops, respuesta: ops.indexOf(q.ok), sonidos: cuenta(piensa, 'bien') };
    }),
    { ...cierre('gta', '¿CUÁNTAS SACASTE?', 'GTA VI sale el 19 de noviembre'), consulta: 'miami sunset palm trees' }
  ];
  // Arte oficial de GTA VI de fondo (con crédito): la portada con recortes del póster y el póster en el cierre
  if (hayArte()) {
    const fa = fondosVerticales(escenas.length);
    escenas.forEach((e, i) => { e.imagen = e.tipo === 'cierre' ? CIERRE_GTA : fa[i]; e.credito = CREDITO_GTA; delete e.consulta; });
    escenas[0].recortes = recortesAlAzar(4);
  }
  const texto = `🎮 ¿Cuánto sabes de GTA? 8 preguntas de fácil a GOD 💀 antes del lanzamiento de GTA VI (19 de noviembre). ¿Cuántas sacas? 👀${OCULTAR}Respuestas:\n${respuestas.join('\n')}\n\n${tags('gta6', 'gtavi', 'gta', 'videojuegos', 'quiz', 'gaming')}`;
  return { formato: 'gtaquiz', titulo: '¿Cuánto sabes de GTA?', escenas, texto, gtaquiz: qs.map((q) => q.id) };
}

// ---------- «Memoriza las posiciones» (2026-11-29): una cuadrícula con figuras se ve unos segundos, se voltea y preguntan
// dónde estaba una, qué había en una casilla o cuántas había de un color. 6 niveles: de 3×3 con 4 figuras a 4×4 con 9
const FORMAS = { circulo: ['el círculo', 'Círculo', 'm'], cuadrado: ['el cuadrado', 'Cuadrado', 'm'], triangulo: ['el triángulo', 'Triángulo', 'm'], estrella: ['la estrella', 'Estrella', 'f'], corazon: ['el corazón', 'Corazón', 'm'], rombo: ['el rombo', 'Rombo', 'm'] };
const COLORES = { rojo: ['#ff4d4d', 'rojo', 'roja', 'ROJAS'], azul: ['#3d8bff', 'azul', 'azul', 'AZULES'], verde: ['#2fbf71', 'verde', 'verde', 'VERDES'], amarillo: ['#ffd60a', 'amarillo', 'amarilla', 'AMARILLAS'], morado: ['#9b5de5', 'morado', 'morada', 'MORADAS'] };
const nombreFig = (f, art = true) => { const [con, sin, g] = FORMAS[f.forma]; return `${art ? con : sin} ${COLORES[f.color][g === 'f' ? 2 : 1]}`; };
const RONDAS = [
  { cols: 3, n: 4, ver: 2.5, tipo: 'donde' }, { cols: 3, n: 5, ver: 2.5, tipo: 'dondeColor' }, { cols: 3, n: 6, ver: 3, tipo: 'que' },
  { cols: 4, n: 6, ver: 3, tipo: 'dondeColor' }, { cols: 4, n: 8, ver: 3, tipo: 'que' }, { cols: 4, n: 9, ver: 3, tipo: 'cuantos' }
];
function rondaMemoria(r) {
  const celdas = mezclar([...Array(r.cols * r.cols).keys()]).slice(0, r.n), figs = [];
  const formas = Object.keys(FORMAS), colores = Object.keys(COLORES);
  if (r.tipo === 'donde') mezclar(formas).slice(0, r.n).forEach((forma, i) => figs.push({ celda: celdas[i], forma, color: azar(colores) }));
  else {
    // Trampa: la misma figura en otro color
    const base = azar(formas), cols = mezclar(colores);
    figs.push({ celda: celdas[0], forma: base, color: cols[0] }, { celda: celdas[1], forma: base, color: cols[1] });
    for (const c of celdas.slice(2)) { let f; do { f = { celda: c, forma: azar(formas), color: azar(colores) }; } while (figs.some((x) => x.forma === f.forma && x.color === f.color)); figs.push(f); }
  }
  let pregunta, ok, malas;
  const otrasCeldas = (c, sin = []) => mezclar(figs.map((f) => String(f.celda + 1)).filter((x) => x !== String(c + 1) && !sin.includes(x)));
  if (r.tipo === 'donde' || r.tipo === 'dondeColor') {
    const t = r.tipo === 'donde' ? azar(figs) : figs[0];
    pregunta = `¿En qué casilla estaba ${r.tipo === 'donde' ? FORMAS[t.forma][0] : nombreFig(t)}?`; ok = String(t.celda + 1);
    const gemela = String(figs[1].celda + 1);
    malas = r.tipo === 'dondeColor' ? [gemela, otrasCeldas(t.celda, [gemela])[0]] : otrasCeldas(t.celda).slice(0, 2);
  } else if (r.tipo === 'que') {
    const t = figs[0], otro = figs[1];
    pregunta = `¿Qué había en la casilla ${t.celda + 1}?`; ok = nombreFig(t, false);
    let f3; do { f3 = { forma: azar(formas), color: t.color }; } while (f3.forma === t.forma);
    malas = [nombreFig(otro, false), nombreFig(f3, false)];
  } else {
    const color = azar(colores), extra = entre(2, 3);
    figs.slice(-extra).forEach((f) => { f.color = color; });
    const n = figs.filter((f) => f.color === color).length;
    pregunta = `¿Cuántas figuras ${COLORES[color][3]} había?`; ok = String(n); malas = [String(n + 1), String(n > 1 ? n - 1 : n + 2)];
  }
  figs.forEach((f) => { f.color = COLORES[f.color][0]; });
  const opciones = mezclar([ok, ...malas]);
  return { pregunta, opciones, respuesta: opciones.indexOf(ok), figs, ok };
}
function memoriaVideo() {
  const n = RONDAS.length, PIENSA = 3.5;
  const rondas = RONDAS.map((r, i) => {
    const m = rondaMemoria(r), piensa = r.ver + PIENSA;
    return { tipo: 'memoria', dur: piensa + 1.6, piensa, ver: r.ver, idx: i, total: n, tema: 'matematicas', etiqueta: `${NIVEL(i, n)} · ${r.cols}×${r.cols}`, cols: r.cols, figs: m.figs, pregunta: m.pregunta, opciones: m.opciones, respuesta: m.respuesta,
      resp: r.tipo === 'que' || r.tipo === 'cuantos' ? m.ok : `Casilla ${m.ok}`,
      sonidos: [[0, 'whoosh'], [0.05, 'pop'], [r.ver, 'whoosh'], [piensa - 3, 'tock'], [piensa - 2, 'tick'], [piensa - 1, 'tick']] };
  });
  const escenas = [
    { tipo: 'intro', dur: INTRO, tema: 'matematicas', portada: true, sonidos: introSonidos, iconos: ['🧠', '👀', '⭐', '🔷', '❤️'],
      lineas: [{ texto: 'MEMORIZA', size: 140, color: TEMAS.matematicas.acento }, { texto: 'LAS POSICIONES', size: 100 }, { texto: '3 segundos para verlas', size: 56, color: 'rgba(255,255,255,0.85)' }] },
    ...rondas,
    cierre('matematicas', '¿CUÁNTAS SACASTE?', `Sigue a ${MARCA} para más`)
  ];
  const texto = `🧠 Memoriza las posiciones: ves las figuras 3 segundos y luego te pregunto. ${n} niveles, de 3×3 a 4×4. ¿Cuántas sacas?${OCULTAR}Respuestas:\n${rondas.map((e, i) => `${i + 1}. ${e.resp}`).join('\n')}\n\n${tags('memoria', 'retos', 'retomental', 'juegosmentales', 'agilidadmental')}`;
  return { formato: 'memoria', titulo: 'Memoriza las posiciones', escenas, texto, clave: { modo: 'puntaje', max: n } };
}

// ---------- modo difícil (2026-11-29: «dijeron que estaban muy fáciles») ----------
// A todos los retos: intro «subimos el nivel», menos tiempo, ningún nivel FÁCIL, la última «nivel dios», las
// respuesta sale al acabarse el tiempo de cada pregunta, grande y dicha por la voz (pedido del 2026-12-24), y un marcador al
// cierre. RESPUESTAS_AL_FINAL=1 vuelve a lo de antes: escondidas y todas juntas al final (2026-11-29 a 2026-12-24).
// RETOS_FACILES=1 lo apaga.
const CON_NIVEL = new Set(['banderas', 'geo', 'retos', 'quiz', 'emojis', 'gtaquiz', 'memoria']);
const SUBE = { 'FÁCIL 🟢': 'DIFÍCIL 🟠', 'MEDIO 🟡': 'DIFÍCIL 🟠', 'DIFÍCIL 🟠': 'IMPOSIBLE 🔴' };
function respuestaDe(e) {
  if (e.resp) return e.resp;
  if (e.tipo === 'vf') return e.verdadero ? 'Verdadero' : 'Falso';
  if (e.tipo === 'opciones' && e.sinOpciones) return e.revela ? `${e.revela.replace(/^Es /, '')}: ${e.opciones[e.respuesta]}` : e.opciones[e.respuesta];
  if (e.tipo === 'opciones') return `${'ABC'[e.respuesta]}) ${e.opciones[e.respuesta]}`;
  if (e.tipo === 'cuadros') return `${'ABCD'[e.respuesta]}${e.items[e.respuesta].nota ? `) ${e.items[e.respuesta].nota}` : ''}`;
  if (e.tipo === 'emoji') return e.respuesta;
  if (e.tipo === 'visual') return e.visual.corta.replace(/[¡!]/g, '');
  return '';
}
// Tono (2026-12-15): cada tipo de video tiene sus propias frases (scripts/lib/tono.mjs) y la misma sale en la voz del
// principio y en la primera línea de la descripción. La clave lleva la fecha de la corrida; EVITAR, las últimas frases usadas
const TIPO_TONO = { top10: 'dato', datos5: 'dato', comosehace: 'proceso', prefieres: 'eleccion', eligeuno: 'eleccion', mentalista: 'truco', carta: 'truco' };
const FECHA_TONO = new Date().toISOString().slice(0, 10);
let EVITAR_TONO = [], RED_TONO, CLASICO = false, RESPUESTA_AQUI = false;
const tipoTono = (p) => TIPO_TONO[p.formato] || 'reto';
const claveTono = (p) => p.claveTono || `${FECHA_TONO}|${p.titulo}|${p.formato}`;
const opTonoDe = (p) => ({ tipo: tipoTono(p), evitar: EVITAR_TONO, red: RED_TONO });
const fraseTono = (p) => tonoDe(claveTono(p), opTonoDe(p)).frase;
const ganchoVoz = (p) => { const f = fraseTono(p).replace(/…$/, ''); return /[?!.]$/.test(f) ? f : `${f}.`; };
function subirNivel(p, rapido = false) {
  const alFinal = process.env.RESPUESTAS_AL_FINAL === '1';
  const intro = p.escenas.find((e) => e.tipo === 'intro'), fin = p.escenas.findIndex((e) => e.tipo === 'cierre');
  const c = p.escenas.filter((e) => e.piensa != null && ['vf', 'opciones', 'cuadros', 'emoji', 'visual', 'memoria', 'nuevo'].includes(e.tipo));
  if (!intro || fin < 0 || c.length < 3) return p;
  const acento = (TEMAS[intro.tema] || TEMAS.inventos).acento;
  intro.y0 = 470;
  const nv = nivelReto(claveTono(p));
  intro._nivel = true;
  // La portada dice una sola frase; «subimos el nivel» y «respuestas al final» van escritos
  intro.voz = [ganchoVoz(p)];
  intro.lineas = [...intro.lineas.filter((l) => l.size > 60), { texto: 'SUBIMOS EL NIVEL', size: 84, color: acento }, { texto: alFinal ? 'Respuestas al final 👀' : '¿Cuántas sacas? 👀', size: 54, color: 'rgba(255,255,255,0.85)' }];
  // Trivias, banderas, geo, GTA, Honduras, logos y acertijos (no las de cálculo ni las visuales): sin opciones; solo la
  // pregunta y el reloj, y después la respuesta (pedido del 2026-12-05). RETOS_CON_OPCIONES=1 las regresa.
  const TRIVIA = ['honduras', 'logos', 'acertijos'];
  if (process.env.RETOS_CON_OPCIONES !== '1') for (const e of c) if ((e.opciones?.length ?? 0) > 2 && ((e.tipo === 'opciones' && e.tema !== 'matematicas') || (e.tipo === 'nuevo' && TRIVIA.includes(e.modulo)))) e.sinOpciones = true;
  const sinOps = c.some((e) => e.sinOpciones);
  if (sinOps) { intro.lineas[intro.lineas.length - 1].texto = alFinal ? 'Sin opciones 😈 · respuestas al final' : 'Todo sin opciones 😈'; }
  // Segundos para ver la respuesta (los retos que la animan traen los suyos)
  if (!alFinal) for (const e of c) e.finExtra ??= e.tipo === 'visual' ? 2 : 1.6;
  // Difícil: 20 % menos de tiempo. Sin portada sobran unos segundos y vuelven al reloj (10 % menos), si el video cabe con su remate y su cierre
  const conReloj = (e, k) => e.tipo === 'memoria' || (e.tipo === 'nuevo' && (e.relojDesde || e.fijo)) ? e.piensa : Math.max(2.5, Math.round(e.piensa * k * 2) / 2);
  const cabe = (k) => c.reduce((a, e) => a + conReloj(e, k) + (e.finExtra ?? 0.8), 0) + (p.sinRepaso || !alFinal ? 0 : 1.7 + 0.45 * c.length) + 10.5 <= 59, factor = rapido && cabe(0.9) ? 0.9 : 0.8;
  c.forEach((e, i) => {
    e.resp = respuestaDe(e);
    if (e.etiqueta) { const [niv, ...resto] = e.etiqueta.split(' · '); e.etiqueta = [SUBE[niv] || niv, ...resto].join(' · '); }
    if (i === c.length - 1) e.etiqueta = ['NIVEL DIOS 💀', ...String(e.etiqueta || '').split(' · ').slice(1)].join(' · ');
    if (e.tipo !== 'memoria' && !(e.tipo === 'nuevo' && (e.relojDesde || e.fijo))) { e.piensa = conReloj(e, factor); e.sonidos = cuenta(e.piensa, alFinal ? 'pop' : 'bien'); }
    e.dur = e.piensa + (e.finExtra ?? 0.8);
    if (alFinal) { e.ocultar = true; e.avisa = !p.sinRepaso && i < 2; }
    else if (!e.revelaEnRonda) { e.revelaTras = true; e.voz = dichoDe(e.resp, i, { mayusculas: e.tipo === 'visual' }); e.vozEn = [e.piensa + 0.15]; if (e.tipo === 'emoji') e.yRemate = 1330; }
    // Los que muestran la respuesta con su animación (vasos, sombras…): se dice cuando ya se ve
    else if (!e.voz) {
      e.revelaTras = true; e.voz = /AQUÍ/.test(e.sello || '') ? 'Aquí está.' : dichoDe(e.resp, i, { solo: e.modulo === 'sombra' });
      e.vozEn = [e.piensa + (e.selloTras ?? (e.finExtra > 3 ? e.finExtra - 1.3 : 0.6))];
    }
  });
  const n = c.length, paso = 0.45, a = Math.floor(n * 0.4);
  p.escenas.splice(fin, 1,
    { tipo: 'respuestas', dur: 0.4 + n * paso + 2.4, pisoDur: 0.4 + n * paso + 1.3, paso, tema: intro.tema, voz: 'Ahora sí: las respuestas.', lista: c.map((e, i) => ({ n: i + 1, texto: e.resp })), sonidos: [[0, 'whoosh'], ...c.map((_, i) => [0.4 + i * paso, 'pop'])] },
    { tipo: 'cierre', dur: 4.2, tema: intro.tema, y0: 470, sonidos: [[0, 'final']], 
      lineas: [{ texto: '¿CUÁNTAS SACASTE?', size: 96, color: acento }, { texto: `0 a ${a}: normal 😅`, size: 60 }, { texto: `${a + 1} a ${n - 1}: genio 🧠`, size: 60 }, { texto: `${n} de ${n}: mientes 🤥`, size: 60 }] });
  // Retos que ya revelan en cada ronda (vasos, cuerdas…: formato.sinRepaso): sin la escena de respuestas del final
  if (p.sinRepaso || !alFinal) p.escenas.splice(fin, 1);
  // Que las respuestas van al final se dice sobre la primera ronda (no la tapa ni le quita tiempo al reloj)
  if (alFinal && !rapido && !p.sinRepaso && !c[0].voz && c[0].tipo !== 'memoria') c[0].voz = 'Las respuestas, hasta el final.';
  if (p.sinRepaso) { intro.lineas[intro.lineas.length - 1].texto = '¿Hasta qué nivel llegas? 👀'; }
  const aviso = [rapido ? '' : nv.texto, p.sinRepaso ? '' : alFinal ? 'Las respuestas, al final del video.' : 'La respuesta sale después de cada una.'].filter(Boolean).join(' ');
  if (aviso) p.texto = `${aviso}\n${p.texto}`;
  return p;
}

// ---------- arranque rápido y los tres momentos de tono (2026-12-22; scripts/lib/arranque.mjs) ----------
const RONDAS_RAPIDO = new Set(['dato', 'vf', 'opciones', 'cuadros', 'visual', 'debate', 'prefieres', 'emoji', 'memoria', 'nuevo']);
const rondasDe = (p) => p.escenas.filter((e) => e.idx != null && RONDAS_RAPIDO.has(e.tipo));
// Quita la portada: el primer reto está en pantalla desde el cuadro 0, con el título encima mientras dura el gancho.
// titulo: las líneas grandes de la portada (o formato.rapido) como [[texto, resaltado]]
function montarRapido(p, titulo, frase) {
  const k = p.escenas.findIndex((e) => e.tipo === 'intro'), e = rondasDe(p)[0];
  if (k !== 0 || p.escenas[1] !== e) return false;
  p.escenas.splice(0, 1);
  e.arranque = e.propio ? { frase } : { frase, titulo };
  // La cuenta atrás completa empieza cuando se va el gancho (los retos con tiempos propios ya la traen aparte)
  if (!e.fijo && !e.relojDesde && e.piensa != null && !['memoria', 'debate'].includes(e.tipo)) {
    const mas = 1.1; e.arranqueEn = mas; e.piensa += mas; e.dur += mas; if (e.revelaTras) e.vozEn = [e.vozEn[0] + mas]; e.sonidos = (e.sonidos || []).map(([t, ...x]) => [t < 0.3 ? t : t + mas, ...x]);
  }
  return true;
}
// Mitad y cierre: el remate entra en la ronda del medio cuando ya se acabó su tiempo, y la petición de like + seguir va una
// sola vez, al final. Las noticias van limpias
function ponerMomentos(p, m) {
  const rondas = rondasDe(p), medio = rondas[rondaDelMedio(rondas.length)];
  if (medio && !p.sinHilo) medio.remate = { texto: m.medio, emoji: m.emoji, t0: inicioRemate(medio) };
  const fin = p.escenas.at(-1);
  if (fin?.tipo !== 'cierre') return;
  const vozPropia = [fin.voz].flat().filter(Boolean);
  // El hilo cierra con su chiste; «¿Lo recuerdas?» y «Cómo se hace» ya traen su propio final
  fin.voz = p.finPropio && vozPropia.length ? [...vozPropia, m.pedir] : [m.final, m.pedir];
  if (!p.finPropio) fin.opcional = [0];
  if (fin.propio) return; // cara propia (¿Lo recuerdas?): el módulo dibuja su cierre
  fin.pedir = true;
  const lineas = fin.lineas.filter((l) => !/^Sigue a /.test(l.texto));
  fin.lineas = p.finPropio ? lineas : [...(p.finCorto ? lineas.slice(0, 1) : lineas), { texto: m.final, size: 56, color: '#fff', parejo: true }];
}

// ---------- retos nuevos (scripts/lib/retos/*.mjs, 2026-11-29): un formato por reto y el «mixto» ----------
const AZAR = { azar, mezclar, entre };
function escenaNueva(mod, r, i, n) {
  const piensa = r.piensa ?? 5;
  return { dur: piensa + (r.finExtra ?? 1.6), sonidos: cuenta(piensa, 'bien'), etiqueta: mod.conRespuesta === false ? undefined : NIVEL(i, n), ...r, tipo: 'nuevo', modulo: mod.id, piensa, idx: i, total: n, tema: r.tema || mod.formato.tema };
}
// Lo que ya salió de cada módulo. Los que traen «familia» desde crear() (acertijos) se cruzan con los otros bancos
const usadosDe = (hist, id) => MEM.banco(`${id}:`, (hist.retosNuevos || {})[id]);
// Anota una ronda usada: su id (o familia) y las claves sueltas que quiera recordar el módulo (r.claves)
const usarRonda = (usados, r) => { if (r.id) usados.add(r); (r.claves || []).forEach((k) => usados.add(k)); };
const portada = (f) => f.lineas.map((l) => ({ ...l, color: l.color === 'acento' ? TEMAS[f.tema].acento : l.color }));
function videoReto(mod, hist) {
  const usados = usadosDe(hist, mod.id), nuevos = [], f = { ...mod.formato, ...(mod.variante ? mod.variante(AZAR, usados) : {}) };
  const n = (CLASICO && f.nClasico) || f.n || 8;
  const rondas = Array.from({ length: n }, (_, i) => {
    const r = mod.crear(Math.min(4, Math.floor((i * 5) / n)), usados, AZAR);
    usarRonda(usados, r); if (r.id) nuevos.push(r.id);
    return escenaNueva(mod, r, i, n);
  });
  const escenas = [
    { tipo: 'intro', dur: INTRO, tema: f.tema, portada: true, sonidos: introSonidos, iconos: f.iconos, lineas: portada(f), ...(f.voz ? { voz: f.voz } : {}), ...(f.consulta ? { consulta: [f.consulta].flat()[0] } : {}) },
    ...rondas,
    f.cierre ? { ...cierre(f.tema, f.cierre[0], f.cierre[1]), ...(f.cierre[2] ? { voz: f.cierre[2] } : {}) }
      : cierre(f.tema, mod.conRespuesta === false ? '¿CUÁL FUE LA MÁS DIFÍCIL?' : '¿CUÁNTAS SACASTE?', `Sigue a ${MARCA} para más`)
  ];
  // Fondos reales de Pixabay (2026-12-14): formato.consulta (texto o lista) para la portada y el cierre, y
  // formato.consultaRondas (lista) para las rondas que no traigan su propia «consulta» desde crear()
  if (f.consulta) escenas.at(-1).consulta ||= [f.consulta].flat().at(-1);
  if (f.consultaRondas) rondas.forEach((e, i) => { e.consulta ||= f.consultaRondas[i % f.consultaRondas.length]; });
  if (mod.pantalla) for (const e of escenas) e.propio = mod.id; // cara propia: el módulo dibuja todo el cuadro
  const resp = mod.conRespuesta === false ? '' : `${OCULTAR}Respuestas:\n${rondas.map((e, i) => `${i + 1}. ${e.resp}`).join('\n')}`;
  const texto = `${f.descripcion}${resp}${mod.extraTexto ? mod.extraTexto(rondas) : ''}\n\n${tags(...(f.tags || ['retos']))}`;
  return { formato: mod.id, titulo: f.titulo, escenas, texto, rapido: f.rapido, finPropio: !!mod.pantalla, sinHilo: !!mod.pantalla, sinRepaso: !!f.sinRepaso, retosNuevos: { [mod.id]: nuevos }, clave: mod.conRespuesta === false ? undefined : { modo: 'puntaje', max: n } };
}
// «Mixto»: 8 retos de tipos distintos, de difícil a GOD (uno de cada módulo mezclable, al azar)
function mixtoVideo(hist) {
  const mods = mezclar(Object.values(RETOS).filter((m) => m.mezclable && m.conRespuesta !== false));
  if (mods.length < 4) return null;
  // Se agregan rondas mientras quepan en 59 s (en modo difícil: intro 5 s, 1,8 s para ver y oír cada respuesta y cierre 4,2 s);
  // las largas (vasos, acertijos) dejan lugar a menos rondas. Entre 5 y 8.
  const nuevos = {}, elegidas = [], durDe = (r) => (r.relojDesde || r.fijo ? r.piensa : Math.max(2.5, Math.round((r.piensa ?? 5) * 0.8 * 2) / 2)) + (r.finExtra ?? 1.8);
  // Con portada (3,5 s) se apartan además 4,5 s para el remate y el cierre hablados
  let usado = 5 + 4.2 + (CLASICO ? 3 : 0);
  for (const mod of mods) {
    if (elegidas.length >= 8) break;
    const i = elegidas.length, usados = usadosDe(hist, mod.id), r = mod.crear(Math.min(4, Math.floor((i * 5) / 7)), usados, AZAR), d = durDe(r);
    if (usado + d > 59 && elegidas.length >= 5) continue;
    usado += d; elegidas.push([mod, r]); usarRonda(usados, r); // solo lo que de verdad entra al video
  }
  const n = elegidas.length;
  const rondas = elegidas.map(([mod, r], i) => {
    if (r.id) (nuevos[mod.id] ||= []).push(r.id);
    const e = escenaNueva(mod, r, i, n);
    e.etiqueta = `${NIVEL(i, n)} · ${mod.formato.corto || mod.formato.titulo.toUpperCase()}`;
    return e;
  });
  const escenas = [
    { tipo: 'intro', dur: INTRO, tema: 'matematicas', portada: true, sonidos: introSonidos, iconos: ['🧠', '👀', '🔢', '🎯', '💀'],
      lineas: [{ texto: `${n} RETOS`, size: 150, color: TEMAS.matematicas.acento }, { texto: 'TODOS DISTINTOS', size: 100 }, { texto: 'De difícil a GOD 💀', size: 56, color: 'rgba(255,255,255,0.85)' }] },
    ...rondas,
    cierre('matematicas', '¿CUÁNTAS SACASTE?', `Sigue a ${MARCA} para más`)
  ];
  const texto = `🧠 ${n} retos distintos en un minuto: ${elegidas.map(([m]) => m.formato.titulo.toLowerCase()).join(', ').replace(/, ([^,]+)$/, ' y $1')}. ¿Cuántos sacas?${OCULTAR}Respuestas:\n${rondas.map((e, i) => `${i + 1}. ${e.resp}`).join('\n')}\n\n${tags('retos', 'retomental', 'acertijos', 'juegosmentales', 'logica')}`;
  return { formato: 'mixto', titulo: `${n} retos distintos: de difícil a GOD`, escenas, texto, retosNuevos: nuevos, clave: { modo: 'puntaje', max: n } };
}

// ---------- retos visuales, ¿qué prefieres?, emojis y noticias (2026-11-01) ----------
const cierre = (tema, l1, l2) => ({ tipo: 'cierre', dur: CIERRE, tema, sonidos: [[0, 'final']],
  lineas: [{ texto: l1, size: 100, color: TEMAS[tema].acento }, { texto: l2, size: 62 }, { texto: `Sigue a ${MARCA} para más`, size: 50, color: 'rgba(255,255,255,0.8)' }] });
const tags = (...t) => [...t, 'reels', 'potterplay'].map((x) => `#${x}`).join(' ');

function retosVideo() {
  // De fácil a GOD: un tipo distinto en cada nivel
  // 5 de los 6 tipos, cada uno en un nivel (el primero ya cuesta; el GOD de verdad)
  const vs = mezclar(VISUALES).slice(0, 5).map((t, i) => {
    const b = MEM.banco('visual:'), v = fresco(() => crearVisual(t, Math.min(4, i + 1)), b, (x) => x.igual || ''); if (v.igual) b.add(v.igual); return v;
  });
  const NOMBRE_TIPO = { duplicado: 'número repetido', diferente: 'letra escondida', color: 'círculo de otro tono', fraccion: 'fracción', operacion: 'operación', nombre: 'nombre' };
  const escenas = [
    { tipo: 'intro', dur: INTRO, tema: 'matematicas', portada: true, sonidos: introSonidos, iconos: ['👀', '🔎', '🧮', '✍️', '🎨'],
      lineas: [{ texto: '5 RETOS', size: 150, color: TEMAS.matematicas.acento }, { texto: 'DE FÁCIL A GOD', size: 104 }, { texto: 'Del nivel 3 no pasa cualquiera', size: 58, color: 'rgba(255,255,255,0.85)' }] },
    // Los de buscar (número repetido, letra escondida, tono) tienen más tiempo
    ...vs.map((v, i) => { const piensa = ['duplicado', 'diferente', 'color'].includes(v.tipo) ? 9 : 7; return { tipo: 'visual', dur: piensa + 2.6, piensa, idx: i, total: vs.length, tema: 'matematicas', visual: v, sonidos: cuenta(piensa, 'bien') }; }),
    cierre('matematicas', '¿HASTA QUÉ NIVEL LLEGASTE?', 'Del 1 (fácil) al 5 (GOD)')
  ];
  const texto = `👀 5 retos visuales de fácil a GOD 💀: ${vs.map((v) => NOMBRE_TIPO[v.tipo]).join(', ').replace(/, ([^,]+)$/, ' y $1')}. ¿Hasta qué nivel llegas antes de que se acabe el tiempo?${OCULTAR}Respuestas:\n${vs.map((v, i) => `${i + 1}. ${v.corta.replace(/[¡!]/g, '')}`).join('\n')}\n\n${tags('retos', 'acertijos', 'retovisual', 'juegosmentales', 'agilidadmental')}`;
  return { formato: 'retos', rapido: [['5 RETOS', true], ['VISUALES', false]], titulo: '5 retos visuales: de fácil a GOD', escenas, texto, clave: { modo: 'puntaje', max: vs.length } };
}

// ---------- retos de debate (2026-11-06): «5 retos que dividen a internet» ----------
// Los tres tipos de scripts/lib/debate.mjs mezclados (error a propósito, «aquí se cae medio mundo», «¿cuántos ves?»). La
// respuesta no sale en el video: el bot la publica en los comentarios unas horas después (clave «debate»)
function debateVideo() {
  const usados = MEM.banco();
  // 2026-12-23: uno o dos «divide» por video (son 120 y las figuras 219: así duran parecido), y ninguno si todos salieron en
  // el último mes
  const quedan = quedanDebate('divide', usados), tipos = mezclar(['error', quedan ? 'divide' : 'error', 'cuenta', 'error', quedan > 1 ? azar(['divide', 'cuenta', 'cuenta']) : 'cuenta']), vistos = new Set(), ds = [];
  for (const t of tipos) { let d, k = 0; do { d = crearDebate(t, usados); } while (vistos.has(d.pregunta) && ++k < 20); vistos.add(d.pregunta); d.claves.forEach((c) => usados.add(c)); ds.push(d); }
  const ESCRIBE = 2.6, PIENSA = 5, aqui = RESPUESTA_AQUI; // aqui: la respuesta se ve en el video (TikTok y YouTube no tienen bot de comentarios)
  const sonidos = (escribe, piensa) => [[0, 'whoosh'], [0.05, 'pop'], ...Array.from({ length: piensa - 1 }, (_, k) => [escribe + piensa - (k + 1), k < 2 ? 'tock' : 'tick']), [escribe + piensa, aqui ? 'bien' : 'pop']];
  const escenas = [
    { tipo: 'intro', dur: 2.6, tema: 'debate', portada: true, sonidos: introSonidos, iconos: ['🤯', '✏️', '🧮', '👀', '🔥'], voz: 'Cinco retos que dividen a internet.',
      lineas: [{ texto: '5 RETOS', size: 150, color: TEMAS.debate.acento }, { texto: 'QUE DIVIDEN', size: 110 }, { texto: 'A INTERNET', size: 110 }, { texto: '¿Cuántas sacas?', size: 56, color: 'rgba(255,255,255,0.85)' }] },
    ...ds.map((d, i) => ({ tipo: 'debate', dur: ESCRIBE + PIENSA + 2.8, escribe: ESCRIBE, piensa: PIENSA, idx: i, total: ds.length, tema: 'debate', debate: d, voz: d.voz, sonidos: sonidos(ESCRIBE, PIENSA), ...(aqui ? { muestra: true, finExtra: 2.3 } : {}) })),
    { ...cierre('debate', '¿CUÁNTAS SACASTE?', aqui ? 'El porqué de cada una, en la descripción' : 'Las respuestas, en unas horas en los comentarios') }
  ];
  const lista = ds.map((d, i) => `${i + 1}) ${d.correcta}. ${d.explica}`).join('\n');
  const texto = `🤯 5 retos que dividen a internet. ¿Cuál te hizo dudar más? 👀${OCULTAR}${aqui ? `Las respuestas:\n${lista}` : 'Las respuestas, en los comentarios en unas horas 👀'}\n\n${tags('retos', 'debate', 'acertijos', 'matematicas', 'logica')}`;
  const revelar = `✅ Las respuestas:\n${lista}\n¿Cuántas sacaste? 👀`;
  return { formato: 'debate', rapido: [['5 RETOS', true], ['QUE DIVIDEN', false]], titulo: '5 retos que dividen a internet', escenas, texto, clave: aqui ? { modo: 'puntaje', max: ds.length } : { modo: 'debate', revelar } };
}

function prefieresVideo(hist) {
  const base = leer(path.join(ROOT, 'data', 'prefieres.json'), []), b = MEM.banco('', hist.prefieres), elegidos = elegir(base, b, 8);
  if (elegidos.length < 8) return null;
  anotar(b, elegidos);
  const escenas = [
    { tipo: 'intro', dur: INTRO, tema: 'prefieres', portada: true, sonidos: introSonidos, iconos: elegidos.slice(0, 3).flatMap((x) => [x.icono_a, x.icono_b]).slice(0, 5),
      lineas: [{ texto: '¿QUÉ', size: 150, color: TEMAS.prefieres.acento }, { texto: 'PREFIERES?', size: 130 }, { texto: '8 decisiones imposibles', size: 58, color: 'rgba(255,255,255,0.85)' }] },
    ...elegidos.map((x, i) => ({ tipo: 'prefieres', dur: 6.3, piensa: 4.5, idx: i, total: 8, tema: 'prefieres', a: x.a, b: x.b, icono_a: x.icono_a, icono_b: x.icono_b, consultaA: x.foto_a, consultaB: x.foto_b, sonidos: cuenta(4.5, 'bien'),
      voz: `${i === 0 ? '¿Qué prefieres? ' : ''}${x.a}… o ${x.b}?` })),
    cierre('prefieres', '¿CUÁL FUE LA MÁS DIFÍCIL?', 'Seguro hubo una que te hizo dudar 🤔')
  ];
  const texto = `🤔 ¿Qué prefieres? 8 decisiones imposibles en menos de un minuto.\n\n${elegidos.map((x, i) => `${i + 1}. ${x.icono_a} ${x.a} o ${x.icono_b} ${x.b}`).join('\n')}\n\n¿Cuál fue la más difícil para ti?\n\n${tags('queprefieres', 'dilemas', 'preguntas', 'juegos')}`;
  return { formato: 'prefieres', titulo: '¿Qué prefieres?', rapido: [['8 DECISIONES', true], ['IMPOSIBLES', false]], finCorto: true, escenas, texto, prefieres: elegidos.map((x) => x.id) };
}

const CATEGORIA_EMOJI = { pelicula: '🎬 PELÍCULA', serie: '📺 SERIE', cancion: '🎵 CANCIÓN', pais: '🌎 PAÍS', personaje: '🦸 PERSONAJE', refran: '💬 REFRÁN', comida: '🍽️ COMIDA' };
function emojisVideo(hist) {
  const base = leer(path.join(ROOT, 'data', 'emojis.json'), []), b = MEM.banco('', hist.emojis);
  // De más fácil a más difícil
  const duros = base.filter((x) => x.dificultad >= 2);
  const elegidos = elegir(duros.length >= 8 ? duros : base, b, 8).sort((x, y) => x.dificultad - y.dificultad);
  if (elegidos.length < 8) return null;
  anotar(b, elegidos);
  const escenas = [
    { tipo: 'intro', dur: INTRO, tema: 'emojis', portada: true, sonidos: introSonidos, iconos: ['🎬', '🎵', '🌎', '🦸', '💬'],
      lineas: [{ texto: 'ADIVINA', size: 130 }, { texto: 'CON EMOJIS', size: 130, color: TEMAS.emojis.acento }, { texto: 'Películas, canciones, países…', size: 56, color: 'rgba(255,255,255,0.85)' }] },
    ...elegidos.map((x, i) => ({ tipo: 'emoji', dur: 6.6, piensa: 4, idx: i, total: 8, tema: 'emojis', etiqueta: CATEGORIA_EMOJI[x.categoria] || '🤔 ADIVINA', emojis: x.emojis, respuesta: x.respuesta, sonidos: cuenta(4, 'bien') })),
    cierre('emojis', '¿CUÁNTAS ADIVINASTE?', '¿Cuántas de las 8 sacaste?')
  ];
  const texto = `🤔 Adivina con emojis: películas, canciones, países y más. 4 segundos para cada una. ¿Cuántas sacas de 8?${OCULTAR}Respuestas:\n${elegidos.map((x, i) => `${i + 1}. ${x.emojis} → ${x.respuesta}`).join('\n')}\n\n${tags('adivina', 'emojis', 'retos', 'peliculas', 'juegos')}`;
  return { formato: 'emojis', titulo: 'Adivina con emojis', escenas, texto, emojis: elegidos.map((x) => x.id), clave: { modo: 'puntaje', max: 8 } };
}

const ETIQUETA_NOTICIA = { videojuegos: '🎮 VIDEOJUEGOS', futbol: '⚽ FÚTBOL', ciencia: '🔭 CIENCIA', tecnologia: '📱 TECNOLOGÍA', general: '📰 NOTICIA', honduras: '📍 HONDURAS' };
const FONDO_NOTICIA = { videojuegos: ['video game controller', 'gamer neon room', 'arcade lights'], futbol: ['soccer stadium crowd', 'soccer ball grass', 'football fans stadium'], ciencia: ['galaxy stars space', 'science laboratory', 'earth from space'], tecnologia: ['smartphone technology', 'circuit board macro', 'data center lights'], general: ['newspaper printing', 'city news'], honduras: ['tropical city latin america', 'palm trees beach', 'latin american street'] };
async function noticiasVideo(hist, enfoque = '') {
  // Las del día las junta noticias.yml (scripts/noticias.mjs, ya ordenadas por importancia); si no están, se leen ahora.
  // Encima van tus cambios por Telegram: las que quitaste no salen, las fijadas y las tuyas van primero
  // La lista más nueva entre la del estado (6:23) y la del almacén (la que actualizas desde el bot); si tiene más de
  // 2 horas se vuelve a juntar (y se guarda, para que el bot muestre la misma numeración)
  const enDb = await yaSalieronDb(10); // lo publicado o descartado en la base de noticias (Supabase)
  const local = leer(path.join(ROOT, 'data', 'noticias-hoy.json'), {}), enBot = await noticiasGuardadas(hoyHN()).catch(() => ({ at: 0, items: [] }));
  let { at, items: lista } = enBot.at >= (Date.parse(local.fecha) || 0) && enBot.items.length ? enBot : { at: Date.parse(local.fecha) || 0, items: local.items || [] };
  if (lista.length < 4 || Date.now() - at > 2 * 3600e3) {
    const nuevas = await juntarNoticias({ yaSalieron: [...(hist.noticiasTitulos || []).slice(-150), ...enDb.titulos], vistos: new Set([...hist.noticias.slice(-300), ...enDb.links]) }).catch(() => []);
    if (nuevas.length >= 4) { lista = nuevas; console.error(`Noticias: actualizadas ahora (${nuevas.length})`); await guardarNoticias(hoyHN(), nuevas).catch(() => {}); }
  } else console.error(`Noticias: las de las ${new Date(at).toLocaleTimeString('es-HN', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Tegucigalpa' })}`);
  const ops = await cambiosDe(hoyHN()).catch(() => []);
  // Ni el mismo enlace ni la misma historia de otro día (por el título: otro medio puede contar lo mismo)
  const vistas = new Set([...hist.noticias.slice(-300), ...enDb.links]), titulos = [...(hist.noticiasTitulos || []).slice(-150), ...enDb.titulos];
  const frescas = noticiasConCambios(lista, ops).filter((n) => n.propia || (!vistas.has(n.link) && !titulos.some((t) => misma(t, n.titulo))));
  // enfoque «honduras» (prueba de Facebook local): las de Honduras primero, el resto completa hasta 5
  const ordenadas = enfoque === 'honduras' ? [...frescas.filter((n) => n.cat === 'honduras'), ...frescas.filter((n) => n.cat !== 'honduras')] : frescas;
  const elegidas = ordenadas.slice(0, N_REEL);
  // Siempre una de Honduras (2026-11-28): si el reel no trae ninguna, se toma la mejor de Honduras de la lista o, si no hay,
  // se buscan las de los últimos 3 días; va en el segundo lugar (la primera sigue siendo la más importante)
  // En pausa desde 2026-12-05 (el público se aburrió de lo de Honduras); con HONDURAS=1 vuelve
  if (process.env.HONDURAS === '1' && !elegidas.some((n) => n.cat === 'honduras')) {
    let hn = frescas.find((n) => n.cat === 'honduras');
    if (!hn) hn = (await juntarNoticias({ horas: 72, max: 80, yaSalieron: titulos, vistos: vistas }).catch(() => [])).find((n) => n.cat === 'honduras' && !elegidas.some((x) => x.link === n.link));
    if (hn) { elegidas.splice(Math.min(1, elegidas.length), 0, hn); if (elegidas.length > N_REEL) elegidas.pop(); console.error(`Noticias: agregada una de Honduras: ${hn.titulo}`); }
    else console.error('Noticias: no encontré ninguna de Honduras para hoy');
  }
  if (elegidas.length < 3) return null;
  // La narración alarga cada escena lo que haga falta (titular + resumen)
  const durNoticia = Math.min(13, Math.max(8.5, 51.5 / elegidas.length));
  const hoy = new Date(Date.now() - 6 * 3600e3).toLocaleDateString('es-HN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const corta = (f) => new Date(f).toLocaleDateString('es-HN', { day: 'numeric', month: 'short', timeZone: 'America/Tegucigalpa' });
  const escenas = [
    { tipo: 'intro', dur: INTRO, tema: 'noticias', portada: true, consulta: 'city timelapse morning', sonidos: introSonidos, iconos: ['📰', '🎮', '⚽', '🔭'], voz: 'Las noticias de hoy, en un minuto.',
      lineas: [{ texto: 'NOTICIAS', size: 140, color: TEMAS.noticias.acento }, { texto: enfoque === 'honduras' ? 'DE HONDURAS' : 'DE HOY', size: enfoque === 'honduras' ? 96 : 120 }, { texto: hoy, size: 56, color: 'rgba(255,255,255,0.85)' }] },
    ...elegidas.map((n, i) => ({ tipo: 'noticia', dur: durNoticia, idx: i, total: elegidas.length, tema: 'noticias', etiqueta: ETIQUETA_NOTICIA[n.cat] || '📰 NOTICIA', consulta: azar(FONDO_NOTICIA[n.cat] || FONDO_NOTICIA.general), icono: n.icono || '📰', titular: n.titulo, resumen: n.resumen || '', pie: n.propia ? n.medio : `${n.medio} · ${corta(n.fecha)}`, voz: [n.titulo.replace(/["“”]/g, ''), n.resumen].filter(Boolean).join('. ').replace(/\.\./g, '.'), sonidos: [[0, 'whoosh'], [0.05, 'pop']] })),
    { ...cierre('noticias', '¿CUÁL TE SORPRENDIÓ MÁS?', 'Las noticias del día en menos de un minuto'), voz: '¿Cuál te sorprendió más? Mañana, más noticias.' }
  ];
  const texto = `📰 Las noticias de hoy en un minuto.\n\n${elegidas.map((n, i) => `${i + 1}. ${n.titulo}${n.resumen ? `\n${n.resumen}` : ''} (${n.medio})`).join('\n\n')}\n\n¿Cuál te sorprendió más?\n\n${tags('noticias', 'ultimahora', ...(enfoque === 'honduras' ? ['honduras', 'catracho'] : []), ...new Set(elegidas.map((n) => n.cat).filter((c) => c !== 'general')))}`;
  return { formato: 'noticias', titulo: enfoque === 'honduras' ? 'Noticias de Honduras' : 'Noticias de hoy', escenas, texto, noticias: elegidas.map((n) => n.link), noticiasTitulos: elegidas.map((n) => n.titulo), noticiasItems: elegidas };
}

// ---------- «Cómo se hace» (2026-11-03): la fábrica en 2D animada, recorrida en un solo plano, con fotos reales ----------
// Pasa del minuto (de 62 a 88 s): no va a las historias, que aceptan hasta 60. Datos: data/como-se-hace.json (60 productos)
// Lo publica como-se-hace.yml dos veces al día; no se repite un producto hasta que salieron casi todos los demás
function comoSeHace(hist) {
  const base = leer(path.join(ROOT, 'data', 'como-se-hace.json'), []), usados = new Set((hist.comosehace || []).slice(-Math.max(1, base.length - 5)));
  const p = azar(base.filter((x) => !usados.has(x.id))) || azar(base);
  if (!p) return null;
  const n = p.pasos.length, fotos = p.fotos || [], T = TEMAS[p.tema] ? p.tema : 'inventos', hace = /^(los|las) /.test(p.titulo) ? 'hacen' : 'hace';
  const escenas = [
    { tipo: 'intro', dur: 3.4, tema: T, portada: true, consulta: fotos[0], sonidos: introSonidos, iconos: [...new Set(p.pasos.map((x) => x.salida))].slice(0, 5),
      voz: `Así se ${hace} ${p.titulo}.`,
      lineas: [{ texto: `CÓMO SE ${hace.toUpperCase()}`, size: 104, color: TEMAS[T].acento }, { texto: p.titulo.toUpperCase(), size: 124 }, { texto: `${n} pasos: de la fábrica a tus manos`, size: 50, color: 'rgba(255,255,255,0.85)' }] },
    // Toda la fábrica en un solo plano: unos 7,8 s por máquina y un «whoosh» cada vez que la cámara viaja a la siguiente
    { tipo: 'linea', dur: 7.8 * n, tema: T, etiqueta: `ASÍ SE ${hace.toUpperCase()} ${p.titulo.toUpperCase()}`, pasos: p.pasos,
      voz: p.pasos.map((x) => x.texto), whoosh: true, sonidos: [[0, 'pop']] },
    { tipo: 'proceso', dur: 6.5, tema: T, etiqueta: '¿SABÍAS QUE…?', resultado: p.icono, texto: p.dato, voz: `¿Sabías que…? ${p.dato}`, consultaA: fotos[0], sonidos: [[0, 'pop'], [0.2, 'bien']] },
    { ...cierre(T, '¿QUÉ FABRICAMOS LA PRÓXIMA?', 'Cada día, una fábrica nueva'), voz: '¿Qué fabricamos la próxima vez?' }
  ];
  const texto = `🏭 Así se ${hace} ${p.titulo} ${p.icono}, paso a paso: de la materia prima hasta la tienda.\n\n${p.pasos.map((x, i) => `${i + 1}. ${x.nombre[0] + x.nombre.slice(1).toLowerCase()}: ${x.texto}`).join('\n')}\n\n💡 ${p.dato}\n\n¿Qué quieres que mostremos la próxima vez?\n\n${tags('comosehace', 'asisehace', 'fabricas', 'procesos', 'curiosidades', 'aprende')}`;
  return { formato: 'comosehace', finPropio: true, titulo: `Cómo se ${hace} ${p.titulo}`, escenas, texto, comosehace: p.id, duracion: { min: 62, max: 88 } };
}

// ---------- principal ----------
// Qué formato toca: lo pedido, o el que diga la rotación
export function elegirFormato(o, hist) {
  // Nunca dos formatos iguales seguidos (por ejemplo, después de una prueba a mano)
  let paso = hist.total;
  if (ROTACION[paso % ROTACION.length] === hist.formatos.at(-1)) paso++;
  // Turno que va SOLO a Instagram (sin Facebook): ahí los retos nuevos tienen prioridad, también en «estrella» (21:10)
  const soloIG = o.instagram !== 'no' && o.facebook === 'no';
  let formato = o.formato === 'estrella' ? 'variado' : o.formato !== 'auto' ? o.formato : ROTACION[paso % ROTACION.length];
  // «variado» (2026-11-29): en cada turno sale el reto que hace más tiempo que no sale; «dilemas»: ¿qué prefieres? o
  // «elige uno, elimina uno», el que toque
  const masViejo = (lista) => lista.map((f, i) => [hist.formatos.lastIndexOf(f), i, f]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][2];
  if (formato === 'variado') {
    const hay = (f) => ['mixto', 'retos', 'memoria'].includes(f) || RETOS[f];
    // lib/rotacion-retos.mjs: nada repetido ni parecido en ~2 días, mezcla de nuevos y anteriores (la «estrella» suma geografía)
    const disponibles = [...VARIADO.filter(hay), ...(o.formato === 'estrella' ? ['geo'] : [])];
    formato = elegirReto({ formatos: hist.formatos, disponibles, nuevos: RETOS_NUEVOS.filter(hay), soloIG, turno: hist.total }) || masViejo(VARIADO.filter(hay));
  }
  if (formato === 'dilemas') formato = masViejo(['prefieres', ...(RETOS.eligeuno ? ['eligeuno'] : [])]);
  return formato;
}
export async function armarPieza(formato, { o, hist, emojiFont = '' }) {
  CLASICO = arranqueDe(o) === 'clasico'; RESPUESTA_AQUI = respuestaEnVideo(o);
  const base = cargarDatos();
  const hacer = { debate: debateVideo, comosehace: () => comoSeHace(hist), top10: () => top10(base, hist, o.tema), datos5: () => datos5(base, hist, o.tema), geo: () => geoVideo(hist, emojiFont, o.tema), gtaquiz: () => gtaQuiz(hist), quiz: () => quiz(base, hist), banderas: () => banderas(hist, emojiFont, o.variante), retos: retosVideo, memoria: memoriaVideo, prefieres: () => prefieresVideo(hist), emojis: () => emojisVideo(hist), noticias: () => noticiasVideo(hist), noticiashn: () => noticiasVideo(hist, 'honduras') };
  hacer.mixto = () => mixtoVideo(hist);
  for (const m of Object.values(RETOS)) hacer[m.id] ||= () => videoReto(m, hist);
  if (!hacer[formato]) throw new Error(`--formato debe ser ${Object.keys(hacer).join(', ')} o auto`);
  // Si un formato no tiene material (sin noticias frescas, por ejemplo), sale un quiz
  return (await hacer[formato]()) || quiz(base, hist);
}
// Lo que salió en este video, al historial. «vistos» (lib/memoria.mjs) manda; las listas de siempre quedan de respaldo
export function anotarPieza(hist, pieza, frase) {
  hist.vistos = podar(unirVistos(hist.vistos, MEM.nuevos));
  hist.ids.push(...(pieza.ids || [])); hist.retos.push(...(pieza.retos || [])); hist.banderas.push(...(pieza.banderas || []));
  if (pieza.comosehace) hist.comosehace = [...(hist.comosehace || []), pieza.comosehace].slice(-40);
  hist.prefieres.push(...(pieza.prefieres || [])); hist.emojis.push(...(pieza.emojis || [])); hist.noticias.push(...(pieza.noticias || [])); hist.noticiasTitulos = [...(hist.noticiasTitulos || []), ...(pieza.noticiasTitulos || [])].slice(-150);
  hist.prefieres = hist.prefieres.slice(-150); hist.emojis = hist.emojis.slice(-160); hist.noticias = hist.noticias.slice(-300);
  hist.formatos.push(pieza.formato); hist.total++;
  if (frase) hist.tonos = [...(hist.tonos || []), frase].slice(-40);
  for (const [k, v] of Object.entries(pieza.usos || {})) hist[k] = [...(hist[k] || []), ...v].slice(-60);
  if (pieza.formato === 'banderas' && pieza.variante) hist.banderasVar = [...(hist.banderasVar || []), pieza.variante].slice(-12);
  if (pieza.tema5) hist.temas5 = [...(hist.temas5 || []), pieza.tema5].slice(-10);
  for (const [k, ids] of Object.entries(pieza.retosNuevos || {})) { hist.retosNuevos ||= {}; hist.retosNuevos[k] = [...(hist.retosNuevos[k] || []), ...ids].slice(-200); }
  if (pieza.gtaquiz) hist.gtaquiz = [...(hist.gtaquiz || []), ...pieza.gtaquiz].slice(-40);
  if (pieza.geo) { hist.geoN = (hist.geoN || 0) + 1; for (const k of ['capitales', 'gemelas']) hist[k] = [...(hist[k] || []), ...pieza.geo[k]].slice(-60); }
  hist.ids = hist.ids.slice(-500); hist.retos = hist.retos.slice(-60); hist.banderas = hist.banderas.slice(-150); hist.formatos = hist.formatos.slice(-100);
}

async function main() {
  const o = parseCli({
    formato: { type: 'string', default: 'auto' }, tema: { type: 'string' }, facebook: { type: 'string', default: 'si' },
    historia: { type: 'boolean', default: true }, instagram: { type: 'string', default: 'si' },
    // TikTok: draft = también como borrador (la copia con solo efectos: allí se le pone la canción del momento)
    // arranque: auto | rapido | clasico (scripts/lib/arranque.mjs)
    arranque: { type: 'string', default: 'auto' },
    variante: { type: 'string' }, tiktok: { type: 'string', default: 'no' }, youtube: { type: 'string', default: 'si' }, 'dry-run': { type: 'boolean', default: false }, perfil: { type: 'boolean', default: false }, still: { type: 'string' }, 'solo-texto': { type: 'boolean', default: false }
  });
  const fx = setupNode(), emojiFont = fx.emoji ? `"${fx.emoji}"` : '';
  const hist = { ids: [], retos: [], banderas: [], formatos: [], prefieres: [], emojis: [], noticias: [], total: 0, ...leer(HIST, {}) };
  const formato = elegirFormato(o, hist);
  usarMemoria(hist);
  const pieza = await armarPieza(formato, { o, hist, emojiFont });
  EVITAR_TONO = hist.tonos || []; RED_TONO = redTono(o);
  const conNivel = CON_NIVEL.has(pieza.formato) || pieza.formato === 'mixto' || (RETOS[pieza.formato] && RETOS[pieza.formato].conRespuesta !== false);
  const conTono = pieza.formato !== 'noticias', arranque = conTono ? arranqueDe(o) : 'clasico';
  // El gancho se dice en 2 o 3 s (en la portada o sobre el primer reto): se busca una frase corta, y la misma va en la descripción
  const momentos = conTono ? hiloCorto(claveTono(pieza), opTonoDe(pieza), { maxInicio: INICIO_MAX }) : null;
  if (momentos) pieza.claveTono = momentos.clave;
  const tituloRapido = pieza.rapido || pieza.escenas[0].lineas.filter((l) => l.size > 60).map((l) => [l.texto, !!l.color && l.color !== '#fff']);
  if (conNivel && process.env.RETOS_FACILES !== '1') subirNivel(pieza, arranque === 'rapido');
  const rapido = arranque === 'rapido' && montarRapido(pieza, tituloRapido, pieza.sinHilo ? [pieza.escenas[0].voz].flat()[0] : ganchoVoz(pieza));
  console.error(`Formato: ${pieza.titulo}`);
  if (rapido) console.error('Arranque rápido: el primer reto, desde el cuadro 0');
  // Gancho hablado del tipo de video al empezar (los retos con «subimos el nivel» ya lo traen en su intro)
  const introT = pieza.escenas.find((e) => e.tipo === 'intro');
  if (pieza.formato !== 'noticias' && introT && !introT._nivel && !pieza.sinHilo) {
    introT.voz = [ganchoVoz(pieza)]; // una sola frase: lo demás ya está escrito en la portada
  }
  // Portada: 3,5 s como máximo y en movimiento, con la frase en una cinta que se llena mientras se dice
  if (introT) { introT.tope = PORTADA_MAX; introT.viva = true; if (conTono && !pieza.sinHilo) introT.frase = ganchoVoz(pieza); }
  if (momentos) ponerMomentos(pieza, momentos);
  if (o['solo-texto']) { // revisión de textos: descripción final y lo que se narra en cada escena, sin renderizar
    const txt = conTono && !pieza.sinHilo ? textoConTono(pieza.texto, claveTono(pieza), opTonoDe(pieza)) : pieza.texto;
    console.log(JSON.stringify({ formato: pieza.formato, variante: pieza.variante, titulo: pieza.titulo, texto: txt, arranque: rapido ? 'rapido' : 'clasico', voz: pieza.escenas.map((e, i) => [i, e.tipo, [e.arranque?.frase, e.voz, e.remate && `(mitad) ${e.remate.texto}`].flat().filter(Boolean).join(' | ')]) }));
    return;
  }

  const fondos = await ponerFondos(pieza.escenas);
  if (fondos) console.error(`Fotos y videos reales: ${fondos}`);
  guardarStock();

  const outDir = path.join(ROOT, 'out'); fs.mkdirSync(outDir, { recursive: true });
  // Retos y dilemas: transiciones y tensión. Sin portada el video puede ser más corto (46 s) en vez de rellenar con pausas
  const dinamico = !['noticias', 'comosehace'].includes(pieza.formato), duracion = pieza.duracion || (rapido ? { min: 46, max: 59.5 } : undefined);
  const nombre = `quiz-${pieza.formato}-${new Date().toISOString().slice(0, 10)}-${(hist.total + 1)}`;
  const melodia = MELODIA_IDS[hist.total % MELODIA_IDS.length];
  if (o.still != null) {
    // Varios cuadros del mismo video: --still 4,9,13.5 (y la línea de tiempo de las escenas, para saber dónde mirar)
    // «mitad»: el remate; «final»: el cierre. Los tiempos se saben después de un primer cuadro
    const inicioDe = (e) => pieza.escenas.slice(0, pieza.escenas.indexOf(e)).reduce((a, x) => a + x.dur, 0), medio = pieza.escenas.find((e) => e.remate);
    const cuando = { mitad: () => (medio ? inicioDe(medio) + medio.remate.en + 0.6 : 0), final: () => inicioDe(pieza.escenas.at(-1)) + 3 };
    for (const pedido of String(o.still).split(',')) {
      const png = path.join(outDir, `${nombre}-${pedido}s.png`);
      if (cuando[pedido]) await renderQuiz({ escenas: pieza.escenas, out: png, emojiFont, still: '0', melodia, dinamico, duracion });
      const s = cuando[pedido] ? cuando[pedido]().toFixed(2) : pedido;
      await renderQuiz({ escenas: pieza.escenas, out: png, emojiFont, still: s, melodia, dinamico, duracion });
      console.log(png);
    }
    let t = 0; console.error(pieza.escenas.map((e) => { const r = `${t.toFixed(1)}s ${e.tipo}${e.modulo ? `:${e.modulo}` : ''} (${e.dur.toFixed(1)} s${e.piensa != null ? `, reloj hasta ${e.piensa}` : ''})`; t += e.dur; return r; }).join('\n') + `\nTotal: ${t.toFixed(1)} s`);
    return;
  }
  const video = path.join(outDir, `${nombre}.mp4`);
  const estilo = azar(ESTILO[pieza.formato] || ['pop']);
  const r = await renderQuiz({ escenas: pieza.escenas, out: video, emojiFont, estilo, semilla: hist.total * 7919 + Date.now() % 1000, outIG: video.replace(/\.mp4$/, '-ig.mp4'), dinamico, duracion });
  console.error(`Música: ${estilo}`);
  console.error(`${pieza.titulo} · ${r.duration.toFixed(1)} s · ${video}`);
  // Tono (scripts/lib/tono.mjs): la primera línea de la descripción, coloquial o picante; las noticias, limpias
  if (conTono && !pieza.sinHilo) pieza.texto = textoConTono(pieza.texto, claveTono(pieza), opTonoDe(pieza));
  if (pieza.escenas.some((e) => [e.voz].flat().some(Boolean)) && !r.narrado) {
    console.error('AVISO: el video salió SIN narración (falló la voz)');
    if (process.env.GITHUB_ACTIONS) avisoExtra(`⚠️ «${pieza.titulo}» salió sin narración: falló la voz (Kokoro). Revisa la corrida.`);
  }
  const meta = { kind: 'quiz', formato: pieza.formato, title: pieza.titulo, file: path.basename(video), duration: r.duration, post: { text: pieza.texto }, ...(pieza.clave?.revelar ? { revelar: pieza.clave.revelar } : {}), createdAt: new Date().toISOString() };
  const sidecar = video.replace(/\.mp4$/, '.json');
  // El formato real en la base (videos.formato/meta): lo pedido (auto, estrella, variado, dilemas o uno concreto) y lo
  // que salió de verdad (si no había material, un quiz)
  meta.registro = anotarFormato({ formato: o.formato, subformato: pieza.formato, titulo: pieza.titulo, tema: pieza.tema5 || o.tema, variante: pieza.variante, musica: estilo, arranque: rapido ? 'rapido' : 'clasico', narrado: !!r.narrado, duracion: Math.round(r.duration * 10) / 10 });

  if (o.perfil) await mandarAlPerfil({ video, pieza, duracion: r.duration });
  if (!o['dry-run'] && !o.perfil) {
    // Antes de publicar: si la corrida se corta a medias (límite de tiempo, un error), lo que ya salió queda anotado
    anotarPieza(hist, pieza, conTono && !pieza.sinHilo ? fraseTono(pieza) : null);
    fs.writeFileSync(HIST, JSON.stringify(hist, null, 2) + '\n');
    const link = await publicarEnlace(video).catch((e) => { console.error(`No se pudo subir el video al almacén: ${e.message}`); return null; });
    if (link) { meta.videoUrl = link.url; meta.videoDownload = link.downloadUrl; }
    if (o.facebook !== 'no' && facebookReady()) {
      try { meta.facebook = await publishReel({ video, description: pieza.texto, draft: o.facebook === 'borrador' }); }
      catch (e) { meta.facebook = { status: 'error', error: e.message }; console.error(`Aviso: Facebook no publicó el Reel: ${e.message}`); }
      if (o.historia && o.facebook === 'si' && r.duration <= 60) {
        if (r.duration > 60) meta.facebookStory = { status: 'omitida', error: `dura ${Math.round(r.duration)} s y las historias admiten hasta 60 s` };
        else try { meta.facebookStory = await publishStory({ video }); }
        catch (e) { meta.facebookStory = { status: 'error', error: e.message }; console.error(`Aviso: Facebook no publicó la historia: ${e.message}`); }
      }
    }
    // Puntaje máximo, para contestar los comentarios con su puntaje (scripts/comentarios.mjs)
    // «¿Qué prefieres?» y noticias no tienen respuesta correcta: se registran como charla (se agradece cada comentario)
    const clave = pieza.clave || ({ quiz: { modo: 'puntaje', max: 5 }, top10: { modo: 'puntaje', max: 10 }, banderas: { modo: 'puntaje', max: +(/(\d+) banderas/.exec(pieza.titulo)?.[1] || 10) } })[pieza.formato] || { modo: 'charla' };
    registrarRespuesta({ red: 'facebook', id: meta.facebook?.video_id, clave, titulo: pieza.titulo });
    // Instagram (cuenta vinculada a la página): el mismo video desde el almacén, como Reel y como historia
    if (o.instagram !== 'no' && meta.videoUrl && await instagramReady()) {
      // Instagram: el mismo video que Facebook, con nuestra música elegida para el formato (ESTILO) y bajo la voz. Las
      // canciones en tendencia de Meta salían al azar, no combinaban y tapaban la narración (2026-11-06)
      meta.instagram = await publishInstagramSeguro({ tipo: 'reel', url: meta.videoUrl, caption: pieza.texto });
      registrarRespuesta({ red: 'instagram', id: meta.instagram.media_id, clave, titulo: pieza.titulo });
      if (o.historia && r.duration <= 60) meta.instagramStory = await publishInstagramSeguro({ tipo: 'historia', url: meta.videoUrl });
    }
    if (o.tiktok === 'draft') {
      // Con narrador va la mezcla completa (música bajo la voz); sin narrador, la copia sin música para ponerle un sonido
      const tt = r.narrado ? video : (r.outIG || video);
      fs.writeFileSync(tt.replace(/\.mp4$/, '.json'), JSON.stringify({ ...meta, file: path.basename(tt) }, null, 2) + '\n');
      try { meta.tiktok = [await publishVideo({ video: tt, mode: 'draft', coverMs: 0 })]; }
      catch (e) { meta.tiktok = [{ mode: 'draft', status: /spam_risk|pending/i.test(e.message) ? 'LIMIT' : 'error', fail_reason: e.message }]; console.error(`Aviso: TikTok: ${e.message}`); }
      logUpload({ at: new Date().toISOString(), title: pieza.titulo, publish_id: meta.tiktok[0]?.publish_id || null, status: meta.tiktok[0]?.status, run: process.env.GITHUB_RUN_ID || null });
      fs.rmSync(tt.replace(/\.mp4$/, '.json'), { force: true });
    }
    // YouTube: el mismo video (nuestra música y el narrador) como Short PRIVADO, para publicarlo a mano desde Studio
    if (o.youtube !== 'no' && youtubeReady() && cupoYouTube(pieza.formato)) {
      try {
        meta.youtube = await subirYouTube({ file: video, titulo: `${pieza.titulo} #Shorts`, descripcion: `${pieza.texto}\n\n🔔 Suscríbete a Potter Play: videos nuevos todos los días.`, etiquetas: [...new Set([...(pieza.texto.match(/#[\p{L}\d_]+/gu) || []).map((x) => x.slice(1)), 'curiosidades', 'shorts', 'potter play'])] });
        usarCupoYouTube(pieza.formato); console.error(`YouTube: subido como privado (borrador) · ${meta.youtube.studio}`);
      } catch (e) { meta.youtube = { status: 'error', error: e.message }; console.error(`Aviso: YouTube: ${e.message}`); }
    }
    // En la base: salieron en un Reel, en estas redes
    if (pieza.noticiasItems?.length) await marcarPublicadas(pieza.noticiasItems, { formato: 'reel', redes: [o.facebook !== 'no' && 'fb', o.instagram !== 'no' && 'ig', o.tiktok === 'draft' && 'tt', o.youtube !== 'no' && 'yt'].filter(Boolean) });
  }
  fs.writeFileSync(sidecar, JSON.stringify(meta, null, 2) + '\n');
  console.log(JSON.stringify({ video, duration: r.duration, facebook: meta.facebook, historia: meta.facebookStory }, null, 2));
}

// Cuota de la API de YouTube: ≈ 6 subidas al día. Van los 2 «Cómo se hace», hasta 2 Reels más, el video 3D del día y
// (martes, jueves y sábado) el video largo (data/youtube-dia.json)
const CUPO_YT = path.join(ROOT, 'data', 'youtube-dia.json'), LIMITE_YT = { comosehace: 1, otros: Number(process.env.YOUTUBE_REELS_DIA || 2) };
function diaYT() { const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Tegucigalpa' }), d = leer(CUPO_YT, {}); return d.fecha === hoy ? d : { fecha: hoy, comosehace: 0, otros: 0 }; }
const grupoYT = (f) => (f === 'comosehace' ? 'comosehace' : 'otros');
function cupoYouTube(f) { const d = diaYT(), g = grupoYT(f); if (d[g] < LIMITE_YT[g]) return true; console.error(`YouTube: ya se subieron ${d[g]} hoy (${g}); este no`); return false; }
function usarCupoYouTube(f) { const d = diaYT(); d[grupoYT(f)]++; fs.writeFileSync(CUPO_YT, JSON.stringify(d) + '\n'); }

// Modo perfil personal (--perfil, con MARCA=EA): nada se publica en redes ni toca el historial; el video y la descripción
// listos para pegar llegan a Telegram y se publican a mano en el perfil de Facebook
async function mandarAlPerfil({ video, pieza, duracion }) {
  const texto = pieza.texto.replace(/#potterplay/gi, '').replace(/Potter ?Play/gi, MARCA).replace(/[ \t]+\n/g, '\n').trim();
  await mandarDescripcion(texto, pieza.titulo);
  const ok = await mandarVideoATelegram(video, `📲 Para tu perfil · ${pieza.titulo} · ${Math.round(duracion)} s\nLa descripción está en el mensaje de arriba.`, { duracion });
  console.error(`Perfil: ${ok ? 'enviado a Telegram' : 'no se pudo enviar el video'}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(process.env.DEBUG_RETOS ? e.stack : `Error: ${e.message}`); process.exit(1); });
