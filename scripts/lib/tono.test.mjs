import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HILOS, PEDIR, TIPOS_TONO, momentosDe, tonoDe, vozConTono, textoConTono, opTono, guionConTono } from './tono.mjs';
import { GANCHOS } from './ganchos.mjs';
import { PICARDIA } from './picardia.mjs';

const REDES = [undefined, 'tiktok', 'instagram', 'facebook', 'youtube'], REGISTROS = ['coloquial', 'picante', 'negro', 'doble'];
const claves = Array.from({ length: 400 }, (_, i) => `2026-12-${i % 28}|video ${i}|formato`);
const palabras = (f) => f.split(/\s+/).filter((p) => /[\p{L}\d]/u.test(p)).length;
const todosLosHilos = TIPOS_TONO.flatMap((t) => REGISTROS.flatMap((r) => HILOS[t][r].map((h) => ({ t, r, h }))));
const PEDIDO = /\blikes?\b|s[ií]gue|segu[ií]|suscr[ií]b/i;
// Peticiones prohibidas desde el 2026-12-14 (comentar, etiquetar, compartir); preguntar sí se vale
const PROHIBIDO = /coment|etiquet|m[áa]nda(se)?lo|comp[áa]rte(lo|la)\b|env[ií]a(se)?(lo|la)\b|\bdime\b|\bdecime\b|cu[ée]nta(me|nos)|escr[ií]be(me|nos|lo)|d[ée]ja(me|nos)|le[eo]mos/i;
const hiloDe = (tipo, m) => HILOS[tipo][m.registro].find((h) => h[0] === m.inicio && h[1] === m.medio && h[2] === m.final);

test('la misma clave da siempre lo mismo, y claves distintas varían', () => {
  for (const c of claves.slice(0, 40)) assert.deepEqual(momentosDe(c, { tipo: 'reto', red: 'tiktok' }), momentosDe(c, { tipo: 'reto', red: 'tiktok' }));
  assert.ok(new Set(claves.map((c) => momentosDe(c).inicio)).size > 20);
  assert.deepEqual(Object.keys(momentosDe('x')), ['inicio', 'medio', 'final', 'pedir', 'emoji', 'registro']);
});

test('los tres momentos son del mismo hilo y registro, y pedir es del mismo registro', () => {
  for (const red of REDES) for (const tipo of TIPOS_TONO) for (const c of claves) {
    const m = momentosDe(c, { tipo, red }), h = hiloDe(tipo, m), p = PEDIR[m.registro].find(([f]) => f === m.pedir);
    assert.ok(h && p, `${tipo} ${red} ${m.inicio}`);
    assert.equal(h[3] === 'hn', p[1] === 'hn', `vos y tú mezclados: ${m.inicio} / ${m.pedir}`);
  }
});

test('«sin» y «suave» se respetan en los tres momentos y en todas las redes', () => {
  for (const red of REDES) for (const tipo of TIPOS_TONO) for (const c of claves) {
    const m = momentosDe(c, { tipo, red, sin: ['negro', 'doble'] });
    assert.ok(['coloquial', 'picante'].includes(m.registro) && hiloDe(tipo, m));
    const s = momentosDe(c, { tipo, red, suave: true });
    assert.equal(s.registro, 'coloquial'); assert.notEqual(hiloDe(tipo, s)[3], 'hn');
    assert.equal(momentosDe(c, { tipo, red, sin: REGISTROS }).registro, 'coloquial');
  }
});

test('«evitar» salta el hilo entero, cambia de registro antes de repetir y no falla si ya salió todo', () => {
  for (const c of claves.slice(0, 100)) {
    const a = momentosDe(c, { tipo: 'reto' });
    for (const f of [a.inicio, a.medio, a.final]) assert.notEqual(momentosDe(c, { tipo: 'reto', evitar: [f] }).inicio, a.inicio);
    assert.notEqual(momentosDe(c, { tipo: 'reto', evitar: [a.pedir] }).pedir, a.pedir);
    const agotado = HILOS.reto[a.registro].map((h) => h[0]);
    assert.notEqual(momentosDe(c, { tipo: 'reto', evitar: agotado }).registro, a.registro);
  }
  assert.ok(momentosDe('x', { evitar: todosLosHilos.map(({ h }) => h[0]) }).inicio);
});

test('más de la mitad negro o doble; YouTube sin groserías ni hilos fuertes; lo catracho solo en TikTok', () => {
  for (const red of REDES) {
    const ms = claves.map((c) => momentosDe(c, { red })), marcas = ms.map((m) => hiloDe('dato', m)[3]);
    const oscuros = ms.filter((m) => ['negro', 'doble'].includes(m.registro)).length / ms.length;
    assert.ok(oscuros > 0.5, `${red}: ${oscuros}`);
    if (red === 'youtube') assert.ok(!ms.some((m) => m.registro === 'picante') && !marcas.includes('fuerte'));
    if (red === 'tiktok') assert.ok(marcas.filter((x) => x === 'hn').length > ms.length / 4); else assert.ok(!marcas.includes('hn'));
  }
});

test('ninguna frase pide lo prohibido, solo «pedir» pide, y pide like y seguir', () => {
  for (const { h } of todosLosHilos) for (const f of h.slice(0, 3)) { assert.doesNotMatch(f, PROHIBIDO); assert.doesNotMatch(f, /\blikes?\b|s[ií]gue(nos)\b|seguinos|suscr[ií]b/i); }
  for (const [f] of Object.values(PEDIR).flat()) { assert.doesNotMatch(f, PROHIBIDO); assert.match(f, /\blike\b/); assert.match(f, /síguenos|seguinos/); }
  for (const f of [...Object.values(GANCHOS), ...Object.values(PICARDIA)]) assert.doesNotMatch(f, PROHIBIDO);
});

test('largo hablado: inicio y medio de 12 palabras como máximo; final y pedir, 14', () => {
  for (const { h } of todosLosHilos) {
    assert.ok(palabras(h[0]) <= 12 && palabras(h[1]) <= 12, `${h[0]} | ${h[1]}`); assert.ok(palabras(h[2]) <= 14, h[2]);
    for (const f of h.slice(0, 3)) assert.match(f, /[.?!…]$/, f); // frases completas; «Pero espera:» es un conector, no un remate
  }
  for (const [f] of Object.values(PEDIR).flat()) assert.ok(palabras(f) <= 14, f);
});

test('sin frases duplicadas y con hilos bien formados', () => {
  const frases = [...todosLosHilos.flatMap(({ h }) => h.slice(0, 3)), ...Object.values(PEDIR).flat().map(([f]) => f), ...Object.values(PICARDIA)];
  const rep = frases.filter((f, i) => frases.indexOf(f) !== i);
  assert.deepEqual(rep, []);
  for (const { t, r, h } of todosLosHilos) assert.ok(h.length === 3 || (h.length === 4 && ['hn', 'fuerte'].includes(h[3])), `${t} ${r}`);
  for (const t of TIPOS_TONO) for (const r of REGISTROS) assert.ok(HILOS[t][r].filter((h) => !h[3]).length >= 2, `${t} ${r}`);
});

test('tonoDe, la voz y la descripción coinciden con momentosDe', () => {
  for (const c of claves.slice(0, 60)) {
    const op = { tipo: 'eleccion' }, m = momentosDe(c, op), t = tonoDe(c, op);
    assert.equal(t.frase, m.inicio); assert.equal(t.registro, m.registro); assert.match(t.medio, /:$/); assert.equal(t.cierre, `${m.final} ${m.pedir}`);
    assert.ok(vozConTono('Hola.', c, op).startsWith(m.inicio.replace(/…$/, ''))); assert.ok(textoConTono('Hola.', c, op).startsWith(`${m.inicio} ${m.emoji}\n`));
  }
});

test('un guion 3D pide una sola vez, cierra sin pedir y lleva un remate a la mitad', () => {
  const guion = (id, n, categoria = 'ciencia') => ({ id, categoria, escenas: [{ tipo: 'portada', texto: 'Título.' }, ...Array.from({ length: n }, (_, i) => ({ tipo: 'foco', texto: `Dato ${i}.` })), { tipo: 'cierre', texto: 'Fin.' }] });
  for (const n of [1, 2, 3, 4, 5, 6, 8]) for (const c of claves.slice(0, 30)) {
    const g = guion(c, n), m = momentosDe(c, opTono(g)), r = guionConTono(g), voces = r.escenas.map((e) => e.voz || e.texto), junto = voces.join(' ');
    assert.equal(junto.split(m.pedir).length, 2); assert.equal(junto.split(m.final).length, 2);
    if (n >= 2) assert.equal(junto.split(m.medio).length, 2);
    if (n >= 4) { assert.doesNotMatch(voces.at(-1), PEDIDO); assert.equal(r.escenas.filter((e) => e.pedir).length, 1); }
    assert.equal(g.escenas[1].texto, 'Dato 0.'); // no toca el guion original
  }
  // Con remate propio (picardia.mjs) no se suma el del hilo: lo pega video3d-preparar.mjs
  const p = guion('pulpo', 6); assert.ok(!JSON.stringify(guionConTono(p)).includes(momentosDe('pulpo', opTono(p)).medio));
  assert.equal(opTono({ id: 'explica-mundo-svalbard-cementerio', categoria: 'mundo' }).suave, true);
  for (const cat of ['historia', 'honduras', 'noticia', 'minihistoria']) for (const c of claves) assert.ok(!['negro', 'doble'].includes(momentosDe(c, opTono({ id: c, categoria: cat })).registro));
});

test('los explicadores del 163 al 193 tienen gancho y remate propios, cortos y sin repetir su primera frase', () => {
  const dir = new URL('../../video3d/guiones/cola/', import.meta.url);
  for (const f of fs.readdirSync(dir).filter((x) => +x.slice(0, 3) >= 163 && +x.slice(0, 3) <= 193)) {
    const g = JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')), gancho = GANCHOS[g.id], remate = PICARDIA[g.id];
    assert.ok(gancho && remate, f); assert.ok(palabras(gancho) <= 12, gancho); assert.ok(palabras(remate) <= 16, remate);
    assert.ok(!g.escenas[0].texto.includes(gancho));
  }
});
