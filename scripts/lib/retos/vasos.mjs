// Sigue la bolita: vasos rojos de trilero; se levanta uno, se ve la bolita y se cruzan en arcos (uno por arriba y otro
// por abajo). Cada nivel con más vasos, más cambios y más rápido; en el GOD hay cambios dobles al mismo tiempo.
// Todo el movimiento sale de e.datos (la lista de cambios), así cada cuadro es determinista y la respuesta es la real.
export const id = 'vasos';
export const mezclable = true;
export const conRespuesta = true;
export const formato = {
  titulo: 'Sigue la bolita',
  corto: 'SIGUE LA BOLITA',
  tema: 'gta',
  n: 5,
  lineas: [{ texto: 'SIGUE', size: 150, color: 'acento' }, { texto: 'LA BOLITA', size: 120 }, { texto: '¿Hasta qué nivel llegas? 👀', size: 56, color: 'rgba(255,255,255,0.85)' }],
  iconos: ['🥤', '⚪', '👀', '🔄', '💀'],
  descripcion: '👀 Sigue la bolita: los vasos se mezclan cada vez más rápido. ¿Dónde quedó? No le quites el ojo.',
  tags: ['retos', 'siguelabolita', 'trilero', 'atencion', 'juegos', 'acertijos'],
  cta: 'Comenta hasta qué nivel llegaste 👇'
};

// Por nivel: vasos, cambios, cambios dobles (dos parejas a la vez) y segundos por paso
const NIVELES = [
  { vasos: 3, cambios: 5, dobles: 0, paso: 0.8 },
  { vasos: 3, cambios: 7, dobles: 0, paso: 0.6 },
  { vasos: 4, cambios: 8, dobles: 0, paso: 0.52 },
  { vasos: 4, cambios: 10, dobles: 2, paso: 0.5 },
  { vasos: 5, cambios: 12, dobles: 3, paso: 0.45 }
];
const INICIO = 1.45;   // antes: aparecen, se levanta el vaso con la bolita y baja
const PENSAR = 2.3;    // segundos de reloj después de que paran
const LETRAS = 'ABCDE';

// Simula los cambios: devuelve en qué lugar (de izquierda a derecha) quedó la bolita
function simular(bola, pasos) {
  let s = bola;
  for (const paso of pasos) for (const [a, b] of paso) { if (s === a) s = b; else if (s === b) s = a; }
  return s;
}

export function crear(nivel, usados, h) {
  const cfg = NIVELES[Math.min(4, Math.max(0, nivel))], n = cfg.vasos;
  const bola = h.entre(0, n - 1), pasos = [];
  let s = bola, prev = '';
  // Qué pasos son dobles: elegidos al azar desde el tercero (los primeros son sencillos para engancharse)
  const total = cfg.cambios - cfg.dobles, dobles = new Set(h.mezclar([...Array(total).keys()].slice(2)).slice(0, cfg.dobles));
  const pareja = (excluir = []) => {
    const libres = [...Array(n).keys()].filter((x) => !excluir.includes(x));
    // La mitad de las veces (o más) se mueve el vaso de la bolita, para que haya que seguirlo
    let a = libres.includes(s) && Math.random() < 0.65 ? s : h.azar(libres), b;
    do { b = h.azar(libres); } while (b === a);
    return Math.random() < 0.5 ? [a, b] : [b, a];   // el primero pasa por arriba
  };
  const clave = (paso) => paso.map((p) => [...p].sort().join('')).sort().join('|');
  for (let i = 0; i < total; i++) {
    let paso, k = 0;
    do { const p1 = pareja(); paso = dobles.has(i) ? [p1, pareja(p1)] : [p1]; } while (clave(paso) === prev && ++k < 20);
    prev = clave(paso); pasos.push(paso);
    s = simular(s, [paso]);
  }
  const final = simular(bola, pasos), mueve = pasos.length * cfg.paso;
  const relojDesde = +(INICIO + mueve + 0.15).toFixed(2), piensa = +(relojDesde + PENSAR).toFixed(2);
  // Opciones: con 3 o 4 vasos, todos en orden; con 5, tres letras en orden con la buena
  let letras = [...Array(n).keys()];
  if (n > 4) { const otras = h.mezclar(letras.filter((x) => x !== final)).slice(0, 2); letras = [final, ...otras].sort((a, b) => a - b); }
  const sonidos = [[0, 'whoosh'], [0.35, 'pop'], ...pasos.map((_, i) => [INICIO + i * cfg.paso, 'whoosh']), [relojDesde, 'pop']];
  for (let k = 1; k <= 3; k++) if (piensa - k > relojDesde + 0.2) sonidos.push([piensa - k, k === 3 ? 'tock' : 'tick']);
  sonidos.push([piensa, 'pop']);
  return {
    piensa, relojDesde, ...(letras.length > 3 ? { yReloj: 1395 } : {}), // con 4 opciones el reloj baja para no tapar la D
    pregunta: '¿Dónde está la bolita?',
    opciones: letras.map((x) => `Vaso ${LETRAS[x]}`), respuesta: letras.indexOf(final),
    resp: `Vaso ${LETRAS[final]} (${cfg.cambios} cambios)`,
    datos: { n, bola, pasos, paso: cfg.paso, final },
    sonidos
  };
}

// ---------- dibujo ----------
const Y0 = 860;   // donde se apoyan los vasos
// Separación y ancho de los vasos: los de las puntas quedan entre x = 75 y x = 1005
const geo = (n) => { const sp = Math.min(300, 930 / (n - 0.22)), w = Math.min(210, sp * 0.78); return { sp, w, x: (i) => 540 + (i - (n - 1) / 2) * sp }; };
const suave = (u) => u * u * (3 - 2 * u);

// Posición de cada vaso (por su número) en el instante t de la mezcla: { x, y, s (escala), z (orden) }
function posiciones(d, t) {
  const { x } = geo(d.n), lugar = [...Array(d.n).keys()];   // lugar[vaso] = posición
  const pos = lugar.map((l) => ({ x: x(l), y: 0, s: 1, z: 0 }));
  if (t <= 0) return { pos, lugar };
  const k = Math.min(d.pasos.length, Math.floor(t / d.paso));
  for (let i = 0; i < k; i++) for (const [a, b] of d.pasos[i]) {
    const va = lugar.indexOf(a), vb = lugar.indexOf(b); lugar[va] = b; lugar[vb] = a;
  }
  lugar.forEach((l, v) => { pos[v] = { x: x(l), y: 0, s: 1, z: 0 }; });
  if (k < d.pasos.length) {
    const u = suave((t - k * d.paso) / d.paso), arco = Math.sin(Math.PI * u);
    for (const [a, b] of d.pasos[k]) {
      const va = lugar.indexOf(a), vb = lugar.indexOf(b), dist = Math.abs(a - b), amp = 105 + 30 * (dist - 1);
      // El de «a» pasa por arriba (más chico, detrás); el de «b» por abajo (más grande, adelante)
      pos[va] = { x: x(a) + (x(b) - x(a)) * u, y: -amp * arco, s: 1 - 0.07 * arco, z: -1 };
      pos[vb] = { x: x(b) + (x(a) - x(b)) * u, y: amp * 0.45 * arco, s: 1 + 0.07 * arco, z: 1 };
    }
  }
  return { pos, lugar };
}

function vaso(ctx, A, cx, yb, w, sube, s) {
  const hh = w * 1.12, wt = w * 0.66, y = yb - sube;
  // Sombra en la mesa (se achica si el vaso sube)
  A.alfa(ctx, 0.45 * Math.max(0.25, 1 - sube / 260));
  ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(cx, yb + 8, w * 0.55 * s, w * 0.11 * s, 0, 0, Math.PI * 2); ctx.fill();
  A.alfa(ctx, 1);
  ctx.save(); ctx.translate(cx, y); ctx.scale(s, s);
  // Cuerpo: trapecio con los lados un poco curvos
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, '#7a0812'); g.addColorStop(0.22, '#e3242b'); g.addColorStop(0.42, '#ff4d4d'); g.addColorStop(0.75, '#c3121c'); g.addColorStop(1, '#6a0610');
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0); ctx.quadraticCurveTo(-w * 0.43, -hh * 0.5, -wt / 2, -hh);
  ctx.lineTo(wt / 2, -hh); ctx.quadraticCurveTo(w * 0.43, -hh * 0.5, w / 2, 0); ctx.closePath();
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#4a040b'; ctx.stroke();
  // Tapa de arriba (el fondo del vaso)
  ctx.beginPath(); ctx.ellipse(0, -hh, wt / 2, wt * 0.13, 0, 0, Math.PI * 2); ctx.fillStyle = '#a50f19'; ctx.fill(); ctx.stroke();
  // Aros del vaso
  ctx.strokeStyle = 'rgba(80,0,10,0.55)'; ctx.lineWidth = 3;
  for (const f of [0.78, 0.7]) { const ww = wt + (w - wt) * (1 - f) * 1.05; ctx.beginPath(); ctx.moveTo(-ww / 2, -hh * f); ctx.quadraticCurveTo(0, -hh * f + 10, ww / 2, -hh * f); ctx.stroke(); }
  // Borde de la boca
  ctx.beginPath(); ctx.roundRect(-w / 2 - 6, -w * 0.1, w + 12, w * 0.12, 8); ctx.fillStyle = '#ff6b6b'; ctx.fill(); ctx.strokeStyle = '#4a040b'; ctx.lineWidth = 3; ctx.stroke();
  // Brillo
  ctx.beginPath(); ctx.moveTo(-w * 0.3, -hh * 0.12); ctx.quadraticCurveTo(-w * 0.27, -hh * 0.55, -wt * 0.3, -hh * 0.9);
  ctx.lineWidth = w * 0.07; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-w * 0.17, -hh * 0.2); ctx.lineTo(-w * 0.15, -hh * 0.35); ctx.lineWidth = w * 0.035; ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.restore();
}
function bolita(ctx, x, yb, w) {
  const r = w * 0.17, y = yb - r - 2;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(x, yb + 4, r * 1.1, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, '#fffbe0'); g.addColorStop(0.5, '#ffd400'); g.addColorStop(1, '#c79100');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#7a5600'; ctx.stroke();
}

export function dibujar(ctx, e, lt, A) {
  const { W, font, BLACK, back, ease, alfa, escala } = A, d = e.datos, { w, x } = geo(d.n);
  const fin = d.pasos.length * d.paso, tm = lt - INICIO, parado = tm >= fin;
  // Texto de arriba: primero la orden, al final la pregunta
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (!parado) {
    alfa(ctx, ease(lt / 0.3)); ctx.font = font(700, 56); ctx.fillStyle = '#fff'; ctx.fillText('👀 ¡No le quites el ojo!', W / 2, 415);
  } else {
    const s = back((tm - fin) / 0.35);
    if (s > 0.01) escala(ctx, s, W / 2, 415, () => { ctx.font = font(400, 64, BLACK); ctx.fillStyle = e.tema.acento; ctx.fillText(e.pregunta, W / 2, 415); });
  }
  alfa(ctx, 1);
  // Mesa de fieltro
  const mesa = ctx.createLinearGradient(0, Y0 - 150, 0, Y0 + 90);
  mesa.addColorStop(0, '#0e5a32'); mesa.addColorStop(1, '#073d21');
  ctx.beginPath(); ctx.roundRect(40, Y0 - 150, W - 80, 240, 40); ctx.fillStyle = mesa; ctx.fill();
  ctx.setLineDash([14, 10]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.roundRect(58, Y0 - 132, W - 116, 204, 30); ctx.stroke(); ctx.setLineDash([]);
  // Vasos: entran con un rebote; el de la bolita se levanta al principio y, si se revela, al final
  const { pos, lugar } = posiciones(d, tm), entra = back((lt - 0.05) / 0.35);
  const reveal = lt >= e.piensa && !e.ocultar;
  const subeIni = lt < 0.35 ? 0 : lt < 0.62 ? 130 * ease((lt - 0.35) / 0.27) : lt < 1.05 ? 130 : 130 * (1 - ease((lt - 1.05) / 0.28));
  const subeFin = reveal ? 130 * ease((lt - e.piensa) / 0.35) : 0;
  const sube = (v) => (v === d.bola && lt < INICIO ? subeIni : reveal && lugar[v] === d.final ? subeFin : 0);
  // Bolita en la mesa, debajo del vaso que se levanta
  if (lt < INICIO && subeIni > 2) bolita(ctx, x(d.bola), Y0, w);
  if (reveal) bolita(ctx, x(d.final), Y0, w);
  const orden = [...pos.keys()].sort((a, b) => pos[a].z - pos[b].z);
  for (const v of orden) {
    const p = pos[v];
    escala(ctx, Math.max(0.01, entra), p.x, Y0, () => vaso(ctx, A, p.x, Y0 + p.y, w, sube(v), p.s));
  }
  // Mientras se mueven: cuántos cambios van (abajo, en la zona que luego ocupan las opciones)
  if (!parado && tm > 0) {
    const hechos = d.pasos.slice(0, Math.min(d.pasos.length, Math.floor(tm / d.paso) + 1)).reduce((a, p) => a + p.length, 0);
    const total = d.pasos.reduce((a, p) => a + p.length, 0), doble = d.pasos[Math.floor(tm / d.paso)]?.length === 2;
    alfa(ctx, ease(tm / 0.3)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = font(400, 84, BLACK); ctx.fillStyle = '#fff'; ctx.fillText(`🔄 ${hechos} / ${total}`, W / 2, 1060);
    if (doble) { ctx.font = font(400, 56, BLACK); ctx.fillStyle = e.tema.acento; ctx.fillText('¡DOBLE!', W / 2, 1160); }
    alfa(ctx, 1);
  }
  // Letras debajo y opciones cuando paran
  if (parado) {
    for (let i = 0; i < d.n; i++) {
      const s = back((tm - fin - 0.05 - i * 0.06) / 0.3); if (s <= 0.01) continue;
      escala(ctx, s, x(i), Y0 + 50, () => {
        ctx.beginPath(); ctx.arc(x(i), Y0 + 50, 36, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
        ctx.font = font(400, 44, BLACK); ctx.fillStyle = '#1a0a2e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(LETRAS[i], x(i), Y0 + 53);
      });
    }
    // Los botones entran cuando los vasos paran (se corre el tiempo para su animación de entrada)
    const corre = INICIO + fin;
    A.botones(ctx, { ...e, piensa: e.piensa - corre }, lt - corre, 965, e.opciones.length > 3 ? { alto: 82, sep: 90 } : { alto: 95, sep: 103 });
  }
}

