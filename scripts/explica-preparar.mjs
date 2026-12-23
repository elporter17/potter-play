#!/usr/bin/env node
// Prepara un guion del formato «explica» (motor: "explica"; explicador animado 2D vectorial, al estilo de los videos de
// «cómo funciona / por qué es así»): pone los tres momentos de tono, narra cada escena con la voz local, ubica cada palabra en
// la voz, resuelve en qué momento entra cada capa («en»: una palabra de la narración o segundos), calcula las tomas de cámara
// (scripts/explica-ritmo.mjs) y escribe video3d/public/render.json, que dibuja la composición «Explica» de Remotion
// (video3d/src/Explica.jsx).
//   node scripts/explica-preparar.mjs --guion video3d/guiones/explica/botella.json
//   cd video3d && npx remotion render src/index.jsx Explica out/botella.mp4
// Esquema del guion: ver video3d/src/Explica.jsx (cabecera) y docs/motor-explica.md
import fs from 'node:fs';
import path from 'node:path';
import './lib/env-file.mjs';
import { parseCli } from './lib/cli.mjs';
import { ROOT } from './lib/node-env.mjs';
import { narrar } from './lib/voz.mjs';
import { pistaMusical } from './lib/musica.mjs';
import { wavBuffer } from './bounce.mjs';
import { conBiblioteca } from './lib/biblioteca.mjs';
import { PORTADA, buscar, caja, conMomentos, pausas, recortar, subirEtiquetas, tiempos, tomas } from './explica-ritmo.mjs';

const o = parseCli({ guion: { type: 'string' } });
if (!o.guion) throw new Error('Falta --guion');
const SR = 44100, PUB = path.join(ROOT, 'video3d', 'public');
const g = conMomentos(JSON.parse(fs.readFileSync(path.resolve(ROOT, o.guion), 'utf8'))), dibujos = conBiblioteca(g.dibujos, g.escenas, ROOT);
// La voz entra casi con la escena (en la primera, desde el cuadro 1) y va un poco más viva que la de los retos
const VOZ_EN = 0.1, VOZ_EN_PRIMERA = 0.03, COLA = 0.22, VELOCIDAD = 1.07;

// «en»: número (segundos desde el inicio de la escena) o una palabra/frase de la narración (la primera vez que aparece)
function cuando(en, palabras, vozEn, desde) {
  if (typeof en === 'number') return en;
  if (!en) return 0.15;
  const i = buscar(en, palabras, desde);
  if (i >= 0) return Math.max(0, palabras[i].t0 + vozEn - 0.08);
  console.error(`Aviso: «${en}» no aparece en la narración; entra al inicio de la escena`);
  return 0.15;
}

const audios = narrar(g.escenas.map((e) => e.voz || e.texto), { SR, velocidad: VELOCIDAD })?.map((a) => recortar(a, SR));
if (!audios) throw new Error('No hay voz instalada (ver scripts/lib/voz.mjs)');
fs.rmSync(path.join(PUB, 'voz'), { recursive: true, force: true }); fs.mkdirSync(path.join(PUB, 'voz'), { recursive: true });
// El dibujo más grande de la escena 1 es el protagonista: abre en la portada, pasa volando a su sitio y vuelve en el cierre.
// Si el más grande es solo el escenario (la selva, unas colinas), el guion marca al protagonista con «heroe: true» en su capa
const ancho = (c) => c.ancho || 500, dibujosDe = (e) => (e.capas || []).filter((c) => c.svg && dibujos[c.svg]);
const heroe = dibujosDe(g.escenas[0]).find((c) => c.heroe) || [...dibujosDe(g.escenas[0])].sort((a, b) => ancho(b) - ancho(a))[0] || g.escenas.flatMap(dibujosDe)[0];
let t = 0;
const escenas = g.escenas.map((e, i) => {
  const voz = audios[i].length / SR, archivo = `voz/${String(i).padStart(2, '0')}.wav`, vozEn = i ? VOZ_EN : VOZ_EN_PRIMERA;
  fs.writeFileSync(path.join(PUB, archivo), wavBuffer(audios[i], SR));
  // Las palabras se reparten sobre el texto en pantalla (lo que se lee), con la duración y las pausas reales de la voz
  const palabras = tiempos(e.texto, voz, pausas(audios[i], SR)), n = palabras.length;
  const k = buscar(e.clave, palabras, e.ganchoN), largo = String(e.clave || '').split(/\s+/).filter(Boolean).length;
  if (k >= 0) for (let q = k; q < k + largo; q++) palabras[q].clave = true;
  // El remate de la mitad: sus palabras van en amarillo y dispara la reacción
  const r0 = e.remateN ? n - e.remateN : -1;
  if (r0 >= 0) for (let q = r0; q < n; q++) palabras[q].remate = true;
  const dur = Math.max(e.minimo || 2.2, vozEn + voz + (e.tipo === 'cierre' ? 0.5 : e.remateN ? 0.75 : COLA));
  const capas = subirEtiquetas((e.capas || []).map((c) => ({ ...c, t: cuando(c.en, palabras, vozEn, e.ganchoN) })), dibujos);
  // El dibujo principal (la primera capa con dibujo) está desde el inicio, para que ninguna escena empiece vacía; «esperar: true» lo evita
  const principal = capas.find((c) => c.svg);
  if (principal && !principal.esperar) principal.t = i ? -0.2 : 0; // ya está entrando cuando la escena empuja a la anterior
  // Si ese dibujo es chico y la escena trae uno grande (el mar, la Tierra…), el grande también está desde el inicio: es el escenario
  if (principal && ancho(principal) < 500) for (const c of capas) if (c.svg && ancho(c) >= 800 && c.t > 0.4 && !c.esperar) c.t = i ? -0.2 : 0;
  const r = { ...e, capas, audio: archivo, voz, vozEn, palabras, inicio: t, dur };
  if (i === 0 && heroe) { const j = (e.capas || []).indexOf(heroe); if (j >= 0) { r.heroe = j; Object.assign(capas[j], { t: 0, anim: 'ninguna' }); } }
  if (e.tipo === 'cierre') {
    // El final no es una tarjeta quieta: vuelve el protagonista con el remate y la petición entra cuando se dice
    r.pedirT = e.pedirN ? palabras[n - e.pedirN].t0 + vozEn : Math.max(0.3, (palabras[buscar('síguenos', palabras)]?.t0 ?? 0) + vozEn);
    if (heroe && !capas.some((c) => c.svg)) capas.push({ ...heroe, x: 0.5, y: 0.47, ancho: Math.min(620, 560 / Math.max(0.4, (caja(heroe, dibujos).y1 - caja(heroe, dibujos).y0) / ancho(heroe))), alto: undefined, rot: 0, anim: 'pop', idle: 'balanceo', t: 0 });
    if (!e.fondo) r.fondo = g.escenas[0].fondo;
    r.tomas = [{ t: 0, z: 1.12, x: -65, y: -110 }, { t: r.pedirT, z: 1, x: 0, y: 0, foco: capas.findIndex((c) => c.svg), golpe: true }];
  } else if (!e.camara?.fija) {
    r.tomas = tomas({ capas, palabras, dur, vozEn, clave: e.clave, dibujos, desde: i ? 0 : PORTADA, ganchoN: e.ganchoN });
    if (!i) r.tomas.unshift({ t: 0, z: 1, x: 0, y: 0 });
  }
  if (r0 >= 0) r.reaccion = palabras[r0].t0 + vozEn;
  t += dur; return r;
});

// ---------- efectos de sonido sintetizados (sin archivos de terceros) ----------
const ruido = (n, s = 7) => { let x = s; return Float32Array.from({ length: n }, () => ((x = (x * 16807) % 2147483647) / 2147483647) * 2 - 1); };
const sint = (dur, fn) => { const n = Math.floor(dur * SR), b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = fn(i / SR, i); return b; };
const rw = ruido(Math.floor(0.45 * SR)), rb = ruido(SR, 23), rp = rb.map((x, i) => x - (rb[i - 1] || 0)); // rp: ruido agudo (platillo)
const SFX = {
  pop: sint(0.12, (x) => Math.sin(2 * Math.PI * (620 * x - 1400 * x * x)) * Math.exp(-x * 30) * 0.7),
  whoosh: sint(0.45, (x, i) => rw[i] * Math.sin(Math.PI * x / 0.45) ** 2 * 0.22),
  ding: sint(0.6, (x) => (Math.sin(2 * Math.PI * 1320 * x) * 0.5 + Math.sin(2 * Math.PI * 1980 * x) * 0.25) * Math.exp(-x * 7) * 0.5),
  tic: sint(0.05, (x) => Math.sin(2 * Math.PI * 1800 * x) * Math.exp(-x * 90) * 0.5),
  // Golpe grave: abre el video y marca el dato clave
  golpe: sint(0.4, (x, i) => (Math.sin(2 * Math.PI * (120 * x - 90 * x * x)) * Math.exp(-x * 11) + rw[i] * Math.exp(-x * 70) * 0.35) * 0.8),
  // «Ba dum tss»: solo en el remate de la mitad
  remate: sint(0.95, (x) => {
    const tom = (d, f) => (x < d ? 0 : Math.sin(2 * Math.PI * (f * (x - d) - f * 0.5 * (x - d) ** 2)) * Math.exp(-(x - d) * 18));
    return tom(0, 190) * 0.6 + tom(0.15, 130) * 0.7 + (x < 0.32 ? 0 : rp[Math.floor(x * SR)] * Math.exp(-(x - 0.32) * 7) * 0.3);
  })
};
fs.rmSync(path.join(PUB, 'sfx'), { recursive: true, force: true }); fs.mkdirSync(path.join(PUB, 'sfx'), { recursive: true });
for (const [n, b] of Object.entries(SFX)) fs.writeFileSync(path.join(PUB, 'sfx', `${n}.wav`), wavBuffer(b, SR));
const sfx = [];
for (const e of escenas) {
  if (e.inicio > 0) sfx.push({ t: Math.max(0, e.inicio - 0.15), s: 'whoosh', v: 0.5 });
  else sfx.push({ t: 0, s: 'golpe', v: 0.6 }, { t: PORTADA - 0.1, s: 'whoosh', v: 0.5 });
  const k = e.palabras.find((p) => p.clave); if (k && e.tipo !== 'cierre') sfx.push({ t: e.inicio + e.vozEn + k.t0, s: 'golpe', v: 0.35 });
  // El platillo suena en cuanto termina de decirse el remate
  if (e.reaccion !== undefined) sfx.push({ t: e.inicio + e.vozEn + e.palabras.at(-1).t1 - 0.05, s: 'remate', v: 0.42 });
  for (const c of e.capas) {
    const s = c.etiqueta ? 'tic' : c.anim === 'pop' || c.anim === 'crecer' ? 'pop' : c.anim === 'slideIn' ? 'whoosh' : null;
    if (s) sfx.push({ t: e.inicio + c.t, s, v: s === 'whoosh' ? 0.3 : 0.45 });
  }
  if (e.tipo === 'cierre') sfx.push({ t: e.inicio + e.pedirT, s: 'pop', v: 0.5 }, { t: e.inicio + e.pedirT + 0.9, s: 'ding', v: 0.45 });
}

// Música propia, suave, debajo de la voz
const mus = new Float32Array(Math.ceil((t + 0.5) * SR));
pistaMusical(mus, t, { estilo: g.musica || 'lofi', semilla: [...g.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7), SR });
fs.writeFileSync(path.join(PUB, 'musica.wav'), wavBuffer(mus.map((x) => Math.tanh(x * 0.9) * 0.9), SR));

fs.writeFileSync(path.join(PUB, 'render.json'), JSON.stringify({ motor: 'explica', id: g.id, titulo: g.titulo, portada: { texto: g.portada || g.titulo, clave: g.portadaClave || '', etiqueta: g.portadaEtiqueta || (g.categoria === 'honduras' ? 'HONDURAS' : g.momentos.inicio || '¿SABÍAS ESTO?'), honduras: g.categoria === 'honduras', dura: PORTADA }, emoji: g.momentos.emoji || '', duracion: t, paleta: g.paleta || {}, dibujos, escenas, sfx, marca: g.marca || '@potterplay' }, null, 2));
console.log(`${g.titulo}: ${escenas.length} escenas · ${t.toFixed(1)} s`);
for (const e of escenas) console.log(`  ${e.inicio.toFixed(1).padStart(5)} s · ${(e.fondo || e.tipo || 'escena').padEnd(8)} ${e.dur.toFixed(1)} s · ${e.capas.length} capas · ${e.tomas?.length || 1} tomas${e.remateN ? ` · remate: ${g.momentos.medio}` : ''}`);
