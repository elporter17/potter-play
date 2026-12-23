import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib/node-env.mjs';
import { conBiblioteca } from './lib/biblioteca.mjs';
import { H, W, buscar, caja, cierreCon, conMomentos, enPantalla, pausas, recortar, tiempos, tomas } from './explica-ritmo.mjs';

const COLA = path.join(ROOT, 'video3d', 'guiones', 'cola');
const guiones = fs.readdirSync(COLA).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(COLA, f), 'utf8'))).filter((g) => g.motor === 'explica');
const veces = (t, re) => (t.match(re) || []).length;

test('cada explicador de la cola pide like + seguir una sola vez, y en el cierre', () => {
  for (const g of guiones) {
    const r = conMomentos(g), cierre = r.escenas.at(-1), resto = r.escenas.slice(0, -1).map((e) => e.texto).join(' ');
    if (cierre.tipo !== 'cierre') continue;
    assert.equal(veces(cierre.texto, /s[ií]guenos|nos sigues|seguirnos/gi), 1, `${g.id}: ${cierre.texto}`);
    assert.equal(veces(cierre.texto, /\blike\b/gi), 1, `${g.id}: ${cierre.texto}`);
    assert.equal(veces(resto, /s[ií]guenos|\blike\b/gi), 0, `${g.id}: pide antes del cierre`);
  }
});
test('el tono se suma sin tocar los datos: el texto del guion sigue entero dentro de cada escena', () => {
  for (const g of guiones) conMomentos(g).escenas.forEach((e, i) => { if (e.tipo !== 'cierre') assert.ok(e.texto.includes(g.escenas[i].texto), `${g.id} escena ${i + 1}`); });
});
test('lo que trae el guion manda: gancho y picardia propios, o false para saltarlos', () => {
  const g = { id: 'x', titulo: 'X', categoria: 'mundo', escenas: ['Uno.', 'Dos.', 'Tres.', 'Cuatro.'].map((texto) => ({ texto })) };
  const p = conMomentos({ ...g, gancho: 'Mi gancho.', picardia: 'Mi remate.' });
  assert.equal(p.escenas[0].texto, 'Mi gancho. Uno.'); assert.equal(p.escenas[1].texto, 'Dos. Mi remate.');
  assert.deepEqual(conMomentos({ ...g, gancho: false, picardia: false }).escenas.map((e) => e.texto), g.escenas.map((e) => e.texto));
  assert.deepEqual(conMomentos({ ...g, tono: false }).escenas, g.escenas);
});
test('cierre: se queda el remate propio, se va la petición genérica', () => {
  const m = { final: 'Final.', pedir: 'Deja tu like y síguenos.' };
  assert.equal(cierreCon('Tres corazones y ninguno roto. Síguenos para más datos random.', m).texto, 'Tres corazones y ninguno roto. Deja tu like y síguenos.');
  assert.equal(cierreCon('Síguenos para más leyes raras del mundo.', m).texto, 'Final. Deja tu like y síguenos.');
  assert.equal(cierreCon('Síguenos, y la próxima vez que abras el mapa, acuérdate.', m).texto, 'Deja tu like y síguenos, y la próxima vez que abras el mapa, acuérdate.');
});
test('palabras: en orden, dentro de la voz y ancladas a las pausas reales', () => {
  const p = tiempos('Desde 2008, su ley dice esto. Y nada más.', 6, [[2.1, 2.5], [4.4, 4.9]]);
  assert.equal(p[buscar('su ley', p)].t0, 2.5); assert.equal(p[buscar('Y nada', p)].t0, 4.9);
  p.forEach((x, i) => { assert.ok(x.t1 > x.t0 && x.t1 <= 6.001); if (i) assert.ok(x.t0 >= p[i - 1].t1 - 0.001); });
});
test('recortar y pausas: quita el silencio de los extremos y encuentra el de en medio', () => {
  const SR = 1000, a = Float32Array.from({ length: 3000 }, (_, i) => ((i > 300 && i < 1200) || (i > 1500 && i < 2600) ? 0.5 : 0)), r = recortar(a, SR);
  assert.ok(r.length < 2400 && r.length > 2290); const [p] = pausas(r, SR); assert.ok(Math.abs(p[1] - p[0] - 0.3) < 0.03);
});
test('tomas: algo cambia al menos cada 3 s, sin enseñar el borde ni cortar un texto que el guion tenía bien puesto', () => {
  for (const g of guiones) {
    const dibujos = conBiblioteca(g.dibujos, g.escenas, ROOT);
    for (const e of g.escenas.filter((x) => x.tipo !== 'cierre')) {
      const dur = e.texto.length * 0.068 + 0.3, palabras = tiempos(e.texto, dur - 0.3);
      const capas = (e.capas || []).map((c) => ({ ...c, t: typeof c.en === 'number' ? c.en : (palabras[buscar(c.en, palabras)]?.t0 ?? 0.1) }));
      const ts = tomas({ capas, palabras, dur, vozEn: 0.1, clave: e.clave, dibujos });
      ts.forEach((v, i) => {
        const fin = ts[i + 1]?.t ?? dur; assert.ok(fin - v.t <= 3.3, `${g.id}: ${(fin - v.t).toFixed(1)} s sin cambios`);
        assert.ok(v.x <= 0 && v.y <= 0 && v.x >= W - W * v.z - 1 && v.y >= H - H * v.z - 1, `${g.id}: borde a la vista`);
        if (v.z > 1) for (const c of capas.filter((x) => (x.etiqueta || x.numero) && x.t < fin - 0.12)) {
          const p = enPantalla(caja(c, dibujos), v), fuera = p.x1 < 0 || p.x0 > W || p.y1 < 0 || p.y0 > H;
          assert.ok(fuera || (p.x0 >= 0 && p.x1 <= W && p.y0 >= 470), `${g.id}: corta «${c.etiqueta || c.numero}» ${JSON.stringify({ v, p, t: c.t, fin })}`);
        }
      });
    }
  }
});
