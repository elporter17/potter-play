import test from 'node:test';
import assert from 'node:assert/strict';
import { crearMemoria, elegir, elegirNivel, fresco, unirVistos, podar, comoVista } from './memoria.mjs';

const DIA = 864e5, HOY = Date.UTC(2026, 11, 22);
const banco = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i}` }));

test('primero lo que nunca salió; agotado el banco, lo más viejo', () => {
  const lista = banco(10); let vistos = {}; const salidas = [];
  for (let d = 0; d < 20; d++) {
    const mem = crearMemoria(vistos, { ahora: HOY + d * DIA }), v = mem.banco();
    for (const x of elegir(lista, v, 3)) { salidas.push(x.id); v.add(x); }
    vistos = { ...vistos, ...mem.nuevos };
  }
  assert.equal(new Set(salidas.slice(0, 9)).size, 9);
  // Con 10 preguntas y 3 al día, ninguna puede volver antes de 3 días
  salidas.forEach((id, i) => { const j = i ? salidas.lastIndexOf(id, i - 1) : -1; if (j >= 0) assert.ok(Math.floor(i / 3) - Math.floor(j / 3) >= 3, `${id} volvió muy pronto`); });
});

test('el historial de antes (lista de ids) conserva su orden y va antes que lo guardado con fecha', () => {
  const lista = banco(5), mem = crearMemoria({ p4: HOY - DIA }, { ahora: HOY });
  const v = mem.banco('', ['p1', 'p0', 'p2', 'p1']); // p1 salió dos veces: vale la última
  assert.deepEqual(elegir(lista, v, 5).map((x) => x.id), ['p3', 'p0', 'p2', 'p1', 'p4']);
  assert.ok(v.has('p1') && !v.has('p3'));
});

test('la familia cruza bancos: el gemelo no sale mientras quede otra', () => {
  const mem = crearMemoria({}, { ahora: HOY });
  mem.banco('debate:').add({ id: 'debate-9', familia: 'bate-y-pelota' });
  const acertijos = [{ id: 'bate-pelota', familia: 'bate-y-pelota' }, { id: 'vela' }, { id: 'muro' }], v = mem.banco('', ['vela', 'muro']);
  assert.deepEqual(elegir(acertijos, v, 3).map((x) => x.id), ['vela', 'muro', 'bate-pelota']);
  // y nunca dos gemelos en el mismo pedido
  assert.equal(elegir([{ id: 'a', familia: 'f' }, { id: 'b', familia: 'f' }, { id: 'c' }], new Set(), 3).length, 2);
});

test('los ids cortos de dos bancos no se confunden', () => {
  const mem = crearMemoria({}, { ahora: HOY });
  mem.banco('ilusion:').add('color');
  assert.ok(mem.banco('ilusion:').has('color') && !mem.banco('escondido:').has('color'));
});

test('por nivel: nuevo del nivel, nuevo cercano, descansado, y si todo es reciente lo más viejo de cerca', () => {
  const lista = [{ id: 'a', nivel: 0 }, { id: 'b', nivel: 1 }, { id: 'c', nivel: 4 }];
  const de = (vistos, nivel) => elegirNivel(lista, crearMemoria(vistos, { ahora: HOY }).banco(), nivel).id;
  assert.equal(de({}, 1), 'b');
  assert.equal(de({ b: HOY - DIA }, 1), 'a');
  assert.equal(de({ a: HOY - 2 * DIA, b: HOY - DIA, c: HOY - 40 * DIA }, 1), 'c');
  assert.equal(de({ a: HOY - 2 * DIA, b: HOY - DIA, c: HOY - 3 * DIA }, 1), 'a');
});

test('lo generado: no repite mientras haya variantes, y después sale la más vieja', () => {
  const v = crearMemoria({ 'x:1': HOY - 3 * DIA, 'x:2': HOY - DIA }, { ahora: HOY }).banco('x:');
  let i = 0; const da = (...l) => () => l[i++ % l.length];
  assert.equal(fresco(da(1, 2, 3), v), 3);
  i = 0; assert.equal(fresco(da(2, 1), v), 1);
});

test('un Set normal también sirve', () => {
  const s = new Set(['a', 'b']), v = comoVista(s); v.add('c');
  assert.ok(v.has('a') && s.has('c') && !v.has('z'));
  assert.equal(elegir(['b', 'a'], s)[0], 'a');
});

test('unir y podar conservan lo más nuevo', () => {
  assert.deepEqual(unirVistos({ a: 1, b: 5 }, undefined, { a: 3, b: 2 }), { a: 3, b: 5 });
  assert.deepEqual(podar({ a: 3, b: 1, c: 2 }, 2), { c: 2, a: 3 });
});
