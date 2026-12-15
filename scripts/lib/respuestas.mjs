// Respuestas a los comentarios (scripts/comentarios.mjs), sin IA: reglas y plantillas.
// 1. Lo publicado se registra con su «clave» (la respuesta correcta o el tipo de reto) 7 días en data/respuestas.json
//    (estado cifrado de Actions, no va a git).
//      clave: { modo: 'numero', valor } · { modo: 'posicion', fila, col } · { modo: 'fraccion', k, n }
//             { modo: 'patron', largo, pista, empieza } · { modo: 'vf', verdadero } · { modo: 'letra', letra, texto }
//             { modo: 'puntaje', max } · { modo: 'charla' } (sin respuesta correcta: «¿Qué prefieres?», noticias, 3D…)
//             { modo: 'debate', revelar } (retos de debate, scripts/lib/debate.mjs: la respuesta la publica
//             scripts/comentarios.mjs unas horas después)
// 2. decidir() mira cada comentario y dice qué hacer: responder (con su tipo), solo «me gusta» (Facebook, emojis
//    sueltos), mandarlo por Telegram para que lo contestes tú (preguntas, correcciones, temas sensibles, insultos…) o
//    nada (spam, vacío).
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
  if (/\b(estupid\w*|idiota\w*|tont[oa]s?|basura|porquer\w*|asco|mierda|puta\w*|put[oa]s?|pendej\w*|culer\w*|maric\w*|hdp|chinga\w*|malparid\w*|imbecil\w*|burr[oa]|feo|fea|aburrido|aburre|malo|mala calidad|no sirve)\b/.test(t)) return 'insulto o crítica';
  if (/@potter\.?play\b|potter play/.test(t)) return 'te mencionan';
  return null;
}
// Lo que se manda por Telegram (antes de 2026-11-06 a un «¿Seguro?» le llegó un «¡gracias!»). Se usa también con lo
// que alguien sigue escribiendo debajo de una respuesta de la cuenta
export function delicado(texto = '') {
  const t = norm(texto).trim();
  if (!t) return null;
  const s = sensible(texto); if (s) return s;
  if (/\?|^(seguro|en serio|neta|de verdad|por que|que pasa|y si)\b/.test(t)) return 'pregunta o duda';
  if (/\b(falso|fake|mentira|mientes|no es cierto|no es verdad|no es asi|esta mal|estan mal|error|equivocad\w*|incorrect\w*|no creo|no coincide|exager\w*|invent\w*|depende|en realidad|corrijo|correccion|deberias)\b/.test(t)) return 'corrección o desacuerdo';
  if (t.length > 140) return 'comentario largo';
  return null;
}

// ---------- qué tipo de comentario es ----------
const soloEmoji = (s) => s.trim().length > 0 && !/[\p{L}\p{N}]/u.test(s);
const RE = {
  respuestas: /\b(las respuestas|la respuesta|respuestas\?|solucion(es)?|cual era|cuales (eran|son)|y la correcta|cual es la correcta)\b/,
  primero: /^(primer[oa]?|1ro|1ero|1st|first)\b/,
  risa: /\b(ja(ja)+\w*|je(je)+\w*|ji(ji)+\w*|ha(ha)+\w*|xd+|lol|lmao|jsjs\w*|kkk+)\b|🤣|😂|😆|😹/u,
  pedido: /\b(haz (uno|una|otro|otra|mas|de)|hagan (uno|una|otro|otra|mas|de)|pueden hacer|podrias hacer|podrian hacer|suban? (mas|uno|otro)|quiero ver|ojala (hagan|saquen|suban|pongan)|deberian (hacer|poner|subir|sacar)|para cuando|pongan (mas|uno|otro)|saquen (uno|otro|mas))\b/,
  facil: /\b(muy facil|facilisim\w*|demasiado facil|que facil|super facil|bien facil|ez|easy|pan comido|regalad[oa]s?)\b/,
  dificil: /\b(muy dificil|dificilisim\w*|bien dificil|imposible|no pude|no supe|no le atine|no atine|me fue mal|que dificil|super dificil|me quemo|me exploto la cabeza|me perdi)\b/,
  nostalgia: /\b(que tiempos|recuerdos?|mi infancia|de nin[oa]s?|cuando era nin[oa]|cuando estaba (en la escuela|pequen[oa])|yo (lo |la |los |las )?tenia|lo tuve|la tuve|los tuve|las tuve|que nostalgia|nostalgi\w*|extran[oa]|epoca|vieja escuela|old school|los 2000|los dosmil)\b/,
  aprendi: /\b(no (lo )?sabia|aprendi|ahora (ya )?(lo )?se|ni idea|que interesante|interesante|buen dato|sabia que|wow no sabia)\b/,
  saludo: /^(hola+|holi\w*|buenas|buen dia|buenos dias|buenas (tardes|noches)|saludos|que onda|q onda|que tal|hey|hi|hello)\b|\bsaludos (desde|a todos|de)\b/,
  gracias: /\b(gracias|grax|thx)\b/,
  elogio: /\b(me encant\w*|encanta|buenisim\w*|genial\w*|excelente|que bueno|que buena|muy bueno|muy buena|bien hecho|crack|top|10\/10|10 de 10|increible|el mejor|los mejores|la mejor|me gusta|me gusto|lo maximo|bacan\w*|chever\w*|chido|macizo|brutal|tremendo|epico|hermos[oa]|bonit[oa]|lind[oa]|wow|uff|que chivo|chivo|buen contenido|buen video|sigan asi|siga asi|wao|guau)\b|❤|😍|🔥|👏|💯|🥰|💜|💙|🙌/u
};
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

// Tipo de un comentario de charla (o 'telegram:<motivo>' si eso lo contestas tú)
export function tipoCharla(texto, clave = { modo: 'charla' }) {
  const t = norm(texto).trim();
  if (soloEmoji(texto)) return 'emoji';
  if (RE.respuestas.test(t) && clave.modo !== 'charla') return 'respuestas';
  if (BENDICION.test(t)) return 'bendicion';
  const lengua = idioma(texto); if (lengua !== 'es') return lengua;
  if (soloMencion(texto)) return 'mencion';
  if (RE.primero.test(t)) return 'primero';
  if (RE.pedido.test(t)) return 'pedido';
  if (RE.facil.test(t)) return 'facil';
  if (RE.dificil.test(t)) return 'dificil';
  if (RE.risa.test(t) && t.replace(RE.risa, '').trim().length < 25) return 'risa';
  if (RE.nostalgia.test(t)) return 'nostalgia';
  // «Hola, ¿cómo están?» es un saludo, no una pregunta que haya que contestar a mano
  const d = delicado(t.replace(/\s*(como (estan|estas|les va|te va|va todo)|que tal)\s*\?*/g, ' ')); if (d) return `telegram:${d}`;
  if (RE.saludo.test(t)) return lugarDe(texto) ? 'saludo-lugar' : 'saludo';
  if (RE.gracias.test(t)) return 'gracias';
  if (RE.aprendi.test(t)) return 'aprendi';
  if (RE.elogio.test(t)) return 'elogio';
  if (RE.risa.test(t)) return 'risa';
  return 'generico';
}

// Puntaje solo si el número está dicho como puntaje («8», «8/10», «saqué 8», «8 de 10», «tengo 8»…) o el comentario
// es corto: «¿por qué la 3 era la B?» no es un 3 de puntaje
function numeroDePuntaje(texto, max) {
  const t = norm(texto).trim();
  const m = t.match(/(\d+)\s*(?:\/|de|out of)\s*(\d+)/) || t.match(/\b(?:saque|saco|tengo|llevo|hice|me salieron|acerte|adivine|van|fueron|puntaje|score)\s*:?\s*(\d+)/) || t.match(/\b(\d+)\s*(?:puntos|bien|buenas|correctas|aciertos|de\b)/);
  const n = m ? +m[1] : (t.split(/\s+/).length <= 4 && !/\?/.test(t) ? +((t.match(/\d+/) || [])[0] ?? NaN) : NaN);
  return Number.isFinite(n) && n <= max ? n : null;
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
    case 'puntaje': { const n = numeroDePuntaje(texto, clave.max); return n == null ? null : { puntaje: n }; }
    case 'charla': return comentarioNormal(texto) ? { charla: true } : null;
    case 'debate': return comentarioNormal(texto) ? { debate: true } : null;
    default: return null;
  }
}

// Qué hacer con un comentario: { accion: 'responder', v, tipo } | { accion: 'like', tipo } | { accion: 'telegram',
// motivo } | { accion: 'nada', motivo }. red: 'facebook' | 'instagram' (en Facebook los emojis sueltos solo llevan
// «me gusta»: así contesta una persona; en Instagram la API no deja dar «me gusta» a un comentario)
export function decidir(texto, clave = { modo: 'charla' }, { red } = {}) {
  const limpio = String(texto || '').trim();
  if (!limpio) return { accion: 'nada', motivo: 'vacío' };
  const sp = spam(limpio); if (sp) return { accion: 'nada', motivo: `spam (${sp})` };
  const s = sensible(limpio); if (s) return { accion: 'telegram', motivo: s };
  // Emojis sueltos o un «ok», «sí», «va»: en Facebook basta un «me gusta»; en Instagram, una respuesta cortita
  const corto = soloEmoji(limpio) || (clave.modo === 'charla' && /^(ok|okey|oki|si|sip|no|va|ya|aja|ajam|mmm+|uh|ah|eh|wow|ok+)[.!]*$/.test(norm(limpio)));
  if (corto) return red === 'facebook' ? { accion: 'like', tipo: 'emoji' } : { accion: 'responder', v: { charla: true, tipo: 'emoji' }, tipo: 'emoji' };
  // Una respuesta al reto (acierto, fallo, puntaje, un nombre que cumple)
  if (!['charla', 'debate'].includes(clave.modo)) {
    const v = evaluar(clave, limpio);
    if (v) return { accion: 'responder', v, tipo: v === 'bien' ? 'bien' : v === 'mal' ? 'mal' : v.puntaje != null ? 'puntaje' : 'nombre' };
  }
  const tipo = tipoCharla(limpio, clave);
  if (tipo.startsWith('telegram:')) {
    // En los debates casi todo es la respuesta de la persona (aunque lleve «?» o diga «está mal»): se le contesta sin
    // decir quién tiene razón; los comentarios largos sí van por Telegram
    if (clave.modo === 'debate' && !/largo/.test(tipo)) return { accion: 'responder', v: { debate: true }, tipo: 'debate' };
    return { accion: 'telegram', motivo: tipo.slice(9) };
  }
  if (clave.modo === 'debate' && ['generico', 'facil', 'dificil'].includes(tipo)) return { accion: 'responder', v: { debate: true }, tipo: 'debate' };
  const lugar = tipo === 'saludo-lugar' ? lugarDe(limpio) : undefined;
  return { accion: 'responder', v: { charla: true, tipo, ...(lugar ? { lugar } : {}) }, tipo };
}

// ---------- el banco de respuestas ----------
// Frases completas (con su emoji cuando lo necesitan). {n} {max}: puntaje · {N} {L} {modo} {pista}: nombre que cumple ·
// {lugar}: de dónde saludan. Sin «comenta», «comparte» ni «juega otro»: se contesta a lo que dijo la persona.
export const BANCO = {
  perfecto: ['¡{n} de {max}! No se te escapó ni una', '¡Pleno! {n} de {max}, qué nivel 🏆', 'Todas bien, eso no lo saca cualquiera', '{n}/{max}, impecable 👏', '¡Perfecto! Se nota que sabes', '¡{max} de {max}! Me quito el sombrero 🎩', 'Ni una mala, qué crack 🔥', 'Pleno total. ¿Cuál fue la que más te hizo dudar?', '{n} de {max}, ¡de lujo!', 'Puntaje perfecto, respeto 🫡'],
  alto: ['{n} de {max}, ¡muy bien!', '{n}/{max} está buenísimo 🔥', 'Casi pleno con {n}, se te fue por poquito', '{n} de {max}, eso es tener buen ojo 👀', 'Con {n} ya estás entre los que más saben', '{n}, ¡nada mal! 💪', '{n} de {max}, te faltó un pelito', '¡Uff, {n}! Muy buen puntaje', '{n} de {max}, ¡bien ahí! 👏', 'Con {n} de {max} ya puedes presumir 😎'],
  medio: ['{n} de {max}, ¡bien ahí!', '{n}/{max}, nada mal 👍', '{n} de {max}, y no estaba fácil', 'Con {n} ya pasaste la prueba', '{n}, buen puntaje 👏', '{n} de {max}, ¡bien jugado!', 'Bien con esos {n}, había varias tramposas', '{n} de {max}, respetable 💪', '{n} está bien, la mitad eran para engañar 😅'],
  bajo: ['Esta estaba pesada, no eres el único 😅', 'Lo importante es que te animaste 💪', 'Había varias tramposas, tranqui', 'Nadie nace sabiendo 😄', 'Esas engañan a cualquiera', 'Con que te hayas divertido, ya ganaste 🙌', 'Ni yo me las sabía todas la primera vez 😅', 'Tranqui, esta salió difícil de verdad', 'Hey, sin pena: estaba complicada 😅'],
  bien: ['¡Correcto! ✅', '¡Exacto, esa era!', 'Bien visto 👀', '¡Esa es! Pocos la sacan', 'Sí, esa era 🎯', '¡Justo esa!', 'Tienes buen ojo, esa es', '¡Bingo! 🎯', 'Correctísimo ✅', '¡Esa mera!', 'Le atinaste 🎯', 'Exacto, muy bien 👏'],
  mal: ['Uy, casi. Era otra 😅', 'Esa no era, pero estuvo cerca', 'Mmm, esa no. ¡Estaba tramposa!', 'Casi casi, pero no 😅', 'No era esa; esa engañó a muchos', 'Cerca, pero no 👀', 'Esa no, pero buen intento 💪', 'Uy, no era esa. Estaba difícil'],
  nombre: ['{N} cumple: {L} letras y {modo} {pista}', '{N}, perfecto, cumple con todo', 'Sí, {N} tiene {L} letras ✅', '{N} va perfecto', '{N}, ese no lo había pensado 👀', '{N}, ¡muy bien!', 'Claro, {N} 🎯', '{N} entra perfecto ✅'],
  debate: ['Anotado 📝 En unas horas sale la respuesta', 'Interesante… a ver qué dicen los demás 👀', 'Esa respuesta divide a todos', 'Buena defensa 👏', 'Guardo tu respuesta para cuando salga la solución', 'Uy, aquí hay debate 🔥', 'Ya veremos en unas horas quién acertó', '¿Y cómo llegaste a eso? 🤔', 'Hay quien piensa distinto… en unas horas lo vemos', 'Tomo nota 📝'],
  respuestas: {
    debate: ['Salen aquí en los comentarios en unas horas 👀', 'En unas horas las publico aquí mismo', 'Paciencia, en unas horas salen aquí abajo 😉'],
    otras: ['Están al final del video y en la descripción (toca «más») 😉', 'Las tienes en la descripción, toca «más» 👀', 'Al final del video salen todas, y también en la descripción']
  },
  bendicion: ['¡Amén! Bendiciones para ti también 🙏', '¡Igualmente! Bendiciones 🙏', 'Muchas bendiciones para ti y tu familia 🙏', 'Gracias, igualmente 🙏💜', 'Amén, un abrazo 🙏'],
  en: ['Thanks for watching! 🙌', 'Glad you liked it! 😄', 'Thanks for stopping by! ✨', 'Appreciate it, thank you! 💜', 'Thanks a lot! 🙌', 'Happy to have you here! 😄'],
  pt: ['Valeu por assistir! 🙌', 'Que bom que você curtiu! 😄', 'Obrigado pelo carinho! 💜', 'Valeu demais! ✨', 'Que bom ter você por aqui! 🙌'],
  primero: ['¡Llegaste antes que nadie! 🥇', '¡El primero de todos! 🥇', 'Medalla de oro para ti 🥇', 'Puntualito 🥇', 'Ni el video se había enfriado 😄🥇'],
  mencion: ['Jaja, a ver qué dice 👀', 'Que lo vea, que lo vea 😄', 'Ojalá le guste también 😄', 'Uy, lo llamaste a la mesa 👀', 'Aquí hay espacio para todos 😄', 'Jaja, ya lo llamaste 👀'],
  risa: ['Jajaja 😂', 'Jaja, me alegra sacarte una risa', 'Jajaja, ¿verdad? 😄', 'Jaja, eso mismo pensé', 'Jajaja, qué bueno que te hizo reír', '😂😂', 'Jaja, así es esto 😅', 'Jajaja, me ganaste la risa 😂', 'Jaja, ¡qué bueno! 😄'],
  pedido: ['¡Buena idea! Gracias por proponerla 🙌', 'Me gusta esa idea 👀', 'Uh, buena propuesta 💡', 'Qué buena idea, gracias', 'Esa idea suena muy bien 💡', 'Interesante propuesta, gracias por decirla 🙌'],
  aprendi: ['¿Verdad que sorprende? 🤯', 'A mí también me sorprendió cuando lo supe 🤯', 'Uno aprende algo nuevo cada día 🤓', 'Ahora ya lo sabes 😎', 'Dato para presumir en la familia 😎', 'Está bueno, ¿verdad? 🤓', 'Pocos lo saben, ahora tú sí 😎'],
  facil: ['¡Vas sobrado! 😎', 'Para ti estaba fácil, se nota que sabes', 'Jaja, demasiado fácil para ti 😎', 'Ok, ok, eres de los que saben 😎', 'Tomamos nota: hay que subir el nivel 😅', 'Eso es tener nivel 💪'],
  dificil: ['Uff, esa estaba pesada, no eres el único 😅', 'Sí, había varias tramposas', 'Esa engañó a mucha gente, tranqui', 'Era difícil de verdad 😅', 'No pasa nada, a todos nos pasa', 'Sí, esta salió complicada 😅'],
  nostalgia: ['¡Qué recuerdos! 📼', 'Esos sí eran buenos tiempos', 'Uff, qué nostalgia 🥹', 'Eso nos marcó a todos 📼', 'Qué tiempos aquellos', 'Hay cosas que no se olvidan 💜', 'La mejor época 📼', 'Quién pudiera volver un ratito 🥹'],
  saludo: ['¡Hola! Qué bueno verte por aquí 👋', '¡Buenas! Un saludo grande 👋', '¡Saludos! 🙌', '¡Hola, hola! 👋', '¡Hey! Qué gusto verte por aquí', '¡Buenas, buenas! 🙌', '¡Hola! Un abrazo 👋'],
  'saludo-lugar': ['¡Saludos hasta {lugar}! 👋', 'Un abrazo hasta {lugar} 🙌', 'Saludos para toda la gente de {lugar} 👋', '¡Hasta {lugar} llegamos! Saludos 🙌', '¡Qué bien! Saludos para {lugar} 💜'],
  gracias: ['¡A ti por verlo! 🙌', '¡Gracias a ti por estar aquí! 💜', 'Con mucho gusto 😄', '¡Gracias a ti! 🙌', 'Para eso estamos 😄', 'Un placer 🙌'],
  elogio: ['¡Gracias! Qué bueno que te gustó 😄', 'Muchas gracias, se aprecia un montón 💜', '¡Gracias! Eso nos anima a seguir', 'Qué bonito leer esto, gracias 🙌', '¡Mil gracias! 🙌', 'Gracias por el apoyo 💜', 'Uff, gracias, nos alegraste el día', 'Gracias, de verdad 💜', 'Nos alegra mucho que te guste 😄'],
  emoji: ['🙌', '💜', '😄🙌', '🔥🙌', '¡Gracias! 💜', '😎🙌', '🫶'],
  generico: {
    prefieres: ['Buena elección 👌', 'Difícil decidir, ¿verdad?', 'Esa la discutimos un buen rato 😅', 'Respetable elección', 'Hay opiniones para todo 😄', 'Tremendo dilema 😅', 'Yo también dudé con esa'],
    banderas: ['Hay banderas que se parecen demasiado 😅', 'Las del final engañan a cualquiera', 'Gracias por pasarte 🙌', 'Qué bueno verte por aquí 👋'],
    noticias: ['Gracias por leer 🙌', 'Interesante, ¿verdad?', 'Gracias por pasarte por las noticias 📰', 'Así está el día 📰'],
    recuerdas: null, // usa «nostalgia»
    general: ['¡Gracias por pasarte! 🙌', 'Qué bueno tenerte por aquí 💜', 'Un saludo grande 👋', 'Gracias por comentar 😄', 'Aquí andamos, gracias por estar 🙌', 'Se aprecia que te pases por aquí', 'Gracias por la buena vibra 🙌', 'Un abrazo 🙌']
  }
};
const ABRE = ['', '', '', '', '', 'Uff, ', 'Oye, ', 'Mira nada más: ', 'Wow, '];
const cap = (s) => s && s[0].toUpperCase() + s.slice(1);
const llenar = (s, d) => s.replace(/\{(\w+)\}/g, (_, k) => d[k] ?? '');
// La «firma» de una respuesta (sin nombres, emojis ni signos) para comparar si ya se usó
export const firma = (s) => norm(s).replace(/@\S+/g, '').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
export const formatoDe = (contexto = '') => { const t = norm(contexto); return t.includes('recuerdas') ? 'recuerdas' : t.includes('bandera') ? 'banderas' : t.includes('prefieres') || t.includes('elige uno') ? 'prefieres' : t.includes('noticia') ? 'noticias' : 'general'; };

function bancoDe(v, clave, contexto) {
  if (v === 'bien') return [BANCO.bien, {}, true];
  if (v === 'mal') return [BANCO.mal, {}, false];
  if (v.debate) return [BANCO.debate, {}, false];
  if (v.bien) return [BANCO.nombre, { N: cap(v.bien.toLowerCase()), L: clave.largo, modo: clave.empieza ? 'empieza con' : 'termina en', pista: clave.pista }, false];
  if (v.puntaje != null) { const r = v.puntaje / clave.max; return [r === 1 ? BANCO.perfecto : r >= 0.7 ? BANCO.alto : r >= 0.4 ? BANCO.medio : BANCO.bajo, { n: v.puntaje, max: clave.max }, r >= 0.7]; }
  if (v.charla) {
    const tipo = v.tipo || 'generico';
    if (tipo === 'respuestas') return [clave.modo === 'debate' ? BANCO.respuestas.debate : BANCO.respuestas.otras, {}, false];
    if (tipo === 'generico') { const f = formatoDe(contexto); return [f === 'recuerdas' ? BANCO.nostalgia : BANCO.generico[f], {}, false]; }
    return [BANCO[tipo] || BANCO.generico.general, { lugar: v.lugar }, false];
  }
  return [null];
}

// usadas: firmas que no se pueden repetir (de ese video, recientes de la cuenta y las que ya recibió esa persona; se le
// agrega la nueva). usuario: «@nombre» (Instagram) o nombre de pila (Facebook). null si no hay qué decir
export function mensaje(v, clave = { modo: 'charla' }, { usadas = new Set(), usuario = null, contexto = '' } = {}) {
  const [banco, datos, abre] = bancoDe(v, clave, contexto);
  if (!banco) return null;
  const libres = banco.filter((f) => !usadas.has(firma(llenar(f, datos))));
  const base = llenar(azar(libres.length ? libres : banco), datos);
  let s = base;
  // Una apertura a veces (solo en aciertos y puntajes altos, y nunca dos exclamaciones seguidas)
  if (abre && Math.random() < 0.3 && !/^[¡¿]/.test(s)) s = azar(ABRE) + s[0].toLowerCase() + s.slice(1);
  // A veces se nombra a la persona, como haría alguien que contesta a mano (nunca en los que son solo emojis)
  if (usuario && !/^[\p{Emoji_Presentation}\s]+$/u.test(s) && Math.random() < 0.35) {
    s = usuario.startsWith('@') ? `${usuario} ${s}` : `${usuario}, ${/^[¡¿]/.test(s) ? s : s[0].toLowerCase() + s.slice(1)}`;
  }
  usadas.add(firma(base)); usadas.add(firma(s));
  return s;
}
