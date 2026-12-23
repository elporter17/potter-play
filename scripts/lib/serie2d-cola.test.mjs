// node --test (npm test): la cola de series 2D, una parte por día, la misma en las 4 redes
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { partesDeCola, parteDelDia, pendientesDeRed, diasRestantes, salidas, leerCola, textoPost, tituloYouTube, etiquetas, HASHTAGS } from './serie2d-cola.mjs';

const serie = (slug, n, titulo = slug) => ({ slug, titulo, episodios: Array.from({ length: n }, (_, i) => ({ parte: i + 1, gancho: `Gancho ${i + 1}` })) });
const PARTES = partesDeCola([serie('a', 2), serie('b', 3)]);
const pub = (...redes) => Object.fromEntries(redes.map((r) => [r, { ok: true, status: 'publicado' }]));
const dia = (clave, redes = {}, url = 'https://x/v.mp4') => ({ clave, url, redes });

test('la cola va serie por serie y parte por parte', () => {
  assert.deepEqual(PARTES.map((p) => p.clave), ['a#1', 'a#2', 'b#1', 'b#2', 'b#3']);
  assert.equal(PARTES[1].final, true); assert.equal(PARTES[2].final, false); assert.equal(PARTES[4].partes, 3);
});

test('el orden real: Llamada 1-4, Ventana 1-4, Radio 1-3, Taza 1-4, Timbre 1-5, Muerto 1-5 (25 días)', () => {
  const partes = partesDeCola(leerCola());
  assert.deepEqual(partes.map((p) => p.clave), ['llamada-317#1', 'llamada-317#2', 'llamada-317#3', 'llamada-317#4', 'ventana-de-enfrente#1', 'ventana-de-enfrente#2', 'ventana-de-enfrente#3', 'ventana-de-enfrente#4', 'radio-de-las-doce#1', 'radio-de-las-doce#2', 'radio-de-las-doce#3', 'la-tercera-taza#1', 'la-tercera-taza#2', 'la-tercera-taza#3', 'la-tercera-taza#4', 'el-timbre-del-nueve#1', 'el-timbre-del-nueve#2', 'el-timbre-del-nueve#3', 'el-timbre-del-nueve#4', 'el-timbre-del-nueve#5', 'el-muerto-llego-tarde#1', 'el-muerto-llego-tarde#2', 'el-muerto-llego-tarde#3', 'el-muerto-llego-tarde#4', 'el-muerto-llego-tarde#5']);
  assert.equal(diasRestantes(partes, { dias: {} }, '2026-12-16'), 25);
});

test('el primer día sale la primera parte; el día ya asignado no cambia', () => {
  assert.deepEqual([parteDelDia(PARTES, { dias: {} }, '2026-12-16').item.clave, parteDelDia(PARTES, { dias: {} }, '2026-12-16').nueva], ['a#1', true]);
  const e = { dias: { '2026-12-16': dia('a#1') } };
  // aunque varias redes (o un render de respaldo) pregunten el mismo día, es la misma parte y no avanza
  for (let i = 0; i < 3; i++) assert.deepEqual([parteDelDia(PARTES, e, '2026-12-16').item.clave, parteDelDia(PARTES, e, '2026-12-16').nueva], ['a#1', false]);
});

test('si salió en al menos una red, al día siguiente sigue la próxima (y pasa a la serie siguiente)', () => {
  const e = { dias: { '2026-12-16': dia('a#1', pub('ig')), '2026-12-17': dia('a#2', pub('fb', 'ig', 'tt', 'yt')) } };
  assert.equal(parteDelDia(PARTES, e, '2026-12-18').item.clave, 'b#1');
});

test('si un día no salió en ninguna red, se repite esa parte al día siguiente (no se salta)', () => {
  const e = { dias: { '2026-12-16': dia('a#1', pub('fb')), '2026-12-17': dia('a#2', { fb: { ok: false, status: 'error' } }) } };
  assert.equal(parteDelDia(PARTES, e, '2026-12-18').item.clave, 'a#2');
  // lo omitido a propósito (Facebook con más de 90 s) tampoco cuenta como salido
  const e2 = { dias: { '2026-12-16': dia('a#1', { fb: { ok: false, omitido: true } }) } };
  assert.equal(parteDelDia(PARTES, e2, '2026-12-17').item.clave, 'a#1');
});

test('cola vacía: item null y 0 días', () => {
  const dias = Object.fromEntries(PARTES.map((p, i) => [`2026-12-${10 + i}`, dia(p.clave, pub('fb'))]));
  assert.equal(parteDelDia(PARTES, { dias }, '2026-12-20').item, null);
  assert.equal(diasRestantes(PARTES, { dias }, '2026-12-20'), 0);
});

test('días que quedan: la de hoy cuenta mientras no salga', () => {
  const e = { dias: { '2026-12-16': dia('a#1', pub('fb')), '2026-12-17': dia('a#2') } };
  assert.equal(diasRestantes(PARTES, e, '2026-12-17'), 4); // a#2 (hoy, sin salir) + b#1..b#3
  e.dias['2026-12-17'].redes = pub('ig');
  assert.equal(diasRestantes(PARTES, e, '2026-12-17'), 3);
});

test('cada red publica la parte de hoy una sola vez', () => {
  const e = { dias: { '2026-12-16': dia('a#1', pub('fb', 'ig', 'tt', 'yt')), '2026-12-17': dia('a#2', pub('fb')) } };
  assert.deepEqual(pendientesDeRed(e, 'ig', '2026-12-17').map((d) => d.clave), ['a#2']);
  assert.deepEqual(pendientesDeRed(e, 'fb', '2026-12-17'), []); // ya la tiene: no repite aunque su reloj corra dos veces
});

test('una red cuyo reloj falló ayer recupera la de ayer antes que la de hoy (sin saltar ni repetir)', () => {
  const e = { dias: { '2026-12-16': dia('a#1', pub('fb', 'ig', 'yt')), '2026-12-17': dia('a#2', pub('fb', 'ig', 'yt')) } };
  assert.deepEqual(pendientesDeRed(e, 'tt', '2026-12-17').map((d) => d.clave), ['a#1', 'a#2']);
  // pasada la medianoche (fecha nueva, todavía sin render) publica la de ayer que le faltó
  const e2 = { dias: { '2026-12-16': dia('a#1', pub('fb', 'ig', 'tt', 'yt')), '2026-12-17': dia('a#2', pub('fb', 'ig', 'yt')) } };
  assert.deepEqual(pendientesDeRed(e2, 'tt', '2026-12-18').map((d) => d.clave), ['a#2']);
});

test('una parte repetida en dos días (porque no salió) se publica una sola vez por red', () => {
  const e = { dias: { '2026-12-16': dia('a#1'), '2026-12-17': dia('a#1') } };
  assert.deepEqual(pendientesDeRed(e, 'fb', '2026-12-17').map((d) => `${d.fecha} ${d.clave}`), ['2026-12-16 a#1']);
  e.dias['2026-12-16'].redes = pub('fb');
  assert.deepEqual(pendientesDeRed(e, 'fb', '2026-12-17'), []);
  assert.deepEqual([...salidas(e)], ['a#1']);
});

test('sin video listo (render pendiente) no hay nada que publicar; lo de hace más de 2 días no se recupera', () => {
  const e = { dias: { '2026-12-10': dia('a#1'), '2026-12-17': { clave: 'a#2', redes: {} } } };
  assert.deepEqual(pendientesDeRed(e, 'fb', '2026-12-17'), []);
});

test('textos: gancho, parte y los 4 hashtags; sin pedir comentarios', () => {
  const p = PARTES[0], t = textoPost({ ...p, titulo: 'Llamada de las 3:17', gancho: 'Su número lo llama cada noche' });
  assert.match(t, /^Llamada de las 3:17 · Parte 1 de 2\n\nSu número lo llama cada noche…/);
  assert.match(t, /#suspenso #misterio #historiasdeterror #parte1$/);
  assert.doesNotMatch(t, /coment|compart|etiquet|reta a/i);
  const fin = textoPost({ ...PARTES[1], titulo: 'X' });
  assert.match(fin, /Parte 2 · Final/); assert.doesNotMatch(fin, /sale mañana/); assert.match(fin, /#parte2$/);
  assert.deepEqual(HASHTAGS(3), ['suspenso', 'misterio', 'historiasdeterror', 'parte3']);
  const yt = tituloYouTube({ ...PARTES[4], titulo: 'La radio de las doce' });
  assert.equal(yt, 'La radio de las doce · Parte 3 (final) #Shorts');
  assert.ok(tituloYouTube({ ...PARTES[0], titulo: 'x'.repeat(150) }).length <= 100);
});

test('hashtags: los del episodio si los trae; si no, los de siempre (también en días guardados antes)', () => {
  const g = serie('c', 2); g.episodios[0].hashtags = ['humornegro', 'enredos', 'honduras', 'parte1'];
  const [con, sin] = partesDeCola([g]);
  assert.deepEqual(etiquetas(con), ['humornegro', 'enredos', 'honduras', 'parte1']);
  assert.match(textoPost(con), /\n\n#humornegro #enredos #honduras #parte1$/); assert.doesNotMatch(textoPost(con), /terror/);
  assert.equal('hashtags' in sin, false); assert.deepEqual(etiquetas(sin), HASHTAGS(2)); assert.match(textoPost(sin), /#suspenso #misterio #historiasdeterror #parte2$/);
  assert.deepEqual(etiquetas({ parte: 3, hashtags: [] }), HASHTAGS(3));
});

test('las 4 series que ya estaban publican el mismo texto de antes', () => {
  const suyas = partesDeCola(leerCola()).filter((p) => ['llamada-317', 'ventana-de-enfrente', 'radio-de-las-doce', 'la-tercera-taza'].includes(p.slug));
  assert.equal(suyas.length, 15);
  for (const p of suyas) { const { hashtags, ...antes } = p; assert.equal(textoPost(p), textoPost(antes), p.clave); }
});
