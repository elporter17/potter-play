// Debates sin repetir (2026-12-22): el banco, la memoria y las figuras de «¿cuántos ves?»
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { crearDebate, figurasDebate, quedanDebate } from './debate.mjs';
import { crearMemoria } from './memoria.mjs';

const raiz = path.resolve(import.meta.dirname, '../..'), leer = (f) => JSON.parse(fs.readFileSync(path.join(raiz, f), 'utf8'));
const banco = leer('data/retos/debate.json');

test('data/retos/debate.json: campos completos, ids únicos y la equivocada distinta de la buena', () => {
  const todo = [...banco.datos, ...banco.divide];
  for (const x of todo) { for (const k of ['id', 'pregunta', 'bien', 'malo', 'explica']) assert.ok(typeof x[k] === 'string' && x[k], `${x.id}: falta ${k}`); assert.notEqual(x.bien, x.malo, x.id); }
  assert.equal(new Set(todo.map((x) => x.id)).size, todo.length);
  for (const x of todo) if (x.familia) assert.match(x.familia, /^[a-z0-9]+(-[a-z0-9]+)*$/, x.id);
});

test('ningún debate se repite hasta agotar su banco', () => {
  const v = crearMemoria().banco(), vistos = new Set();
  for (let i = 0; i < banco.divide.length; i++) { const d = crearDebate('divide', v); assert.ok(!vistos.has(d.familia), d.familia); vistos.add(d.familia); d.claves.forEach(v.add); }
  assert.equal(quedanDebate('divide', v), 0); assert.ok(quedanDebate('cuenta', v) > 100);
});

// Cuenta otra vez, solo con las rayas que se dibujan (sin saber cómo se armó la figura)
const cerca = (a, b) => Math.abs(a - b) < 1e-6;
function contarCuadrilateros(lineas, soloCuadrados) {
  const V = lineas.filter(([p, q]) => cerca(p[0], q[0])), H = lineas.filter(([p, q]) => cerca(p[1], q[1]));
  const unicos = (l) => l.filter((x, i) => l.findIndex((y) => cerca(x, y)) === i).sort((a, b) => a - b);
  const xs = unicos(V.map((l) => l[0][0])), ys = unicos(H.map((l) => l[0][1]));
  const cubre = (ls, fijo, en, a, b) => ls.some((l) => cerca(l[0][fijo], en) && Math.min(l[0][1 - fijo], l[1][1 - fijo]) <= a + 1e-6 && Math.max(l[0][1 - fijo], l[1][1 - fijo]) >= b - 1e-6);
  let n = 0;
  xs.forEach((x1, i) => xs.slice(i + 1).forEach((x2) => ys.forEach((y1, j) => ys.slice(j + 1).forEach((y2) => {
    if (soloCuadrados && !cerca(x2 - x1, y2 - y1)) return;
    if (cubre(V, 0, x1, y1, y2) && cubre(V, 0, x2, y1, y2) && cubre(H, 1, y1, x1, x2) && cubre(H, 1, y2, x1, x2)) n++;
  }))));
  return n;
}
function contarTriangulos(lineas) {
  const corte = ([a, b], [c, d]) => {
    const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], z = r[0] * s[1] - r[1] * s[0]; if (Math.abs(z) < 1e-9) return null;
    const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / z, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / z, e = 1e-6;
    return t >= -e && t <= 1 + e && u >= -e && u <= 1 + e ? [a[0] + t * r[0], a[1] + t * r[1]] : null;
  };
  const igual = (p, q) => cerca(p[0], q[0]) && cerca(p[1], q[1]); let n = 0;
  for (let i = 0; i < lineas.length; i++) for (let j = i + 1; j < lineas.length; j++) for (let k = j + 1; k < lineas.length; k++) {
    const A = corte(lineas[i], lineas[j]), B = corte(lineas[j], lineas[k]), C = corte(lineas[i], lineas[k]);
    if (A && B && C && !igual(A, B) && !igual(B, C) && !igual(A, C)) n++;
  }
  return n;
}
test('todas las figuras de «¿cuántos ves?»: la respuesta es la que se cuenta en el dibujo', () => {
  const total = Object.values(figurasDebate()).flat().length, v = crearMemoria().banco(), vistas = new Set();
  assert.ok(total >= 150);
  for (let i = 0; i < 20000 && vistas.size < total; i++) {
    const d = crearDebate('cuenta', v); if (vistas.has(d.id)) continue;
    vistas.add(d.id); d.claves.forEach(v.add);
    const n = d.id.startsWith('triangulos') ? contarTriangulos(d.lineas) : contarCuadrilateros(d.lineas, d.id.startsWith('cuadrados'));
    assert.equal(String(n), d.correcta, d.id); assert.ok(+d.comun < n, d.id);
    for (const [[a, b], [c, e]] of d.lineas) for (const x of [a, b, c, e]) assert.ok(x >= -1e-9 && x <= 1 + 1e-9, d.id);
  }
  assert.equal(vistas.size, total);
});

// El mismo acertijo en varios bancos lleva la misma familia (si no, vuelve a salir con otras palabras a los pocos días)
const CLASICOS = [/bate y una pelota/i, /17 ovejas/i, /caracol.*pozo/i, /m[aá]quinas hacen/i, /(nen[uú]fares|algas).*(duplica)/i, /adelantas a.*segundo/i, /gatos cazan/i, /reloj da .*campanadas/i,
  /3:30.*agujas|agujas.*3:30/i, /28 días/i, /kilo de plumas/i, /capital de Australia/i, /capital de Canadá/i, /ladrillo pesa/i, /tren eléctrico/i, /anteayer fue jueves/i, /hoy es lunes.*100 días/i];
test('los clásicos repetidos en varios bancos comparten familia', () => {
  const bancos = { debate: [...banco.datos, ...banco.divide], acertijos: leer('data/retos/acertijos.json') };
  for (const f of ['matematicas', 'retos-logica', 'retos-numeros', 'historia']) bancos[f] = leer(`data/curiosidades/${f}.json`);
  for (const re of CLASICOS) {
    const g = Object.entries(bancos).flatMap(([b, l]) => l.filter((x) => re.test(x.pregunta || x.p || x.dato || '')).map((x) => ({ b, id: x.id, familia: x.familia || x.id })));
    assert.ok(new Set(g.map((x) => x.familia)).size <= 1, `el mismo acertijo con dos familias: ${g.map((x) => `${x.b}/${x.id} → ${x.familia}`).join(', ')}`);
  }
});
