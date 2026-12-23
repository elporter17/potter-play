import test from 'node:test';
import assert from 'node:assert/strict';
import { arranqueDe, respuestaEnVideo, redTono, hiloCorto, rondaDelMedio, tiempoArranque, inicioRemate, GANCHO_MIN, GANCHO_MAX } from './arranque.mjs';
import { HILOS, momentosDe } from './tono.mjs';

const TIPOS = ['reto', 'eleccion', 'truco', 'dato'];
const claves = Array.from({ length: 60 }, (_, i) => `2026-12-22|Video ${i}|quiz`);

test('el arranque se decide por red e Instagram conserva el clásico', () => {
  assert.equal(arranqueDe({ tiktok: 'draft' }), 'rapido');
  assert.equal(arranqueDe({ facebook: 'si' }), 'rapido');
  assert.equal(arranqueDe({ perfil: true }), 'rapido');
  assert.equal(arranqueDe({ instagram: 'si' }), 'clasico');
  assert.equal(arranqueDe({ instagram: 'si', facebook: 'si', tiktok: 'draft' }), 'clasico');
  assert.equal(arranqueDe({ youtube: 'si' }), 'clasico');
  assert.equal(arranqueDe({ arranque: 'rapido', instagram: 'si' }), 'rapido');
  assert.equal(arranqueDe({ arranque: 'clasico', tiktok: 'draft' }), 'clasico');
  assert.throws(() => arranqueDe({ arranque: 'veloz' }));
});

test('la respuesta va en el video solo si alguna red de la corrida no tiene bot de comentarios', () => {
  assert.equal(respuestaEnVideo({ facebook: 'si', instagram: 'si', tiktok: 'no', youtube: 'no' }), false);
  for (const o of [{ tiktok: 'draft' }, { youtube: 'si' }, { perfil: true }]) assert.equal(respuestaEnVideo(o), true);
});

test('la red del tono solo va si es una; con YouTube en la corrida, la de YouTube', () => {
  assert.equal(redTono({ tiktok: 'draft' }), 'tiktok');
  assert.equal(redTono({ perfil: true }), 'facebook');
  assert.equal(redTono({ facebook: 'si', instagram: 'si' }), undefined);
  assert.equal(redTono({ facebook: 'si', instagram: 'si', youtube: 'si' }), 'youtube');
});

test('con YouTube no sale ninguna grosería', () => {
  const feas = /carajo|cabr[oó]n|jod[aeiáé]|\balv\b|madre|cagad|mierda|puta|pendej|culo/i;
  for (const tipo of TIPOS) for (const c of claves) {
    const m = hiloCorto(c, { tipo, red: 'youtube' });
    assert.doesNotMatch([m.inicio, m.medio, m.final, m.pedir].join(' '), feas);
  }
});

test('inicio, medio y final son del mismo hilo, y la clave devuelta lo repite', () => {
  for (const tipo of TIPOS) for (const red of ['tiktok', 'facebook', undefined]) for (const c of claves) {
    const op = { tipo, red }, m = hiloCorto(c, op, { maxInicio: 44 });
    assert.ok(m.inicio.length <= 44, m.inicio);
    assert.ok(Object.values(HILOS[tipo]).flat().some((h) => h[0] === m.inicio && h[1] === m.medio && h[2] === m.final), m.inicio);
    const { clave, ...resto } = m;
    assert.deepEqual(resto, { ...momentosDe(clave, op) });
  }
});

test('la petición de seguir va una sola vez y nunca pide comentar ni etiquetar', () => {
  for (const tipo of TIPOS) for (const c of claves) {
    const m = hiloCorto(c, { tipo, red: 'tiktok' }), todo = [m.inicio, m.medio, m.final, m.pedir].join(' ');
    assert.equal((todo.match(/s[ií]guenos|seguinos/gi) || []).length, 1, todo);
    assert.doesNotMatch(todo, /comenta\b|etiqueta|m[aá]ndasel|comp[aá]rtel/i);
  }
});

test('el remate va a la mitad, nunca en la primera ni en la última ronda', () => {
  assert.equal(rondaDelMedio(2), -1);
  for (let n = 3; n <= 10; n++) { const r = rondaDelMedio(n); assert.ok(r > 0 && r < n - 1, `${n}: ${r}`); }
});

test('el remate espera a que se acabe el reloj', () => {
  assert.ok(inicioRemate({ tipo: 'quiz', piensa: 5, dur: 5.8 }) >= 5);
  assert.ok(inicioRemate({ tipo: 'debate', escribe: 1, piensa: 6, dur: 8 }) >= 7);
});

test('arranque rápido: gancho corto, sin saltos y con el reto en pantalla desde el cuadro 0', () => {
  for (const e of [{ tipo: 'quiz' }, { tipo: 'debate', escribe: 0.9 }, { tipo: 'memoria' }, { tipo: 'nuevo', fijo: true, arranqueEn: 1.7 }]) for (const voz of [0, 1.8, 5]) {
    const a = tiempoArranque(e, { voz, propia: true });
    assert.ok(a.T >= GANCHO_MIN - 0.02 && a.T <= GANCHO_MAX + 0.02);
    assert.ok(a.hora(0) > 0.4, 'el reto ya entró en el cuadro 0');
    assert.ok(Math.abs(a.hora(a.T) - a.desde) < 1e-9);
    for (let t = 0; t < 4; t += 1 / 30) assert.ok(a.hora(t + 1 / 30) >= a.hora(t) && a.hora(t + 1 / 30) - a.hora(t) < 0.04);
  }
});
