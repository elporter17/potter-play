#!/usr/bin/env node
// ¿Cada cuánto se repite un reto? Arma los videos de varias semanas con el horario real (sin renderizar, sin red y sin tocar
// el historial de verdad) y cuenta cuántas veces algo vuelve a salir a menos de 7, 14 y 30 días, por banco.
//   node scripts/simular-repeticiones.mjs                        la versión de 2de9aca (antes de la memoria) y la de esta carpeta
//   node scripts/simular-repeticiones.mjs --antes main --dias 60 comparar con otra rama o commit
//   … --previo 30    días que se simulan antes con la versión «antes»: su historial es el punto de partida de las dos
//   … --ventanas 1,3    otras distancias en días (sin nada: 7,14,30)
//   … --semilla 1    el azar es siempre el mismo con la misma semilla
// Trabaja en copias dentro de out/simular/, que borra al terminar. «Aguanta»: día en que sale la primera repetición, contando
// solo lo que salió desde el día 1. Aproximado en una cosa: no dibuja las banderas (se dan todas por buenas y con sus falsas).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { ROOT } from './lib/node-env.mjs';
import { parseCli } from './lib/cli.mjs';

const o = parseCli({ antes: { type: 'string', default: '2de9aca' }, dias: { type: 'string', default: '60' }, previo: { type: 'string', default: '30' }, semilla: { type: 'string', default: '1' }, ventanas: { type: 'string', default: '7,14,30' } });
const VENTANAS = o.ventanas.split(',').map(Number), DIAS = +o.dias, PREVIO = +o.previo, DIA = 864e5, TRABAJO = path.join(ROOT, 'out', 'simular');
// Un día de Reels de retos (tabla «programacion», 2026-12-23), en orden de hora
const ig = { facebook: 'no', instagram: 'si', tiktok: 'no', youtube: 'no' }, tt = { facebook: 'no', instagram: 'no', tiktok: 'draft', youtube: 'no' }, fb = { facebook: 'si', instagram: 'no', tiktok: 'no', youtube: 'no' };
const HORAS = [['banderas', ig], ['banderas', tt], ['variado', fb], ['debate', tt], ['variado', ig], ['debate', fb], ['dilemas', ig], ['emojis', ig], ['estrella', ig], ['estrella', tt]];

// ---------- las dos versiones, en copias ----------
function copiar(nombre, ref) {
  const dir = path.join(TRABAJO, nombre), git = (...a) => execFileSync('git', a, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] });
  fs.mkdirSync(dir, { recursive: true });
  if (ref) { git('archive', '--format=tar', '-o', path.join(dir, 'v.tar'), ref, 'scripts', 'src', 'data', 'assets/geo', 'package.json'); execFileSync('tar', ['-xf', 'v.tar'], { cwd: dir }); fs.rmSync(path.join(dir, 'v.tar')); } else
    for (const f of git('ls-files', 'scripts', 'src', 'data', 'assets/geo', 'package.json').toString().split('\n').filter(Boolean)) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.copyFileSync(path.join(ROOT, f), path.join(dir, f)); }
  for (const f of fs.readdirSync(path.join(dir, 'scripts'), { recursive: true })) if (f.endsWith('.test.mjs')) fs.rmSync(path.join(dir, 'scripts', f)); // que «npm test» no las encuentre
  const editar = (f, fn) => { const p = path.join(dir, f), t = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n'), n = fn(t); if (n === t) throw new Error(`${nombre}: no se pudo preparar ${f}`); fs.writeFileSync(p, n); };
  editar('scripts/lib/geo-retos.mjs', (t) => t.replace('export function banderaValida(', 'export const banderaValida = () => true;\nfunction validaReal(').replace('export function falsas(', "export const falsas = () => ['espejo', 'volteada', 'colores'];\nfunction falsasReal("));
  const video = 'scripts/curiosidades-video.mjs';
  if (!fs.readFileSync(path.join(dir, video), 'utf8').includes('export function elegirFormato')) editar(video, (t) => {
    // Versión vieja: todo estaba dentro de main(). Se sacan tal cual el trozo que arma el video y el que anota el historial
    const trozo = (a, b) => { const i = t.indexOf(a), j = t.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`${nombre}: no encuentro «${a}»`); return t.slice(i, t.indexOf('\n', j) + 1); };
    const armar = trozo('  // Nunca dos formatos iguales', 'const pieza = '), anota = trozo('    hist.ids.push(', 'hist.ids = hist.ids.slice(').split('\n').filter((l) => !/marcarPublicadas|hist\.tonos/.test(l)).join('\n');
    return `${t.replace(/^main\(\)\.catch.*$/m, '')}\nexport async function unaVieja(o, hist) {\n  const emojiFont = '';\n${armar}${anota}\n  return pieza;\n}\n`;
  });
  return dir;
}
async function cargar(dir) {
  const m = await import(pathToFileURL(path.join(dir, 'scripts/curiosidades-video.mjs')));
  return m.unaVieja || (async (op, hist, ahora) => { const formato = m.elegirFormato(op, hist); m.usarMemoria(hist, ahora); const p = await m.armarPieza(formato, { o: op, hist }); m.anotarPieza(hist, p); return p; });
}

// ---------- qué se ve en cada video ----------
const json = (dir, f) => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'data', f), 'utf8')); } catch { return []; } };
const FAMILIA = new Map(); // texto de la pregunta → familia (con los datos de la versión nueva)
function leerFamilias(dir) {
  const d = json(dir, 'retos/debate.json');
  for (const x of [...(d.datos || []), ...(d.divide || []), ...json(dir, 'retos/acertijos.json'), ...['matematicas', 'retos-logica', 'retos-numeros'].flatMap((f) => json(dir, `curiosidades/${f}.json`))]) if (x.familia) FAMILIA.set(x.pregunta || x.p, x.familia);
}
// Lo que alguien reconocería como «esto ya lo vi»: [banco, clave]. Lo que se arma al azar sin fin (memoria, vasos, cuerdas,
// carta, simon, colores, cuenta, número repetido, color o pieza distinta) no se cuenta
const DE_MODULO = {
  acertijos: (e) => e.pregunta, eligeuno: (e) => e.opciones.join('|'), logos: (e) => e.datos.marca, secuencia: (e) => e.datos.serie.join(), intruso: (e) => [e.datos.base, e.datos.intruso].sort().join(), honduras: (e) => e.pregunta,
  sombra: (e) => e.datos.emo, escondido: (e) => e.datos.par?.join('') || e.datos.det, ilusion: (e) => e.datos.tipo, cronometro: (e) => `${e.datos.modo}-${e.datos.meta}`, mentalista: (e) => `${e.datos.tipo}-${e.datos.clave}`
};
function loVisto(pieza, faciles) {
  const r = [], preg = (banco, t) => { r.push([banco, t]); r.push(['El mismo acertijo en cualquier banco', FAMILIA.get(t) || t]); };
  for (const e of pieza.escenas) {
    if (e.tipo === 'debate') {
      const d = e.debate;
      if (d.tipo === 'cuenta') r.push(['Debate: ¿cuántos ves?', d.id || `${d.pregunta}${d.correcta}`]);
      else if (d.tipo === 'error' && / = /.test(d.pregunta)) r.push(['Debate: cuentas mal resueltas', d.pregunta]);
      else preg(d.tipo === 'error' ? 'Debate: datos' : 'Debate: divide', d.pregunta);
    } else if (e.tipo === 'emoji') r.push(['Emojis', e.respuesta]);
    else if (e.tipo === 'prefieres') r.push(['¿Qué prefieres?', `${e.a}|${e.b}`]);
    else if (e.tipo === 'visual') { const v = e.visual, t = v.titulo.flat().join(' '); if (['nombre', 'diferente'].includes(v.tipo)) r.push(['Retos visuales', t]); else if (v.tipo === 'fraccion') r.push(['Retos visuales', v.corta]); else if (v.tipo === 'operacion') r.push(['Retos visuales', v.texto.match(/cuánto da (.+?)\?/)?.[1] || v.texto]); }
    else if (e.tipo === 'nuevo' && DE_MODULO[e.modulo]) { const k = DE_MODULO[e.modulo](e); if (!k) continue; if (e.modulo === 'acertijos') preg('Acertijos', k); else r.push([NOMBRE[e.modulo], k]); }
    else if (e.tipo === 'cuadros') { if (/REAL/.test(e.pregunta)) r.push(pais(e.items.find((x) => x.v === 'real').c, faciles)); else r.push(['Banderas gemelas', e.items.map((x) => x.c).sort().join()]); }
    else if (e.geo && !/capital/i.test(e.pregunta || '')) r.push(e.geo.modo === 'silueta' ? ['Siluetas', e.geo.c] : pais(e.geo.c, faciles));
  }
  for (const c of [...(pieza.usos?.capitalesB || []), ...(pieza.geo?.capitales || [])]) r.push(['Capitales', c]);
  return r;
}
const NOMBRE = { eligeuno: 'Elige uno', logos: 'Logos', secuencia: 'Series de números', intruso: 'Intruso', honduras: 'Honduras', sombra: 'Sombras', escondido: 'Escondido', ilusion: 'Ilusiones', cronometro: 'Cronómetro', mentalista: 'Mentalista' };
const pais = (c, faciles) => [faciles.has(c) ? 'Banderas fáciles (17 países)' : 'Banderas, las demás', c];

// ---------- simulación ----------
let estado = 1; const sembrar = (n) => { estado = n >>> 0; };
Math.random = () => { estado = (estado + 0x6D2B79F5) >>> 0; let t = estado; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
async function correr(una, hist, desde, dias, faciles) {
  const visto = [];
  for (let d = desde; d < desde + dias; d++) for (const [i, [formato, redes]] of HORAS.entries()) {
    const t = d + (8 + i * 1.5) / 24, p = await una({ formato, ...redes }, hist, Date.UTC(2026, 11, 23) + t * DIA);
    for (const [banco, clave] of loVisto(p, faciles)) visto.push([banco, clave, t]);
  }
  return visto;
}
function medir(previo, visto) {
  const ult = new Map(), dentro = new Set(), por = {};
  for (const [b, k, t] of [...previo, ...visto]) {
    const c = `${b}|${k}`, x = (por[b] ||= { salen: 0, r: VENTANAS.map(() => 0), aguanta: null });
    if (t >= 0) {
      const dias = t - (ult.get(c) ?? -Infinity); x.salen++; VENTANAS.forEach((v, i) => { if (dias < v) x.r[i]++; });
      if (dentro.has(c)) x.aguanta ??= Math.floor(t) + 1; else dentro.add(c);
    }
    ult.set(c, t);
  }
  return por;
}

const ini = Date.now();
fs.rmSync(TRABAJO, { recursive: true, force: true });
try {
  const dirs = [copiar('antes', o.antes), copiar('despues')]; leerFamilias(dirs[1]);
  const [vieja, nueva] = [await cargar(dirs[0]), await cargar(dirs[1])];
  const { FACILES } = await import(pathToFileURL(path.join(dirs[1], 'scripts/curiosidades-video.mjs'))), faciles = new Set(FACILES);
  const vacio = { ids: [], retos: [], banderas: [], formatos: [], prefieres: [], emojis: [], noticias: [], total: 0 };
  sembrar(+o.semilla); const previo = await correr(vieja, vacio, -PREVIO, PREVIO, faciles), partida = JSON.stringify(vacio);
  sembrar(+o.semilla + 1); const a = medir(previo, await correr(vieja, JSON.parse(partida), 0, DIAS, faciles));
  sembrar(+o.semilla + 1); const b = medir(previo, await correr(nueva, JSON.parse(partida), 0, DIAS, faciles));
  const fila = (x) => x ? `${x.r.join(' / ')} de ${x.salen}` : '-', dia = (x) => !x ? '-' : x.aguanta ? `${x.aguanta - 1} días` : `más de ${DIAS}`;
  console.log(`\n${DIAS} días, ${HORAS.length} videos al día. Repeticiones a menos de ${VENTANAS.join(' / ')} días, de todo lo que salió\n`);
  console.log('| Banco | ANTES | DESPUÉS | Aguanta sin repetir: antes | después |\n|---|---|---|---|---|');
  for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort((x, y) => (a[y]?.r.at(-1) || 0) - (a[x]?.r.at(-1) || 0))) console.log(`| ${k} | ${fila(a[k])} | ${fila(b[k])} | ${dia(a[k])} | ${dia(b[k])} |`);
  console.log(`\nHecho en ${((Date.now() - ini) / 1000).toFixed(0)} s`);
} finally { fs.rmSync(TRABAJO, { recursive: true, force: true }); }
