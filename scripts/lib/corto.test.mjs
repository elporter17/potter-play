// node --test (npm test): formato corto de los sketches (el guion dice qué pasa; el motor dirige)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './node-env.mjs';
import { cargar, validar } from './motor2d/guion.mjs';
import { esCorta, expandir, INTENCIONES } from './motor2d/corto.mjs';

const DIR = path.join(ROOT, 'historias2d');
const crudo = (slug) => JSON.parse(fs.readFileSync(path.join(DIR, `${slug}.json`), 'utf8'));
const sketch = (lineas, extra = {}) => expandir({ slug: 'prueba', tipo: 'sketch', titulo: 'Prueba', gancho: 'Prueba', fondo: 'pulperia', personajes: ['chepe', 'mirna'], lineas, ...extra });
const BASE = ['chepe (reclamo): ¡Doña Mirna, esto no es *cerveza*!', 'mirna (seco, giro): Es agua, mijo.', 'chepe (pedir): Denle like y sígannos.', 'mirna (descaro): Y me la *debe*.'];
const camaras = (g) => g.escenas[0].lineas.flatMap((l) => l.acciones || []).filter((a) => a.camara).map((a) => a.camara);

test('los guiones detallados salen igual que entraron', () => {
  let vistos = 0;
  for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.json') && !x.startsWith('cola'))) {
    const g = crudo(f.replace('.json', '')); if (g.lineas || g.escenas?.some((e) => e.lineas?.some(esCorta))) continue; // los cortos sí cambian
    vistos++;
    assert.deepEqual(expandir(structuredClone(g)), g, f);
  }
  assert.ok(vistos >= 11); // las 4 series y los 7 sketches detallados
});

test('todos los sketches del repositorio son válidos', () => {
  for (const f of fs.readdirSync(DIR).filter((x) => /^sketch-.*\.json$/.test(x))) {
    const v = validar(cargar(path.join(DIR, f))); assert.deepEqual(v.errores, [], f);
  }
});

test('el mismo guion corto da siempre la misma dirección', () => {
  assert.deepEqual(sketch([...BASE]), sketch([...BASE]));
});

test('cada línea hablada lleva cámara, cara y gesto sin escribirlos', () => {
  for (const l of sketch([...BASE]).escenas[0].lineas.filter((x) => x.texto)) {
    const yo = l.acciones.find((a) => a.quien === l.quien && a.expresion && a.pose);
    assert.ok(yo, `sin cara o gesto: ${l.texto}`);
    assert.ok(!/\*/.test(l.texto), 'los asteriscos no se dicen');
  }
});

test('el giro y el remate llevan su silencio con zoom; el encuadre nunca se repite seguido', () => {
  const g = sketch([...BASE]); assert.ok(camaras(g).length >= 5); const ls = g.escenas[0].lineas, zoom = (l) => l?.silencio && l.acciones.some((a) => a.efecto === 'zoom_seco');
  assert.ok(zoom(ls[ls.findIndex((l) => /Es agua/.test(l.texto || '')) + 1]), 'giro'); assert.ok(zoom(ls.at(-1)), 'remate');
  const c = camaras(g).map((x) => `${x.plano}:${x.a}:${x.con || ''}`); c.forEach((x, i) => assert.notEqual(x, c[i - 1]));
});

test('la pulpera va detrás del mostrador aunque hable después', () => {
  const a = Object.fromEntries(sketch([...BASE]).escenas[0].actores.map((x) => [x.id, x])); assert.ok(a.mirna.x > a.chepe.x && a.mirna.z > a.chepe.z);
});

test('por teléfono: quien llama no sale en pantalla y su voz lleva filtro', () => {
  const g = sketch(['chepe (orden, por telefono): Deme su clave.', 'mirna (seco, giro): No.', 'chepe (pedir, por telefono): Denle like y sígannos.', 'mirna (picaro): Ya *colgué*.'], { fondo: 'cuarto_dia' });
  assert.deepEqual(g.escenas[0].actores.map((a) => a.id), ['mirna']); assert.equal(g.escenas[0].lineas[0].filtro, 'telefono');
});

test('se puede ajustar una línea a mano', () => {
  const g = sketch([BASE[0], { linea: BASE[1], pose: 'pensar', camara: { plano: 'detalle', a: 'mirna' }, pausa: 0.3 }, ...BASE.slice(2)]), l = g.escenas[0].lineas.find((x) => /Es agua/.test(x.texto || ''));
  assert.ok(l.acciones.some((a) => a.quien === 'mirna' && a.pose === 'pensar')); assert.equal(l.acciones.find((a) => a.camara).camara.plano, 'detalle'); assert.equal(l.pausa, 0.3);
});

test('los errores dicen qué arreglar', () => {
  const con = (l) => sketch([l, ...BASE.slice(1)])._errores.join(' ');
  assert.match(con('pedro (reclamo): Hola.'), /no está en «personajes»/); assert.match(con('chepe (bailando): Hola.'), /no es una intención/);
  assert.match(con('hola'), /personaje \(intención\)/); assert.match(con('chepe (furia, seco): Hola.'), /dos intenciones/);
  assert.match(sketch(BASE.map((l) => l.replace(', giro', '')))._avisos.join(' '), /giro/);
});

test('todas las intenciones usan caras, gestos y sonidos que existen', () => {
  for (const int of Object.keys(INTENCIONES)) {
    const s = sketch([`chepe (${int}): Esto es una *prueba* larga del motor, para ver los cortes de cámara, doña Mirna.`, 'mirna (seco, giro): Ajá.', ...BASE.slice(2)]), g = { ...s, episodios: [{ parte: 1, gancho: s.gancho, escenas: s.escenas }] }; // lo que hace cargar()
    assert.deepEqual(validar(g).errores.filter((e) => !/dura|segundos| s /i.test(e)), [], int);
  }
});
