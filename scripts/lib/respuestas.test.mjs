// Ejemplos de comentarios → qué hace el bot y qué contesta (node --test)
import test from 'node:test';
import assert from 'node:assert/strict';
import { decidir, mensaje, firma, BANCO, lugarDe, idioma } from './respuestas.mjs';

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
  ['Pizza', CHARLA, '¿Qué prefieres?', 'instagram', 'responder', 'generico'],
  ['🔥🔥🔥', CHARLA, 'x', 'facebook', 'like', 'emoji'],
  ['🔥🔥🔥', CHARLA, 'x', 'instagram', 'responder', 'emoji'],
  ['ok', CHARLA, 'x', 'facebook', 'like', 'emoji'],
  // Lo que contestas tú (Telegram) y lo que no se toca
  ['Eso es falso, el dato está mal', CHARLA, 'x', 'instagram', 'telegram', 'corrección o desacuerdo'],
  ['Que asco de gobierno', CHARLA, 'x', 'facebook', 'telegram', 'tema delicado'],
  ['Qué video tan aburrido', CHARLA, 'x', 'facebook', 'telegram', 'insulto o crítica'],
  ['Eres un idiota', PUNTAJE10, 'x', 'facebook', 'telegram', 'insulto o crítica'],
  ['Mándame tu pack', CHARLA, 'x', 'instagram', 'telegram', 'contenido sexual'],
  ['Gana dinero desde casa, escríbeme al WhatsApp', CHARLA, 'x', 'facebook', 'nada', 'spam (promoción)'],
  ['Mira mi perfil https://algo.com', CHARLA, 'x', 'instagram', 'nada', 'spam (enlace)'],
  ['@a @b @c @d miren', CHARLA, 'x', 'instagram', 'nada', 'spam (menciones en masa)'],
  ['   ', CHARLA, 'x', 'instagram', 'nada', 'vacío']
];

test('cada comentario de ejemplo cae en lo esperado y, si se contesta, la respuesta no pide nada', () => {
  for (const [texto, clave, titulo, red, accion, tipo] of CASOS) {
    const d = decidir(texto, clave, { red });
    assert.equal(d.accion, accion, `«${texto}»: ${JSON.stringify(d)}`);
    assert.equal(d.tipo || d.motivo, tipo, `«${texto}»: ${JSON.stringify(d)}`);
    if (d.accion === 'responder') {
      const m = mensaje(d.v, clave, { contexto: titulo });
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
  const frases = (x) => (Array.isArray(x) ? x : x && typeof x === 'object' ? Object.values(x).flatMap(frases) : []);
  for (const f of frases(BANCO)) assert.doesNotMatch(f, PIDE, f);
  assert.ok(frases(BANCO).length > 150, `solo ${frases(BANCO).length} frases`);
});
