#!/usr/bin/env node
// Motor 2D vertical (1080×1920) para historias narradas, series de suspenso y sketches de comedia (30–45 s), SIN IA de pago: personajes articulados
// dibujados en código, fondos paramétricos, luz y lluvia, cámara, voz Kokoro local por personaje, música y efectos
// sintetizados. Formato del guion: docs/motor-2d.md · guiones en historias2d/<slug>.json
//   node scripts/motor2d.mjs historias2d/<slug>.json --validar            (solo revisa el guion)
//   node scripts/motor2d.mjs historias2d/<slug>.json --detallado          (imprime el guion completo que arma el formato corto)
//   node scripts/motor2d.mjs historias2d/<slug>.json --parte 1 --cuadros 0,4.5,20   (PNG de esos segundos)
//   node scripts/motor2d.mjs historias2d/<slug>.json --parte 1|all        (MP4 en out/motor2d/<slug>/)
//   node scripts/motor2d.mjs historias2d/<slug>.json --hoja                 (PNG de personajes en poses/expresiones y de fondos, para aprobar)
//   node scripts/motor2d.mjs historias2d/<slug>.json --parte 1 --escenas 3,5-8   (muestra: solo esas escenas, sin portada ni tarjeta)
// Opciones: --sin-voz (subtítulos con tiempos estimados, sin audio de voz) · --sin-musica · --crf 20 · --forzar (deja pasar una duración fuera de los límites)
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';
import './lib/env-file.mjs';
import { parseCli } from './lib/cli.mjs';
import { fileURLToPath } from 'node:url';
import { cargar, validar, compilar, limites } from './lib/motor2d/guion.mjs';
import { crearRender, fuentes } from './lib/motor2d/render.mjs';
import { hojaPersonajes, hojaFondos } from './lib/motor2d/hojas.mjs';
import { mezclar, wav16 } from './lib/motor2d/sonido.mjs';
import { nivelar } from './lib/motor2d/volumen.mjs';
import { W, H, FPS, hash } from './lib/motor2d/util.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const log = (m) => process.stderr.write(m);

const rango = (s) => String(s).split(',').flatMap((p) => { const [a, b] = p.split('-').map(Number); return b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a]; });

export async function renderParte(g, n, { salida, cuadros, voz = true, musica = true, crf = '20', forzar = false, escenas = null } = {}) {
  const dir = salida || path.join(ROOT, 'out', 'motor2d', g.slug); fs.mkdirSync(dir, { recursive: true });
  const soloEscenas = escenas ? rango(escenas) : null;
  const base = (g.tipo === 'serie' ? `${g.slug}-parte-${n}` : g.slug) + (soloEscenas ? `-escenas-${String(escenas).replace(/,/g, '_')}` : '');
  const t0 = Date.now();
  const C = compilar(g, n, { voz, cacheDir: path.join(dir, 'voz-cache'), log, soloEscenas });
  log(`Parte ${n}: ${C.dur.toFixed(1)} s · ${C.escenas.length} escenas · ${C.lineas.length} líneas${C.usoRespaldo ? ' · VOZ DE RESPALDO (SAPI): instala Kokoro para la versión final' : ''}${C.sinVoz ? ' · sin voz' : ''}\n`);
  const [min, max] = limites(g), libre = forzar || cuadros || soloEscenas;
  if (C.dur < min && !libre) throw new Error(`La parte ${n} dura ${C.dur.toFixed(1)} s: el mínimo es ${min} s. Alarga el guion (o --forzar para una prueba).`);
  if (C.dur > max && !libre) throw new Error(`El sketch dura ${C.dur.toFixed(1)} s: el máximo es ${max} s. Recórtalo (o --forzar para una prueba).`);
  const R = crearRender(C, { root: ROOT });
  if (R.fueraZona.length) log(`AVISO: subtítulos fuera de la zona segura: ${R.fueraZona.join(' | ')}\n`);
  if (cuadros) {
    const lista = String(cuadros).split(',').map(Number), out = [];
    for (const s of lista) { const f = path.join(dir, `${base}-${String(s).replace('.', '_')}s.png`); fs.writeFileSync(f, R.render(s).toBuffer('image/png')); out.push(f); log(`PNG ${f}\n`); }
    return { cuadros: out };
  }
  // Audio
  const voces = C.lineas.filter((l) => l.audio).map((l) => ({ t: l.ini, audio: l.audio, v: l.quien === 'narrador' ? 1 : 1.05 }));
  const pasos = [];
  const audio = mezclar({ dur: C.dur, voces, efectos: [...C.efectos, ...pasos], ambientes: C.ambientes, intensidad: C.intensidad, semilla: hash(g.slug + n) % 100000, musica: musica && (g.estilo?.musica ?? true), comica: g.tipo === 'sketch' });
  const wav = path.join(dir, `${base}.wav`); fs.writeFileSync(wav, wav16(audio));
  // Sketch: volumen medido y corregido a −14 LUFS. Las series y las historias siguen con el loudnorm de una pasada
  const nivelado = path.join(dir, `${base}-nivelado.wav`), nivel = g.tipo === 'sketch' ? nivelar(ffmpegPath, wav, nivelado) : null;
  if (nivel) log(`Volumen: ${nivel.lufs} LUFS, pico ${nivel.pico} dBTP (+${nivel.ganancia} dB)\n`);
  const mp4 = path.join(dir, `${base}.mp4`), frames = Math.ceil(C.dur * FPS);
  const args = ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', 'pipe:0', '-i', nivel ? nivelado : wav,
    '-filter_complex', nivel ? '[1:a]anull[a]' : '[1:a]aresample=48000,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]', '-map', '0:v', '-map', '[a]', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', String(crf), '-profile:v', 'high', '-g', String(FPS * 2), '-c:a', 'aac', '-b:a', '192k', '-ac', '2', '-t', C.dur.toFixed(3), '-movflags', '+faststart', mp4];
  const ff = spawn(ffmpegPath, args, { stdio: ['pipe', 'ignore', 'pipe'] }); let err = '';
  ff.stderr.on('data', (d) => { err += d; }); ff.stdin.on('error', () => {});
  const hecho = new Promise((res, rej) => { ff.on('error', rej); ff.on('close', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg ${c}: ${err.slice(-600)}`)))); });
  const tr = Date.now(); let ult = -1;
  for (let i = 0; i < frames; i++) {
    const cv = R.render(i / FPS, i);
    if (i === 0 && !C.fragmento) fs.writeFileSync(path.join(dir, `${base}-portada.png`), cv.toBuffer('image/png'));
    if (!ff.stdin.write(Buffer.from(cv.data()))) await new Promise((r) => ff.stdin.once('drain', r));
    const p = Math.floor((100 * (i + 1)) / frames); if (p !== ult && p % 10 === 0) { ult = p; log(`  ${p}% (${i + 1}/${frames}, ${((Date.now() - tr) / (i + 1)).toFixed(0)} ms/cuadro)\n`); }
  }
  ff.stdin.end(); await hecho; fs.rmSync(wav, { force: true }); fs.rmSync(nivelado, { force: true });
  const ep = C.ep, meta = {
    archivo: path.basename(mp4), serie: g.slug, titulo: g.titulo, parte: g.tipo === 'serie' ? n : null, partes: g.episodios.length, tipo: g.tipo,
    duracion: +C.dur.toFixed(2), fps: FPS, ancho: W, alto: H, cover_ms: 0, gancho: ep.gancho,
    descripcion: ep.descripcion || '', hashtags: ep.hashtags || [], voz: [...new Set(C.lineas.map((l) => l.vozUsada?.voz).filter(Boolean))], voz_respaldo: C.usoRespaldo,
    zona_segura_fuera: R.fueraZona, segundos_render: Math.round((Date.now() - t0) / 1000), creado: new Date().toISOString()
  };
  fs.writeFileSync(mp4.replace(/\.mp4$/, '.json'), JSON.stringify(meta, null, 2));
  log(`Listo en ${meta.segundos_render} s: ${mp4}\n`);
  return { mp4, meta };
}

async function main() {
  const o = parseCli({ parte: { type: 'string', default: '1' }, validar: { type: 'boolean', default: false }, detallado: { type: 'boolean', default: false }, cuadros: { type: 'string' }, 'sin-voz': { type: 'boolean', default: false },
    'sin-musica': { type: 'boolean', default: false }, crf: { type: 'string', default: '20' }, forzar: { type: 'boolean', default: false }, guion: { type: 'string' }, salida: { type: 'string' }, escenas: { type: 'string' }, hoja: { type: 'boolean', default: false } });
  const archivo = o.guion || process.argv.slice(2).find((a) => a.endsWith('.json'));
  if (!archivo) throw new Error('Uso: node scripts/motor2d.mjs --guion historias2d/<slug>.json [--validar] [--parte 1|all] [--cuadros 0,5,12]');
  const g = cargar(path.resolve(archivo));
  if (o.detallado) { const { _errores, _avisos, episodios, ...limpio } = g; console.log(JSON.stringify(g.escenas ? limpio : { ...limpio, episodios }, null, 2)); if (_errores?.length) { log(`ERROR: ${_errores.join('\nERROR: ')}\n`); process.exit(1); } return; }
  const { errores, avisos } = validar(g);
  for (const a of avisos) log(`aviso: ${a}\n`);
  g.episodios.forEach((e) => log(`Parte ${e.parte}: ~${e._estimado?.toFixed(0)} s estimados\n`));
  if (errores.length) { for (const e of errores) log(`ERROR: ${e}\n`); if (!o.forzar) process.exit(1); }
  else log('Guion válido.\n');
  if (o.validar) return;
  if (o.hoja) {
    fuentes(ROOT); const dir = o.salida || path.join(ROOT, 'out', 'motor2d', g.slug); fs.mkdirSync(dir, { recursive: true });
    for (const [n, cv] of [['personajes', hojaPersonajes(g)], ['fondos', hojaFondos(g)]]) { const p = path.join(dir, `${g.slug}-hoja-${n}.png`); fs.writeFileSync(p, cv.toBuffer('image/png')); log(`PNG ${p}\n`); }
    return;
  }
  const partes = o.parte === 'all' ? g.episodios.map((e) => e.parte) : o.parte.split(',').map(Number);
  for (const n of partes) await renderParte(g, n, { salida: o.salida, cuadros: o.cuadros, voz: !o['sin-voz'], musica: !o['sin-musica'], crf: o.crf, forzar: o.forzar, escenas: o.escenas });
}

// Permite «node scripts/motor2d.mjs guion.json --parte 1» (el .json suelto) además de --guion
const sueltos = process.argv.slice(2).filter((a) => a.endsWith('.json'));
if (sueltos.length) process.argv = process.argv.filter((a) => !sueltos.includes(a)).concat(['--guion', sueltos[0]]);
if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/').replace(/^\//, '')}` || process.argv[1]?.endsWith('motor2d.mjs')) main().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
