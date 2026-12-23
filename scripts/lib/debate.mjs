// Retos de debate (2026-11-06), hechos para que la gente comente: la «ley de Cunningham» (la mejor forma de conseguir la
// respuesta correcta en internet es publicar la incorrecta). Sin IA, con estilo de cuaderno y pizarrón escrito a mano.
//   error   «Mi profe me lo marcó mal y yo digo que está bien»: una tarea resuelta MAL con toda seguridad; la gente
//           entra a corregir y a explicar por qué
//   divide  «Aquí se cae medio mundo»: operaciones y acertijos que parten a la gente en dos bandos (100 − 50 ÷ 2: ¿75 o 25?)
//   cuenta  «¿Cuántos ves?»: cuadrados, triángulos o rectángulos; casi nadie da el mismo número
// Cada operación tiene UNA sola lectura: nada de multiplicación escondida (2(1+2)) ni ÷ seguido de una fracción (debate.test.mjs lo revisa).
// En Facebook e Instagram la respuesta NO se da en la publicación: scripts/comentarios.mjs la publica como comentario unas horas después
// (clave { modo: 'debate', revelar }), y mientras tanto contesta sin decir quién tiene razón. En TikTok y
// YouTube no hay bot: ahí el video la enseña al acabarse cada reloj (titular y explica).
// Solo matemáticas, lógica y datos curiosos sin riesgo: nunca salud, noticias ni nada que confunda si se lee suelto.
// Preguntas: data/retos/debate.json ({ datos, divide }: id, familia opcional, pregunta, bien, malo, explica).
// Memoria (2026-12-22, scripts/lib/memoria.mjs): crearDebate(tipo, usados) elige lo que nunca salió o lo más viejo, y
// devuelve id, familia y claves (lo que hay que anotar en el historial al usarlo).
import fs from 'node:fs';
import path from 'node:path';
import { MARCA } from './marca.mjs';
import { createCanvas } from '@napi-rs/canvas';
import { elegir, fresco, comoVista } from './memoria.mjs';

export const TIPOS_DEBATE = ['error', 'divide', 'cuenta'];
const MANO = '"Kalam", "IBM Plex Sans", sans-serif', BLACK = '"Archivo Black", Impact, sans-serif', SANS = '"IBM Plex Sans", system-ui, sans-serif';
const TINTA = '#1d3fa8', ROJO = '#d42a2a', TIZA = '#f4f1e8', AMARILLO = '#ffd166';
const azar = (a) => a[Math.floor(Math.random() * a.length)];
const entre = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const clamp = (x) => Math.max(0, Math.min(1, x));
const OCULTAR = '\n\n.\n.\n.\n\n';
const TAGS = '#retos #debate #acertijos #matematicas #potterplay';
// Generador con semilla (las manchas de tiza no pueden cambiar de un cuadro a otro del video)
const rng = (s) => { let a = [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) || 1; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
const fmt = (n) => String(n).replace('.', ',').replace('-', '−');

// ---------- «Error a propósito» ----------
// Datos: la respuesta equivocada es la que mucha gente cree (así más gente se siente segura para corregir)
const BANCO = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../../data/retos/debate.json'), 'utf8'));
const familiaDato = (x) => x.familia || x.id.replace(/^dato-(?=capital-)/, '');
for (const x of BANCO.datos) x.familia = familiaDato(x);
// Cuentas con el error más común. 2026-12-22: más números en los tipos que solo tenían 4 a 8 cuentas distintas
const FRACCIONES = [[2, 3], [2, 5], [3, 4], [2, 4], [3, 5], [2, 7], [3, 7], [4, 5], [4, 7], [5, 6], [5, 7], [6, 7]];
const DECIMALES = [2, 3, 4, 5, 6, 7].flatMap((a) => [15, 25, 35, 45, 55, 65].filter((b) => 10 * a + b < 100).map((b) => [a, b]));
const PORCIENTOS = [10, 20, 25, 30, 40].flatMap((p) => [40, 50, 60, 80, 120, 160, 200].map((n) => [p, n]));
export function errorMate(t = entre(0, 7)) {
  if (t === 0) { const a = entre(2, 9), b = entre(2, 9), c = entre(2, 9); return [`${a} + ${b} × ${c} =`, fmt((a + b) * c), fmt(a + b * c), `Primero la multiplicación: ${b} × ${c} = ${b * c}, y después ${a} + ${b * c} = ${a + b * c}.`]; }
  if (t === 1) { const a = entre(12, 30), b = entre(2, 9), c = entre(2, 9); return [`${a} − ${b} + ${c} =`, fmt(a - (b + c)), fmt(a - b + c), `Suma y resta van de izquierda a derecha: ${a} − ${b} = ${a - b}, y ${a - b} + ${c} = ${a - b + c}.`]; }
  if (t === 2) { const [a, b] = azar(FRACCIONES), n = a + b, d = a * b; return [`1/${a} + 1/${b} =`, `2/${a + b}`, `${n}/${d}`, `No se suman los de abajo: 1/${a} + 1/${b} = ${b}/${d} + ${a}/${d} = ${n}/${d}.`]; }
  if (t === 3) { const a = entre(3, 12); return [`${a}² =`, fmt(2 * a), fmt(a * a), `Al cuadrado es ${a} × ${a} = ${a * a}, no ${a} × 2.`]; }
  if (t === 4) { const a = entre(2, 12); return [`(−${a})² =`, fmt(-a * a), fmt(a * a), `Es (−${a}) × (−${a}), y negativo por negativo da positivo: ${a * a}.`]; }
  if (t === 5) { const [a, b] = azar(DECIMALES); return [`0,${a} + 0,${b} =`, `0,${a + b}`, fmt((a / 10 + b / 100).toFixed(2)), `0,${a} es 0,${a}0; 0,${a}0 + 0,${b} = ${fmt((a / 10 + b / 100).toFixed(2))}.`]; }
  if (t === 6) { const [p, n] = azar(PORCIENTOS); return [`El ${p} % de ${n} =`, fmt(p), fmt((p * n) / 100), `${p} % de ${n} = ${n} × ${p} ÷ 100 = ${(p * n) / 100}.`]; }
  const a = entre(3, 15); return [`${a} × 0 + ${a} =`, '0', fmt(a), `Primero ${a} × 0 = 0, y después 0 + ${a} = ${a}.`];
}
// Una cuenta que no haya salido, del tipo de cuenta que hace más tiempo que no sale (que no caigan dos «² =» seguidas)
function mateNueva(usados) {
  const [clase] = elegir([0, 1, 2, 3, 4, 5, 6, 7].map((t) => ({ id: `mate-tipo-${t}`, t })), usados);
  const [pregunta, malo, bien, explica] = fresco(() => errorMate(clase.t), usados, ([p]) => `mate-${p}`);
  return { id: `mate-${pregunta}`, pregunta, malo, bien, explica, claves: [clase.id] };
}
function error(usados) {
  const mate = Math.random() < 0.55, x = mate ? mateNueva(usados) : elegir(BANCO.datos, usados)[0], { pregunta, malo, bien, explica } = x;
  const sello = rng(pregunta + malo);
  return {
    ...firma(x), tipo: 'error', gancho: [['Mi profe me lo marcó', false], ['MAL', true], ['y yo digo que está', false], ['BIEN', true]],
    voz: 'Mi profe me marcó esto mal. Yo digo que está bien. ¿Quién tiene razón?',
    correcta: bien, comun: malo, explica, titular: `El profe tenía razón: ${bien}`, pregunta: mate ? `${pregunta} ${bien}` : pregunta,
    texto: `😤 Mi profe me lo marcó MAL… y yo digo que está BIEN. ¿Quién tiene razón: yo o el profe? 🤔${OCULTAR}La respuesta la doy en los comentarios en unas horas 👀\n\n${TAGS} #tarea #profe`,
    revelar: `✅ La respuesta: ${bien}. ${explica} Tenían razón los que corrigieron 👏 (y el profe 😅)`,
    dibujar(ctx, b, p = 1) {
      hoja(ctx, b, sello);
      const x = b.x + 150, ancho = b.w - 210, paso = Math.round(b.h / 12);
      let y = b.y + paso * 1.6;
      escribir(ctx, 'Tarea:', x, y, { size: Math.round(paso * 0.62), color: '#6b7fae', p: clamp(p * 4) });
      const fr = ajustar(ctx, mate ? malo : `R: ${malo}`, ancho - 220, mate ? 150 : 96, 40, MANO, 700, 1);
      const baja = (fp) => Math.max(paso * 1.15, fp.size * 0.95 + 24); // que una operación grande no pise «Tarea:»
      const respuesta = (fp) => y + baja(fp) + fp.lineas.length * fp.size * 1.25 + paso * 0.5; // a qué altura queda la respuesta
      let fp = ajustar(ctx, pregunta, ancho, mate ? 120 : 74, 46, MANO, 700);
      // 2026-12-23: si el «¡Mal!» llega hasta la nota amarilla (pregunta larga en la imagen 4:5), la pregunta se achica
      ctx.font = `700 ${fr.size}px ${MANO}`; const finMal = x + (mate ? 40 : 0) + ctx.measureText(fr.lineas[0]).width + fr.size * 2.6 + 30;
      while (fp.size > 46 && finMal > b.x + b.w - 440 && respuesta(fp) + fr.size * 0.55 > b.y + b.h - 345) fp = ajustar(ctx, pregunta, ancho, fp.size - 2, 46, MANO, 700);
      y += baja(fp);
      fp.lineas.forEach((l, i) => escribir(ctx, l, x, y + i * fp.size * 1.25, { size: fp.size, color: TINTA, p: clamp((p - 0.1) * Math.max(3, (1 + 0.6 * (fp.lineas.length - 1)) / 0.9) - i * 0.6) }));
      y += fp.lineas.length * fp.size * 1.25 + paso * 0.5;
      const anchoR = escribir(ctx, fr.lineas[0], x + (mate ? 40 : 0), y + fr.size * 0.4, { size: fr.size, color: TINTA, p: clamp((p - 0.45) * 4) });
      // La X roja del profe, y su nota
      const q = clamp((p - 0.72) / 0.2), cx = x + (mate ? 40 : 0) + anchoR + fr.size * 0.75, cy = y;
      if (q > 0) {
        ctx.strokeStyle = ROJO; ctx.lineWidth = 12; ctx.lineCap = 'round'; const r = fr.size * 0.45;
        ctx.beginPath(); ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx - r + 2 * r * clamp(q * 2), cy - r + 2 * r * clamp(q * 2)); ctx.stroke();
        if (q > 0.5) { ctx.beginPath(); ctx.moveTo(cx + r, cy - r); ctx.lineTo(cx + r - 2 * r * clamp(q * 2 - 1), cy - r + 2 * r * clamp(q * 2 - 1)); ctx.stroke(); }
        ctx.lineCap = 'butt';
        ctx.save(); ctx.translate(cx + r + 30, cy - r * 0.2); ctx.rotate(-0.12); escribir(ctx, '¡Mal!', 0, 0, { size: Math.round(fr.size * 0.55), color: ROJO, p: clamp(q * 2 - 1) }); ctx.restore();
      }
      // La nota adhesiva: «yo digo que está bien»
      const n = clamp((p - 0.86) / 0.14);
      if (n > 0) postit(ctx, b.x + b.w - 430, b.y + b.h - 330, 360, 280, ['Yo digo que', 'está BIEN', '¿quién tiene', 'razón?'], n, sello);
    }
  };
}

// ---------- «Aquí se cae medio mundo» ----------
export const DIVIDE = BANCO.divide.map((x) => [x.pregunta, x.bien, x.malo, x.explica]); // como lista, para las pruebas
function divide(usados) {
  const [x] = elegir(BANCO.divide, usados), { pregunta, bien, malo, explica } = x, sello = rng(pregunta), opciones = Math.random() < 0.5 ? [bien, malo] : [malo, bien];
  const corta = pregunta.length < 40;
  return {
    ...firma(x), tipo: 'divide', gancho: [['Aquí se cae', false], ['medio mundo.', true], ['¿Y tú?', true]],
    voz: corta ? 'Aquí se cae medio mundo. ¿Cuánto te da?' : 'Con este se cae medio mundo. ¿Tú qué dices?',
    correcta: bien, comun: malo, explica, titular: `La respuesta: ${bien}`, pregunta,
    texto: `🤯 Aquí se cae medio mundo: ${pregunta}\n¿${opciones[0]} o ${opciones[1]}? 🤔${OCULTAR}La respuesta la doy en los comentarios en unas horas 👀\n\n${TAGS} #logica #acertijo`,
    revelar: `✅ La respuesta: ${bien}. ${explica}`,
    dibujar(ctx, b, p = 1) {
      pizarron(ctx, b, sello);
      const x = b.x + 70, ancho = b.w - 140;
      // 2026-12-23: una pregunta corta que ocupa 3 líneas empujaba los óvalos fuera del pizarrón: sube y, si no basta, se achica
      const tope = b.y + b.h * 0.7 - 90, altoDe = (g) => g.lineas.length * g.size * 1.25, desde = (g, k) => b.y + b.h * k + g.size * 0.6;
      let f = ajustar(ctx, pregunta, ancho, corta ? 112 : 64, corta ? 56 : 42, MANO, 700), arriba = corta ? 0.3 : 0.12;
      while (corta && desde(f, arriba) + altoDe(f) > tope && (arriba > 0.12 || f.size > 56)) { if (arriba > 0.12) arriba = Math.max(0.12, arriba - 0.03); else f = ajustar(ctx, pregunta, ancho, f.size - 2, 56, MANO, 700); }
      const alto = altoDe(f), y0 = desde(f, arriba);
      f.lineas.forEach((l, i) => escribir(ctx, l, b.x + b.w / 2, y0 + i * f.size * 1.25, { size: f.size, color: TIZA, p: clamp(p * Math.max(2.4, 1 + 0.5 * (f.lineas.length - 1)) - i * 0.5), align: 'center', tiza: true }));
      // Los dos bandos
      const q = clamp((p - 0.6) / 0.35), yo = Math.max(y0 + alto + 90, b.y + b.h * 0.68);
      if (q > 0) {
        ctx.globalAlpha *= q;
        const colores = [AMARILLO, '#ff8fab'];
        opciones.forEach((o, i) => {
          const cx = b.x + b.w * (i ? 0.72 : 0.28);
          ctx.strokeStyle = colores[i]; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(cx, yo, 170, 92, 0, 0, Math.PI * 2); ctx.stroke();
          escribir(ctx, `¿${o}?`, cx, yo + 26, { size: ajustar(ctx, `¿${o}?`, 300, 84, 30, MANO, 700, 1).size, color: colores[i], align: 'center', tiza: true });
        });
        escribir(ctx, 'o', b.x + b.w / 2, yo + 20, { size: 60, color: TIZA, align: 'center', tiza: true });
        ctx.globalAlpha = Math.min(1, ctx.globalAlpha / Math.max(q, 0.001));
      }
    }
  };
}

// ---------- «¿Cuántos ves?» ----------
// 2026-12-22: antes eran 10 figuras en total y salen 2 o 3 al día. Ahora hay más de 150 con el mismo dibujo de rayas:
//   cuadrados    cuadrícula de f × c, entera o con «huecos» (una esquina interior borrada: 4 cuadritos se vuelven uno de 2×2)
//   rectangulos  lo mismo, contando rectángulos
//   triangulos   rayas desde la punta y franjas; algunas rayas de adentro no llegan hasta abajo
// La respuesta siempre se calcula contando la figura que se dibuja (debate.test.mjs la compara con otro conteo).
const dobles = (n) => (n * (n - 1)) / 2;
// ¿Está dibujado el tramo de una unidad? Los huecos [x, y] borran los 4 tramos que tocan esa esquina
const hayH = (hs, x, y) => !hs.some(([a, b]) => b === y && (a === x || a === x + 1));
const hayV = (hs, x, y) => !hs.some(([a, b]) => a === x && (b === y || b === y + 1));
function contar({ f, c, huecos }, soloCuadrados) {
  const porLado = {}; let total = 0;
  for (let x = 0; x < c; x++) for (let y = 0; y < f; y++) for (let w = 1; x + w <= c; w++) for (let h = 1; y + h <= f; h++) {
    if (soloCuadrados && w !== h) continue;
    let ok = true;
    for (let k = 0; k < w && ok; k++) ok = hayH(huecos, x + k, y) && hayH(huecos, x + k, y + h);
    for (let k = 0; k < h && ok; k++) ok = hayV(huecos, x, y + k) && hayV(huecos, x + w, y + k);
    if (ok) { total++; if (w === h) porLado[w] = (porLado[w] || 0) + 1; }
  }
  return { total, porLado };
}
// Los tramos seguidos se unen en una sola raya, para que se dibuje de un trazo
function rayas({ f, c, huecos }) {
  const out = [];
  const une = (n, hay, punto) => { for (let k = 0; k < n; k++) if (hay(k)) { let j = k; while (j + 1 < n && hay(j + 1)) j++; out.push([punto(k), punto(j + 1)]); k = j; } };
  for (let x = 0; x <= c; x++) une(f, (y) => hayV(huecos, x, y), (y) => [x, y]);
  for (let y = 0; y <= f; y++) une(c, (x) => hayH(huecos, x, y), (x) => [x, y]);
  return out;
}
const esquinas = (f, c) => Array.from({ length: (f - 1) * (c - 1) }, (_, i) => [1 + (i % (c - 1)), 1 + Math.floor(i / (c - 1))]);
const lejos = ([a, b], [x, y]) => Math.max(Math.abs(a - x), Math.abs(b - y)) >= 2; // dos huecos que no se tocan
function mallas(que, tams, conHuecos, max) {
  const una = (f, c, huecos) => { const id = `${que}-${f}x${c}${huecos.map((h) => `-${h.join('')}`).join('')}`; return { id, familia: id === 'cuadrados-3x3' ? 'cuadrados-tablero' : id, f, c, huecos }; };
  return [...tams.map(([f, c]) => una(f, c, [])), ...conHuecos.flatMap(([f, c]) => {
    const e = esquinas(f, c); return [...e.map((h) => una(f, c, [h])), ...e.flatMap((h, i) => e.slice(i + 1).filter((g) => lejos(h, g)).map((g) => una(f, c, [h, g])))];
  })].filter((x) => contar(x, que === 'cuadrados').total <= max);
}
const FIGURAS = {
  cuadrados: mallas('cuadrados', [[3, 3], [4, 4], [5, 5], [3, 4], [4, 3], [3, 5], [5, 3], [4, 5], [5, 4], [4, 6], [6, 4]], [[4, 4], [4, 5], [5, 4]], 55),
  rectangulos: mallas('rectangulos', [[2, 3], [2, 4], [3, 3], [3, 2], [4, 2], [2, 5], [5, 2]], [[3, 3], [3, 4], [4, 3], [2, 5]], 45),
  // corta[i]: hasta qué franja llega cada raya de adentro (h: hasta abajo)
  triangulos: [[3, 1], [3, 2], [4, 1], [4, 2], [5, 1]].flatMap(([m, h]) => {
    let op = [[]]; for (let i = 1; i < m; i++) op = op.flatMap((o) => Array.from({ length: h + 1 }, (_, k) => [...o, h - k]));
    return op.map((corta) => ({ id: `triangulos-${m}-${h}${corta.every((k) => k === h) ? '' : `-${corta.join('')}`}`, m, h, corta }));
  }).filter((x) => contarTriangulos(x).total >= 12 && contarTriangulos(x).llegan.at(-1) >= 3) // abajo llega al menos una de adentro
};
function contarTriangulos({ m, h, corta }) {
  const llegan = Array.from({ length: h + 1 }, (_, k) => 2 + corta.filter((x) => x >= k).length), partes = llegan.map(dobles);
  return { partes, llegan, total: partes.reduce((a, c) => a + c, 0) };
}
export const figurasDebate = () => FIGURAS;

function cuenta(usados) {
  const clases = ['cuadrados', 'cuadrados', 'triangulos', 'rectangulos'], sirven = clases.filter((c) => FIGURAS[c].some((f) => !usados.reciente(f)));
  const t = azar(sirven.length ? sirven : clases), [x] = elegir(FIGURAS[t], usados);
  const que = { cuadrados: 'cuadrados', triangulos: 'triángulos', rectangulos: 'rectángulos' }[t];
  let lineas, total, comun, explica;
  if (t === 'triangulos') {
    const { m, h, corta } = x, r = contarTriangulos(x), alto = (k) => (k === h ? 1 : 0.35 + (0.4 * (k + 1)) / h);
    total = r.total; comun = r.llegan.reduce((a, c) => a + c - 1, 0);
    explica = corta.every((k) => k === h)
      ? `Con ${m + 1} líneas desde la punta se forman ${dobles(m + 1)} triángulos por cada franja, y hay ${h + 1} franjas: ${total}.`
      : `En cada línea de lado a lado se cuentan las parejas de rayas que llegan: ${r.partes.join(' + ')} = ${total}.`;
    lineas = [];
    for (let i = 0; i <= m; i++) { const y = i === 0 || i === m ? 1 : alto(corta[i - 1]); lineas.push([[0.5, 0], [0.5 + (i / m - 0.5) * y, y]]); }
    for (let k = h; k >= 0; k--) { const y = alto(k); lineas.push([[0.5 - 0.5 * y, y], [0.5 + 0.5 * y, y]]); }
  } else {
    const { f, c, huecos } = x, r = contar(x, t === 'cuadrados'), lado = Math.max(f, c); total = r.total;
    if (t === 'cuadrados') {
      comun = r.porLado[1];
      explica = `No son solo los ${comun} pequeños: ${Object.entries(r.porLado).map(([k, n]) => `${n} de ${k}×${k}`).join(', ')}. En total ${total}.`;
      lineas = rayas(x).map((l) => l.map(([a, b]) => [(a + (lado - c) / 2) / lado, (b + (lado - f) / 2) / lado]));
    } else {
      const entera = dobles(c + 1) * dobles(f + 1); comun = f * c - 3 * huecos.length;
      explica = huecos.length ? `Con todas las líneas serían ${entera}, pero en medio faltan algunas: quedan ${total} (los cuadrados también cuentan).`
        : `Cada rectángulo se forma eligiendo 2 líneas verticales y 2 horizontales: ${dobles(c + 1)} × ${dobles(f + 1)} = ${total} (los cuadrados también cuentan).`;
      lineas = rayas(x).map((l) => l.map(([a, b]) => [a / c, 0.15 + (0.7 * b) / f]));
    }
  }
  const sello = rng(x.id);
  return {
    ...firma(x), tipo: 'cuenta', lineas, gancho: [['¿Cuántos', false], [que, true], ['ves?', false]],
    voz: `¿Cuántos ${que} ves? Casi nadie acierta.`,
    correcta: String(total), comun: String(comun), explica, titular: `Son ${total} ${que}`, pregunta: `¿Cuántos ${que} hay?`,
    texto: `👀 ¿Cuántos ${que} ves? Casi nadie los ve todos a la primera 👀${OCULTAR}La respuesta la doy en los comentarios en unas horas 👀\n\n${TAGS} #observacion #cuantosves`,
    revelar: `✅ Son ${total} ${que}. ${explica}`,
    dibujar(ctx, b, p = 1) {
      hoja(ctx, b, sello, { cuadricula: true });
      const lado = Math.min(b.w - 220, b.h - 300), x0 = b.x + (b.w - lado) / 2 + 30, y0 = b.y + (b.h - lado) / 2 + 40;
      escribir(ctx, `¿Cuántos ${que}?`, b.x + b.w / 2 + 30, b.y + 110, { size: 64, color: TINTA, align: 'center', p: clamp(p * 4) });
      ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const visibles = lineas.length * clamp((p - 0.15) / 0.75);
      lineas.forEach(([[ax, ay], [bx, by]], i) => {
        const f = clamp(visibles - i); if (f <= 0) return;
        ctx.beginPath(); ctx.moveTo(x0 + ax * lado, y0 + ay * lado); ctx.lineTo(x0 + (ax + (bx - ax) * f) * lado, y0 + (ay + (by - ay) * f) * lado); ctx.stroke();
      });
      ctx.lineCap = 'butt';
    }
  };
}

const GEN = { error, divide, cuenta };
// Lo que identifica al reto: id, familia (compartida con sus gemelos de otros bancos) y todo lo que se anota al usarlo
// (las capitales, «dato-capital-canada», comparten familia con los videos de capitales: «capital-canada»)
function firma(x) { const familia = familiaDato(x); return { id: x.id, familia, claves: [familia, ...(x.claves || [])] }; }
// Un reto de debate (tipo al azar si no se pide uno). clave: lo que scripts/comentarios.mjs necesita.
// usados: lo que ya salió (vista de scripts/lib/memoria.mjs o un Set); quien lo usa anota d.claves
// Cuántos de ese tipo no han salido en el último mes (con 0, quien arma el video usa otro tipo en vez de repetir)
export function quedanDebate(tipo, usados) {
  const v = comoVista(usados), lista = tipo === 'divide' ? BANCO.divide : tipo === 'error' ? BANCO.datos : Object.values(FIGURAS).flat();
  return lista.filter((x) => !v.reciente(x)).length;
}
export function crearDebate(tipo = azar(TIPOS_DEBATE), usados) {
  const d = GEN[tipo](comoVista(usados));
  d.clave = { modo: 'debate', revelar: d.revelar };
  d.imagen = (opts) => dibujarDebate(d, opts);
  return d;
}

// ---------- dibujo ----------
// Mide y parte un texto en líneas con el tamaño más grande que quepa (como mucho 4 líneas)
function ajustar(ctx, texto, ancho, max, min, fam = MANO, peso = 700, maxLineas = 4) {
  for (let s = max; s >= min; s -= 2) {
    ctx.font = `${peso} ${s}px ${fam}`;
    const palabras = String(texto).split(' '), lineas = [''];
    for (const w of palabras) { const t = lineas.at(-1) ? `${lineas.at(-1)} ${w}` : w; if (ctx.measureText(t).width > ancho && lineas.at(-1)) lineas.push(w); else lineas[lineas.length - 1] = t; }
    if (lineas.length <= maxLineas && lineas.every((l) => ctx.measureText(l).width <= ancho)) return { size: s, lineas };
  }
  ctx.font = `${peso} ${min}px ${fam}`; return { size: min, lineas: [String(texto)] };
}
// Escribe a mano: p (0 a 1) es cuánto del texto ya se escribió (se revela de izquierda a derecha). Devuelve el ancho
function escribir(ctx, texto, x, y, { size = 60, color = TINTA, p = 1, align = 'left', tiza = false, peso = 700 } = {}) {
  ctx.font = `${peso} ${size}px ${MANO}`; const w = ctx.measureText(texto).width;
  if (p <= 0) return w;
  const x0 = align === 'center' ? x - w / 2 : x;
  ctx.save();
  ctx.beginPath(); ctx.rect(x0 - 10, y - size * 1.3, (w + 20) * clamp(p), size * 1.9); ctx.clip();
  ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  if (tiza) { ctx.globalAlpha *= 0.35; ctx.fillText(texto, x0 + 2, y + 2); ctx.globalAlpha /= 0.35; ctx.globalAlpha *= 0.92; }
  ctx.fillText(texto, x0, y);
  ctx.restore();
  return w;
}
// Hoja de cuaderno: renglones azules, margen rojo y agujeros (o cuadriculada)
function hoja(ctx, b, r, { cuadricula = false } = {}) {
  ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.rotate((r() - 0.5) * 0.025); ctx.translate(-(b.x + b.w / 2), -(b.y + b.h / 2));
  ctx.shadowColor = 'rgba(0,0,0,0.38)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#fffdf5'; ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 10); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.save(); ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 10); ctx.clip();
  if (cuadricula) {
    ctx.strokeStyle = 'rgba(70,120,190,0.16)'; ctx.lineWidth = 2;
    for (let x = b.x + 30; x < b.x + b.w; x += 44) { ctx.beginPath(); ctx.moveTo(x, b.y); ctx.lineTo(x, b.y + b.h); ctx.stroke(); }
    for (let y = b.y + 30; y < b.y + b.h; y += 44) { ctx.beginPath(); ctx.moveTo(b.x, y); ctx.lineTo(b.x + b.w, y); ctx.stroke(); }
  } else {
    const paso = Math.round(b.h / 12);
    ctx.strokeStyle = 'rgba(70,120,190,0.35)'; ctx.lineWidth = 2;
    for (let y = b.y + paso * 1.6; y < b.y + b.h - 20; y += paso) { ctx.beginPath(); ctx.moveTo(b.x, y + paso * 0.18); ctx.lineTo(b.x + b.w, y + paso * 0.18); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(214,80,80,0.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x + 120, b.y); ctx.lineTo(b.x + 120, b.y + b.h); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#2b2118';
  for (const f of [0.18, 0.5, 0.82]) { ctx.beginPath(); ctx.arc(b.x + 48, b.y + b.h * f, 17, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
// Pizarrón verde con marco de madera y manchas de tiza
function pizarron(ctx, b, r) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#7a5230'; ctx.beginPath(); ctx.roundRect(b.x - 22, b.y - 22, b.w + 44, b.h + 44, 14); ctx.fill();
  ctx.shadowColor = 'transparent';
  const g = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h); g.addColorStop(0, '#2a4a3a'); g.addColorStop(1, '#1b3328');
  ctx.fillStyle = g; ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.save(); ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip();
  for (let i = 0; i < 14; i++) { ctx.fillStyle = `rgba(255,255,255,${0.025 + r() * 0.035})`; ctx.beginPath(); ctx.ellipse(b.x + r() * b.w, b.y + r() * b.h, 80 + r() * 220, 25 + r() * 60, r() * 3, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  // Repisa con un gis
  ctx.fillStyle = '#6a4626'; ctx.fillRect(b.x - 22, b.y + b.h + 4, b.w + 44, 22);
  ctx.fillStyle = TIZA; ctx.beginPath(); ctx.roundRect(b.x + b.w * 0.7, b.y + b.h - 6, 90, 16, 6); ctx.fill();
  ctx.restore();
}
// Nota adhesiva amarilla, un poco torcida
function postit(ctx, x, y, w, h, lineas, a, r) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x + w / 2, y + h / 2); ctx.rotate(0.06 + (r() - 0.5) * 0.04); ctx.scale(0.9 + 0.1 * a, 0.9 + 0.1 * a); ctx.translate(-(x + w / 2), -(y + h / 2));
  ctx.shadowColor = 'rgba(0,0,0,0.3)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#ffe270'; ctx.fillRect(x, y, w, h); ctx.shadowColor = 'transparent';
  ctx.fillStyle = 'rgba(0,0,0,0.06)'; ctx.fillRect(x, y, w, 36);
  const s = Math.round(h / (lineas.length + 0.9));
  lineas.forEach((l, i) => escribir(ctx, l, x + w / 2, y + 36 + s * (i + 0.95), { size: Math.round(s * 0.78), color: '#2b2118', align: 'center' }));
  ctx.restore();
}
// Fondo de escritorio de madera oscura (imagen y video)
export function escritorio(ctx, W, H) {
  const g = ctx.createLinearGradient(0, 0, W * 0.3, H); g.addColorStop(0, '#4a3322'); g.addColorStop(1, '#22160d');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = rng('mesa');
  for (let i = 0; i < 40; i++) { ctx.strokeStyle = `rgba(255,220,180,${0.02 + r() * 0.03})`; ctx.lineWidth = 2 + r() * 3; const y = r() * H; ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(W * 0.3, y + (r() - 0.5) * 60, W * 0.7, y + (r() - 0.5) * 60, W, y + (r() - 0.5) * 40); ctx.stroke(); }
}
// El gancho arriba: palabras en blanco y las resaltadas en amarillo, el tamaño más grande que quepa en 2 líneas
export function gancho(ctx, partes, { W = 1080, y = 90, max = 92, ancho = W - 120, base = '#ffffff', acento = AMARILLO, sombra = false, parejo = false, fuente = BLACK } = {}) {
  const palabras = partes.flatMap(([t, r]) => t.split(' ').map((w) => ({ w, r })));
  let size = max, lineas;
  for (; size >= 48; size -= 4) {
    ctx.font = `400 ${size}px ${fuente}`; lineas = [[]]; let a = 0;
    for (const p of palabras) { const w = ctx.measureText(`${p.w} `).width; if (a + w > ancho && lineas.at(-1).length) { lineas.push([]); a = 0; } lineas.at(-1).push(p); a += w; }
    if (lineas.length <= 2) break;
  }
  // parejo: dos líneas de largo parecido (que no quede una palabra sola abajo)
  if (parejo && lineas.length === 2) {
    const mide = (l) => ctx.measureText(l.map((p) => p.w).join(' ')).width, todas = lineas.flat();
    const cortes = todas.slice(1).map((_, i) => [todas.slice(0, i + 1), todas.slice(i + 1)]);
    lineas = cortes.sort((a, b) => Math.max(...a.map(mide)) - Math.max(...b.map(mide)))[0];
  }
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  lineas.forEach((l, i) => {
    const total = ctx.measureText(l.map((p) => p.w).join(' ')).width; let x = (W - total) / 2;
    for (const p of l) { if (sombra) { ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.strokeText(p.w, x, y + size * (i + 0.85) * 1.1); }
      ctx.fillStyle = p.r ? acento : base; ctx.fillText(p.w, x, y + size * (i + 0.85) * 1.1); x += ctx.measureText(`${p.w} `).width; }
  });
  return y + size * lineas.length * 1.1;
}
// Imagen para Facebook/Instagram (4:5) o vertical: gancho, la hoja o el pizarrón y una pregunta (sin pedir comentarios)
export function dibujarDebate(d, { W = 1080, H = 1350 } = {}) {
  const cv = createCanvas(W, H), ctx = cv.getContext('2d');
  escritorio(ctx, W, H);
  const top = H > 1500 ? 230 : 60, fin = gancho(ctx, d.gancho, { W, y: top, max: H > 1500 ? 92 : 80 });
  const pie = H > 1500 ? 330 : 150, b = { x: 70, y: fin + 50, w: W - 140, h: H - fin - 50 - pie };
  d.dibujar(ctx, b, 1);
  ctx.font = `400 46px ${BLACK}`; ctx.fillStyle = AMARILLO; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('¿YA LA TIENES?', W / 2, H - pie + 92);
  ctx.font = `500 30px ${SANS}`; ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillText(MARCA + ' · la respuesta, en unas horas en los comentarios', W / 2, H - pie + 140);
  return cv;
}
