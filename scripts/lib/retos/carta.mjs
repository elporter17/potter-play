// «Adivino tu carta» (2026-12-14): salen 6 cartas, eliges una con la mente, se voltean, se juntan y salen 5: tu carta
// ya no está. El truco: las 5 nuevas son todas distintas de las 6 (mismos números y mismo color, otro palo), así que
// cualquiera que hayas elegido «desaparece». En la última ronda se muestra el secreto. Cartas dibujadas en canvas.
export const id = 'carta';
export const mezclable = false;
export const conRespuesta = false;
export const formato = {
  titulo: 'Adivino tu carta',
  corto: 'ADIVINO TU CARTA',
  tema: 'historia',
  n: 3,
  lineas: [{ texto: 'ELIGE', size: 150, color: 'acento' }, { texto: 'UNA CARTA', size: 130 }, { texto: 'Y la voy a hacer desaparecer 🃏', size: 54, color: 'rgba(255,255,255,0.85)' }],
  iconos: ['🃏', '♥️', '♠️', '♦️', '♣️'],
  voz: 'Elige una carta con la mente. Yo la voy a hacer desaparecer.',
  descripcion: '🃏 Adivino tu carta: elige una con la mente y mírala desaparecer. Tres rondas, y en la última te enseño el secreto.',
  tags: ['magia', 'trucosdemagia', 'cartas', 'ilusion', 'trucos', 'retos'],
  cierre: ['¿DESAPARECIÓ? 😱', 'Mírala otra vez y busca el truco', '¿Desapareció tu carta? Mírala otra vez y busca el truco.']
};

const RANGOS = ['A', 'K', 'Q', 'J', '10', '9', '8', '7'];
const ROJOS = ['corazon', 'diamante'], NEGROS = ['pica', 'trebol'];
let ronda = 0;
export function variante() { ronda = 0; return {}; }

// Tiempos de cada ronda (segundos desde que empieza)
const T = { reparte: 1.0, elige: 6.9, voltea: 7.5, junta: 8.3, concentra: 9.9, salen: 10.7, destapa: 11.5 };
const PIENSA = 11.6, VER = 2.6, SECRETO = 4.2;

export function crear(nivel, usados, h) {
  const ultima = ronda === formato.n - 1; ronda++;
  const rangos = h.mezclar(RANGOS).slice(0, 3), antes = [], despues = [];
  for (const r of rangos) {
    const rojo = h.mezclar(ROJOS), negro = h.mezclar(NEGROS);
    antes.push({ r, p: rojo[0] }, { r, p: negro[0] });
    despues.push({ r, p: rojo[1] }, { r, p: negro[1] });
  }
  const seis = h.mezclar(antes), cinco = h.mezclar(despues).slice(0, 5);
  const sonidos = [[0, 'whoosh'], ...seis.map((_, i) => [0.15 + i * 0.1, 'clic']), [T.elige, 'whoosh'], [T.voltea, 'whoosh'], [T.junta + 0.1, 'redoble', 1.4],
    [T.concentra, 'whoosh'], ...cinco.map((_, i) => [T.salen + i * 0.09, 'clic']), [PIENSA, 'tada'], [PIENSA + 0.05, 'boom']];
  const voz = ['Elige una carta y memorízala.', 'Ahora concéntrate en tu carta.', '¡Tu carta desapareció!'], vozEn = [T.reparte, T.junta, PIENSA + 0.2];
  if (ultima) { voz.push('El secreto: cambié todas las cartas.'); vozEn.push(PIENSA + VER + 0.2); sonidos.push([PIENSA + VER, 'brillo']); }
  return {
    piensa: PIENSA, sinReloj: true, fijo: true, arranqueEn: 1.7, // arranque rápido: con las seis cartas ya repartidas
    finExtra: VER + (ultima ? SECRETO : 0), pisoDur: PIENSA + VER + (ultima ? SECRETO : 0),
    etiqueta: `RONDA ${ronda} DE ${formato.n} 🃏`, voz, vozEn, datos: { seis, cinco, ultima }, sonidos
  };
}

// ---------- dibujo de las cartas ----------
const CW = 220, CH = 315;
function palo(ctx, tipo, x, y, s) {
  ctx.beginPath();
  if (tipo === 'diamante') { ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.72, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.72, y); ctx.closePath(); }
  else if (tipo === 'corazon') {
    ctx.moveTo(x, y + s * 0.9); ctx.bezierCurveTo(x - s * 1.25, y + s * 0.05, x - s * 0.75, y - s * 1.0, x, y - s * 0.38); ctx.bezierCurveTo(x + s * 0.75, y - s * 1.0, x + s * 1.25, y + s * 0.05, x, y + s * 0.9); ctx.closePath();
  } else if (tipo === 'pica') {
    ctx.moveTo(x, y - s); ctx.bezierCurveTo(x + s * 1.25, y - s * 0.1, x + s * 0.75, y + s * 0.95, x, y + s * 0.38); ctx.bezierCurveTo(x - s * 0.75, y + s * 0.95, x - s * 1.25, y - s * 0.1, x, y - s); ctx.closePath();
    ctx.moveTo(x, y + s * 0.2); ctx.lineTo(x + s * 0.32, y + s * 1.05); ctx.lineTo(x - s * 0.32, y + s * 1.05); ctx.closePath();
  } else {
    for (const [dx, dy] of [[0, -0.5], [-0.5, 0.15], [0.5, 0.15]]) { ctx.moveTo(x + dx * s + s * 0.42, y + dy * s); ctx.arc(x + dx * s, y + dy * s, s * 0.42, 0, Math.PI * 2); }
    ctx.moveTo(x, y); ctx.lineTo(x + s * 0.3, y + s * 1.05); ctx.lineTo(x - s * 0.3, y + s * 1.05); ctx.closePath();
  }
  ctx.fill();
}
const rojo = (p) => p === 'corazon' || p === 'diamante';
function cara(ctx, A, c, x, y) {
  const col = rojo(c.p) ? '#d7263d' : '#1b1b2f';
  A.caja(ctx, x - CW / 2, y - CH / 2, CW, CH, 20, '#fffdf7', 'rgba(0,0,0,0.35)', 3);
  ctx.fillStyle = col; ctx.font = A.font(400, 44, A.BLACK); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // Esquinas
  ctx.fillText(c.r, x - CW / 2 + 32, y - CH / 2 + 38); palo(ctx, c.p, x - CW / 2 + 32, y - CH / 2 + 82, 16);
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI); ctx.fillText(c.r, -CW / 2 + 32, -CH / 2 + 38); palo(ctx, c.p, -CW / 2 + 32, -CH / 2 + 82, 16); ctx.restore();
  // Centro: las figuras (J, Q, K) en un marco con la letra grande; las demás con el palo grande
  if ('JQK'.includes(c.r)) {
    A.caja(ctx, x - 62, y - 92, 124, 184, 12, rojo(c.p) ? '#ffe3e6' : '#e6e8f5', col, 3);
    ctx.font = A.font(400, 96, A.BLACK); ctx.fillStyle = col; ctx.fillText(c.r, x, y - 20);
    palo(ctx, c.p, x, y + 52, 24);
  } else palo(ctx, c.p, x, y + 4, c.r === 'A' ? 62 : 52);
}
function dorso(ctx, A, x, y) {
  A.caja(ctx, x - CW / 2, y - CH / 2, CW, CH, 20, '#fffdf7', 'rgba(0,0,0,0.35)', 3);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x - CW / 2 + 12, y - CH / 2 + 12, CW - 24, CH - 24, 12); ctx.clip();
  ctx.fillStyle = '#2b3a8f'; ctx.fillRect(x - CW / 2, y - CH / 2, CW, CH);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 3;
  for (let k = -CH; k < CW + CH; k += 26) { ctx.beginPath(); ctx.moveTo(x - CW / 2 + k, y - CH / 2); ctx.lineTo(x - CW / 2 + k - CH, y + CH / 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - CW / 2 + k - CH, y - CH / 2); ctx.lineTo(x - CW / 2 + k, y + CH / 2); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = '#ffd36b'; ctx.lineWidth = 4; for (const r of [14, 26, 38]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); }
}
// Una carta que se voltea: v de 0 (cara) a 1 (dorso); s = escala, giro en radianes
function carta(ctx, A, c, x, y, v, s = 1, giro = 0) {
  const k = Math.abs(Math.cos(Math.PI * v));
  if (k < 0.02 || s < 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.scale(k * s, s);
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
  if (v < 0.5) cara(ctx, A, c, 0, 0); else dorso(ctx, A, 0, 0);
  ctx.restore();
}
// Lugares: 6 en 3 × 2; 5 en 3 arriba y 2 abajo
const lugar6 = (i) => [210 + (i % 3) * 330, 660 + Math.floor(i / 3) * 360];
const lugar5 = (i) => (i < 3 ? [210 + i * 330, 660] : [375 + (i - 3) * 330, 1020]);
const CENTRO = [540, 840];

export function dibujar(ctx, e, lt, A) {
  const { W, font, BLACK, caja, ease, back, clamp, suave } = A, d = e.datos;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const titulo = (txt, t0, color = '#fff', size = 58) => A.entrar(ctx, (lt - t0) / 0.35, () => { ctx.font = font(400, size, BLACK); ctx.fillStyle = color; ctx.fillText(txt, W / 2, 410); }, { dy: -30 });
  const secreto = d.ultima && lt >= e.piensa + VER, st = lt - e.piensa - VER;
  if (secreto) {
    // El secreto: arriba las 6 de antes, abajo las 5 de ahora, chiquitas; ninguna se repite
    titulo('EL SECRETO 🤫', e.piensa + VER, e.tema.acento, 64);
    A.entrar(ctx, (st - 0.2) / 0.4, () => { ctx.font = font(600, 40); ctx.fillStyle = '#fff'; ctx.fillText('Antes', W / 2, 500); ctx.fillText('Ahora', W / 2, 890); });
    d.seis.forEach((c, i) => { const s = back((st - 0.2 - i * 0.05) / 0.35); carta(ctx, A, c, 120 + i * 168, 690, 0, 0.66 * s); });
    d.cinco.forEach((c, i) => { const s = back((st - 0.6 - i * 0.05) / 0.35); carta(ctx, A, c, 204 + i * 168, 1080, 0, 0.66 * s); });
    const s = back((st - 1.3) / 0.4);
    if (s > 0.01) A.escala(ctx, s, W / 2, 1335, () => {
      const txt = 'Cambié TODAS: ninguna se repite 😉'; ctx.font = font(400, 50, BLACK); const w = ctx.measureText(txt).width + 70;
      caja(ctx, (W - w) / 2, 1280, w, 110, 55, e.tema.acento, '#fff', 4); ctx.fillStyle = '#111'; ctx.fillText(txt, W / 2, 1337);
    });
    return;
  }
  // Texto de arriba según el momento
  if (lt < T.elige) titulo('Elige UNA y memorízala 🧠', T.reparte - 0.3);
  else if (lt < T.concentra) titulo('Concéntrate en tu carta…', T.voltea, '#fff');
  else if (lt < e.piensa) titulo('Quité tu carta 🪄', T.concentra, '#fff');
  else {
    const s = A.elastico((lt - e.piensa) / 0.6);
    A.escala(ctx, Math.max(0.01, s), W / 2, 410, () => { ctx.font = font(400, 70, BLACK); ctx.fillStyle = e.tema.acento; ctx.fillText('¡DESAPARECIÓ! 😱', W / 2, 410); });
  }
  if (lt < T.concentra) {
    // Las 6: se reparten desde arriba en arco, se ven, se voltean y se juntan en el centro
    d.seis.forEach((c, i) => {
      const [x, y] = lugar6(i), ui = clamp((lt - 0.1 - i * 0.1) / 0.45);
      if (ui <= 0) return;
      let px, py, giro = 0, v = 0;
      if (lt < T.voltea) { [px, py] = A.arco([540, 260], [x, y], 120, suave(ui)); giro = (1 - suave(ui)) * (i % 2 ? 0.6 : -0.6); }
      else { const uj = suave((lt - T.voltea) / (T.junta - T.voltea)); px = A.lerp(x, CENTRO[0], uj); py = A.lerp(y, CENTRO[1], uj); giro = uj * (i - 2.5) * 0.06; }
      if (lt >= T.elige) v = clamp((lt - T.elige - i * 0.05) / 0.4);
      // Al juntarse, el montón tiembla y brilla
      const tiembla = lt >= T.junta ? A.ruido(lt * 30, i) * 6 : 0;
      carta(ctx, A, c, px + tiembla, py, v, 1, giro);
    });
    if (lt >= T.junta) { A.brillo(ctx, CENTRO[0], CENTRO[1], 330, lt, { color: '255,210,120', fuerza: 0.35 }); A.chispas(ctx, CENTRO[0], CENTRO[1], (lt - T.junta) % 0.7, { r0: 160, r1: 140, semilla: Math.floor((lt - T.junta) / 0.7) + 1, n: 10 }); }
    // Barra para memorizar
    if (lt >= T.reparte && lt < T.elige) {
      const p = clamp((lt - T.reparte) / (T.elige - T.reparte));
      caja(ctx, 190, 1255, W - 380, 16, 8, 'rgba(255,255,255,0.2)'); caja(ctx, 190, 1255, Math.max(16, (W - 380) * (1 - p)), 16, 8, e.tema.acento);
    }
    return;
  }
  // Salen 5 boca abajo desde el centro y se destapan
  d.cinco.forEach((c, i) => {
    const [x, y] = lugar5(i), u = suave((lt - T.concentra - i * 0.08) / 0.5);
    const px = A.lerp(CENTRO[0], x, u), py = A.lerp(CENTRO[1], y, u), v = 1 - clamp((lt - T.salen - i * 0.09) / 0.4);
    carta(ctx, A, c, px, py, v, 1, (1 - u) * (i - 2) * 0.1);
  });
  if (lt >= e.piensa) {
    const rt = lt - e.piensa;
    A.destello(ctx, rt, { dur: 0.3, max: 0.5 });
    A.confeti(ctx, W / 2, 1240, rt, { n: 80, semilla: 9, fuerza: 1.2 });
    const s = back((rt - 0.25) / 0.4);
    if (s > 0.01) A.escala(ctx, s, W / 2, 1320, () => {
      const txt = '¿Tu carta ya no está?'; ctx.font = font(400, 56, BLACK); const w = ctx.measureText(txt).width + 70;
      caja(ctx, (W - w) / 2, 1265, w, 110, 55, '#7b4bb7', '#fff', 4); ctx.fillStyle = '#fff'; ctx.fillText(txt, W / 2, 1322);
    });
  }
}
