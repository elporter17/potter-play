// Ilusiones ópticas (2026-12-14): seis ilusiones clásicas dibujadas con canvas (Müller-Lyer, Ebbinghaus, contraste
// de color, Ponzo, pared de café, Jastrow). Al final del reloj la ilusión se desarma con una animación (las flechas se
// van, los círculos se juntan, las figuras se encima…) y se ve la verdad (revelaEnRonda). Para que no siempre sea
// «son iguales», a veces una sí es un poco más grande: justo la que parece más chica.
import { porAntiguedad } from '../memoria.mjs';

export const id = 'ilusion';
export const mezclable = true;
export const conRespuesta = true;
export const formato = {
  titulo: 'Ilusiones ópticas',
  corto: 'ILUSIONES ÓPTICAS',
  tema: 'ciencia',
  n: 6, sinRepaso: true,
  lineas: [{ texto: 'NO CREAS', size: 140, color: 'acento' }, { texto: 'LO QUE VES', size: 120 }, { texto: '6 ilusiones ópticas 👁️', size: 56, color: 'rgba(255,255,255,0.85)' }],
  iconos: ['👁️', '🌀', '🤯'],
  descripcion: '👁️ Ilusiones ópticas: ¿cuál es más grande? ¿cuál es más claro? Tu cerebro te engaña y al final de cada una se ve la verdad.',
  tags: ['ilusionoptica', 'ilusiones', 'retos', 'cerebro', 'ciencia']
};

const TIPOS = ['mullerlyer', 'ebbinghaus', 'color', 'ponzo', 'cafe', 'jastrow'];
const REV = 1.2, PIENSA = 5.5;
let orden = [];
export function variante(h) { orden = h.mezclar([...TIPOS]); return {}; } // un video entero las trae todas

const OPS = {
  vertical: ['La de arriba', 'La de abajo', 'Son iguales'],
  lados: ['El de la izquierda', 'El de la derecha', 'Son iguales']
};

export function crear(nivel, usados, h) {
  const tipo = orden.shift() || porAntiguedad(TIPOS, usados)[0], inv = Math.random() < 0.5;
  // La que «parece» más chica (o más oscura) según el tipo: si hay diferencia de verdad, es esa
  const chica = { mullerlyer: inv ? 0 : 1, ebbinghaus: inv ? 1 : 0, color: inv ? 0 : 1, ponzo: 1, jastrow: 0, cafe: null }[tipo];
  const dif = tipo !== 'cafe' && nivel >= 1 && Math.random() < 0.4 ? 1.13 : 1;
  let pregunta, opciones, respuesta;
  if (tipo === 'cafe') { pregunta = '¿Las líneas grises están torcidas?'; opciones = ['Sí, están inclinadas', 'No, son rectas', 'Solo algunas']; respuesta = 1; }
  else {
    pregunta = { mullerlyer: '¿Qué línea es más larga?', ebbinghaus: '¿Qué círculo naranja es más grande?', color: '¿Qué cuadro gris es más claro?', ponzo: '¿Qué barra amarilla es más larga?', jastrow: '¿Qué figura es más grande?' }[tipo];
    opciones = OPS[tipo === 'ebbinghaus' || tipo === 'color' ? 'lados' : 'vertical'];
    respuesta = dif > 1 ? chica : 2;
  }
  const sello = respuesta === 2 ? '¡SON IGUALES!' : tipo === 'cafe' ? '¡SON RECTAS!' : (opciones === OPS.lados ? ['¡IZQUIERDA!', '¡DERECHA!'] : ['¡LA DE ARRIBA!', '¡LA DE ABAJO!'])[respuesta];
  const nota = tipo === 'cafe' ? 'Son perfectamente paralelas 🤯' : respuesta === 2 ? 'Miden exactamente lo mismo 🤯' : '¡Esta vez sí era distinta! 😉';
  const piensa = PIENSA;
  const sonidos = [[0, 'whoosh'], [0.3, 'pop'], [piensa - 3, 'tock'], [piensa - 2, 'tick'], [piensa - 1, 'tick'], [piensa, 'whoosh'], [piensa + REV, 'tada']];
  return {
    id: tipo, piensa, fijo: true, finExtra: REV + 1.4, revelaEnRonda: true, sello, selloTras: REV,
    pregunta, opciones, respuesta, resp: `${tipo}: ${opciones[respuesta]}`, datos: { tipo, inv, dif, nota }, sonidos
  };
}

const AM = '#ffd23f', NAR = '#ff8a1f', Y0 = 470, Y1 = 860;

function guion(ctx, x0, y0, x1, y1, color, a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.setLineDash([14, 12]); ctx.lineWidth = 4; ctx.strokeStyle = color;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore();
}

const DIBUJO = {
  mullerlyer(ctx, d, u, A) {
    const ys = [570, 760], base = 420, aleta = 60;
    ys.forEach((y, i) => {
      const fuera = (i === 0) !== d.inv, L = base * (i === (d.inv ? 0 : 1) ? d.dif : 1), x0 = 540 - L / 2, x1 = 540 + L / 2;
      ctx.lineCap = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = i ? '#7fd6ff' : AM;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
      // Aletas: hacia fuera (>—<) parece más larga; hacia dentro (<—>) más corta. Se van al revelar
      A.alfa(ctx, 1 - u); ctx.lineWidth = 10;
      const k = fuera ? -1 : 1;
      for (const [x, s] of [[x0, 1], [x1, -1]]) {
        ctx.beginPath(); ctx.moveTo(x + s * k * aleta * 0.75, y - aleta * 0.75); ctx.lineTo(x, y); ctx.lineTo(x + s * k * aleta * 0.75, y + aleta * 0.75); ctx.stroke();
      }
      A.alfa(ctx, 1);
      if (i === 0) { guion(ctx, x0, y - 40, x0, 820, '#fff', u); guion(ctx, x1, y - 40, x1, 820, '#fff', u); }
    });
  },
  ebbinghaus(ctx, d, u, A) {
    const lados = [[340, d.inv ? 'chicos' : 'grandes'], [740, d.inv ? 'grandes' : 'chicos']], cy = 665, r = 46;
    lados.forEach(([x, tipo], i) => {
      const n = tipo === 'grandes' ? 6 : 8, rr = tipo === 'grandes' ? 58 : 17, dist = (tipo === 'grandes' ? 128 : 74) + 260 * u;
      A.alfa(ctx, 1 - u);
      for (let k = 0; k < n; k++) { const a = k * Math.PI * 2 / n + 0.3; ctx.beginPath(); ctx.arc(x + Math.cos(a) * dist, cy + Math.sin(a) * dist, rr, 0, Math.PI * 2); ctx.fillStyle = '#9db4c8'; ctx.fill(); }
      A.alfa(ctx, 1);
      const rad = r * (i === d.chica ? d.dif : 1), xf = A.lerp(x, 540 + (i ? 1 : -1) * 70, u);
      ctx.beginPath(); ctx.arc(xf, cy, rad, 0, Math.PI * 2); ctx.fillStyle = NAR; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke();
    });
    guion(ctx, 380, cy - r, 700, cy - r, '#fff', A.clamp((u - 0.7) / 0.3)); guion(ctx, 380, cy + r, 700, cy + r, '#fff', A.clamp((u - 0.7) / 0.3));
  },
  color(ctx, d, u, A) {
    // Fondo partido: a la izquierda oscuro, a la derecha claro (o al revés); al revelar todo se vuelve gris parejo
    const osc = d.inv ? 1 : 0, mez = (c1, c2) => `rgb(${[0, 1, 2].map((k) => Math.round(A.lerp(c1[k], c2[k], u))).join(',')})`;
    for (let i = 0; i < 2; i++) {
      const x = 170 + i * 370, g = ctx.createLinearGradient(x, Y0, x + 370, Y1), dark = i === osc;
      g.addColorStop(0, mez(dark ? [20, 20, 28] : [235, 235, 240], [62, 62, 74])); g.addColorStop(1, mez(dark ? [45, 45, 55] : [205, 205, 212], [62, 62, 74]));
      ctx.fillStyle = g; ctx.fillRect(x, Y0, 370, Y1 - Y0);
      const gris = Math.round(128 * (i === d.chica ? d.dif : 1));
      ctx.fillStyle = `rgb(${gris},${gris},${gris})`; ctx.fillRect(x + 105, 585, 160, 160);
    }
    // Puente del mismo gris que une los dos cuadros
    const v = A.clamp((u - 0.5) / 0.5);
    if (v > 0 && d.dif === 1) { ctx.fillStyle = 'rgb(128,128,128)'; ctx.fillRect(170 + 265, 640, 210 * v, 50); }
  },
  ponzo(ctx, d, u, A) {
    A.alfa(ctx, 1 - u); ctx.lineWidth = 10; ctx.strokeStyle = '#c9b48a'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(250, Y1); ctx.lineTo(495, Y0 + 10); ctx.moveTo(830, Y1); ctx.lineTo(585, Y0 + 10); ctx.stroke();
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(201,180,138,0.6)';
    for (let k = 0; k < 7; k++) { const t = k / 6, y = A.lerp(Y1 - 20, Y0 + 30, t), w = A.lerp(330, 60, t); ctx.beginPath(); ctx.moveTo(540 - w, y); ctx.lineTo(540 + w, y); ctx.stroke(); }
    A.alfa(ctx, 1);
    const L = 190, yArr = A.lerp(560, 735, u);
    ctx.lineWidth = 22; ctx.strokeStyle = AM;
    ctx.beginPath(); ctx.moveTo(540 - L / 2, yArr); ctx.lineTo(540 + L / 2, yArr); ctx.stroke();
    const Lb = L * (d.chica === 1 ? d.dif : 1);
    ctx.beginPath(); ctx.moveTo(540 - Lb / 2, 790); ctx.lineTo(540 + Lb / 2, 790); ctx.stroke();
  },
  cafe(ctx, d, u, A) {
    // Filas de baldosas negras y blancas corridas media baldosa (la ilusión); al revelar se alinean y las juntas brillan
    const tam = 74, filas = 5, x0 = 170, ancho = 740, desf = [0, 0.33, 0.66, 0.33, 0];
    ctx.save(); ctx.beginPath(); ctx.rect(x0, Y0 + 15, ancho, filas * tam + 6 * (filas - 1)); ctx.clip();
    ctx.fillStyle = '#fff'; ctx.fillRect(x0, Y0 + 15, ancho, filas * (tam + 6));
    for (let f = 0; f < filas; f++) {
      const y = Y0 + 15 + f * (tam + 6), off = desf[f] * tam * 2 * (1 - u);
      for (let x = x0 - tam * 2 + off; x < x0 + ancho; x += tam * 2) { ctx.fillStyle = '#111'; ctx.fillRect(x, y, tam, tam); }
      if (f < filas - 1) { ctx.fillStyle = u > 0 ? `rgba(${Math.round(A.lerp(128, 46, u))},${Math.round(A.lerp(128, 204, u))},${Math.round(A.lerp(128, 113, u))},1)` : '#808080'; ctx.fillRect(x0, y + tam, ancho, 6); }
    }
    ctx.restore();
  },
  jastrow(ctx, d, u, A) {
    // Dos arcos iguales uno sobre otro: el de abajo parece más grande. Al revelar, el de arriba baja y se encima
    const R = 400, w = 115, th = 0.56, arco = (yTop, s, color) => {
      const cy = yTop + R * s; ctx.beginPath();
      ctx.arc(540, cy, R * s, -Math.PI / 2 - th, -Math.PI / 2 + th); ctx.arc(540, cy, (R - w) * s, -Math.PI / 2 + th, -Math.PI / 2 - th, true); ctx.closePath();
      ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.stroke();
    };
    arco(670, d.chica === 1 ? d.dif : 1, '#7fd6ff');
    const sTop = d.chica === 0 ? d.dif : 1;
    A.alfa(ctx, 1 - 0.35 * u); arco(A.lerp(500, 670, u), sTop, AM); A.alfa(ctx, 1);
  }
};

export function dibujar(ctx, e, lt, A) {
  const { W, font, BLACK } = A, d = { ...e.datos, chica: { mullerlyer: e.datos.inv ? 0 : 1, ebbinghaus: e.datos.inv ? 1 : 0, color: e.datos.inv ? 0 : 1, ponzo: 1, jastrow: 0 }[e.datos.tipo] };
  const revela = lt >= e.piensa, rt = lt - e.piensa, u = revela ? A.suave(rt / REV) : 0;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // Pregunta; al revelar, la nota la reemplaza
  const sale = A.clamp((rt - REV) / 0.15), cambio = A.clamp((rt - REV - 0.15) / 0.25);
  A.entrar(ctx, lt / 0.3, () => {
    A.alfa(ctx, 1 - sale); ctx.font = font(400, e.pregunta.length > 28 ? 50 : 60, BLACK); ctx.fillStyle = '#fff'; ctx.fillText(e.pregunta, W / 2, 405);
    A.alfa(ctx, cambio); ctx.font = font(400, 54, BLACK); ctx.fillStyle = e.tema.acento; ctx.fillText(d.nota, W / 2, 405); A.alfa(ctx, 1);
  }, { dy: -30 });
  // Panel y la ilusión (entra creciendo; tiembla apenas al empezar a desarmarse)
  A.caja(ctx, 150, Y0 - 10, W - 300, Y1 - Y0 + 20, 36, 'rgba(0,0,0,0.35)', 'rgba(255,255,255,0.15)', 3);
  const s = A.back((lt - 0.1) / 0.45);
  if (s > 0.01) A.escala(ctx, s, W / 2, (Y0 + Y1) / 2, () => {
    ctx.save(); ctx.beginPath(); ctx.roundRect(150, Y0 - 10, W - 300, Y1 - Y0 + 20, 36); ctx.clip();
    A.temblor(ctx, revela && rt < 0.25 ? 6 : 0, lt, () => DIBUJO[d.tipo](ctx, d, u, A));
    ctx.restore();
  });
  if (revela && rt > REV) A.chispas(ctx, 540, 665, rt - REV, { n: 18, semilla: (e.idx || 0) + 11 });
  A.botones(ctx, { ...e, ocultar: false, piensa: e.piensa + REV * 0.8 }, lt, 900, { alto: 110, sep: 130 });
}
