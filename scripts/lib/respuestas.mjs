// Respuestas a los comentarios (scripts/comentarios.mjs), sin IA: reglas y plantillas.
// 1. Lo publicado se registra con su «clave» (la respuesta correcta o el tipo de reto) 7 días en data/respuestas.json
//    (estado cifrado de Actions, no va a git).
//      clave: { modo: 'numero', valor } · { modo: 'posicion', fila, col } · { modo: 'fraccion', k, n }
//             { modo: 'patron', largo, pista, empieza } · { modo: 'vf', verdadero } · { modo: 'letra', letra, texto }
//             { modo: 'puntaje', max } · { modo: 'charla' } (sin respuesta correcta: «¿Qué prefieres?», noticias, 3D…)
//             { modo: 'debate', revelar } (retos de debate, scripts/lib/debate.mjs: la respuesta la publica
//             scripts/comentarios.mjs unas horas después)
// 2. decidir() mira cada comentario y dice qué hacer: responder (con su tipo), solo «me gusta» (Facebook, emojis
//    sueltos), mandarlo por Telegram para que lo contestes tú (preguntas, correcciones, temas sensibles, insultos… y
//    desde 2026-12-24 todo lo que no se entiende: antes recibía un «Un saludo grande» sin relación) o nada (spam, vacío).
// 3. mensaje() arma la respuesta con un banco grande por tipo (saludo, risa, elogio, nostalgia, puntaje…), reconoce lo
//    que dijo la persona y no repite frases: ni en el mismo video, ni las últimas de toda la cuenta, ni las que ya le
//    dijo a esa misma persona (comentarios.mjs pasa todas en «usadas»). Nunca pide comentar, compartir ni «juega
//    otro» (2026-12-14: más de comunidad que de juego).
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './node-env.mjs';

export const ARCHIVO = path.join(ROOT, 'data', 'respuestas.json');
const leer = () => { try { return JSON.parse(fs.readFileSync(ARCHIVO, 'utf8')); } catch { return []; } };
export const norm = (s) => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const azar = (a) => a[Math.floor(Math.random() * a.length)];

export function registrarRespuesta({ red, id, clave, titulo }) {
  if (!id || !clave) return;
  const lista = [...leer(), { red, id: String(id), clave, titulo, creado: new Date().toISOString() }].filter((x) => Date.now() - Date.parse(x.creado) < 7 * 864e5);
  fs.mkdirSync(path.dirname(ARCHIVO), { recursive: true }); fs.writeFileSync(ARCHIVO, JSON.stringify(lista, null, 2) + '\n');
}
// Para lo publicado antes de que existiera el registro: la clave sale de la descripción (solo los formatos con puntaje;
// los demás se contestan como charla)
export function inferirClave(descripcion = '') {
  const t = norm(descripcion);
  if (t.includes('12 banderas')) return { modo: 'puntaje', max: 12 };
  if (t.includes('adivina las 10 banderas') || t.includes('10 cosas que no sabias')) return { modo: 'puntaje', max: 10 };
  if (t.includes('adivina con emojis')) return { modo: 'puntaje', max: 8 };
  if (t.includes('5 preguntas') || t.includes('5 retos visuales') || t.includes('de facil a god')) return { modo: 'puntaje', max: 5 };
  return { modo: 'charla' };
}
export const publicacionesRecientes = (dias = 3) => leer().filter((x) => Date.now() - Date.parse(x.creado) < dias * 864e5);

// ---------- reglas: lo que no se contesta solo ----------
// Un comentario normal (no vacío, sin enlaces ni menciones en masa)
export const comentarioNormal = (texto = '') => texto.trim().length > 0 && !/https?:\/\/|www\.|\.com\b/i.test(texto) && (texto.match(/@/g) || []).length < 3;
// Spam: no se contesta ni se avisa (motivo, o null)
export function spam(texto = '') {
  const t = norm(texto);
  if (/https?:\/\/|www\.|\.(com|net|org|ly|me|io)\b|wa\.me/i.test(texto)) return 'enlace';
  if ((texto.match(/@[\w.]/g) || []).length >= 3) return 'menciones en masa';
  if (/\b(sigueme|siganme|sigan me|follow me|follow back|f4f|sub4sub|l4l|visita mi|visiten mi|mira mi (perfil|canal|pagina)|pasen por mi|check (out )?my|dm me|mandame dm|escribeme al|whats?app|inbox|gana(r|s)? dinero|dinero facil|ingresos extra|inversion|invierte|bitcoin|cripto|crypto|forex|trading|prestamos?|promocion|descuento|onlyfans|link en mi)\b/.test(t)) return 'promoción';
  if (/\+?\d[\d\s-]{8,}\d/.test(texto)) return 'número de teléfono';
  return null;
}
// «Dios te bendiga», «bendiciones», «amén»: saludo de la gente, no un tema de religión
const BENDICION = /\b(dios (te|los|les|lo|la) bendiga|bendicion(es)?|bendecid[oa]s?|amen)\b/;
// Lo que nunca se contesta en automático aunque parezca charla: temas sensibles, insultos, contenido sexual y menciones
// a la cuenta. Llega por Telegram (devuelve el motivo, o null)
function sensible(texto = '') {
  const t = norm(texto).replace(BENDICION, ' ');
  if (/\b(sexo|sexy|desnud\w*|nudes?|porno?|xxx|pack|culo|tetas|verga)\b/.test(t)) return 'contenido sexual';
  if (/\b(africa|pobre|pobreza|hambre|muere|muert\w*|murio|asesin\w*|enferm\w*|cancer|guerra|politic\w*|gobierno|president\w*|diputad\w*|alcald\w*|eleccion\w*|partido (nacional|liberal|libre)|religion|dios|iglesia|aborto|racis\w*|droga\w*|suicid\w*|violen\w*|abuso|robo|estafa|denuncia|reporta\w*|migra\w*|deport\w*)\b/.test(t)) return 'tema delicado';
  if (/\b(estupid\w*|idiota\w*|tont[oa]s?|basura|porquer\w*|asco|mierda|puta\w*|put[oa]s?|pendej\w*|culer\w*|maric\w*|hdp|chinga\w*|malparid\w*|imbecil\w*|burr[oa]|feo|fea)\b/.test(t)) return 'insulto o crítica';
  if (/@potter\.?play\b|potter play/.test(t)) return 'te mencionan';
  return null;
}
const RE_CORRIGE = /\b(falso|fake|mentira|mientes|no es cierto|no es verdad|no es asi|esta(n|ba|ban)? mal|error|equivocad\w*|incorrect\w*|no creo|no coincide|exager\w*|invent\w*|depende|en realidad|corrijo|correccion|deberias)\b/;
// Dice que algo del video está mal: broma y además Telegram, por si tiene razón (lo pidió el dueño, 2026-12-24)
const RE_ERROR = /\b(falso|fake|mentira|no es cierto|no es verdad|no es asi|esta(n|ba|ban)? mal|error|equivocad\w*|incorrect\w*)\b/;
// Lo que se manda por Telegram (antes de 2026-11-06 a un «¿Seguro?» le llegó un «¡gracias!»). Se usa también con lo
// que alguien sigue escribiendo debajo de una respuesta de la cuenta
export function delicado(texto = '') {
  const t = norm(texto).trim();
  if (!t) return null;
  const s = sensible(texto); if (s) return s;
  if (/\?|^(seguro|en serio|neta|de verdad|por que|que pasa|y si)\b/.test(t)) return 'pregunta o duda';
  if (RE_CORRIGE.test(t)) return 'corrección o desacuerdo';
  if (t.length > 140) return 'comentario largo';
  return null;
}

// Crítica al video, sin insultos: se contesta con broma (lo pidió el dueño, 2026-12-24). Con insulto, Telegram
const CRITICA = /\b(aburrid[oa]s?|aburren?|que malo|muy malo|mala calidad|no sirven?|siempre (lo mismo|suben lo mismo|es lo mismo)|puro relleno|ya cansan?|no me (gust|encant)\w*)\b/;
// Habla de sí misma («soy muy malo para esto»), no del video
const DE_SI = /\b(soy|estoy|me siento)\b/;
// Habla de su familia: ahí no se bromea en automático (te llega por Telegram), salvo que sea un saludo o una bendición
const FAMILIA = /\bmis? (hij|niet|sobrin|herman|abuel|mama|papa|madre|padre|nin[oa]|bebe|espos|novi)\w*/;

// ---------- qué tipo de comentario es ----------
const soloEmoji = (s) => s.trim().length > 0 && !/[\p{L}\p{N}]/u.test(s);
const RE = {
  respuestas: /\b(las respuestas|la respuesta|respuestas\?|solucion(es)?|cual era|cuales (eran|son)|y la correcta|cual es la correcta)\b/,
  primero: /^(primer[oa]?|1ro|1ero|1st|first)\b/,
  risa: /\b(ja(ja)+\w*|je(je)+\w*|ji(ji)+\w*|ha(ha)+\w*|xd+|lol|lmao|jsjs\w*|kkk+)\b|🤣|😂|😆|😹/u,
  pedido: /\b(haz (uno|una|otro|otra|mas|de)|hagan (uno|una|otro|otra|mas|de)|pueden hacer|podrias hacer|podrian hacer|suban? (mas|uno|otro)|quiero ver|ojala (hagan|saquen|suban|pongan)|deberian (hacer|poner|subir|sacar)|para cuando|pongan (mas|uno|otro)|saquen (uno|otro|mas))\b/,
  facil: /\b(fac+i+l(es)?|facilit[oa]s?|facilon\w*|facilisim\w*|ez|easy|pan comido|regalad[oa]s?)\b/,
  dificil: /\b(dificil(es)?|dificilisim\w*|(no|nada) (es |son |esta |estaba |estan |estaban )?(tan )?facil(es)?|imposible|perdi en la|me quede en la|no pude|no supe|no le atine|no atine|me fue mal|me quemo|me exploto la cabeza|me perdi)\b/,
  nostalgia: /\b(que tiempos|recuerdos?|mi infancia|de nin[oa]s?|cuando era nin[oa]|cuando estaba (en la escuela|pequen[oa])|yo (lo |la |los |las )?tenia|lo tuve|la tuve|los tuve|las tuve|que nostalgia|nostalgi\w*|extran[oa]|epoca|vieja escuela|old school|los 2000|los dosmil)\b/,
  aprendi: /\b(no (lo )?sabia|aprendi|ahora (ya )?(lo )?se|ni idea|que interesante|interesante|buen dato|sabia que|wow no sabia)\b/,
  saludo: /^(hola+|holi\w*|buenas|buen dia|buenos dias|buenas (tardes|noches)|saludos|que onda|q onda|que tal|hey|hi|hello)\b|\bsaludos (desde|a todos|de)\b/,
  gracias: /\b(gracias|grax|thx)\b/,
  elogio: /\b(me encant\w*|encanta|buenisim\w*|genial\w*|excelente|que bueno|que buena|muy bueno|muy buena|bien hecho|crack|top|10\/10|10 de 10|increible|el mejor|los mejores|la mejor|me gusta|me gusto|lo maximo|bacan\w*|chever\w*|chido|macizo|brutal|tremendo|epico|hermos[oa]|bonit[oa]|lind[oa]|wow|uff|que chivo|chivo|buen contenido|buen video|sigan asi|siga asi|wao|guau)\b/
};
// Como escribe la gente: «fasil», «dificl», «facil·les»… se leen igual que bien escritos
const legible = (texto) => norm(texto).replace(/\bfasil/g, 'facil').replace(/\bdifisil|\bdificl\b|\bdificil?l\b/g, 'dificil').trim();
const EN = /\b(the|you|your|this|is|it's|its|so|nice|cool|amazing|awesome|love|great|beautiful|good|guys|what|omg|very|thanks|thank|bro|really|funny|best)\b/g;
const PT = /\b(muito|voce|obrigad[oa]|nao|parabens|demais|kkk+|que massa|eu|tambem|gostei|legal|esse|isso|vc)\b/g;
const ES = /\b(que|el|la|los|las|de|del|es|muy|yo|mi|tu|por|para|con|no|si|bien|pero|como|una|uno|esta|eso|ya|mas|jaja\w*|gracias|hola)\b/g;
export function idioma(texto = '') {
  const t = norm(texto), es = (t.match(ES) || []).length, en = (t.match(EN) || []).length, pt = (t.match(PT) || []).length;
  if (pt >= 2 && pt > es) return 'pt';
  if (en >= 2 && es === 0) return 'en';
  return 'es';
}
// «saludos desde Olancho» → «Olancho» (una a tres palabras, sin el resto de la frase)
export function lugarDe(texto = '') {
  const m = String(texto).match(/\b(?:desde|de)\s+((?:[A-ZÁÉÍÓÚÑ][\p{L}.]+)(?:\s+(?:de|del|la|el)?\s*[A-ZÁÉÍÓÚÑ][\p{L}.]+){0,2})/u);
  return m && !/^(Dios|Potter)/.test(m[1]) ? m[1].trim() : null;
}
// Un comentario que solo menciona a una o dos personas (y quizá unas palabras): la gente etiqueta a sus amigos
const soloMencion = (texto) => /^\s*(@[\w.]+\s*){1,2}(\S+\s*){0,4}$/u.test(texto);

// En «¿Qué prefieres?» y «Elige uno»: «A», «D, B, D, C», «yo elijo volar», «Pizza»
const esEleccion = (t) => /^([a-d]\b[\s,.;:)-]*)+$/.test(t) || /\b(elijo|elij+o|elegiria|prefiero|escojo|me quedo con|elimino|la primera|la segunda|el primero|el segundo)\b/.test(t) || (t.match(/\p{L}+/gu) || []).length <= 2;

// Tipo de un comentario de charla (o 'telegram:<motivo>' si eso lo contestas tú)
export function tipoCharla(texto, clave = { modo: 'charla' }, contexto = '') {
  const t = legible(texto), formato = formatoDe(contexto);
  if (soloEmoji(texto)) return 'emoji';
  if (RE.respuestas.test(t) && clave.modo !== 'charla') return 'respuestas';
  if (BENDICION.test(t)) return 'bendicion';
  const lengua = idioma(texto); if (lengua !== 'es') return lengua;
  if (soloMencion(texto)) return 'mencion';
  if (CRITICA.test(t) && !/\?/.test(t)) return DE_SI.test(t) ? 'dificil' : 'critica';
  if (RE.primero.test(t)) return 'primero';
  if (RE.pedido.test(t)) return 'pedido';
  // «no es fácil» es difícil, no fácil; «no sé, muy fácil» con una duda detrás no se contesta aquí
  if (!/\?/.test(t) && RE.dificil.test(t)) return 'dificil';
  if (!/\?/.test(t) && RE.facil.test(t)) return 'facil';
  // Solo la risa (o casi): si además cuenta algo, no basta con reírse
  if (RE.risa.test(t) && t.replace(new RegExp(RE.risa.source, 'gu'), '').replace(/[^\p{L}\p{N}]/gu, '').length < 12) return 'risa';
  if (RE.nostalgia.test(t)) return 'nostalgia';
  // «Hola, ¿cómo están?» es un saludo, no una pregunta que haya que contestar a mano
  const d = delicado(t.replace(/\s*(como (estan|estas|les va|te va|va todo)|que tal)\s*\?*/g, ' ')); if (d) return `telegram:${d}`;
  if (RE.saludo.test(t)) return lugarDe(texto) ? 'saludo-lugar' : 'saludo';
  if (RE.gracias.test(t)) return 'gracias';
  if (RE.aprendi.test(t)) return 'aprendi';
  if (formato === 'cronometro' && /\b(si pude|pude|logre|lo hice|clavad[oa]|exacto|a la primera|10([.,]0+)?)\b/.test(t)) return 'logro';
  if (formato === 'prefieres' && esEleccion(t)) return /^([a-d]\b[\s,.;:)-]*){2,}$/.test(t) ? 'elecciones' : 'eleccion';
  if (RE.elogio.test(t) && !/\b(no|ni|ningun[oa]?|nada)\b/.test(t)) return 'elogio';
  return 'generico';
}

// Puntaje que dijo la persona, como lo dicen de verdad: «8», «8/10», «12\12», «saqué 8», «las 8, lo juro», «todas»,
// «cinco», «todas menos una», «fallé 2», «ninguna»… o null. «La 3 estaba mal» habla de la pregunta 3, no es un 3.
// Devuelve { n, max }: el máximo es el que dijo la persona si lo dijo («12/12»), o el del reto
const NUMEROS = { cero: 0, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 };
export function puntajeDe(texto, max) {
  const t = norm(texto).trim().replace(/\b(cero|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)\b/g, (p) => NUMEROS[p]);
  const da = (n, m = max) => (Number.isFinite(n) && n >= 0 && n <= m && m <= 50 ? { n, max: m } : null);
  const f = t.match(/(\d+)\s*(?:\/|\\|de|out of)\s*(\d+)/); if (f) return da(+f[1], +f[2] >= max ? +f[2] : max);
  if (/\?|\b(mal|error|equivocada|incorrecta)\b/.test(t) && !/\d+\s*(bien|mal)\b/.test(t)) return null;
  // Los fallos: cuántos dijo que falló
  const casi = t.match(/\btod[oa]s (?:menos|excepto)\s+(una?|\d+|la|el)\b/) || t.match(/\b(?:falle|me equivoque|erre)\s+(?:solo\s+)?(?:en\s+)?(?:solo\s+)?(una?|\d+|la|el)\b/);
  if (casi) return / y (la |el )?\S+/.test(t.slice(casi.index)) ? null : da(max - (/^\d/.test(casi[1]) ? +casi[1] : 1));
  if (/^(ninguna?|0)\b/.test(t) && t.split(/\s+/).length <= 4 || /\bno (?:le )?(?:saque|atine|adivine|acerte|supe) (?:a )?ningun/.test(t)) return da(0);
  // Todas: «todas», «saqué todas», «las 8» cuando son 8
  if (!/\b(casi|no|ni)\b/.test(t)) {
    if (/^tod[oa]s( (las|los|bien|buenas|correctas|perfectas|faciles|facil|obvio|\d+|we|alv|ja\w+))*$/.test(t.replace(/[^a-z0-9 ]/g, '').trim()) || /\b(saque|acerte|adivine|hice|tuve|supe)\b.{0,12}\btod[oa]s\b/.test(t)) return da(max);
    if (new RegExp(`\\bl[ao]s ${max}\\b`).test(t)) return da(max);
  }
  const m = t.match(/\b(?:saque|saco|tengo|llevo|hice|me salieron|acerte|adivine|van|fueron|puntaje|score)\s*:?\s*(\d+)/) || t.match(/\b(\d+)\s*(?:puntos|bien|buenas|correctas|aciertos)/) || t.match(/^(\d+)\s*[/\\]/);
  // «tengo 8 perros» no es un puntaje: después del número solo valen palabras de puntaje
  if (/\d+\s+(?!puntos|pts|bien|buenas|correctas|aciertos|de\b|y\b|pero|solo|nomas|nada|facil|we\b|alv|bro|ja|xd|los\b|las\b|muy|con\b|sin\b|por)[a-z]/.test(t)) return null;
  if (m) return da(+m[1]);
  const nums = t.match(/\d+/g) || [];
  if (nums.length !== 1 || t.split(/\s+/).length > 4 || /\b(la|el|pregunta|numero|nivel|en|parte)\s+\d/.test(t)) return null;
  return da(+nums[0]);
}

// 'bien' | 'mal' | { puntaje } | { bien: nombre } | { charla } | { debate } | null (no es una respuesta al reto)
export function evaluar(clave, texto) {
  const t = norm(texto), nums = (t.match(/\d+/g) || []).map(Number);
  switch (clave.modo) {
    case 'numero': return nums.length ? (nums.includes(clave.valor) ? 'bien' : 'mal') : null;
    case 'posicion': return nums.length >= 2 ? (nums[0] === clave.fila && nums[1] === clave.col ? 'bien' : 'mal') : null;
    case 'fraccion': {
      const m = t.match(/(\d+)\s*\/\s*(\d+)/); if (!m) return null;
      return +m[1] * clave.n === +m[2] * clave.k ? 'bien' : 'mal';
    }
    case 'patron': {
      // Solo se contesta a quien acierta (un nombre que cumple): con los nombres no se corrige a nadie
      const pista = norm(clave.pista);
      const ok = (String(texto).match(/\p{L}+/gu) || []).find((p) => { const w = norm(p); return w.length === clave.largo && (clave.empieza ? w.startsWith(pista) : w.endsWith(pista)); });
      return ok ? { bien: ok } : null;
    }
    case 'vf': {
      const v = /verdad|cierto|\bv\b|✅/.test(t), f = /fals|mentira|\bf\b|❌/.test(t);
      return v === f ? null : (v === clave.verdadero ? 'bien' : 'mal');
    }
    case 'letra': {
      const m = t.match(/^\s*(?:la\s+|opcion\s+|letra\s+)?([abc])\b/) || t.match(/\b(?:la|opcion|letra)\s+([abc])\b/);
      if (m) return m[1].toUpperCase() === clave.letra ? 'bien' : 'mal';
      return clave.texto && t.includes(norm(clave.texto)) ? 'bien' : null;
    }
    case 'puntaje': { const p = puntajeDe(texto, clave.max); return p && (p.max === clave.max ? { puntaje: p.n } : { puntaje: p.n, max: p.max }); }
    case 'charla': return comentarioNormal(texto) ? { charla: true } : null;
    case 'debate': return comentarioNormal(texto) ? { debate: true } : null;
    default: return null;
  }
}

// Qué hacer con un comentario: { accion: 'responder', v, tipo } | { accion: 'like', tipo } | { accion: 'telegram',
// motivo, v? } (con v, además se contesta) | { accion: 'nada', motivo }. red: 'facebook' | 'instagram' (en Facebook los emojis sueltos solo llevan
// «me gusta»: así contesta una persona; en Instagram la API no deja dar «me gusta» a un comentario).
// contexto: el título del video (en «¿Qué prefieres?», «Pizza» es una elección)
export function decidir(texto, clave = { modo: 'charla' }, { red, contexto = '' } = {}) {
  const limpio = String(texto || '').trim();
  if (!limpio) return { accion: 'nada', motivo: 'vacío' };
  const sp = spam(limpio); if (sp) return { accion: 'nada', motivo: `spam (${sp})` };
  const s = sensible(limpio); if (s) return { accion: 'telegram', motivo: s };
  // Emojis sueltos o un «ok», «sí», «va»: en Facebook basta un «me gusta»; en Instagram, una respuesta cortita
  const corto = soloEmoji(limpio) || (clave.modo === 'charla' && /^(ok|okey|oki|si|sip|no|va|ya|aja|ajam|mmm+|uh|ah|eh|wow|ok+)[.!]*$/.test(norm(limpio)));
  if (corto) return red === 'facebook' ? { accion: 'like', tipo: 'emoji' } : { accion: 'responder', v: { charla: true, tipo: 'emoji', animo: /[😂🤣😆😹💀☠]/u.test(limpio) ? 'risa' : /[😭😢😔😞🥲😩😫😓🤯]|😮‍💨/u.test(limpio) ? 'pena' : 'bien' }, tipo: 'emoji' };
  if (FAMILIA.test(norm(limpio)) && !BENDICION.test(norm(limpio)) && !RE.saludo.test(norm(limpio))) return { accion: 'telegram', motivo: 'habla de su familia' };
  // Una duda o corrección no es un caso de broma, aunque traiga sus palabras
  let caso = limpio.length > 140 || RE_CORRIGE.test(norm(limpio)) ? null : casoDe(limpio);
  if (caso && !caso.preguntas && /\?/.test(limpio)) caso = null;
  // Una respuesta al reto (acierto, fallo, puntaje, un nombre que cumple)
  if (!['charla', 'debate'].includes(clave.modo)) {
    const v = evaluar(clave, limpio);
    if (v) return { accion: 'responder', v, tipo: v === 'bien' ? 'bien' : v === 'mal' ? 'mal' : v.puntaje != null ? 'puntaje' : 'nombre' };
  }
  if (caso && clave.modo !== 'debate') return { accion: 'responder', v: { caso: caso.id }, tipo: caso.id };
  const tipo = tipoCharla(limpio, clave, contexto);
  if (tipo.startsWith('telegram:')) {
    // En los debates casi todo es la respuesta de la persona (aunque lleve «?» o diga «está mal»): se le contesta sin
    // decir quién tiene razón; los comentarios largos sí van por Telegram
    if (clave.modo === 'debate' && !/largo/.test(tipo)) return { accion: 'responder', v: { debate: true }, tipo: 'debate' };
    const motivo = tipo.slice(9), broma = motivo === 'corrección o desacuerdo' && limpio.length <= 140 && RE_ERROR.test(norm(limpio));
    return { accion: 'telegram', motivo, ...(broma ? { v: { charla: true, tipo: 'correccion' } } : {}) };
  }
  if (clave.modo === 'debate' && ['generico', 'facil', 'dificil'].includes(tipo)) return { accion: 'responder', v: { debate: true }, tipo: 'debate' };
  // No se entendió: nada de frases de relleno. En Facebook, un «me gusta»; en Instagram te llega para que contestes tú
  if (tipo === 'generico') return red === 'facebook' ? { accion: 'like', tipo } : { accion: 'telegram', motivo: 'no lo entendí bien' };
  const lugar = tipo === 'saludo-lugar' ? lugarDe(limpio) : undefined;
  return { accion: 'responder', v: { charla: true, tipo, ...(lugar ? { lugar } : {}) }, tipo };
}

// ---------- el banco de respuestas ----------
// Las frases viven en data/respuestas-banco.json (para agregar una no se toca el código; ahí está explicado el tono)
export const BANCO = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'respuestas-banco.json'), 'utf8'));
// El caso de «casos» que trae una de sus palabras, o null («no hice trampa» no es «hice trampa»)
const casoDe = (texto) => { const t = legible(texto).replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' '); return BANCO.casos.find((c) => c.palabras.some((p) => ` ${t} `.replace(new RegExp(`\\b(no|ni|sin|nunca) (le |lo |me |la )?${p}\\b`, 'g'), ' ').includes(` ${p} `))) || null; };
const cap = (s) => s && s[0].toUpperCase() + s.slice(1);
const llenar = (s, d) => s.replace(/\{(\w+)\}/g, (_, k) => d[k] ?? '');
// La «firma» de una respuesta (sin nombres, emojis ni signos) para comparar si ya se usó
export const firma = (s) => norm(s).replace(/@\S+/g, '').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim() || String(s).trim(); // las de solo emojis se comparan tal cual
export const formatoDe = (contexto = '') => { const t = norm(contexto); return t.includes('prefieres') || t.includes('elige uno') ? 'prefieres' : t.includes('10.00') ? 'cronometro' : 'general'; };

function bancoDe(v, clave) {
  if (v === 'bien') return [BANCO.bien, {}];
  if (v === 'mal') return [BANCO.mal, {}];
  if (v.debate) return [BANCO.debate, {}];
  if (v.caso) return [BANCO.casos.find((c) => c.id === v.caso)?.frases || null, {}];
  if (v.bien) return [BANCO.nombre, { N: cap(v.bien.toLowerCase()), L: clave.largo, modo: clave.empieza ? 'empieza con' : 'termina en', pista: clave.pista }];
  if (v.puntaje != null) { const max = v.max || clave.max, r = v.puntaje / max; return [r === 0 ? BANCO.cero : r === 1 ? BANCO.perfecto : r >= 0.7 ? BANCO.alto : r >= 0.4 ? BANCO.medio : BANCO.bajo, { n: v.puntaje, max }]; }
  if (v.charla) {
    if (v.tipo === 'respuestas') return [clave.modo === 'debate' ? BANCO.respuestas.debate : BANCO.respuestas.otras, {}];
    if (v.tipo === 'emoji') return [BANCO.emoji[v.animo || 'bien'], {}];
    return [Array.isArray(BANCO[v.tipo]) ? BANCO[v.tipo] : null, { lugar: v.lugar }];
  }
  return [null];
}

// usadas: firmas que no se pueden repetir (de ese video, recientes de la cuenta y las que ya recibió esa persona; se le
// agrega la nueva). usuario: «@nombre» (Instagram) o nombre de pila (Facebook). null si no hay qué decir
export function mensaje(v, clave = { modo: 'charla' }, { usadas = new Set(), usuario = null } = {}) {
  const [banco, datos] = bancoDe(v, clave);
  if (!banco) return null;
  const libres = banco.filter((f) => !usadas.has(firma(llenar(f, datos))));
  const base = llenar(azar(libres.length ? libres : banco), datos);
  let s = base;
  // A veces se nombra a la persona, como haría alguien que contesta a mano (nunca en los que son solo emojis)
  if (usuario && !/^[\p{Emoji_Presentation}\s]+$/u.test(s) && Math.random() < 0.35) {
    s = usuario.startsWith('@') ? `${usuario} ${s}` : `${usuario}, ${/^[¡¿]/.test(s) ? s : s[0].toLowerCase() + s.slice(1)}`;
  }
  usadas.add(firma(base)); usadas.add(firma(s));
  return s;
}
