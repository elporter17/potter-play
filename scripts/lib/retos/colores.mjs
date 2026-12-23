// Colores engañosos (efecto Stroop): el nombre de un color escrito con tinta de otro color. Se pregunta por la TINTA y la
// trampa es leer la palabra. Niveles altos: con fondo de un tercer color, varias palabras (¿de qué color está la 3?),
// contar las que dicen su propio color o contar las de una tinta. Es de reflejos: poco tiempo. Se genera al azar.
export const id = 'colores';
export const mezclable = true;
export const conRespuesta = true;
export const formato = {
  titulo: 'Colores engañosos',
  corto: 'COLORES',
  tema: 'emojis',
  n: 10, nClasico: 9,
  lineas: [{ texto: 'COLORES', size: 150, color: 'acento' }, { texto: 'ENGAÑOSOS', size: 120 }, { texto: 'Di el color, no la palabra 🧠', size: 54, color: 'rgba(255,255,255,0.85)' }],
  iconos: ['🎨', '🧠', '👀', '⚡'],
  descripcion: '🎨 Colores engañosos: di de qué color está escrita la palabra, no lo que dice. Tu cerebro te va a querer engañar.',
  tags: ['retos', 'efectostroop', 'agilidadmental', 'juegosmentales', 'retomental'],
  cta: '¿Cuántas sacaste? 👀'
};

// Tintas pensadas para leerse sobre fondo oscuro y sobre otro color (con contorno oscuro)
const COL = {
  rojo: { hex: '#f22626', nom: 'ROJO' }, azul: { hex: '#2f7dff', nom: 'AZUL' }, verde: { hex: '#2ecc40', nom: 'VERDE' },
  amarillo: { hex: '#ffd60a', nom: 'AMARILLO' }, morado: { hex: '#b06bff', nom: 'MORADO' }, naranja: { hex: '#ff9500', nom: 'NARANJA' }
};
const IDS = Object.keys(COL);
const cap = (c) => c[0].toUpperCase() + c.slice(1);
// Pares que se confunden como tinta sobre fondo (no se usan juntos)
const PARECIDOS = new Set(['rojo|naranja', 'naranja|rojo', 'amarillo|naranja', 'naranja|amarillo', 'azul|morado', 'morado|azul']);

export function crear(nivel, usados, h) {
  const nv = Math.min(4, nivel), piensa = [3.5, 3.5, 4.5, 4.5, 5][nv];
  const otro = (...no) => h.azar(IDS.filter((c) => !no.includes(c)));
  // Una palabra con tinta distinta de lo que dice
  const cruzada = () => { const p = h.azar(IDS); return { palabra: p, tinta: otro(p) }; };
  const pregColor = '¿De qué COLOR está escrita?';
  if (nv === 0 || nv === 1) {
    const w = cruzada();
    if (nv === 1) {
      // Fondo de un tercer color que no se confunda con la tinta
      w.fondo = h.azar(IDS.filter((c) => c !== w.palabra && c !== w.tinta && !PARECIDOS.has(`${c}|${w.tinta}`)));
    }
    const tercera = nv === 1 ? w.fondo : otro(w.palabra, w.tinta);
    const ops = h.mezclar([w.tinta, w.palabra, tercera]);
    return { piensa, pregunta: pregColor, opciones: ops.map(cap), respuesta: ops.indexOf(w.tinta),
      resp: `${cap(w.tinta)} (dice ${COL[w.palabra].nom})`, datos: { modo: 'una', palabras: [w] } };
  }
  if (nv === 2) {
    // Cuatro palabras numeradas: ¿de qué color está la palabra k?
    const ws = Array.from({ length: 4 }, cruzada), k = h.entre(0, 3), w = ws[k];
    const ops = h.mezclar([w.tinta, w.palabra, otro(w.tinta, w.palabra)]);
    return { piensa, pregunta: `¿De qué COLOR está escrita la palabra ${k + 1}?`, opciones: ops.map(cap), respuesta: ops.indexOf(w.tinta),
      resp: `${cap(w.tinta)} (la ${k + 1} dice ${COL[w.palabra].nom})`, datos: { modo: 'varias', palabras: ws, marca: k } };
  }
  const n = 6;
  let ws, total, pregunta, resp;
  if (nv === 3) {
    // ¿Cuántas están escritas en el color que dicen? (de 1 a 3)
    total = h.entre(1, 3);
    const bien = new Set(h.mezclar([0, 1, 2, 3, 4, 5]).slice(0, total));
    ws = Array.from({ length: n }, (_, i) => { if (bien.has(i)) { const c = h.azar(IDS); return { palabra: c, tinta: c }; } return cruzada(); });
    total = ws.filter((w) => w.palabra === w.tinta).length;
    pregunta = '¿Cuántas palabras están escritas en el color que dicen?';
    const cuales = ws.map((w, i) => (w.palabra === w.tinta ? i + 1 : 0)).filter(Boolean);
    resp = `${total} (${cuales.length > 1 ? 'las' : 'la'} ${cuales.join(', ').replace(/, (\d)$/, ' y $1')})`;
  } else {
    // ¿Cuántas están escritas en AZUL? Con trampas que dicen AZUL en otra tinta
    const c = h.azar(IDS);
    total = h.entre(1, 3);
    const idx = h.mezclar([0, 1, 2, 3, 4, 5]), conTinta = new Set(idx.slice(0, total)), trampas = new Set(idx.slice(total, total + 2));
    // Las demás tintas no se parecen a la que se cuenta (nada de naranja si se cuenta rojo), para que no haya duda
    const tinta = (...no) => h.azar(IDS.filter((x) => x !== c && !no.includes(x) && !PARECIDOS.has(`${x}|${c}`)));
    ws = Array.from({ length: n }, (_, i) => {
      if (conTinta.has(i)) return { palabra: otro(c), tinta: c };
      if (trampas.has(i)) return { palabra: c, tinta: tinta() };
      const p = otro(c); return { palabra: p, tinta: tinta(p) };
    });
    total = ws.filter((w) => w.tinta === c).length;
    pregunta = `¿Cuántas palabras están escritas de color ${COL[c].nom}?`;
    resp = `${total} de color ${c}`;
  }
  const cerca = h.mezclar([-1, 1, 2, -2]).map((d) => total + d).filter((x) => x >= 0 && x <= n);
  const opciones = h.mezclar([total, cerca[0], cerca[1]]).map(String);
  return { piensa, pregunta, opciones, respuesta: opciones.indexOf(String(total)), resp, datos: { modo: 'varias', palabras: ws } };
}

// Una palabra en su tarjeta: tinta con contorno oscuro (se lee sobre cualquier fondo)
function tarjeta(ctx, A, w, x, y, ancho, alto, num, marca, acento) {
  const { caja, font, BLACK } = A;
  caja(ctx, x, y, ancho, alto, Math.min(36, alto / 3), w.fondo ? COL[w.fondo].hex : '#15151f', marca ? acento : 'rgba(255,255,255,0.22)', marca ? 8 : 3);
  const txt = COL[w.palabra].nom, x0 = num ? x + 70 : x, an = num ? ancho - 80 : ancho;
  let k = Math.min(alto * 0.62, 170); ctx.font = font(400, k, BLACK);
  while (ctx.measureText(txt).width > an - 40 && k > 20) { k -= 2; ctx.font = font(400, k, BLACK); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(6, k * 0.12); ctx.strokeStyle = '#0b0b12'; ctx.strokeText(txt, x0 + an / 2, y + alto / 2 + k * 0.05);
  ctx.fillStyle = COL[w.tinta].hex; ctx.fillText(txt, x0 + an / 2, y + alto / 2 + k * 0.05);
  if (num) {
    caja(ctx, x + 14, y + alto / 2 - 28, 56, 56, 28, marca ? acento : 'rgba(255,255,255,0.9)');
    ctx.font = font(800, 36); ctx.fillStyle = '#111'; ctx.fillText(String(num), x + 42, y + alto / 2 + 2);
  }
}

// Movimiento (2026-12-14): las tarjetas entran girando como cartas, flotan un poco y la marcada brilla; al revelar,
// la tinta de la tarjeta buscada la llena con un barrido circular y saltan chispas.
export function dibujar(ctx, e, lt, A) {
  const { W, back, alfa, fit, bloque, clamp } = A, d = e.datos, revela = lt >= e.piensa && !e.ocultar, rt = lt - e.piensa;
  A.entrar(ctx, lt / 0.3, () => bloque(ctx, fit(ctx, e.pregunta, W - 160, 140, { from: 62, to: 40, peso: 800 }), W / 2, 385, 140), { dy: -30 });
  // Carta que gira al entrar (ancho por coseno) y flota
  const carta = (i, cx, cy, fn) => {
    const u = clamp((lt - 0.05 - i * 0.08) / 0.45); if (u <= 0.01) return;
    const giro = Math.cos((1 - A.suave(u)) * Math.PI / 2), flota = Math.sin(lt * 2 + i * 1.3) * 5;
    ctx.save(); ctx.translate(cx, cy + flota); ctx.scale(Math.max(0.02, giro), 0.9 + 0.1 * back(u)); ctx.translate(-cx, -cy); fn(); ctx.restore();
  };
  const tinta = (w, x, y, ancho, alto) => {
    if (!revela) return;
    const r = Math.hypot(ancho, alto) * A.suave(rt / 0.5);
    ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, ancho, alto, Math.min(36, alto / 3)); ctx.clip();
    ctx.globalAlpha *= 0.45; ctx.beginPath(); ctx.arc(x + ancho / 2, y + alto / 2, r, 0, Math.PI * 2); ctx.fillStyle = COL[w.tinta].hex; ctx.fill(); ctx.restore();
  };
  if (d.modo === 'una') {
    const x = 110, y = 545, an = W - 220, al = 300, cx = W / 2, cy = 695;
    // La palabra tiembla apenas (más tensión mientras corre el reloj)
    const tiembla = revela ? 0 : 2.5 * clamp(lt / e.piensa);
    carta(0, cx, cy, () => A.temblor(ctx, tiembla, lt, () => { tarjeta(ctx, A, d.palabras[0], x, y, an, al, 0, false, e.tema.acento); tinta(d.palabras[0], x, y, an, al); }));
    if (revela) A.chispas(ctx, cx, cy, rt - 0.3, { n: 20, semilla: (e.idx || 0) + 4 });
  } else {
    // Dos columnas: 4 palabras en 2 filas o 6 en 3
    const filas = Math.ceil(d.palabras.length / 2), gap = 16, top = 540, alto = (860 - top - gap * (filas - 1)) / filas, ancho = (W - 140 - gap) / 2;
    d.palabras.forEach((w, i) => {
      const x = 70 + (i % 2) * (ancho + gap), y = top + Math.floor(i / 2) * (alto + gap), cx = x + ancho / 2, cy = y + alto / 2, marca = d.marca === i;
      if (marca && !revela && lt > 0.6) A.brillo(ctx, cx, cy, ancho * 0.6, lt, { color: '255,255,255', fuerza: 0.18 });
      carta(i, cx, cy, () => { tarjeta(ctx, A, w, x, y, ancho, alto, i + 1, marca, e.tema.acento); if (marca) tinta(w, x, y, ancho, alto); });
      if (marca && revela) A.chispas(ctx, cx, cy, rt - 0.3, { n: 16, semilla: (e.idx || 0) + 4, r1: 200 });
    });
  }
  A.botones(ctx, e, lt, 880, { alto: 110, sep: 130 });
}
