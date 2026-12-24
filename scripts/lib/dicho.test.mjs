import test from 'node:test';
import assert from 'node:assert/strict';
import { dichoDe } from './dicho.mjs';

test('la voz dice la respuesta como la diría una persona', () => {
  const casos = [['India', 0, 'La respuesta es India.'], ['India', 1, 'Es India.'], ['B) Rumania', 1, 'Es la B.'], ['Belice: América', 1, 'Es América.'],
    ['Casilla 7', 1, 'Es la casilla 7.'], ['Fila 4, columna G', 0, 'La respuesta es la fila 4, columna G.'], ['Cuadrado amarillo', 2, 'Es el cuadrado amarillo.'],
    ['2 figuras naranjas', 1, 'Son 2 figuras naranjas.'], ['72', 1, 'Es 72.'], ['L 15', 1, 'Son 15 lempiras.'], ['12 cm', 0, 'Son 12 centímetros.'], ['Amarillo ·', 1, 'Es Amarillo.'], ['🟡 Amarillo', 1, 'Es Amarillo.'], ['LG', 1, 'Es LG.'], ['Vaso A', 1, 'Es el vaso A.'], ['Son iguales', 0, 'Son iguales.'], ['No, son rectas', 1, 'No, son rectas.'], ['La de arriba', 0, 'La respuesta es la de arriba.'], ['Noruega', 1, 'Es Noruega.'], ['R. D. del Congo', 1, 'Es la República Democrática del Congo.']];
  for (const [r, i, esperado] of casos) assert.equal(dichoDe(r, i), esperado);
});
test('retos visuales: sin gritar las mayúsculas', () => {
  assert.equal(dichoDe('ANTONIO', 1, { mayusculas: true }), 'Es Antonio.');
  assert.equal(dichoDe('FILA 9 · COLUMNA 9', 1, { mayusculas: true }), 'Es la fila 9, columna 9.');
});
test('larga, vacía o con signos: se lee en pantalla', () => {
  for (const r of ['De noche todos los gatos son pardos', '', null, '21/28', '🟡']) assert.equal(dichoDe(r, 1), 'Esta es la respuesta.');
});
