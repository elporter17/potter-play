import test from 'node:test';
import assert from 'node:assert/strict';
import { elegirReto, ESTILO_RETO, VENTANA } from './rotacion-retos.mjs';

const todos = Object.keys(ESTILO_RETO).filter((f) => f !== 'geo');
const nuevos = ['mentalista', 'carta', 'cuerdas', 'simon', 'cronometro', 'escondido', 'sombra', 'ilusion', 'cuentamov'];
const sin = () => 0; // el más viejo siempre

test('no repite nada de los últimos 2 días ni el estilo de los últimos 3 retos', () => {
  const formatos = ['banderas', 'vasos', 'debate', 'ilusion', 'emojis', 'memoria'];
  const f = elegirReto({ formatos, disponibles: todos, nuevos, soloIG: true, turno: 1, azar: sin });
  assert.ok(!formatos.includes(f));
  for (const e of ['truco', 'vista', 'memoria']) assert.notEqual(ESTILO_RETO[f], e);
});

test('simulación de 30 días: ningún reto se repite dentro de la ventana y se mezclan nuevos y anteriores', () => {
  const formatos = []; const salidos = []; let turno = 0;
  for (let dia = 0; dia < 30; dia++) {
    // un día: 11 videos, 4 de ellos retos (2 de Instagram solo, 1 de Facebook, 1 de TikTok)
    for (const [i, soloIG] of [[0, false], [1, true], [2, true], [3, false]].map((x) => [x[0], x[1]])) {
      for (let k = 0; k < 2; k++) { formatos.push(k ? 'debate' : 'emojis'); turno++; }
      const f = elegirReto({ formatos, disponibles: todos, nuevos, soloIG, turno, azar: Math.random });
      const antes = salidos.slice(-VENTANA).length ? formatos.slice(-VENTANA) : [];
      assert.ok(!antes.includes(f) || dia < 2, `${f} repetido en dia ${dia}`);
      formatos.push(f); salidos.push(f); turno++;
    }
  }
  const nuevosSalidos = salidos.filter((f) => nuevos.includes(f)).length;
  assert.ok(nuevosSalidos > salidos.length * 0.3 && nuevosSalidos < salidos.length * 0.9, `mezcla: ${nuevosSalidos}/${salidos.length}`);
});

test('si la ventana deja sin opciones, relaja las reglas en vez de fallar', () => {
  const f = elegirReto({ formatos: ['a', 'b'], disponibles: ['a'], turno: 1 });
  assert.equal(f, 'a');
});

test('lista vacía → null', () => assert.equal(elegirReto({ disponibles: [] }), null));
