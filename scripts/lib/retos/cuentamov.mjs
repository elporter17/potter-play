// Cuenta los que se mueven (2026-12-14): emojis parecidos rebotan por el panel unos segundos; hay que contar solo
// uno de ellos. Después cae una cortina 🙈, sale la pregunta con tres números y, al final del reloj, la cortina sube y
// cada uno de los buscados se numera con una nota que sube (revelaEnRonda). Cada nivel con más emojis, más rápidos y
// más parecidos. Movimiento determinista (rebote en un rectángulo, fórmula cerrada).
import { porAntiguedad } from '../memoria.mjs';

export const id = 'cuentamov';
export const mezclable = true;
export const conRespuesta = true;
export const formato = {
  titulo: 'Cuenta los que se mueven',
  corto: 'CUENTA LOS QUE SE MUEVEN',
  tema: 'emojis',
  n: 4, sinRepaso: true,
  lineas: [{ texto: '¿CUÁNTOS', size: 140, color: 'acento' }, { texto: 'HAY? 🐟', size: 150 }, { texto: 'Cuéntalos mientras se mueven 👀', size: 52, color: 'rgba(255,255,255,0.85)' }],
  iconos: ['🐟', '🐠', '🐡', '👀'],
  descripcion: '🐟 Cuenta los que se mueven: los emojis rebotan unos segundos y luego se esconden. ¿Cuántos había? Cada nivel más rápido.',
  tags: ['retos', 'atencion', 'contar', 'retovisual', 'juegosmentales']
};

// [buscado, parecidos…] por dificultad
// Dificultad (2026-12-15, con la vara del escondido nuevo): siempre emojis casi iguales, muchos y rápidos
const GRUPOS = [
  [['🐟', '🐠', '🐡'], ['🍓', '🍒', '🍎'], ['🔴', '🟠', '🟣']],
  [['🐟', '🐠', '🐡'], ['🔴', '🟠', '🟣'], ['🐥', '🐤', '🐔']],
  [['🐥', '🐤', '🐣'], ['🟠', '🟡', '🟤'], ['🍊', '🍑', '🍋']],
  // 2026-12-16 (dueño): fuera las caritas 😀😃😄 y 🙂😊☺️, que en movimiento son idénticas. La dificultad sale de
  // cuántos son y qué tan rápido van, no de emojis que no se pueden distinguir
  [['🐥', '🐤', '🐣'], ['🟠', '🟡', '🟤'], ['🐝', '🐞', '🪲']],
  [['🐥', '🐤', '🐣'], ['🍊', '🍑', '🍋'], ['🐝', '🐞', '🪲']]
];
const NIVELES = [
  { total: 14, buscados: [5, 7], vel: 340, mover: 4.5 },
  { total: 15, buscados: [6, 8], vel: 380, mover: 4.5 },
  { total: 17, buscados: [6, 9], vel: 420, mover: 4.5 },
  { total: 18, buscados: [7, 9], vel: 460, mover: 4.5 },
  { total: 20, buscados: [7, 9], vel: 500, mover: 4.5 }
];
const BX = [205, 875], BY = [505, 795], INICIO = 0.5, CORTINA = 0.35, PIENSA = 3.5, SUBE = 0.4, PASO = 0.2, TAM = 70;

const rebote = (v, a, b) => { const L = b - a, m = (((v - a) % (2 * L)) + 2 * L) % (2 * L); return a + (m <= L ? m : 2 * L - m); };

export function crear(nivel, usados, h) {
  const nv = Math.min(4, nivel), L = NIVELES[nv];
  const { g } = porAntiguedad(GRUPOS[nv].map((x) => ({ id: x[0] + nv, g: x })), usados)[0];
  const n = h.entre(L.buscados[0], L.buscados[1]);
  // Lugares de salida repartidos en una rejilla (sin encimarse al empezar) y direcciones al azar
  const celdas = h.mezclar([...Array(20).keys()]).slice(0, L.total);
  const tipos = h.mezclar([...Array(L.total)].map((_, i) => (i < n ? 0 : 1 + (i % (g.length - 1)))));
  const cosas = celdas.map((c, i) => {
    const a = Math.random() * Math.PI * 2, v = L.vel * (0.75 + Math.random() * 0.5);
    return { x0: BX[0] + ((c % 5) + 0.5) * (BX[1] - BX[0]) / 5, y0: BY[0] + (Math.floor(c / 5) + 0.5) * (BY[1] - BY[0]) / 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: tipos[i] };
  });
  const finMov = INICIO + L.mover, relojDesde = +(finMov + CORTINA).toFixed(2), piensa = +(relojDesde + PIENSA).toFixed(2);
  // Opciones: la buena y dos cerca (±1, ±2)
  const cerca = h.mezclar([-2, -1, 1, 2].filter((d) => n + d > 0)).slice(0, 2), ops = h.mezclar([n, ...cerca.map((d) => n + d)]);
  const sonidos = [[0, 'whoosh'], [0.1, 'pop'], [finMov, 'whoosh'], [relojDesde, 'pop'], [piensa - 3, 'tock'], [piensa - 2, 'tick'], [piensa - 1, 'tick'], [piensa, 'whoosh']];
  for (let i = 0; i < n; i++) sonidos.push([+(piensa + SUBE + i * PASO).toFixed(2), 'nota', 60 + [0, 2, 4, 5, 7, 9, 11, 12, 14][i], 0.18]);
  sonidos.push([piensa + SUBE + n * PASO, 'tada']);
  return {
    id: g[0] + nv, piensa, relojDesde, fijo: true, finExtra: SUBE + n * PASO + 1.3, revelaEnRonda: true,
    sello: `¡ERAN ${n}!`, selloTras: SUBE + n * PASO, pregunta: `¿Cuántos ${g[0]} había?`, opciones: ops.map(String), respuesta: ops.indexOf(n),
    resp: `${n} ${g[0]}`, datos: { g, cosas, finMov, n }, sonidos
  };
}

export function dibujar(ctx, e, lt, A) {
  const { W, font, BLACK, back, clamp } = A, d = e.datos, revela = lt >= e.piensa, rt = lt - e.piensa;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const antes = lt < d.finMov, cambia = back((lt - d.finMov) / 0.35);
  if (antes) A.entrar(ctx, lt / 0.3, () => { ctx.font = font(400, 62, BLACK); ctx.fillStyle = '#fff'; ctx.fillText(`Cuenta solo los ${d.g[0]}`, W / 2, 400); }, { dy: -30 });
  else if (cambia > 0.01) A.escala(ctx, cambia, W / 2, 400, () => { ctx.font = font(400, 62, BLACK); ctx.fillStyle = e.tema.acento; ctx.fillText(e.pregunta, W / 2, 400); });
  A.caja(ctx, 150, 455, W - 300, 390, 36, 'rgba(0,0,0,0.35)', 'rgba(255,255,255,0.15)', 3);
  // Posición: se mueven hasta finMov y quedan quietos (así la revelación muestra dónde estaban)
  const tm = clamp(lt, INICIO, d.finMov) - INICIO;
  ctx.save(); ctx.beginPath(); ctx.roundRect(150, 455, W - 300, 390, 36); ctx.clip();
  let k = 0; const badges = [];
  // Primero los otros y encima los buscados, para que ninguno quede tapado
  const orden = d.cosas.map((c, i) => [c, i, c.t === 0 ? k++ : -1]).sort((a, b) => (a[0].t === 0) - (b[0].t === 0));
  orden.forEach(([c, i, num]) => {
    const x = rebote(c.x0 + c.vx * tm, BX[0], BX[1]), y = rebote(c.y0 + c.vy * tm, BY[0], BY[1]), s = back((lt - 0.05 - i * 0.025) / 0.3);
    const giro = antes ? Math.sin(lt * 5 + i) * 0.15 : 0;
    // Los buscados se numeran uno tras otro al revelar
    const tNum = SUBE + num * PASO, marcado = revela && num >= 0 && rt >= tNum;
    const otro = revela && c.t !== 0 ? 0.35 : 1;
    if (s <= 0.01) return;
    A.alfa(ctx, otro);
    ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.scale(s * (marcado ? 1 + 0.25 * A.campana(clamp((rt - tNum) / 0.3)) : 1), s);
    A.emoji(ctx, d.g[c.t], 0, 0, TAM); ctx.restore();
    A.alfa(ctx, 1);
    if (marcado) badges.push({ x, y, num, tNum });
  });
  // Las placas van encima de todo (si no, un emoji vecino las tapa)
  badges.forEach(({ x, y, num, tNum }) => {
    {
      const p = back((rt - tNum) / 0.25);
      A.escala(ctx, p, x + 34, y - 34, () => {
        ctx.beginPath(); ctx.arc(x + 34, y - 34, 26, 0, Math.PI * 2); ctx.fillStyle = A.VERDE; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke();
        ctx.font = font(700, 30, BLACK); ctx.fillStyle = '#fff'; ctx.fillText(String(num + 1), x + 34, y - 32);
      });
    }
  });
  // Cortina: baja al terminar el movimiento y sube al revelar
  const baja = A.suave((lt - d.finMov) / CORTINA), sube = revela ? A.suave(rt / SUBE) : 0, alto = 390 * baja * (1 - sube);
  if (alto > 1) {
    const g = ctx.createLinearGradient(0, 455, 0, 455 + alto); g.addColorStop(0, '#2b1f4a'); g.addColorStop(1, '#4a2f7a');
    ctx.fillStyle = g; ctx.fillRect(150, 455, W - 300, alto);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; for (let x = 170; x < W - 150; x += 60) ctx.fillRect(x, 455, 18, alto);
    if (alto > 300) { A.emoji(ctx, '🙈', W / 2, 455 + alto / 2 - 20, 120 + 8 * Math.sin(lt * 4)); }
  }
  ctx.restore();
  if (revela && rt > SUBE + d.n * PASO) A.chispas(ctx, W / 2, 650, rt - SUBE - d.n * PASO, { n: 20, semilla: (e.idx || 0) + 7 });
  if (!antes) A.botones(ctx, { ...e, ocultar: false, piensa: e.piensa + SUBE + d.n * PASO - d.finMov + 0.1 }, lt - d.finMov + 0.1, 900, { alto: 110, sep: 130 });
}
