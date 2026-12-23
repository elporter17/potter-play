// Encuentra el distinto (2026-12-14, rehecho 2026-12-15 tras el comentario del dueño: «demasiado fácil, no con
// emojis»). Todo dibujado con canvas y con diferencias sutiles de verdad. Una ronda por tipo, de menos a más:
//   1 letras que se confunden (b/d, q/p, 6/9, O/Q, 8/B, rn/m, E/F), un poco giradas
//   2 un detalle mínimo (reloj con una aguja movida, cara sin una ceja, engranaje con un diente de más, flecha girada)
//   3 color casi igual (la diferencia baja si se repite)
//   4 una pieza en espejo entre piezas giradas
//   5 la más difícil: detalle más chico (reloj, cara o flecha) en cuadrícula 8 × 12 y menos tiempo
// Todas las celdas «respiran» (laten un poco, cada una a su ritmo) para que el ojo tenga que trabajar. Al final del
// reloj, zoom al distinto con foco y aro (revelaEnRonda: también en modo difícil).
export const id = 'escondido';
export const mezclable = true;
export const conRespuesta = true;
export const formato = {
  titulo: 'Encuentra el distinto',
  corto: 'ENCUENTRA EL DISTINTO',
  tema: 'matematicas',
  n: 5, nClasico: 4, sinRepaso: true,
  lineas: [{ texto: 'ENCUENTRA', size: 140, color: 'acento' }, { texto: 'EL DISTINTO', size: 116 }, { texto: 'Solo uno es diferente. ¿Lo ves? 👁️', size: 52, color: 'rgba(255,255,255,0.85)' }],
  iconos: ['🔎', '👁️'],
  descripcion: '🔎 Encuentra el distinto: letras que se confunden, un detalle mínimo, un color casi igual, una pieza en espejo. Cada nivel más difícil y con menos tiempo.',
  tags: ['retos', 'encuentraeldistinto', 'retovisual', 'atencion', 'juegosmentales']
};

const LETRAS = [['d', 'b'], ['p', 'q'], ['9', '6'], ['Q', 'O'], ['B', '8'], ['m', 'rn'], ['F', 'E']];
const DETALLES = ['reloj', 'cara', 'engranaje', 'flecha'];
const RONDAS = [
  { tipo: 'letras', cols: 7, filas: 9, piensa: 8.5 },
  { tipo: 'detalle', cols: 7, filas: 10, piensa: 8, fino: 1 },
  { tipo: 'color', cols: 8, filas: 11, piensa: 7.5 },
  { tipo: 'espejo', cols: 6, filas: 8, piensa: 7.5 },
  { tipo: 'detalle', cols: 8, filas: 12, piensa: 6.5, fino: 0.55, sin: ['engranaje'] }
];
const X0 = 80, Y0 = 470, ANCHO = 920, ALTO = 800, ZOOM = 0.7, FIN = 2.2;
const TINTA = '#1d2233', PAPEL = '#f4f1e8';

let ronda = 0;
export function variante() { ronda = 0; return {}; }

export function crear(nivel, usados, h) {
  const R = RONDAS[Math.min(ronda++, RONDAS.length - 1)], total = R.cols * R.filas;
  const celda = h.entre(0, total - 1), fila = Math.floor(celda / R.cols), col = celda % R.cols;
  const datos = { tipo: R.tipo, cols: R.cols, filas: R.filas, celda, semilla: h.entre(1, 9999) };
  let pregunta, que;
  if (R.tipo === 'letras') {
    let par, k = 0; do { par = h.azar(LETRAS); } while (usados.has(par.join('')) && ++k < 10);
    datos.par = par; pregunta = `Encuentra la «${par[0]}»`; que = `la ${par[0]}`;
  } else if (R.tipo === 'detalle') {
    let det, k = 0; const lista = DETALLES.filter((x) => !(R.sin || []).includes(x));
    do { det = h.azar(lista); } while (usados.has(det) && ++k < 10);
    datos.det = det; datos.fino = R.fino;
    pregunta = { reloj: 'Encuentra el reloj distinto', cara: 'Encuentra la cara distinta', engranaje: 'Encuentra el engranaje distinto', flecha: 'Encuentra la flecha distinta' }[det];
    que = { reloj: 'el reloj con otra hora', cara: 'la cara sin una ceja', engranaje: 'el engranaje con un diente de más', flecha: 'la flecha girada' }[det];
  } else if (R.tipo === 'color') {
    datos.hue = h.entre(0, 359); datos.delta = 4; pregunta = 'Encuentra el color distinto'; que = 'el cuadro un poco más claro';
  } else {
    datos.giros = [...Array(total)].map(() => h.entre(0, 3)); pregunta = 'Encuentra la pieza en espejo'; que = 'la pieza volteada';
  }
  const piensa = R.piensa;
  const sonidos = [[0, 'whoosh'], [0.1, 'pop'], [piensa - 3, 'tock'], [piensa - 2, 'tick'], [piensa - 1, 'tick'], [piensa, 'whoosh'], [piensa + ZOOM, 'bien']];
  return {
    id: datos.par ? datos.par.join('') : datos.det || R.tipo, piensa, fijo: true, finExtra: FIN, revelaEnRonda: true,
    sello: '¡AQUÍ ESTÁ!', selloTras: ZOOM, pregunta, resp: `${que}: fila ${fila + 1}, columna ${col + 1}`, datos, sonidos
  };
}

// Pseudoazar por celda (fijo en todos los cuadros)
const azar = (s, i, k = 0) => { const x = Math.sin(s * 12.9898 + i * 78.233 + k * 37.719) * 43758.5453; return x - Math.floor(x); };

// ---------- figuras (centradas en 0,0, de tamaño s) ----------
function letra(ctx, A, t, s) {
  ctx.font = A.font(400, s * 0.82, A.BLACK); ctx.fillStyle = TINTA; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(t, 0, s * 0.04);
}
function reloj(ctx, s, distinto, fino) {
  const r = s * 0.44; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = s * 0.06; ctx.strokeStyle = TINTA; ctx.stroke();
  for (let k = 0; k < 12; k += 3) { const a = k * Math.PI / 6; ctx.beginPath(); ctx.moveTo(Math.sin(a) * r * 0.78, -Math.cos(a) * r * 0.78); ctx.lineTo(Math.sin(a) * r * 0.92, -Math.cos(a) * r * 0.92); ctx.lineWidth = s * 0.04; ctx.stroke(); }
  // 10:10; el distinto marca 10:15 (o 10:12 si es fino)
  const min = distinto ? (fino < 1 ? 12 : 15) : 10, aM = min / 60 * Math.PI * 2, aH = (10 + min / 60) / 12 * Math.PI * 2;
  ctx.lineWidth = s * 0.06; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(aH) * r * 0.5, -Math.cos(aH) * r * 0.5); ctx.stroke();
  ctx.lineWidth = s * 0.045; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(aM) * r * 0.78, -Math.cos(aM) * r * 0.78); ctx.stroke();
}
function cara(ctx, s, distinto, fino) {
  const r = s * 0.44;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = '#ffd34d'; ctx.fill(); ctx.lineWidth = s * 0.05; ctx.strokeStyle = TINTA; ctx.stroke();
  ctx.fillStyle = TINTA;
  for (const x of [-0.16, 0.16]) { ctx.beginPath(); ctx.arc(x * s, -0.05 * s, s * 0.045, 0, Math.PI * 2); ctx.fill(); }
  ctx.lineCap = 'round'; ctx.lineWidth = s * 0.04;
  ctx.beginPath(); ctx.arc(0, 0.02 * s, s * 0.2, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  // Cejas: el distinto no tiene la izquierda (si es fino, la tiene más corta)
  for (const x of [-0.16, 0.16]) {
    if (distinto && x < 0 && fino >= 1) continue;
    const w = distinto && x < 0 ? 0.035 : 0.08;
    ctx.beginPath(); ctx.moveTo((x - w) * s, -0.17 * s); ctx.lineTo((x + w) * s, -0.19 * s); ctx.stroke();
  }
}
function engranaje(ctx, s, distinto) {
  const n = distinto ? 11 : 10, r1 = s * 0.45, r0 = s * 0.34;
  ctx.beginPath();
  for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2, d = Math.PI / n;
    for (const [aa, rr] of [[a - d * 0.55, r0], [a - d * 0.35, r1], [a + d * 0.35, r1], [a + d * 0.55, r0]]) ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
  }
  ctx.closePath(); ctx.fillStyle = '#9aa6b8'; ctx.fill(); ctx.lineWidth = s * 0.035; ctx.strokeStyle = TINTA; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, s * 0.12, 0, Math.PI * 2); ctx.fillStyle = PAPEL; ctx.fill(); ctx.stroke();
}
function flecha(ctx, s, distinto, fino) {
  ctx.save(); ctx.rotate(-Math.PI / 4 + (distinto ? (fino < 1 ? 0.14 : 0.21) : 0));
  ctx.beginPath(); ctx.moveTo(s * 0.42, 0); ctx.lineTo(s * 0.08, -s * 0.26); ctx.lineTo(s * 0.08, -s * 0.1); ctx.lineTo(-s * 0.4, -s * 0.1);
  ctx.lineTo(-s * 0.4, s * 0.1); ctx.lineTo(s * 0.08, s * 0.1); ctx.lineTo(s * 0.08, s * 0.26); ctx.closePath();
  ctx.fillStyle = '#3d7bf2'; ctx.fill(); ctx.lineWidth = s * 0.03; ctx.strokeStyle = TINTA; ctx.stroke(); ctx.restore();
}
// Pieza asimétrica (como una L con un punto); el distinto es su espejo
function pieza(ctx, s, giro, espejo) {
  const u = s * 0.24;
  ctx.save(); ctx.rotate(giro * Math.PI / 2); if (espejo) ctx.scale(-1, 1);
  ctx.beginPath();
  for (const [cx, cy] of [[-1, -1.5], [-1, -0.5], [-1, 0.5], [0, 0.5], [1, 0.5]]) ctx.rect(cx * u - u / 2, cy * u, u, u);
  ctx.fillStyle = '#e8574a'; ctx.fill(); ctx.lineWidth = s * 0.03; ctx.strokeStyle = TINTA; ctx.stroke();
  ctx.beginPath(); ctx.arc(u * 0.5, -u * 0.9, u * 0.32, 0, Math.PI * 2); ctx.fillStyle = TINTA; ctx.fill();
  ctx.restore();
}

function figura(ctx, A, d, i, s) {
  const dist = i === d.celda;
  if (d.tipo === 'letras') return letra(ctx, A, d.par[dist ? 0 : 1], s);
  if (d.tipo === 'color') {
    const l = 52 + (dist ? d.delta : 0);
    ctx.beginPath(); ctx.roundRect(-s * 0.4, -s * 0.4, s * 0.8, s * 0.8, s * 0.14); ctx.fillStyle = `hsl(${d.hue}, 62%, ${l}%)`; ctx.fill(); return;
  }
  if (d.tipo === 'espejo') return pieza(ctx, s, d.giros[i], dist);
  return { reloj, cara, engranaje, flecha }[d.det](ctx, s, dist, d.fino);
}

export function dibujar(ctx, e, lt, A) {
  const { W, font, BLACK, back } = A, d = e.datos, cw = ANCHO / d.cols, ch = ALTO / d.filas, s = Math.min(cw, ch) * 0.86;
  const revela = lt >= e.piensa, rt = lt - e.piensa;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  A.entrar(ctx, lt / 0.3, () => { ctx.font = font(400, 62, BLACK); ctx.fillStyle = '#fff'; ctx.fillText(e.pregunta, W / 2, 405); }, { dy: -30 });
  const tc = d.celda % d.cols, tf = Math.floor(d.celda / d.cols), tx = X0 + (tc + 0.5) * cw, ty = Y0 + (tf + 0.5) * ch;
  // Zoom al distinto: lo acerca al centro del panel
  const u = revela ? A.suave(rt / ZOOM) : 0, z = 1 + 1.9 * u, cx = X0 + ANCHO / 2, cy = Y0 + ALTO / 2;
  const hx = A.lerp(tx, cx, u), hy = A.lerp(ty, cy, u);
  A.caja(ctx, X0 - 20, Y0 - 20, ANCHO + 40, ALTO + 40, 34, PAPEL, 'rgba(0,0,0,0.25)', 4);
  ctx.save(); ctx.beginPath(); ctx.roundRect(X0 - 16, Y0 - 16, ANCHO + 32, ALTO + 32, 30); ctx.clip();
  A.zoom(ctx, z, tx, ty, () => {
    for (let i = 0; i < d.cols * d.filas; i++) {
      const c = i % d.cols, f = Math.floor(i / d.cols), x = X0 + (c + 0.5) * cw, y = Y0 + (f + 0.5) * ch;
      const sc = back((lt - 0.05 - (c + f) * 0.02) / 0.3); if (sc <= 0.01) continue;
      // Respiran: cada una late un poco a su ritmo; las letras además van algo giradas
      const late = 1 + 0.045 * Math.sin(lt * (1.6 + azar(d.semilla, i) * 0.8) + azar(d.semilla, i, 1) * 6.28);
      const giro = d.tipo === 'letras' ? (azar(d.semilla, i, 2) - 0.5) * 0.4 : 0;
      ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.scale(sc * late, sc * late); figura(ctx, A, d, i, s); ctx.restore();
    }
  }, hx, hy);
  ctx.restore();
  if (revela) {
    const r = s * z * 0.62;
    A.foco(ctx, hx, hy, r + 30, { oscuro: 0.6 * u });
    if (rt >= ZOOM * 0.8) {
      ctx.lineWidth = 10; ctx.strokeStyle = A.VERDE; ctx.beginPath(); ctx.arc(hx, hy, r + 14 + 6 * Math.sin(lt * 8), 0, Math.PI * 2); ctx.stroke();
      A.revelar(ctx, rt - ZOOM, hx, hy, { color: A.VERDE, semilla: (e.idx || 0) + 5, confetiN: 40, fuerza: 0.9 });
    }
  }
}
