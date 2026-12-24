// Ejemplos de comentarios → qué hace el bot y qué contesta (node --test)
import test from 'node:test';
import assert from 'node:assert/strict';
import { decidir, mensaje, puntajeDe, firma, BANCO, lugarDe, idioma } from './respuestas.mjs';

const PUNTAJE8 = { modo: 'puntaje', max: 8 }, PUNTAJE12 = { modo: 'puntaje', max: 12 };
const PUNTAJE10 = { modo: 'puntaje', max: 10 }, CHARLA = { modo: 'charla' }, DEBATE = { modo: 'debate', revelar: '✅ Las respuestas…' };
const LETRA = { modo: 'letra', letra: 'B', texto: 'Tegucigalpa' };
// Lo que una respuesta nunca dice: pedir que comenten, compartan, etiqueten, sigan o jueguen otro
const PIDE = /\b(comenta|comenten|escribe|comp[aá]rte(lo)?|etiqueta|m[aá]ndaselo|env[ií]aselo|s[ií]guenos|juega otro)\b|¿te animas/i;

// [comentario, clave, título del video, red, acción esperada, tipo o motivo esperado]
const CASOS = [
  ['8', PUNTAJE10, 'Adivina las 10 banderas', 'instagram', 'responder', 'puntaje'],
  ['saqué 10 de 10 😎', PUNTAJE10, 'Adivina las 10 banderas', 'facebook', 'responder', 'puntaje'],
  ['Me salieron 4', PUNTAJE10, 'Adivina las 10 banderas', 'instagram', 'responder', 'puntaje'],
  ['¿Por qué la 3 era Chile? Yo puse Perú', PUNTAJE10, 'Adivina las 10 banderas', 'instagram', 'telegram', 'pregunta o duda'],
  ['la b', LETRA, 'Reto', 'facebook', 'responder', 'bien'],
  ['A', LETRA, 'Reto', 'facebook', 'responder', 'mal'],
  ['Tegucigalpa obvio', LETRA, 'Reto', 'instagram', 'responder', 'bien'],
  ['Hola desde San Pedro Sula', CHARLA, '¿Qué prefieres?', 'facebook', 'responder', 'saludo-lugar'],
  ['Hola, ¿cómo están?', CHARLA, 'Noticias de hoy', 'instagram', 'responder', 'saludo'],
  ['jajajaja', CHARLA, 'x', 'instagram', 'responder', 'risa'],
  ['Me encanta este canal ❤️', CHARLA, 'x', 'facebook', 'responder', 'elogio'],
  ['No sabía eso del pulpo', CHARLA, '3 corazones', 'instagram', 'responder', 'aprendi'],
  ['Qué tiempos, yo tenía un tamagotchi', CHARLA, '¿Lo recuerdas?', 'instagram', 'responder', 'nostalgia'],
  ['muy fácil', PUNTAJE10, 'Adivina las 10 banderas', 'instagram', 'responder', 'facil'],
  ['imposible la última', PUNTAJE10, 'Adivina las 10 banderas', 'instagram', 'responder', 'dificil'],
  ['Hagan uno de capitales de Europa', CHARLA, 'x', 'instagram', 'responder', 'pedido'],
  ['Gracias por el video', CHARLA, 'x', 'facebook', 'responder', 'gracias'],
  ['Dios te bendiga', CHARLA, 'x', 'facebook', 'responder', 'bendicion'],
  ['Primero', CHARLA, 'x', 'instagram', 'responder', 'primero'],
  ['@ana_23 mira', CHARLA, 'x', 'instagram', 'responder', 'mencion'],
  ['Nice video, I love this', CHARLA, 'x', 'instagram', 'responder', 'en'],
  ['Muito legal, gostei demais', CHARLA, 'x', 'instagram', 'responder', 'pt'],
  ['¿y las respuestas?', { modo: 'puntaje', max: 5 }, 'Quiz', 'instagram', 'responder', 'respuestas'],
  ['¿y las respuestas?', DEBATE, '5 retos que dividen a internet', 'facebook', 'responder', 'respuestas'],
  ['1) 9 2) B 3) 12', DEBATE, '5 retos que dividen a internet', 'facebook', 'responder', 'debate'],
  ['Pizza', CHARLA, '¿Qué prefieres?', 'instagram', 'responder', 'eleccion'],
  // Comentarios reales de Instagram (diciembre de 2026) que recibían un «Un saludo grande» o «Un abrazo»
  ['Las 8 100 por ciento real lo juro', PUNTAJE8, 'Sigue la bolita', 'instagram', 'responder', 'puntaje'],
  ['12\\12 👏👏', PUNTAJE12, 'Adivina las 12 banderas en 2 segundos', 'instagram', 'responder', 'puntaje'],
  ['High School Musical decía yo que era el último 😂', PUNTAJE8, 'Adivina con emojis', 'instagram', 'responder', 'confusion'],
  ['Fácil y son ver las opcciones', PUNTAJE8, '¿De quién es la sombra?', 'instagram', 'responder', 'facil'],
  ['Todo q fasil', PUNTAJE8, 'Cuerdas', 'instagram', 'responder', 'facil'],
  ['Siguen igual de fáciles xddd', PUNTAJE12, 'Banderas', 'instagram', 'responder', 'facil'],
  ['Re facil, con x2 lo hize', PUNTAJE12, 'Banderas', 'instagram', 'responder', 'velocidad'],
  ['Si pude 10', CHARLA, 'Detén el video en 10.00', 'instagram', 'responder', 'logro'],
  ['D, B, D, C, D, B, A, A.', CHARLA, 'Elige uno, elimina uno', 'instagram', 'responder', 'elecciones'],
  ['las única 2 que elijjo es pausar el tiempo y retroceder al pasado', CHARLA, '¿Qué prefieres?', 'instagram', 'responder', 'eleccion'],
  ['3/ los refranes no me se ni 1', PUNTAJE8, 'Adivina con emojis', 'instagram', 'responder', 'puntaje'],
  ['no es nada fácil', PUNTAJE8, 'x', 'instagram', 'responder', 'dificil'],
  // Lo que no se entiende: por Telegram en Instagram, «me gusta» en Facebook
  ['mi primo vive por ahí', CHARLA, 'x', 'instagram', 'telegram', 'no lo entendí bien'],
  ['mi primo vive por ahí', CHARLA, 'x', 'facebook', 'like', 'generico'],
  ['8/8 y no hice trampa', PUNTAJE8, 'x', 'instagram', 'responder', 'puntaje'],
  ['No entendí 😅', PUNTAJE8, 'x', 'instagram', 'responder', 'no-entendio'],
  ['¿Esto lo hace una IA?', CHARLA, 'x', 'instagram', 'responder', 'ia'],
  ['¿De dónde son?', CHARLA, 'x', 'instagram', 'responder', 'de-donde'],
  ['no me gustó', PUNTAJE8, 'x', 'instagram', 'responder', 'critica'],
  ['soy muy malo para esto', PUNTAJE8, 'x', 'instagram', 'responder', 'dificil'],
  ['mi hijo de 5 años sacó 6', PUNTAJE8, 'x', 'instagram', 'telegram', 'habla de su familia'],
  ['Saludos de mi mamá', CHARLA, 'x', 'instagram', 'responder', 'saludo'],
  ['Todas mis amigas fallaron', PUNTAJE8, 'x', 'instagram', 'telegram', 'no lo entendí bien'],
  ['Yo tengo 8 perros', PUNTAJE8, 'x', 'instagram', 'telegram', 'no lo entendí bien'],
  ['ninguna me gusta', CHARLA, 'x', 'instagram', 'telegram', 'no lo entendí bien'],
  ['la 3 estaba mal', PUNTAJE8, 'x', 'instagram', 'telegram', 'corrección o desacuerdo'],
  ['yo pensé que la 3 estaba mal', PUNTAJE8, 'x', 'instagram', 'telegram', 'corrección o desacuerdo'],
  ['Siempre suben lo mismo, qué aburrido', CHARLA, 'x', 'instagram', 'responder', 'critica'],
  ['Qué aburrido, son unos idiotas', CHARLA, 'x', 'instagram', 'telegram', 'insulto o crítica'],
  ['🔥🔥🔥', CHARLA, 'x', 'facebook', 'like', 'emoji'],
  ['🔥🔥🔥', CHARLA, 'x', 'instagram', 'responder', 'emoji'],
  ['ok', CHARLA, 'x', 'facebook', 'like', 'emoji'],
  // Lo que contestas tú (Telegram) y lo que no se toca
  ['Eso es falso, el dato está mal', CHARLA, 'x', 'instagram', 'telegram', 'corrección o desacuerdo'],
  ['Que asco de gobierno', CHARLA, 'x', 'facebook', 'telegram', 'tema delicado'],
  ['Qué video tan aburrido', CHARLA, 'x', 'facebook', 'responder', 'critica'],
  ['Eres un idiota', PUNTAJE10, 'x', 'facebook', 'telegram', 'insulto o crítica'],
  ['Mándame tu pack', CHARLA, 'x', 'instagram', 'telegram', 'contenido sexual'],
  ['Gana dinero desde casa, escríbeme al WhatsApp', CHARLA, 'x', 'facebook', 'nada', 'spam (promoción)'],
  ['Mira mi perfil https://algo.com', CHARLA, 'x', 'instagram', 'nada', 'spam (enlace)'],
  ['@a @b @c @d miren', CHARLA, 'x', 'instagram', 'nada', 'spam (menciones en masa)'],
  ['   ', CHARLA, 'x', 'instagram', 'nada', 'vacío']
];

test('cada comentario de ejemplo cae en lo esperado y, si se contesta, la respuesta no pide nada', () => {
  for (const [texto, clave, titulo, red, accion, tipo] of CASOS) {
    const d = decidir(texto, clave, { red, contexto: titulo });
    assert.equal(d.accion, accion, `«${texto}»: ${JSON.stringify(d)}`);
    assert.equal(d.tipo || d.motivo, tipo, `«${texto}»: ${JSON.stringify(d)}`);
    if (d.accion === 'responder') {
      const m = mensaje(d.v, clave);
      assert.ok(m && m.length > 0, `«${texto}» sin respuesta`);
      assert.doesNotMatch(m, PIDE, `«${texto}» → «${m}»`);
    }
  }
});

test('el puntaje usa el número que dijo la persona', () => {
  const d = decidir('saqué 7 de 10', PUNTAJE10, { red: 'instagram' });
  assert.deepEqual(d.v, { puntaje: 7 });
  for (let i = 0; i < 20; i++) { const m = mensaje(d.v, PUNTAJE10); assert.ok(!/\{|\}/.test(m), m); }
});

test('una corrección se contesta con broma y además te llega; una duda solo te llega', () => {
  const d = decidir('La 3 está mal', PUNTAJE8, { red: 'instagram' });
  assert.equal(d.accion, 'telegram'); assert.ok(BANCO.correccion.includes(mensaje(d.v, PUNTAJE8)));
  for (const t of ['¿Por qué la 3 es la B?', 'depende de cómo lo veas', 'no entendí, ¿por qué es la B?']) { const x = decidir(t, PUNTAJE8, { red: 'instagram' }); assert.equal(x.accion, 'telegram', t); assert.equal(x.v, undefined, t); }
});

test('puntajes como los escribe la gente', () => {
  for (const [t, max, n] of [['todas', 8, 8], ['Todas bien', 8, 8], ['saqué todas', 8, 8], ['las 8', 8, 8], ['cinco', 8, 5], ['solo fallé la última', 8, 7], ['me equivoqué en una', 8, 7], ['fallé 2', 8, 6], ['todas menos una', 8, 7], ['Saqué todas menos la 3', 8, 7], ['Ninguna 😭', 8, 0], ['0', 8, 0], ['7 😮‍💨', 8, 7], ['12/12', 10, 12], ['8 de 8 facilito', 8, 8]])
    assert.equal(puntajeDe(t, max)?.n, n, t);
  for (const t of ['casi todas', 'la 3 estaba mal', 'perdí en la 4', 'a mi hijo de 6 le gustó mucho verlo', 'quiero la parte 2', 'no me salieron todas'])
    assert.equal(puntajeDe(t, 8), null, t);
});

test('cada caso del banco se reconoce por sus propias palabras y tiene varias frases', () => {
  for (const c of BANCO.casos) {
    assert.ok(c.frases.length >= 4, c.id);
    for (const p of c.palabras) assert.equal(decidir(`${p}`, CHARLA, { red: 'instagram' }).tipo, c.id, `${c.id}: «${p}»`);
  }
});

test('ninguna respuesta queda con huecos sin llenar ni usa palabras que el dueño no quiso', () => {
  for (let n = 0; n <= 10; n++) for (let i = 0; i < 40; i++) assert.doesNotMatch(mensaje({ puntaje: n }, PUNTAJE10), /[{}]|undefined/);
  assert.doesNotMatch(JSON.stringify({ ...BANCO, _nota: '' }), /no jodas|carajo|un saludo grande/i);
});

test('el saludo nombra el lugar', () => {
  assert.equal(lugarDe('Saludos desde La Ceiba'), 'La Ceiba');
  assert.equal(lugarDe('Hola desde San Pedro Sula, buen video'), 'San Pedro Sula');
  const d = decidir('Saludos desde Olancho', CHARLA, { red: 'facebook' });
  for (let i = 0; i < 10; i++) assert.match(mensaje(d.v, CHARLA), /Olancho/);
});

test('idioma: inglés y portugués solo si se nota', () => {
  assert.equal(idioma('wow'), 'es');
  assert.equal(idioma('this is so cool'), 'en');
  assert.equal(idioma('muito bom, gostei demais'), 'pt');
  assert.equal(idioma('que bueno este video'), 'es');
});

test('a la misma persona no se le repite una frase mientras queden otras', () => {
  const d = decidir('jajaja', CHARLA, { red: 'instagram' });
  const usadas = new Set(), vistas = new Set();
  for (let i = 0; i < BANCO.risa.length; i++) {
    const m = mensaje(d.v, CHARLA, { usadas });
    assert.ok(!vistas.has(firma(m)), `repetida: ${m}`);
    vistas.add(firma(m));
  }
});

test('con el nombre delante tampoco se repite la frase (Facebook)', () => {
  const d = decidir('Me encanta', CHARLA, { red: 'facebook' });
  const usadas = new Set(), bases = new Set();
  for (let i = 0; i < BANCO.elogio.length; i++) {
    const m = mensaje(d.v, CHARLA, { usadas, usuario: 'Carla' });
    const base = firma(m.replace(/^Carla, /, ''));
    assert.ok(!bases.has(base), `repetida: ${m}`);
    bases.add(base);
  }
});

test('ninguna frase del banco pide comentar, compartir, etiquetar ni jugar otro', () => {
  const frases = (x) => (typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(frases) : x && typeof x === 'object' ? Object.values(x).flatMap(frases) : []);
  const { _nota, ...banco } = BANCO;
  for (const f of frases(banco)) assert.doesNotMatch(f, PIDE, f);
  assert.ok(frases(BANCO).length > 150, `solo ${frases(BANCO).length} frases`);
});
