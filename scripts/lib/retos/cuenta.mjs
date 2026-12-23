// Cuenta rápido: figuras de colores salen regadas unos segundos y desaparecen; después preguntan cuántas había de una
// forma, de un color o (en los niveles altos) de forma y color a la vez. Cada nivel: más figuras y menos tiempo para
// verlas. El reloj arranca cuando se esconden (relojDesde). Se genera al azar.
export const id = 'cuenta';
export const mezclable = true;
export const conRespuesta = true;
export const formato = {
  titulo: 'Cuenta rápido',
  corto: 'CUENTA RÁPIDO',
  tema: 'inventos',
  n: 6, nClasico: 5,
  lineas: [{ texto: 'CUENTA', size: 150, color: 'acento' }, { texto: 'RÁPIDO', size: 150 }, { texto: 'Las figuras desaparecen 👀', size: 56, color: 'rgba(255,255,255,0.85)' }],
  iconos: ['🔺', '⭐', '🔵', '❤️', '🧠'],
  descripcion: '👀 Cuenta rápido: salen figuras unos segundos y desaparecen. ¿Cuántas había? Cada nivel con más figuras y menos tiempo.',
  tags: ['retos', 'retomental', 'memoria', 'agilidadmental', 'juegosmentales'],
  cta: '¿Cuántas sacaste? 👀'
};

// Formas (con su plural y género) y colores (con el adjetivo en plural masculino y femenino)
const FORMAS = {
  triangulo: { pl: 'triángulos', g: 'm' }, circulo: { pl: 'círculos', g: 'm' }, cuadrado: { pl: 'cuadrados', g: 'm' },
  estrella: { pl: 'estrellas', g: 'f' }, corazon: { pl: 'corazones', g: 'm' }, rombo: { pl: 'rombos', g: 'm' }
};
const COLORES = {
  rojo: { hex: '#e53935', m: 'rojos', f: 'rojas' }, azul: { hex: '#1e7be5', m: 'azules', f: 'azules' },
  amarillo: { hex: '#fdd835', m: 'amarillos', f: 'amarillas' }, verde: { hex: '#2fa84f', m: 'verdes', f: 'verdes' },
  morado: { hex: '#8e3fd1', m: 'morados', f: 'moradas' }, naranja: { hex: '#fb8c00', m: 'naranjas', f: 'naranjas' }
};
// Por nivel: figuras, segundos visibles, tipos de forma, colores, radio y qué se pregunta
const NIVELES = [
  { n: 7, ver: 4, formas: 3, colores: 3, r: 66, preg: ['forma'] },
  { n: 9, ver: 3.5, formas: 4, colores: 3, r: 62, preg: ['color'] },
  { n: 11, ver: 3.5, formas: 5, colores: 4, r: 58, preg: ['forma', 'color'] },
  { n: 13, ver: 3, formas: 6, colores: 5, r: 56, preg: ['ambos'] },
  { n: 15, ver: 2.5, formas: 6, colores: 5, r: 54, preg: ['ambos'] }
];
const RESPONDER = 3; // segundos de reloj después de que se esconden
// Zona donde se riegan las figuras (sobre un panel claro)
const PX = 70, PY = 520, PW = 940, PH = 730;

export function crear(nivel, usados, h) {
  const L = NIVELES[Math.min(4, nivel)], tipo = h.azar(L.preg);
  const formas = h.mezclar(Object.keys(FORMAS)).slice(0, L.formas), colores = h.mezclar(Object.keys(COLORES)).slice(0, L.colores);
  const fT = formas[0], cT = colores[0], k = h.entre(2, Math.min(6, Math.floor(L.n / 2)));
  const cumple = (f) => (tipo !== 'color' ? f.forma === fT : true) && (tipo !== 'forma' ? f.color === cT : true);
  const figs = [];
  // Las que cuentan
  for (let i = 0; i < k; i++) figs.push({ forma: tipo === 'color' ? h.azar(formas) : fT, color: tipo === 'forma' ? h.azar(colores) : cT });
  // En la pregunta combinada, trampas: la misma forma de otro color y el mismo color en otra forma
  if (tipo === 'ambos') for (let i = 0; i < 2; i++) {
    figs.push({ forma: fT, color: h.azar(colores.slice(1)) });
    figs.push({ forma: h.azar(formas.slice(1)), color: cT });
  }
  // El resto, al azar, sin que cuenten
  while (figs.length < L.n) {
    const f = { forma: h.azar(formas), color: h.azar(colores) };
    if (!cumple(f)) figs.push(f);
  }
  // Posiciones sin encimarse (si no caben, se achica el radio)
  let r = L.r, pos;
  for (let intento = 0; !pos; intento++) {
    pos = [];
    for (let i = 0; i < figs.length && pos; i++) {
      let p, t = 0;
      do { p = { x: PX + r * 1.3 + Math.random() * (PW - r * 2.6), y: PY + r * 1.3 + Math.random() * (PH - r * 2.6) }; }
      while (pos.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < r * 2.6) && ++t < 400);
      if (t >= 400) pos = null; else pos.push(p);
    }
    if (!pos && intento % 5 === 4) r *= 0.95;
  }
  const total = figs.filter(cumple).length; // = k (se cuenta de nuevo por seguridad)
  const lista = h.mezclar(figs).map((f, i) => ({ forma: f.forma, color: COLORES[f.color].hex, nombre: f.color, ...pos[i], giro: (Math.random() - 0.5) * 0.5 }));
  // Opciones: la buena y dos cercanas (±1 o ±2), todas mayores que 0
  const cerca = h.mezclar([-2, -1, 1, 2]).map((d) => total + d).filter((x) => x > 0);
  const opciones = h.mezclar([total, cerca[0], cerca[1]]).map(String);
  const F = FORMAS[fT], C = COLORES[cT];
  const que = tipo === 'forma' ? F.pl : tipo === 'color' ? `figuras ${C.f}` : `${F.pl} ${C[F.g]}`;
  const gen = tipo === 'color' ? 'f' : F.g;
  return {
    piensa: L.ver + RESPONDER, relojDesde: L.ver,
    pregunta: `¿${gen === 'f' ? 'Cuántas' : 'Cuántos'} ${que} había?`,
    opciones, respuesta: opciones.indexOf(String(total)),
    resp: `${total} ${que}`,
    datos: { figs: lista, r, ver: L.ver, tipo, forma: fT, color: C.hex }
  };
}

export function dibujar(ctx, e, lt, A) {
  const { W, font, BLACK, caja, back, ease, clamp, escala, alfa, forma, fit, bloque } = A, d = e.datos;
  const oculto = lt >= d.ver, rt = lt - d.ver;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (!oculto) {
    // «¡Cuenta todo!» y la barra del tiempo que queda para verlas
    escala(ctx, back((lt - 0.05) / 0.3), W / 2, 425, () => { ctx.font = font(400, 70, BLACK); ctx.fillStyle = '#fff'; ctx.fillText('¡CUENTA TODO! 👀', W / 2, 425); });
    caja(ctx, 190, 478, W - 380, 16, 8, 'rgba(255,255,255,0.2)');
    caja(ctx, 190, 478, Math.max(16, (W - 380) * (1 - clamp(lt / d.ver))), 16, 8, e.tema.acento);
  } else {
    alfa(ctx, ease(rt / 0.25));
    bloque(ctx, fit(ctx, e.pregunta, W - 180, 150, { from: 66, to: 40, peso: 800 }), W / 2, 385, 150);
    alfa(ctx, 1);
  }
  // Panel con las figuras; al esconderse se encoge y queda el icono de lo que se pregunta
  const sale = oculto ? 1 - ease(rt / 0.25) : 1;
  if (sale > 0.01) {
    alfa(ctx, ease(lt / 0.25) * sale);
    caja(ctx, PX, PY, PW, PH, 36, '#fdfaf2', 'rgba(0,0,0,0.15)', 3);
    alfa(ctx, 1);
    d.figs.forEach((f, i) => {
      const s = back((lt - 0.1 - i * 0.03) / 0.3) * sale; if (s <= 0.01) return;
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.giro); ctx.scale(s, s);
      forma(ctx, f.forma, f.color, 0, 0, d.r * 0.82);
      ctx.restore();
    });
  }
  if (oculto) {
    // Icono grande de la pregunta: la forma en blanco, una mancha del color o la forma del color, con «× ?»
    const s = back((rt - 0.15) / 0.35), cy = 690;
    if (s > 0.01) escala(ctx, s, W / 2, cy, () => {
      caja(ctx, W / 2 - 230, cy - 130, 460, 260, 60, 'rgba(255,255,255,0.12)', 'rgba(255,255,255,0.3)', 3);
      // Pregunta por color: tres figuras distintas de ese color (para que no parezca que pregunta por círculos)
      if (d.tipo === 'color') [['circulo', -150, -45], ['triangulo', -60, 50], ['estrella', -10, -50]].forEach(([t, dx, dy]) => forma(ctx, t, d.color, W / 2 + dx, cy + dy, 46));
      else forma(ctx, d.forma, d.tipo === 'forma' ? '#ffffff' : d.color, W / 2 - 80, cy, 80);
      ctx.font = font(400, 110, BLACK); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('× ?', W / 2 + 100, cy + 6);
    });
    // Las opciones entran cuando se esconden las figuras (el tiempo de botones() cuenta desde ahí)
    A.botones(ctx, { ...e, piensa: e.piensa - d.ver }, rt, 880, { alto: 110, sep: 130 });
  }
}
