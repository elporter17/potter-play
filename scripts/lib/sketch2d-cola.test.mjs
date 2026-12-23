// node --test (npm test): la cola de sketches (uno por día, con lo ya publicado a mano)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { COLAS, DIR, REDES, partesDeCola, parteDelDia, pendientesDeRed, diasRestantes, salidas, leerCola, leerPublicados, leerFechas, aMano, enBanco, textoPost, tituloYouTube, nombreDe, etiquetas, faltaTelegram, fechasPrevistas, fechaLarga, COLA_TELEGRAM } from './serie2d-cola.mjs';
import { PIEZAS, EXTRAS, NOMBRES, NOMBRE_PIEZA, claveDe, redesDe } from './horario.mjs';

const C = COLAS.sketch, sk = (slug) => ({ slug, tipo: 'sketch', titulo: slug.toUpperCase(), gancho: 'G', descripcion: 'D.', hashtags: ['honduras', 'comedia'] });
const TRES = [sk('a'), sk('b'), sk('c')], pub = (...rs) => Object.fromEntries(rs.map((r) => [r, { ok: true }])), dia = (clave, redes = {}) => ({ clave, slug: clave.split('#')[0], url: 'https://x/v.mp4', redes });
const manual = { ok: false, omitido: true, status: 'a-mano' };

test('la cola real: solo existen sketches y los que ya están en TikTok quedan pendientes en fb, ig y yt', () => {
  const publicados = leerPublicados(DIR, C), partes = partesDeCola(leerCola(DIR, C), publicados);
  assert.ok(partes.every((p) => p.tipo === 'sketch' && p.partes === 1));
  const siete = ['fiado', 'ya-voy-llegando', 'va-vacio', 'la-suegra', 'viernes-459', 'el-velorio', 'fila-del-banco'].map((s) => `sketch-${s}`);
  assert.deepEqual(partes.slice(0, 7).map((p) => p.slug), siete); assert.equal(new Set(partes.map((p) => p.slug)).size, partes.length);
  for (const slug of siete) {
    assert.deepEqual(REDES.filter((r) => aMano(publicados, slug, r)), ['tt']);
  }
  for (const [slug, redes] of Object.entries(publicados)) assert.ok(redes.every((r) => REDES.includes(r)), slug);
});

test('uno por día, en orden, sin saltar ni repetir', () => {
  const partes = partesDeCola(TRES), estado = { dias: {} }, orden = [];
  for (let i = 1; i <= 4; i++) {
    const f = `2026-12-0${i}`, { item } = parteDelDia(partes, estado, f); orden.push(item?.clave || null);
    if (item) estado.dias[f] = dia(item.clave, i === 2 ? { fb: { ok: false, status: 'error' } } : pub('fb', 'ig')); // el día 2 falla
  }
  assert.deepEqual(orden, ['a#1', 'b#1', 'b#1', 'c#1']);
  assert.equal(parteDelDia(partes, estado, '2026-12-05').item, null); assert.equal(diasRestantes(partes, estado, '2026-12-05'), 0);
});

test('publicado a mano en una red: ahí no se repite, en las demás sí sale y la cola avanza', () => {
  const partes = partesDeCola(TRES, { a: ['tt'] }); assert.equal(partes[0].clave, 'a#1');
  const e = { dias: { '2026-12-01': dia('a#1', { tt: manual }) } };
  assert.deepEqual(pendientesDeRed(e, 'tt', '2026-12-01'), []); assert.equal(pendientesDeRed(e, 'fb', '2026-12-01').length, 1);
  assert.ok(!salidas(e).has('a#1'), 'lo de a mano no cuenta como salido: si fallan las demás, se reintenta');
  assert.equal(parteDelDia(partes, e, '2026-12-02').item.clave, 'a#1');
  e.dias['2026-12-01'].redes.fb = { ok: true }; assert.equal(parteDelDia(partes, e, '2026-12-02').item.clave, 'b#1');
});

test('publicado a mano en las 4 redes: se salta entero', () => {
  assert.deepEqual(partesDeCola(TRES, { a: REDES }).map((p) => p.clave), ['b#1', 'c#1']);
});

const FIJO = { b: '2027-01-01' };
test('día fijo: sale solo su día, delante de los demás, que rellenan los libres', () => {
  const partes = partesDeCola([sk('a'), sk('b'), sk('c'), sk('d')], {}, FIJO), estado = { dias: {} }, orden = [];
  for (const f of ['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']) { const { item } = parteDelDia(partes, estado, f); orden.push(item?.clave || null); if (item) estado.dias[f] = dia(item.clave, pub('fb')); }
  assert.deepEqual(orden, ['a#1', 'b#1', 'c#1', 'd#1']);
});

test('día fijo perdido: se salta y nunca sale tarde, ni entero ni en la red que faltó', () => {
  const partes = partesDeCola(TRES, {}, FIJO), a = { '2026-12-31': dia('a#1', pub('fb', 'ig')) };
  assert.equal(parteDelDia(partes, { dias: a }, '2027-01-02').item.clave, 'c#1'); // ese día no corrió nada
  const fallo = { dias: { ...a, '2027-01-01': { ...dia('b#1', { fb: { ok: false, status: 'error' } }), fija: '2027-01-01' } } };
  assert.equal(parteDelDia(partes, fallo, '2027-01-02').item.clave, 'c#1'); // corrió y falló en todas
  assert.equal(pendientesDeRed(fallo, 'ig', '2027-01-01').length, 1); assert.deepEqual(pendientesDeRed(fallo, 'ig', '2027-01-02'), []);
  assert.equal(parteDelDia(partes, { dias: { ...a, '2027-01-02': dia('c#1', pub('fb')) } }, '2027-01-03').item, null);
  assert.equal(diasRestantes(partes, { dias: a }, '2027-01-02'), 1); // el perdido no cuenta
});

test('día fijo: el sketch normal que falló la víspera espera al siguiente día libre', () => {
  const partes = partesDeCola(TRES, {}, FIJO), estado = { dias: { '2026-12-31': dia('a#1') } };
  assert.equal(parteDelDia(partes, estado, '2027-01-01').item.clave, 'b#1');
  estado.dias['2027-01-01'] = { ...dia('b#1', pub('fb')), fija: '2027-01-01' }; assert.equal(parteDelDia(partes, estado, '2027-01-02').item.clave, 'a#1');
});

test('día fijo: las fechas previstas lo dejan en su día y no lo prevén si ya pasó', () => {
  const partes = partesDeCola(TRES, {}, FIJO);
  assert.deepEqual(fechasPrevistas(partes, { dias: {} }, '2026-12-31'), { 'b#1': '2027-01-01', 'a#1': '2026-12-31', 'c#1': '2027-01-02' });
  assert.deepEqual(fechasPrevistas(partes, { dias: {} }, '2027-01-02'), { 'a#1': '2027-01-02', 'c#1': '2027-01-03' });
});

test('los días fijos de la cola real existen, están en la cola y no se repiten', () => {
  const fechas = leerFechas(DIR, C), slugs = leerCola(DIR, C).map((g) => g.slug), dias = Object.values(fechas);
  assert.ok(Object.keys(fechas).every((s) => slugs.includes(s))); assert.ok(dias.every((f) => /^\d{4}-\d\d-\d\d$/.test(f) && !Number.isNaN(Date.parse(f)))); assert.equal(new Set(dias).size, dias.length);
  assert.equal(fechas['sketch-dia-de-reyes'], '2027-01-05');
});

test('el banco lista los sketches que no están en la cola', () => {
  const banco = enBanco(), cola = JSON.parse(fs.readFileSync(path.join(DIR, C.archivo), 'utf8')).sketches;
  assert.ok(banco.every((s) => !cola.includes(s)) && !banco.some((s) => s.startsWith('cola')));
});

test('su estado y su archivo no son los de las series', () => {
  for (const k of ['kv', 'archivo', 'pieza', 'lista']) assert.notEqual(COLAS.serie[k], C[k]); assert.equal(COLAS.serie.kv, 'serie2d:estado');
});

test('textos: título, descripción y hashtags, sin «Parte» ni pedir comentarios', () => {
  const p = partesDeCola(TRES)[0]; assert.equal(textoPost(p), 'A\n\nD.\n\n#honduras #comedia'); assert.equal(tituloYouTube(p), 'A #Shorts'); assert.equal(nombreDe(p), 'A');
  assert.ok(tituloYouTube({ ...p, titulo: 'x'.repeat(150) }).length <= 100);
});

test('Telegram: solo los que no constan en TikTok ni se mandaron antes', () => {
  const estado = { dias: { '2026-12-01': dia('b#1', pub('tt')) } }, publicados = { a: ['tt'] };
  assert.equal(faltaTelegram('a', { publicados, estado }), false); assert.equal(faltaTelegram('b', { publicados, estado }), false);
  assert.equal(faltaTelegram('c', { publicados, estado }), true); assert.equal(faltaTelegram('c', { publicados, estado, enviados: { c: { at: 'x' } } }), false);
  assert.notEqual(COLA_TELEGRAM.kv, C.kv);
});

test('Telegram: la fecha sugerida es el día que le toca en la cola', () => {
  const ps = partesDeCola(TRES);
  assert.deepEqual(fechasPrevistas(ps, { dias: {} }, '2026-12-30'), { 'a#1': '2026-12-30', 'b#1': '2026-12-31', 'c#1': '2027-01-01' });
  assert.deepEqual(fechasPrevistas(ps, { dias: { '2026-12-30': dia('a#1', pub('fb')) } }, '2026-12-30'), { 'b#1': '2026-12-31', 'c#1': '2027-01-01' });
  assert.deepEqual(fechasPrevistas(ps, { dias: { '2026-12-30': dia('a#1') } }, '2026-12-30'), { 'a#1': '2026-12-30', 'b#1': '2026-12-31', 'c#1': '2027-01-01' });
  assert.equal(fechaLarga('2026-12-23'), 'miércoles 23 de diciembre');
});

test('el texto de cada sketch cabe en las 4 redes', () => {
  for (const f of fs.readdirSync(DIR).filter((x) => /^sketch-.*\.json$/.test(x))) {
    const g = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')), [p] = partesDeCola([{ ...g, slug: f.slice(0, -5) }]);
    assert.ok(textoPost(p).length <= 2200 && etiquetas(p).length <= 30, f); // Instagram
    assert.ok(tituloYouTube(p).length <= 100 && !/[<>]/.test(tituloYouTube(p) + textoPost(p)), f); // YouTube
    assert.doesNotMatch(textoPost(p), /coment|compart|etiquet/i, f);
  }
});

test('las piezas del horario apuntan a sketch2d.yml', () => {
  assert.equal(PIEZAS.sketch2d.workflow, 'sketch2d.yml'); assert.equal(claveDe({ workflow: 'sketch2d.yml', inputs: { modo: 'render' } }), 'rendersketch2d');
  assert.equal(claveDe({ workflow: 'sketch2d.yml', inputs: { modo: 'telegram', cuantos: '7' } }), 'telegramsketch2d'); assert.deepEqual(redesDe('sketch2d.yml', EXTRAS.telegramsketch2d.inputs), []);
  assert.deepEqual(redesDe('sketch2d.yml', { modo: 'publicar', redes: 'fb' }), ['fb']); assert.deepEqual(redesDe('sketch2d.yml', EXTRAS.rendersketch2d.inputs), []);
  assert.ok(NOMBRES['sketch2d.yml'] && NOMBRE_PIEZA.sketch2d);
});
