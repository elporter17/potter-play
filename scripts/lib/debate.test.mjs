import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DIVIDE, errorMate, crearDebate } from './debate.mjs';

// Notaciones con dos lecturas: número o paréntesis pegado a un paréntesis (2(1+2)) y dividir entre una fracción sin paréntesis (3 ÷ 1/3)
const AMBIGUA = /[\d)]\(|\)\d|÷\s*\d+\s*\//;
const num = (t) => Number(String(t).replace('−', '-').replace(',', '.'));
// Calcula una operación escrita con todos sus signos: potencias, luego × y ÷, luego + y − (de izquierda a derecha)
function calcula(expr) {
  const s = expr.replace(/ =( \?)?$/, '').replace(/²/g, '**2').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/(\d),(\d)/g, '$1.$2');
  assert.match(s, /^[\d\s.+\-*/()]+$/, expr);
  return Function(`return (${s})`)();
}
const operaciones = DIVIDE.filter(([p]) => / = \?$/.test(p));

test('las operaciones de «divide» dan lo que dice el banco y tienen una sola lectura', () => {
  assert.ok(operaciones.length >= 6);
  for (const [p, bien, malo] of operaciones) {
    assert.doesNotMatch(p, AMBIGUA);
    assert.ok(Math.abs(calcula(p) - num(bien)) < 1e-9, `${p} ${bien} (da ${calcula(p)})`); // 0,1 × 0,1 da 0.010000000000000002 en JavaScript
    assert.notEqual(num(malo), num(bien), p);
  }
});

test('los acertijos de palabras nuevos, calculados', () => {
  const de = (r) => DIVIDE.find(([p]) => r.test(p));
  assert.equal(`$${Math.round(100 * 1.2 * 0.8)}`, de(/camisa/)[1]);
  let alto = 0, dia = 0;
  for (;;) { dia++; alto += 3; if (alto >= 10) break; alto -= 2; }
  assert.equal(`El ${dia}`, de(/caracol/)[1]);
  assert.equal(String(99 / (99 / 3)), de(/gatos/)[1]);
  assert.equal(new Set(DIVIDE.map((x) => x[0])).size, DIVIDE.length);
});

test('las cuentas de «error» están bien resueltas y la equivocada es otra', () => {
  for (let i = 0; i < 3000; i++) {
    const [p, malo, bien] = errorMate();
    assert.doesNotMatch(p, AMBIGUA); assert.notEqual(malo, bien, p);
    const pct = p.match(/^El (\d+) % de (\d+) =$/), v = pct ? (pct[1] * pct[2]) / 100 : calcula(p);
    const b = /\//.test(bien) ? bien.split('/').reduce((a, c) => a / c) : num(bien);
    assert.ok(Math.abs(v - b) < 1e-9, `${p} ${bien} (da ${v})`);
  }
});

test('ningún otro banco de preguntas trae una operación con dos lecturas', () => {
  const raiz = path.resolve(import.meta.dirname, '../..');
  const mira = (v, k, f) => {
    if (typeof v === 'string') { if (/^(p|eq|pregunta|afirmacion)$/.test(k)) assert.doesNotMatch(v, AMBIGUA, `${f}: ${v}`); }
    else if (v && typeof v === 'object') for (const [q, w] of Object.entries(v)) mira(w, Array.isArray(v) ? k : q, f);
  };
  for (const d of ['data/retos', 'data/curiosidades']) {
    for (const f of fs.readdirSync(path.join(raiz, d)).filter((x) => x.endsWith('.json'))) mira(JSON.parse(fs.readFileSync(path.join(raiz, d, f), 'utf8')), '', f);
  }
});

test('cada reto trae el titular para enseñar la respuesta en el video', () => {
  for (const t of ['error', 'divide', 'cuenta']) for (let i = 0; i < 40; i++) {
    const d = crearDebate(t);
    assert.ok(d.titular.includes(d.correcta) && d.titular.length <= 48, d.titular);
    assert.ok(d.explica);
  }
});
