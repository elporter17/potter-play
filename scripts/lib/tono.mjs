// Tono de Potter Play: más de compa y menos de maestro. TODO video lleva al menos una expresión jocosa. Cada uno recibe
// un registro (siempre el mismo para la misma clave, así el render y la publicación coinciden):
//   coloquial · picante («alv», «carajo»: una grosería suave) · negro (humor negro suave, contra uno mismo o la vida, nunca
//   contra personas) · doble (doble sentido ligero, ver también scripts/lib/picardia.mjs).
// REVISIÓN 2026-12-15 (pedido del dueño): antes la misma frase de «dato» se pegaba a cualquier video («Dato random que nadie
// pidió» en un reto, «Te va a volar la cabeza» en un ¿Qué prefieres?). Ahora cada TIPO de video tiene sus propias frases y
// todas tienen que tener sentido dichas ANTES de ver el contenido:
//   dato (curiosidades, 3D) · reto (quizzes, banderas, acertijos) · eleccion (¿qué prefieres?) · proceso (cómo se hace) · truco (adivino)
// Reglas: nada sexual explícito, nada contra grupos de personas ni contra personas concretas, el humor negro solo sobre el
// que ve el video («tu cerebro, QEPD»); nunca en el título del video ni en el de YouTube; ni humor negro ni doble sentido
// en historia, Honduras, noticias ni minihistorias; las noticias reales van limpias. En YouTube, decir groserías en los
// primeros 7 s puede limitar los anuncios (solo importa si el canal tiene monetización).
const BANCOS = {
  dato: {
    coloquial: [
      'No manches', 'Neta, esto casi nadie lo sabe', 'Maje, ¿sabías esto?', 'Esto está bien loco', 'Ni de chiste lo adivinas',
      '¿Cómo que nadie habla de esto?', 'Dato random que nadie pidió', 'Qué macizo dato', 'Te va a volar la cabeza',
      'Espérate, que esto se pone bueno', '¿Y esto quién lo sabía?', 'Puchica, qué dato', 'Ve qué chiva esto',
      'Agárrate, que esto no te lo enseñaron en la escuela', 'Nombre, esto sí no me lo esperaba',
      'Esto es para ganar discusiones en la familia', 'Tu profe nunca te contó esto', 'Pon atención, que aquí viene lo bueno',
      'Esto suena inventado, pero es real', 'Dato para presumir en el grupo', 'Dime que no sabías esto',
      'Esto me dejó con la boca abierta', '¿Listo para sentirte ignorante 30 segundos?'
    ],
    picante: [
      '¿Qué mierda acabo de aprender?', 'Carajo, esto no lo sabía nadie', 'No jodas, ¿en serio?', 'Mierda, esto sí está loco',
      'Esto está de locos, carajo', '¿Cómo carajos nadie habla de esto?', 'No me jodas, esto es real', 'Ok, esto está cabrón',
      'Alv, no sabías esto', 'Alv, ¿en serio nadie me lo dijo antes?', 'Qué alv este dato', 'Alv, esto sí no me lo esperaba',
      'Alv, tu profe nunca te contó esto', 'Qué cagada no haberlo sabido antes'
    ],
    negro: [
      'Esto es lo que debieron enseñarte en vez de tanta integral', 'Hoy te acuestas menos ignorante y más triste',
      'Dato gratis, como todo lo bueno que termina mal', 'La ignorancia mata, pero despacito. Mejor aprende esto',
      'Descansa en paz, tu ignorancia de ayer', 'Tu yo del colegio, dormido en clase, se está riendo de ti',
      'Si no lo sabías, tranquilo: la vida es corta y el cerebro, más', 'Una neurona menos ocupada y ya cabe este dato',
      'Dato que te va a quitar el sueño, otra vez', 'Aprende esto, que lo de dormir bien ya lo perdiste hace rato'
    ],
    doble: [
      'Dato cortito, pero que llega hondo', 'Esto no entra a la primera, pero con insistencia sí', 'Es cuestión de tamaño, y este dato es enorme',
      'Lo bueno se hace esperar, y este dato valió la pena', 'Aquí lo que importa no es lo largo, es lo profundo',
      'Ponte cómodo, que esto va profundo', 'Te lo explico despacito, para que lo disfrutes', 'Esto se pone cada vez más duro… de creer',
      'Esto sí es meterle ciencia al asunto'
    ]
  },
  reto: {
    coloquial: [
      'A ver si le atinas', 'Ponte listo, que esto no es tan fácil como parece', 'Apuesto a que fallas el último', 'Nadie saca todos, pero inténtalo',
      'Dime que no fallaste el tercero', 'Esto separa a los atentos de los distraídos', 'Sin hacer trampa, ¿eh?',
      'Hoy sí te vas a sentir tonto un ratito', 'Prepárate, que de fácil no tiene nada', 'Que no te gane el reloj',
      'Ojo, que aquí se engaña a cualquiera', 'Concéntrate, que esto es de rapidez', 'Sin pausar el video, a ver cuánto sacas'
    ],
    picante: [
      'Alv, a ver si no fallas este', 'Qué cabrón está este reto', 'Alv, ¿cuántos sacas sin hacer trampa?', 'Esto está bien cabrón, ni de chiste sacas todos',
      'No me jodas si sacas todos', 'Mierda, el último casi nadie lo saca', 'Carajo, qué difícil se puso esto', 'Alv, concéntrate que esto no es juego',
      'Si lo fallas, no pasa nada, carajo… bueno, sí pasa'
    ],
    negro: [
      'Si sacas menos de la mitad, tu cerebro oficialmente está de luto', 'Spoiler: vas a fallar uno y te vas a querer morir de la pena',
      'Tu cerebro a las once de la noche contra este reto: QEPD', 'Si fallas, échale la culpa al celular, es la excusa oficial',
      'Hoy se te van unas cuantas neuronas, así que cuídalas', 'Aquí se muere la confianza en uno mismo, así que cuidado',
      'Descansa en paz tu autoestima si fallas el segundo', 'Rendirse es válido, pero te quedas sin saber la respuesta',
      'Si sacas todo, no eres un genio: eres un mentiroso'
    ],
    doble: [
      'No importa el tamaño del reto, importa cuánto aguantas sin fallar', 'A ver quién aguanta más, sin acabarse… el tiempo',
      'Hoy se trata de quién la tiene más clara', 'Dime cuánto te dura la concentración', 'Si te quedas con ganas de más, mañana hay otro',
      'Hay que tener buen ojo y mejor pulso', 'Con calma, que si te apuras lo arruinas', 'Aquí gana el que mejor se concentra… en lo que importa'
    ]
  },
  eleccion: {
    coloquial: [
      'Elige rápido, que no hay tiempo para dudar', 'Aquí no hay neutrales, escoge', 'Hoy se pelean los amigos por esto',
      'Dime tu respuesta y te digo cómo eres', 'Ojo, que aquí cada decisión cuenta', 'Sin pensarlo mucho, ¿eh?'
    ],
    picante: [
      'Alv, qué difícil escoger', 'No jodas, ¿cómo se elige entre esto?', 'Carajo, cualquiera que elijas duele', 'Esto está cabrón de decidir'
    ],
    negro: [
      'Elige bien: aquí no hay opciones buenas, solo menos malas', 'Lo que elijas dice mucho de ti, y no todo es bueno',
      'Sea cual sea, vas a vivir arrepentido', 'Dos caminos, los dos con final triste. Escoge'
    ],
    doble: [
      'Todo depende de con quién lo hagas… o lo comas', 'Elige con cuidado, que lo que pasa en este video se queda en este video',
      'Una opción para cada gusto y ninguna para los tímidos', 'Lo importante es saber cuándo parar… y cuál escoger'
    ]
  },
  proceso: {
    coloquial: [
      'Cada vez que lo uses vas a pensar en esto', 'Así se hace, y nadie te lo contó', 'Neta, nunca pensé que fuera así de loco',
      'Tu profe nunca te enseñó esto', 'Esto pasa antes de que llegue a tu casa'
    ],
    picante: ['Alv, así es como lo hacen', 'No jodas, ¿así se hace?', 'Qué loco, carajo, así lo fabrican', 'Alv, nadie te cuenta esto de la fábrica'],
    negro: [
      'Después de esto no lo vas a volver a ver igual, y ya no hay vuelta atrás', 'Ahora sí sabes lo que consumes. De nada',
      'Qué bueno que no lo viste antes de comprarlo'
    ],
    doble: [
      'Paso a paso, despacito y sin prisa, como debe ser', 'Todo entra por un lado y sale por el otro, así funciona esto',
      'Mucho trabajo para algo que dura tan poco'
    ]
  },
  truco: {
    coloquial: [
      'Lee mentes sin cobrar', 'No es magia, es matemática, y aun así da miedo', 'Pruébalo, que casi nunca falla',
      'Esto parece brujería y es pura matemática', 'Hazlo sin hacer trampa y verás'
    ],
    picante: ['Alv, ¿cómo supo mi carta?', 'No jodas, ¿cómo lo adivinó?', 'Carajo, esto parece magia de verdad', 'Alv, esto sí da miedo'],
    negro: [
      'Si no lo adivina, es que tu cabeza es más rara que este video', 'Te leo la mente… qué vacío, qué silencio',
      'Pienso un número y tú te mueres de la duda'
    ],
    doble: [
      'Piensa algo, que yo adivino cuando llegues a lo mejor', 'Lo importante no es lo que piensas, es cómo lo piensas', 'Sin tocarte, y aun así te lo adivino'
    ]
  }
};
const NIVELES = ['coloquial', 'picante', 'negro', 'doble', 'coloquial', 'picante'];
const EMOJIS = {
  dato: ['🤯', '😳', '👀', '😱', '🔥', '🫢', '💀'], reto: ['🧠', '⏱️', '👀', '💀', '😏', '🫣'], eleccion: ['🤔', '😬', '👀', '🫠'],
  proceso: ['🏭', '👀', '🫢', '🤯'], truco: ['🔮', '🪄', '👀', '😳']
};
// A media escena (voz y subtítulo): una muletilla corta antes del dato
const MEDIO = [
  'Y ojo:', 'Agárrate:', 'Ahora sí, lo bueno:', 'Y aquí viene lo loco:', 'Neta:', 'Escucha esto:', 'Y no es broma:',
  'Prepárate:', 'Y lo más chiva:', 'Pero espera:', 'Y para rematar:', 'Ahí te va otro:'
];
const MEDIO_PICANTE = ['Y lo más cabrón:', 'Y aquí viene lo heavy:', 'Y para colmo, carajo:', 'Ahora, lo que me voló la cabeza:', 'Y alv, esto sigue:'];
// El cierre (en pantalla va «¡SÍGUENOS!»): invita a seguir; nunca pide comentar, compartir ni etiquetar (2026-12-14)
const CIERRES = [
  'Mañana te cuento otro que casi nadie sabe. Síguenos para no perdértelo.',
  '¿Lo sabías o te agarró en curva? Síguenos: mañana viene uno todavía más loco.',
  'Ya tienes con qué ganarle al que dice que sabe de todo. Síguenos: mañana hay otro.',
  'Si esto te voló la cabeza, espera al de mañana. Síguenos para no perderlo.',
  'Ya puedes presumir en el grupo de la familia. Síguenos: mañana hay otro dato nuevo.',
  'Si ya lo sabías, eres de los pocos. Síguenos, que mañana viene el siguiente.',
  '¿Cuál fue el más loco de hoy? Síguenos para el de mañana.'
];
// A media escena del final de la segunda mitad: la petición va con un motivo concreto (pedir sin motivo no convence)
const PEDIDOS = [
  'Y si te está gustando, síguenos: mañana viene otro dato.',
  'Si vas aprendiendo, síguenos, que mañana hay otro.',
  'Síguenos para no perderte el de mañana, que está mejor.',
  'Si te sirve, síguenos: cada día sale un dato nuevo.'
];
const CIERRES_PICANTE = [
  'Si ya lo sabías, qué crack. Si no, no pasa nada, carajo: ahora ya. Síguenos.',
  '¿Qué mierda, verdad? Síguenos, que mañana hay otro.',
  'Ahora sí le ganas al que se cree sabelotodo, a ver si sabía esta mierda. Síguenos.',
  'Alv, ya sabes algo que ayer no. Síguenos, que mañana hay otro.'
];
// El aviso de «subimos el nivel» de los retos (voz y descripción): una pareja por clave, para que no suene siempre igual
const NIVEL_RETO = [
  ['Dijeron que estaban muy fáciles… así que subimos el nivel.', 'Dijeron que estaban muy fáciles… subimos el nivel.'],
  ['Alguien dijo que esto era fácil. Qué ingenuo.', 'Alguien dijo que esto era fácil. Qué ingenuo.'],
  ['Esta vez, sin compasión.', 'Esta vez, sin compasión.'],
  ['Nivel difícil activado.', 'Nivel difícil activado.'],
  ['El modo fácil duró poco. Hoy, difícil.', 'El modo fácil duró poco: hoy, difícil.'],
  ['Si te sentías muy listo, esto es para ti.', 'Si te sentías muy listo, esto es para ti.'],
  ['Ya te confiaste. Ahora sí, nivel difícil.', 'Ya te confiaste. Ahora sí, nivel difícil.'],
  ['Los fáciles ya los sacaste. Vamos con los de verdad.', 'Los fáciles ya los sacaste: vamos con los de verdad.']
];
const hash = (t) => [...String(t)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 11);
const de = (lista, h) => lista[h % lista.length];

// tipo: dato | reto | eleccion | proceso | truco · suave: solo coloquial (los 3D «explicados» de actualidad)
// sin: registros que NO van en este video (p. ej. ['negro', 'doble'] en historia) · evitar: frases recientes
export function tonoDe(clave, { suave = false, tipo = 'dato', sin = [], evitar = [] } = {}) {
  const h = hash(clave), banco = BANCOS[tipo] || BANCOS.dato;
  let registro = suave ? 'coloquial' : NIVELES[h % NIVELES.length];
  if (sin.includes(registro)) registro = h % 2 ? 'picante' : 'coloquial';
  if (suave || sin.includes(registro)) registro = 'coloquial';
  const todas = banco[registro], libres = todas.filter((f) => !evitar.includes(f));
  const picante = registro === 'picante';
  return {
    nivel: registro === 'coloquial' ? 1 : 2,
    registro,
    frase: de(libres.length ? libres : todas, h >>> 3),
    medio: de(picante && (h >>> 5) % 2 ? MEDIO_PICANTE : MEDIO, h >>> 9),
    cierre: de(picante ? CIERRES_PICANTE : CIERRES, h >>> 11),
    emoji: de(EMOJIS[tipo] || EMOJIS.dato, h >>> 7)
  };
}
// La voz del gancho (portada de los 3D, intro de los retos): «No manches. <gancho>» (en pantalla sigue el título, sin la frase)
export function vozConTono(texto, clave, op) {
  const f = tonoDe(clave, op).frase.replace(/…$/, '');
  return `${f}${/[?!.]$/.test(f) ? '' : '.'} ${texto}`;
}
// La descripción de una publicación: la frase va como primera línea (el resto igual)
export function textoConTono(texto, clave, op) {
  const t = tonoDe(clave, op);
  return `${t.frase} ${t.emoji}\n${texto}`;
}
// «Dijeron que estaban muy fáciles…» en una de varias formas (voz y texto de la descripción)
export function nivelReto(clave) {
  const [voz, texto] = de(NIVEL_RETO, hash(`${clave}|nivel`) >>> 2);
  return { voz, texto: `😏 ${texto}` };
}
// El tono de un guion 3D: los temas delicados (historia, Honduras, noticias, minihistorias) van sin humor negro ni doble
// sentido (el doble sentido de los 3D ya va aparte, en picardia.mjs); noticias y minihistorias, solo coloquial
export function opTono(g) {
  const delicado = ['historia', 'honduras', 'noticia', 'minihistoria'].includes(g.categoria);
  return { suave: g.categoria === 'noticia' || g.categoria === 'minihistoria', tipo: 'dato', sin: delicado ? ['negro', 'doble'] : ['doble'] };
}
// Un guion 3D completo con su tono: gancho, una muletilla en una escena del medio (voz y subtítulo) y el cierre
export function guionConTono(g) {
  const op = opTono(g), t = tonoDe(g.id, op), escenas = g.escenas.map((e) => ({ ...e }));
  for (const e of escenas) if (e.tipo === 'portada') e.voz = vozConTono(e.voz || e.texto, g.id, op);
  const contenido = escenas.map((e, i) => [e, i]).filter(([e]) => e.tipo !== 'portada' && e.tipo !== 'cierre' && e.texto);
  if (contenido.length >= 2 && g.categoria !== 'minihistoria') { // en una historia la muletilla a media escena corta el relato
    const [e] = contenido[Math.min(contenido.length - 1, Math.floor(contenido.length / 2))];
    // Sin el conector del principio («Y …», «Además, …»): la muletilla ya hace de puente
    const base = e.texto.replace(/^(Y además,|Además,|Pero|Y|E)\s+/, ''), sin = base.charAt(0).toLowerCase() + base.slice(1);
    // Siglas o nombres propios conocidos se quedan con su mayúscula
    e.texto = `${t.medio} ${/^[A-ZÁÉÍÓÚ]{2}|^\d|^(Honduras|Brasil|México|Italia|China|Estados|Europa|África|América|Asia|La Luna|El Sol|Tierra)/.test(base) ? base : sin}`;
    if (e.voz) e.voz = `${t.medio} ${e.voz}`;
  }
  // Petición de seguir a mitad del video (voz + subtítulo + botón en pantalla), después de dar valor y lejos del gancho y del cierre
  if (contenido.length >= 4) {
    const [e] = contenido[Math.min(contenido.length - 1, Math.floor(contenido.length * 0.7))], p = de(PEDIDOS, hash(g.id) >>> 4);
    e.pedir = true; e.texto = `${e.texto} ${p}`; if (e.voz) e.voz = `${e.voz} ${p}`; else e.voz = e.texto;
  }
  for (const e of escenas) if (e.tipo === 'cierre') { e.voz = t.cierre; if (!e.texto) e.texto = t.cierre; }
  return { ...g, escenas };
}

// Los tres momentos de tono de un video (plan del 2026-12-22): gancho al inicio, remate a la mitad, cierre y una sola petición de
// like + seguir. Es el contrato que usan los motores (retos, explicadores y 2D). Mismo «op» que tonoDe
const PEDIR = ['Si te gustó, deja tu like y síguenos.', 'Un like y nos sigues, que mañana hay más.'];
export function momentosDe(clave, op) {
  const t = tonoDe(clave, op), h = hash(`${clave}|momentos`);
  return { inicio: t.frase, medio: t.medio, final: t.cierre, pedir: de(PEDIR, h >>> 3), emoji: t.emoji, registro: t.registro };
}
