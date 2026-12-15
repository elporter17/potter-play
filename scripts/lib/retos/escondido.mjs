// Encuentra el 🐼 (2026-12-14): una cuadrícula de emojis casi iguales que se bambolean, y uno distinto escondido. Al
// final del reloj la cámara hace zoom al distinto y lo marca (revelaEnRonda, también en modo difícil). Cada nivel con
// más emojis y parejas más parecidas. Se genera al azar.
export const id = 'escondido';
export const mezclable = true;
export const conRespuesta = true;
export const formato = {
  titulo: 'Encuentra el distinto',
  corto: 'ENCUENTRA EL DISTINTO',
  tema: 'animales',
  n: 5, sinRepaso: true,
  lineas: [{ texto: 'ENCUENTRA', size: 140, color: 'acento' }, { texto: 'EL 🐼', size: 170 }, { texto: 'Solo hay uno escondido 👀', size: 56, color: 'rgba(255,255,255,0.85)' }],
  iconos: ['🐻', '🐻', '🐼', '🐻', '🔎'],
  descripcion: '🔎 Encuentra el distinto: solo hay uno escondido y cada nivel es más difícil. ¿Cuántos encuentras antes de que se acabe el tiempo?',
  tags: ['retos', 'encuentraeldistinto', 'retovisual', 'atencion', 'juegosmentales']
};

// [el que se busca, el que se repite] por dificultad
const PAREJAS = [
  [['🐼', '🐻'], ['🍊', '🍑'], ['🐸', '🐢'], ['🌝', '🌞']],
  [['🐨', '🐻'], ['🐯', '🦁'], ['🍋', '🍌'], ['🐬', '🐳']],
  [['😃', '😄'], ['🐱', '😺'], ['🐟', '🐠'], ['🍏', '🍐']],
  [['😀', '😃'], ['🙂', '😊'], ['🌕', '🌝'], ['🐌', '🐚']],
  [['😄', '😁'], ['😐', '😑'], ['🕐', '🕑'], ['🔅', '🔆']]
];
const NIVELES = [{ cols: 6, filas: 7, piensa: 6 }, { cols: 7, filas: 8, piensa: 6.5 }, { cols: 7, filas: 9, piensa: 6.5 }, { cols: 8, filas: 10, piensa: 7 }, { cols: 9, filas: 11, piensa: 7 }];
const X0 = 80, Y0 = 470, ANCHO = 920, ALTO = 800, ZOOM = 0.7, FIN = 2.2;

export function crear(nivel, usados, h) {
  const nv = Math.min(4, nivel), L = NIVELES[nv];
  let par, k = 0; do { par = h.azar(PAREJAS[nv]); } while (usados.has(par.join('')) && ++k < 10);
  const celda = h.entre(0, L.cols * L.filas - 1), fila = Math.floor(celda / L.cols), col = celda % L.cols;
  const piensa = L.piensa;
  const sonidos = [[0, 'whoosh'], [0.1, 'pop'], [piensa - 3, 'tock'], [piensa - 2, 'tick'], [piensa - 1, 'tick'], [piensa, 'whoosh'], [piensa + ZOOM, 'bien']];
  return {
    id: par.join(''), piensa, fijo: true, finExtra: FIN, revelaEnRonda: true, sello: '¡AQUÍ ESTÁ!', selloTras: ZOOM,
    pregunta: `Encuentra el ${par[0]}`, resp: `${par[0]}: fila ${fila + 1}, columna ${col + 1}`,
    datos: { par, cols: L.cols, filas: L.filas, celda }, sonidos
  };
}

export function dibujar(ctx, e, lt, A) {
  const { W, font, BLACK, back, clamp } = A, d = e.datos, cw = ANCHO / d.cols, ch = ALTO / d.filas, size = Math.min(cw, ch) * 0.78;
  const revela = lt >= e.piensa, rt = lt - e.piensa;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  A.entrar(ctx, lt / 0.3, () => { ctx.font = font(400, 66, BLACK); ctx.fillStyle = '#fff'; ctx.fillText(e.pregunta, W / 2, 405); }, { dy: -30 });
  const tc = d.celda % d.cols, tf = Math.floor(d.celda / d.cols), tx = X0 + (tc + 0.5) * cw, ty = Y0 + (tf + 0.5) * ch;
  // Zoom al distinto: lo acerca al centro del panel
  const z = revela ? 1 + 1.6 * A.suave(rt / ZOOM) : 1, cx = X0 + ANCHO / 2, cy = Y0 + ALTO / 2;
  const hx = A.lerp(tx, cx, revela ? A.suave(rt / ZOOM) : 0), hy = A.lerp(ty, cy, revela ? A.suave(rt / ZOOM) : 0);
  A.caja(ctx, X0 - 20, Y0 - 20, ANCHO + 40, ALTO + 40, 34, 'rgba(255,255,255,0.92)', 'rgba(0,0,0,0.2)', 4);
  ctx.save(); ctx.beginPath(); ctx.roundRect(X0 - 16, Y0 - 16, ANCHO + 32, ALTO + 32, 30); ctx.clip();
  A.zoom(ctx, z, tx, ty, () => {
    for (let i = 0; i < d.cols * d.filas; i++) {
      const c = i % d.cols, f = Math.floor(i / d.cols), x = X0 + (c + 0.5) * cw, y = Y0 + (f + 0.5) * ch;
      // Entran en ola desde arriba y se bambolean un poco (cada uno a su ritmo)
      const s = back((lt - 0.05 - (c + f) * 0.025) / 0.3); if (s <= 0.01) continue;
      const giro = Math.sin(lt * 2.2 + i * 1.7) * 0.12;
      ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.scale(s, s);
      A.emoji(ctx, i === d.celda ? d.par[0] : d.par[1], 0, 0, size); ctx.restore();
    }
  }, hx, hy);
  ctx.restore();
  if (revela) {
    // Foco y aro alrededor del distinto (ya en su lugar con zoom)
    const u = A.suave(rt / ZOOM), r = size * z * 0.62;
    A.foco(ctx, hx, hy, r + 30, { oscuro: 0.55 * u });
    if (rt >= ZOOM * 0.8) {
      ctx.lineWidth = 10; ctx.strokeStyle = A.VERDE; ctx.beginPath(); ctx.arc(hx, hy, r + 14 + 6 * Math.sin(lt * 8), 0, Math.PI * 2); ctx.stroke();
      A.revelar(ctx, rt - ZOOM, hx, hy, { color: A.VERDE, semilla: (e.idx || 0) + 5, confetiN: 40, fuerza: 0.9 });
    }
  }
}
