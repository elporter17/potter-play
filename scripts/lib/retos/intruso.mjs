// Encuentra el intruso: una cuadrícula de símbolos iguales con uno casi igual escondido. Las filas van numeradas y las
// columnas con letras, así que la respuesta es una coordenada («Fila 4, columna C»). Cada nivel: cuadrícula más grande
// y símbolos más parecidos. Se genera al azar (no se acaba).
import { porAntiguedad } from '../memoria.mjs';

export const id = 'intruso';
export const mezclable = true;
export const conRespuesta = true;
export const formato = {
  titulo: 'Encuentra el intruso',
  corto: 'INTRUSO',
  tema: 'tecnologia',
  n: 7,
  lineas: [{ texto: 'ENCUENTRA', size: 120, color: 'acento' }, { texto: 'EL INTRUSO', size: 120 }, { texto: 'Solo uno es distinto 👀', size: 56, color: 'rgba(255,255,255,0.85)' }],
  iconos: ['🔍', '👀', '🧠', '❓'],
  descripcion: '🔍 Encuentra el intruso: entre muchos símbolos iguales hay uno distinto. ¿En qué fila y columna está? Cada nivel con más casillas y más parecidos.',
  tags: ['retos', 'encuentraelintruso', 'retovisual', 'agilidadmental', 'juegosmentales'],
  cta: '¿Cuántas sacaste? 👀'
};

// [base, intruso] por nivel: del más fácil de ver al más escondido. Ojo: solo pares que se distinguen en la fuente
// (nada de «l» contra «I», que en sans salen iguales). 2026-12-16: fuera también la «O» contra el cero: en esta fuente
// y a este tamaño salen idénticos (no había diferencia real que encontrar).
const PARES = [
  [['64', '46'], ['b', 'd'], ['p', 'q'], ['M', 'N'], ['E', 'F'], ['25', '52'], ['SOL', 'SAL'], ['W', 'V']],
  [['8', 'B'], ['HEAD', 'HE4D'], ['S', '5'], ['Z', '2'], ['mn', 'nm'], ['21', '12'], ['O', 'Q'], ['GO', 'CO']],
  [['m', 'rn'], ['W', 'VV'], ['d', 'cl'], ['808', '868'], ['HOLA', 'HCLA'], ['123', '132'], ['EF', 'FE'], ['Ñ', 'N']],
  [['525', '552'], ['pqp', 'pqq'], ['dbd', 'dbb'], ['MNM', 'MMN'], ['E3E', 'E3F'], ['696', '669'], ['B8B', 'B88']],
  [['8B8', '8BB'], ['bdb', 'bdd'], ['5S5', '5SS'], ['OQO', 'OOO'], ['rnr', 'rmr'], ['696', '699'], ['nmn', 'nnn']]
];
// columnas × filas por nivel
const TAM = [[7, 9], [8, 10], [8, 11], [9, 11], [10, 12]];
const LETRAS = 'ABCDEFGHIJ';
const coord = (f, c) => `Fila ${f + 1}, columna ${LETRAS[c]}`;

export function crear(nivel, usados, h) {
  const nv = Math.min(4, nivel), [cols, filas] = TAM[nv];
  const par = porAntiguedad(PARES[nv].map((p) => ({ id: p.join('|'), p })), usados)[0].p;
  const f = h.entre(0, filas - 1), c = h.entre(0, cols - 1);
  // Dos coordenadas cerca de la buena (vecinas), distintas y dentro de la cuadrícula
  const vecinas = h.mezclar([[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1], [0, 2], [2, 0], [0, -2], [-2, 0]])
    .map(([df, dc]) => [f + df, c + dc]).filter(([a, b]) => a >= 0 && a < filas && b >= 0 && b < cols);
  const ops = h.mezclar([[f, c], vecinas[0], vecinas[1]]);
  const opciones = ops.map(([a, b]) => coord(a, b));
  return {
    id: par.join('|'), piensa: [6, 6.5, 6.5, 7, 7.5][nv],
    pregunta: '¿Dónde está el intruso?',
    opciones, respuesta: ops.findIndex(([a, b]) => a === f && b === c),
    resp: `${coord(f, c)} (${par[1]})`,
    datos: { cols, filas, base: par[0], intruso: par[1], f, c }
  };
}

export function dibujar(ctx, e, lt, A) {
  const { W, font, SANS, caja, back, ease, escala, alfa, VERDE } = A, d = e.datos;
  alfa(ctx, ease(lt / 0.3));
  ctx.font = font(400, 58, A.BLACK); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(e.pregunta, W / 2, 418);
  alfa(ctx, 1);
  // Cuadrícula: encabezado de letras arriba y números a la izquierda; ocupa de y 462 a 1140
  const etq = 64, x0 = 50 + etq, ancho = W - 100 - etq, top = 462, cab = 46, alto = 1140 - top - cab;
  const cw = ancho / d.cols, ch = Math.min(78, alto / d.filas), y0 = top + cab + (alto - ch * d.filas) / 2;
  // Tamaño de letra igual para todos: que quepan base e intruso
  let k = Math.min(ch * 0.66, 58); ctx.font = font(700, k, SANS);
  while (Math.max(ctx.measureText(d.base).width, ctx.measureText(d.intruso).width) > cw - 12 && k > 18) { k -= 1; ctx.font = font(700, k, SANS); }
  const ap = ease((lt - 0.1) / 0.4);
  alfa(ctx, ap);
  caja(ctx, x0 - 6, y0 - 6, ancho + 12, ch * d.filas + 12, 18, 'rgba(0,0,0,0.30)', 'rgba(255,255,255,0.25)', 3);
  // Rayas alternas para seguir las filas con la vista
  for (let f = 0; f < d.filas; f += 2) { ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(x0, y0 + f * ch, ancho, ch); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = font(800, Math.min(40, cw * 0.5), SANS); ctx.fillStyle = e.tema.acento;
  for (let c = 0; c < d.cols; c++) ctx.fillText(LETRAS[c], x0 + (c + 0.5) * cw, y0 - cab / 2 - 4);
  ctx.font = font(800, Math.min(38, ch * 0.6), SANS);
  for (let f = 0; f < d.filas; f++) ctx.fillText(String(f + 1), x0 - etq / 2 - 6, y0 + (f + 0.5) * ch);
  ctx.font = font(700, k, SANS); ctx.fillStyle = '#fff';
  for (let f = 0; f < d.filas; f++) for (let c = 0; c < d.cols; c++) {
    ctx.fillText(f === d.f && c === d.c ? d.intruso : d.base, x0 + (c + 0.5) * cw, y0 + (f + 0.5) * ch + 2);
  }
  // Si no es modo difícil, al revelar se marca la casilla del intruso
  if (lt >= e.piensa && !e.ocultar) {
    const s = back((lt - e.piensa) / 0.3);
    ctx.lineWidth = 7; ctx.strokeStyle = VERDE; ctx.beginPath();
    ctx.ellipse(x0 + (d.c + 0.5) * cw, y0 + (d.f + 0.5) * ch, cw * 0.55 * s, ch * 0.62 * s, 0, 0, Math.PI * 2); ctx.stroke();
  }
  alfa(ctx, 1);
  // Opciones en una fila de tres (y 1160 a 1270)
  const revela = lt >= e.piensa && !e.ocultar, w = (W - 100 - 40) / 3, yb = 1160, hb = 108;
  e.opciones.forEach((op, i) => {
    const ok = i === e.respuesta, s = back((lt - 0.3 - i * 0.08) / 0.35); if (s <= 0.01) return;
    const x = 50 + i * (w + 20);
    alfa(ctx, revela && !ok ? 0.3 : 1);
    escala(ctx, s * (revela && ok ? 1.05 : 1), x + w / 2, yb + hb / 2, () => {
      caja(ctx, x, yb, w, hb, 30, revela && ok ? VERDE : 'rgba(255,255,255,0.16)', revela && ok ? '#fff' : 'rgba(255,255,255,0.3)', 3);
      // Dos renglones fijos: «A) Fila 11» y «columna D» (en uno solo no cabe con filas de dos cifras)
      const [l1, l2] = op.split(', ');
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = font(800, 42, SANS); ctx.fillText(`${'ABC'[i]}) ${l1}`, x + w / 2, yb + hb * 0.32);
      ctx.font = font(600, 36, SANS); ctx.fillText(l2, x + w / 2, yb + hb * 0.72);
    });
  });
  alfa(ctx, 1);
}
