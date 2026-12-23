// node --test (npm test): elenco de los sketches (personajes fijos y personajes creados desde una semilla)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './node-env.mjs';
import { ELENCO, EDADES_CREAR, OFICIOS, crearPersonaje, distinguibles, confusiones, resolverElenco } from './motor2d/elenco.mjs';

const DIR = path.join(ROOT, 'historias2d');
const leer = (slug) => JSON.parse(fs.readFileSync(path.join(DIR, `${slug}.json`), 'utf8'));

test('el elenco conserva el aspecto exacto de los personajes de los sketches ya hechos', () => {
  let vistos = 0;
  for (const slug of ['sketch-fiado', 'sketch-ya-voy-llegando', 'sketch-fila-del-banco', 'sketch-va-vacio', 'sketch-viernes-459']) {
    for (const [id, p] of Object.entries(leer(slug).personajes)) {
      if (!ELENCO[id]) continue;
      const { oficio, ...resto } = ELENCO[id]; assert.ok(oficio, `${id} sin oficio`);
      assert.deepEqual(resto, p, `${slug}: ${id}`); vistos++;
    }
  }
  assert.ok(vistos >= 12, `solo ${vistos} personajes comparados`);
});

test('hay al menos 12 personajes y todos traen nombre, voz y color', () => {
  assert.ok(Object.keys(ELENCO).length >= 12);
  for (const [id, p] of Object.entries(ELENCO)) { assert.ok(p.nombre && p.subtitulo, id); assert.ok(p.voz?.voz, id); }
});

test('la misma semilla da el mismo personaje; otra semilla, otro', () => {
  const r = { genero: 'f', edad: 'mayor' };
  assert.deepEqual(crearPersonaje(r, { semilla: 'x:ana' }), crearPersonaje(r, { semilla: 'x:ana' }));
  const varios = new Set(Array.from({ length: 12 }, (_, i) => JSON.stringify(crearPersonaje(r, { semilla: `s${i}` }))));
  assert.ok(varios.size >= 10, `solo ${varios.size} distintos de 12`);
});

test('la voz va con el género y no se crean menores', () => {
  for (const edad of EDADES_CREAR) for (let i = 0; i < 10; i++) {
    assert.match(crearPersonaje({ genero: 'f', edad }, { semilla: `f${edad}${i}` }).voz.voz, /:ef_/);
    assert.match(crearPersonaje({ genero: 'm', edad }, { semilla: `m${edad}${i}` }).voz.voz, /:em_/);
  }
  assert.ok(!EDADES_CREAR.some((e) => /ni[ñn]|menor|adolesc/.test(e)));
  const { errores } = resolverElenco({ slug: 't', personajes: { a: { crear: { genero: 'm', edad: 'niño' } } } });
  assert.ok(errores.length, 'pedir un niño debe dar error');
});

test('dos personajes creados para la misma escena siempre se distinguen', () => {
  const oficios = [undefined, ...Object.keys(OFICIOS)];
  for (let i = 0; i < 60; i++) {
    const genero = i % 2 ? 'f' : 'm', edad = EDADES_CREAR[i % 3], oficio = oficios[i % oficios.length], crear = { genero, edad, ...(oficio ? { oficio } : {}) };
    const g = { slug: `prueba-${i}`, personajes: { uno: { crear }, dos: { crear: { ...crear } } } }, { errores } = resolverElenco(g);
    assert.deepEqual(errores, []); assert.ok(distinguibles(g.personajes.uno, g.personajes.dos), `${i}: ${confusiones(g.personajes.uno, g.personajes.dos)}`);
  }
});

test('un creado también se distingue de uno del elenco; un id desconocido da error', () => {
  for (const id of ['chepe', 'mirna', 'nelson', 'abuela', 'tono']) {
    const genero = ELENCO[id].voz.voz.includes(':ef_') ? 'f' : 'm', g = { slug: 'mezcla', personajes: { [id]: { elenco: id }, otro: { crear: { genero, edad: 'adulto' } } } };
    assert.deepEqual(resolverElenco(g).errores, []); assert.ok(distinguibles(g.personajes[id], g.personajes.otro), id);
  }
  assert.ok(resolverElenco({ slug: 't', personajes: { x: { elenco: 'nadie' } } }).errores.length);
});
