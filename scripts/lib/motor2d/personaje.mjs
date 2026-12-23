// Personaje articulado dibujado en código (sin imágenes ni IA): cabeza, torso, brazos y piernas con pivotes, manos,
// cara con ojos, párpados, cejas, mirada y boca con visemas. Estilo «recortable» de suspenso: proporciones realistas,
// contorno fino, sombra lateral fuerte y paleta fría. Un personaje se describe en la «biblia» de la serie (normalizar())
// y se ve igual en todas las partes.
import { Path2D, createCanvas } from '@napi-rs/canvas';
import { POSES, CICLOS, EXPRESIONES } from './poses.mjs';
import { clamp, lerp, RAD, PI2, tono, mezcla, enfriar as frio, rgba } from './util.mjs';
import { medidasCara, caraComica, manoComica, objetoComico } from './comedia.mjs';

/* ---------------- biblia: de la descripción del guion a medidas y colores ---------------- */
export const PIELES = { palida: '#e4d5cc', clara: '#e9c6a8', media: '#c99a76', trigueña: '#b07f5c', morena: '#94653f', oscura: '#5f3e2b' };
export const PELOS = ['corto', 'despeinado', 'raya', 'largo', 'cola', 'moño', 'rizado', 'rapado', 'calvo', 'flequillo', 'melena', 'ondulado', 'suelto', 'recogido'];
export const ROPAS = ['camisa', 'sueter', 'chaqueta', 'sudadera', 'bata', 'vestido', 'abrigo', 'uniforme', 'cardigan', 'chaleco', 'policia', 'blusa', 'mezclilla', 'bombero', 'harapos', 'delantal', 'camiseta'];
export const ACCESORIOS = ['lentes', 'barba', 'barba_corta', 'bigote', 'gorra', 'bufanda', 'collar', 'reloj', 'arrugas', 'cicatriz', 'ojeras', 'lentes_redondos', 'panuelo', 'gorra_reves', 'casco', 'sombrero', 'tizne', 'radio_hombro', 'mochila', 'llavero', 'curita', 'descalzo', 'corbata', 'aretes', 'tubos', 'lapiz_oreja'];
// Colores de accesorios por defecto (el personaje puede cambiarlos con «colores»: { panuelo: '#f2c230', … })
const COLOR_ACC = { panuelo: '#e8b923', gorra_reves: '#2b4c7e', casco: '#d9a21b', sombrero: '#3a3128', mochila: '#b8302b', radio_hombro: '#15171b', corbata: '#b3262e', aretes: '#f2c230', tubos: '#f08bb4' };
export const EDADES = { niño: { cuerpo: 0.6, cabeza: 0.86, ancho: 0.72 }, adolescente: { cuerpo: 0.9, cabeza: 0.96, ancho: 0.88 }, joven: { cuerpo: 1, cabeza: 1, ancho: 1 }, adulto: { cuerpo: 1, cabeza: 1, ancho: 1.04 }, mayor: { cuerpo: 0.96, cabeza: 1, ancho: 1.02 } };
const COMPLEXION = { delgado: 0.86, medio: 1, robusto: 1.22 };

// op.comico (tipo «sketch»): cabeza grande, cuerpo corto y colores vivos (sin el tinte frío de suspenso)
export function normalizar(id, d = {}, { comico = false } = {}) {
  const enfriar = comico ? (c) => c : frio;
  const edad = EDADES[d.edad] ? d.edad : 'adulto', E = EDADES[edad], alt = d.altura ?? 1, anc = (COMPLEXION[d.complexion] ?? 1) * E.ancho;
  const k = E.cuerpo * alt * (comico ? 0.9 : 1), cab = comico ? 1.36 : 1, piel = PIELES[d.piel] || d.piel || PIELES.media;
  const pelo = typeof d.pelo === 'string' ? { estilo: d.pelo } : (d.pelo || {});
  const ropa = d.ropa || {};
  return {
    id, nombre: d.nombre || id, edad, genero: d.genero || 'm',
    // Proporción de unas 5,7 cabezas: un poco estilizada (la cara se lee en el celular) pero no infantil
    m: { muslo: 41 * k, pierna: 39 * k, pie: 14 * k, torso: 50 * k, cuello: 6 * k, cabezaH: 30 * E.cabeza * alt * cab, cabezaW: (d.genero === 'f' ? 22 : 23.5) * E.cabeza * alt * cab * (comico ? 1.08 : 1),
      brazo: 28 * k, antebrazo: 25 * k, hombros: 17 * k * anc * (d.genero === 'f' ? 0.88 : 1), caderas: 11.5 * k * anc * (d.genero === 'f' ? 1.1 : 1), grosor: anc * k },
    piel: enfriar(piel, 0.1),
    pelo: { estilo: PELOS.includes(pelo.estilo) ? pelo.estilo : 'corto', color: enfriar(pelo.color || (edad === 'mayor' ? '#9b9a98' : '#2a1d16'), 0.12) },
    ojos: d.ojos || '#4a3626',
    ropa: { tipo: ROPAS.includes(ropa.tipo) ? ropa.tipo : 'camisa', color: enfriar(ropa.color || '#3e4c63', 0.15), interior: enfriar(ropa.interior || '#c9ccd2', 0.15),
      pantalon: enfriar(ropa.pantalon || '#23262e', 0.12), zapatos: ropa.zapatos || '#141418', manga: ropa.manga || 'larga' },
    accesorios: new Set((d.accesorios || []).filter((a) => ACCESORIOS.includes(a)).concat(edad === 'mayor' ? ['arrugas'] : [])),
    encorvado: edad === 'mayor' ? 6 : 0,
    voz: d.voz || null,
    parpadea: d.parpadeo !== false, brillo: !!d.brilloOjos,
    silueta: !!d.silueta, comico, colores: { ...COLOR_ACC, ...(d.colores || {}) }
  };
}

/* ---------------- poses: de la descripción a un esqueleto que se puede mezclar ---------------- */
const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const dir = (a) => [Math.sin(a * RAD), Math.cos(a * RAD)]; // 0° = hacia abajo, + hacia delante (+x)

export function poseBase(nombre, t = 0, sentado = false) {
  const P = POSES[nombre] || (CICLOS[nombre] ? CICLOS[nombre].pose((t * CICLOS[nombre].ritmo) % 1) : POSES.de_pie);
  return sentado ? { ...P, pN: [86, 86], pF: [80, 82], torso: Math.min(P.torso, 10) - 2, giro: Math.max(0.3, Math.min(P.giro, 0.7)), salto: 0 } : P;
}

// Pose → forma interna: ángulos de piernas y tronco + posición de cada mano en el marco del tronco (cuello = 0,0)
export function preparar(P, S) {
  const m = S.m, th = (P.torso + S.encorvado) * RAD, sh = hombros(P, S);
  const brazo = (b, s) => {
    if (b && b.ik) { const lado = s.n ? 1 : -1; return { mano: [b.ik[0] * (m.grosor * 0.7 + 0.3), b.ik[1] * (m.torso / 56)], codo: b.codo ?? 0 }; void lado; }
    const [a, c] = b || [0, 0];
    // FK en el mundo (el brazo cuelga con la gravedad aunque el tronco se incline) → marco del tronco
    const S0 = s.p, d1 = dir(a), d2 = dir(a + c), E = [S0[0] + d1[0] * m.brazo, S0[1] + d1[1] * m.brazo], Hd = [E[0] + d2[0] * m.antebrazo, E[1] + d2[1] * m.antebrazo];
    const loc = rot(Hd[0], Hd[1], -th); const cruz = (Hd[0] - S0[0]) * (E[1] - S0[1]) - (Hd[1] - S0[1]) * (E[0] - S0[0]);
    return { mano: loc, codo: Math.abs(c) < 3 ? (s.n ? -1 : 1) : Math.sign(cruz) || 1 };
  };
  // Hombros en el marco del mundo para el FK (el tronco rotado)
  const swN = rot(sh.n[0], sh.n[1], th), swF = rot(sh.f[0], sh.f[1], th);
  const bN = brazo(P.bN, { p: swN, n: true }), bF = brazo(P.bF, { p: swF, n: false });
  return { giro: P.giro, torso: P.torso, cabeza: P.cabeza, salto: P.salto || 0, pN: [...P.pN], pF: [...P.pF], hN: bN.mano, hF: bF.mano, cN: bN.codo, cF: bF.codo, manoN: P.manoN, manoF: P.manoF, objeto: P.objeto || null };
}
function hombros(P, S) {
  const g = P.giro, w = S.m.hombros * (1 - 0.42 * g);
  return { n: [w - 2 + g * 3, 4.5], f: [-w + 2 + g * 7, 4.5] };
}

export function mezclar(a, b, k) {
  if (k <= 0) return a; if (k >= 1) return b;
  const L = (x, y) => lerp(x, y, k), L2 = (x, y) => [L(x[0], y[0]), L(x[1], y[1])];
  return { giro: L(a.giro, b.giro), torso: L(a.torso, b.torso), cabeza: L(a.cabeza, b.cabeza), salto: L(a.salto, b.salto), pN: L2(a.pN, b.pN), pF: L2(a.pF, b.pF),
    hN: L2(a.hN, b.hN), hF: L2(a.hF, b.hF), cN: k < 0.5 ? a.cN : b.cN, cF: k < 0.5 ? a.cF : b.cF, manoN: k < 0.5 ? a.manoN : b.manoN, manoF: k < 0.5 ? a.manoF : b.manoF, objeto: k < 0.5 ? a.objeto : b.objeto };
}
export function mezclarExpr(a, b, k) {
  const A = EXPRESIONES[a] || a || EXPRESIONES.neutral, B = EXPRESIONES[b] || b || EXPRESIONES.neutral, o = {};
  for (const key of Object.keys(EXPRESIONES.neutral)) o[key] = typeof A[key] === 'number' ? lerp(A[key], B[key], k) : (k < 0.5 ? A[key] : B[key]);
  return o;
}

/* ---------------- esqueleto en unidades (pies en y = 0) ---------------- */
// IK de dos huesos. Si la mano queda cerca del hombro, el brazo se «acorta» (escorzo: viene hacia la cámara).
// signo 0 = automático: codo hacia abajo y hacia afuera (lado +1 brazo cercano, -1 lejano)
function ik(S0, T, a0, b0, signo, lado = 1) {
  const dd = Math.hypot(T[0] - S0[0], T[1] - S0[1]), esc = clamp(dd / (0.66 * (a0 + b0)), 0.6, 1), a = a0 * esc, b = b0 * esc;
  const dx = T[0] - S0[0], dy = T[1] - S0[1], d = clamp(Math.hypot(dx, dy), Math.abs(a - b) + 0.01, a + b - 0.01);
  const f = Math.atan2(dy, dx), al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  if (!signo) { const p = (sg) => Math.sin(f + sg * al) + 0.7 * lado * Math.cos(f + sg * al); signo = p(1) >= p(-1) ? 1 : -1; }
  const E = [S0[0] + a * Math.cos(f + signo * al), S0[1] + a * Math.sin(f + signo * al)];
  const u = [dx, dy].map((v) => v / (Math.hypot(dx, dy) || 1)), Hn = [S0[0] + u[0] * d, S0[1] + u[1] * d];
  return { E, H: Hn };
}

export function esqueleto(Q, S) {
  const m = S.m, g = Q.giro, th = (Q.torso + S.encorvado) * RAD;
  const cad = (s) => [s * m.caderas * 0.55 * (1 - 0.5 * g) + g * 2.5, 0];
  const pierna = (ang, s) => {
    const [a, r] = ang, Hj = cad(s), d1 = dir(a), K = [Hj[0] + d1[0] * m.muslo, Hj[1] + d1[1] * m.muslo];
    const c = a - r, d2 = dir(c), A = [K[0] + d2[0] * m.pierna, K[1] + d2[1] * m.pierna];
    const largo = m.pie * (0.45 + 0.55 * g), pd = c < -50 ? d2 : [Math.cos(c * RAD), -Math.sin(c * RAD)];
    const T = [A[0] + pd[0] * largo, A[1] + pd[1] * largo + 3.5];
    return { Hj, K, A, T };
  };
  const pN = pierna(Q.pN, 1), pF = pierna(Q.pF, -1);
  const bajo = Math.max(pN.A[1] + 4, pN.T[1], pF.A[1] + 4, pF.T[1], pN.K[1] + 4, pF.K[1] + 4);
  const oy = -bajo - Q.salto, mover = (p) => [p[0], p[1] + oy];
  for (const p of [pN, pF]) for (const k of ['Hj', 'K', 'A', 'T']) p[k] = mover(p[k]);
  const hip = [0, oy];
  const mundo = (x, y) => { const [rx, ry] = rot(x, y - m.torso, th); return [hip[0] + rx, hip[1] + ry]; }; // marco del tronco → mundo
  const cuello = mundo(0, 0), sh = hombros(Q, S), shN = mundo(...sh.n), shF = mundo(...sh.f);
  const bN = ik(shN, mundo(...Q.hN), m.brazo, m.antebrazo, Q.cN, 1), bF = ik(shF, mundo(...Q.hF), m.brazo, m.antebrazo, Q.cF, -1);
  const ac = th + Q.cabeza * RAD, cab = [cuello[0] + Math.sin(ac) * (m.cuello + m.cabezaH * 0.5), cuello[1] - Math.cos(ac) * (m.cuello + m.cabezaH * 0.5)];
  return { hip, th, ac, cuello, cab, pN, pF, bN: { S: shN, ...bN }, bF: { S: shF, ...bF }, mundo };
}

/* ---------------- dibujo ---------------- */
const TRAZO = 'rgba(8,10,18,0.92)';
const colorCuerpo = (R) => (R.tipo === 'bata' ? '#d7dbe0' : R.tipo === 'chaleco' || R.tipo === 'delantal' ? R.interior : R.color);
const colorManga = (R) => (R.tipo === 'bata' ? '#d7dbe0' : R.tipo === 'chaleco' || R.tipo === 'delantal' ? R.interior : R.color);
function capsula(ctx, a, b, r1, r2, color, trazo = TRAZO, lw = 0.9) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 0.001, an = Math.atan2(dy, dx);
  ctx.beginPath(); ctx.arc(a[0], a[1], r1, an + Math.PI / 2, an - Math.PI / 2); ctx.arc(b[0], b[1], r2, an - Math.PI / 2, an + Math.PI / 2); ctx.closePath();
  ctx.fillStyle = color; ctx.fill(); if (trazo) { ctx.lineWidth = lw; ctx.strokeStyle = trazo; ctx.stroke(); }
  void L;
}

// Extremidad con volumen: lado en sombra según la luz y un filo de luz fría del otro lado
function miembro(ctx, a, b, r1, r2, color, lz, suave = false) {
  capsula(ctx, a, b, r1, r2, color);
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; let n = [-dy / L, dx / L];
  if (n[0] * lz + n[1] * 0.5 < 0) n = [-n[0], -n[1]];
  const r = (r1 + r2) / 2, cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, gr = ctx.createLinearGradient(cx - n[0] * r, cy - n[1] * r, cx + n[0] * r, cy + n[1] * r);
  if (suave) { gr.addColorStop(0, 'rgba(255,255,255,0.12)'); gr.addColorStop(0.3, 'rgba(255,255,255,0)'); gr.addColorStop(0.62, 'rgba(60,20,30,0)'); gr.addColorStop(1, 'rgba(60,20,30,0.24)'); }
  else { gr.addColorStop(0, 'rgba(185,205,255,0.16)'); gr.addColorStop(0.22, 'rgba(185,205,255,0)'); gr.addColorStop(0.55, 'rgba(6,10,24,0.05)'); gr.addColorStop(1, 'rgba(6,10,24,0.5)'); }
  ctx.save(); const an = Math.atan2(dy, dx); ctx.beginPath(); ctx.arc(a[0], a[1], r1 - 0.45, an + Math.PI / 2, an - Math.PI / 2); ctx.arc(b[0], b[1], r2 - 0.45, an - Math.PI / 2, an + Math.PI / 2); ctx.closePath(); ctx.clip();
  ctx.fillStyle = gr; ctx.fillRect(Math.min(a[0], b[0]) - r1 * 2, Math.min(a[1], b[1]) - r1 * 2, Math.abs(dx) + r1 * 4, Math.abs(dy) + r1 * 4); ctx.restore();
}

function mano(ctx, Hp, Ep, tipo, color, lado) {
  const an = Math.atan2(Hp[1] - Ep[1], Hp[0] - Ep[0]);
  ctx.save(); ctx.translate(Hp[0], Hp[1]); ctx.rotate(an); ctx.fillStyle = color; ctx.strokeStyle = TRAZO; ctx.lineWidth = 0.8;
  if (tipo === 'puño') { ctx.beginPath(); ctx.ellipse(2.2, 0, 4.3, 3.9, 0, 0, PI2); ctx.fill(); ctx.stroke(); }
  else if (tipo === 'señala') { ctx.beginPath(); ctx.ellipse(2, 0, 4.2, 3.8, 0, 0, PI2); ctx.fill(); ctx.stroke(); capsula(ctx, [4, -1.4 * lado], [11.5, -1.6 * lado], 1.3, 1.1, color); }
  else if (tipo === 'agarra') { ctx.beginPath(); ctx.roundRect(-0.5, -4, 8, 8, 3); ctx.fill(); ctx.stroke(); }
  else { ctx.beginPath(); ctx.ellipse(4, 0, 5.6, 3.6, 0, 0, PI2); ctx.fill(); ctx.stroke(); capsula(ctx, [1.5, 2.6 * lado], [5, 4.8 * lado], 1.2, 1.0, color); }
  ctx.restore();
}

// Objeto en la mano cercana; devuelve el emisor de luz si lo tiene
function objetoMano(ctx, nombre, Hp, Ep, t, alOido = false, comico = false) {
  const an = Math.atan2(Hp[1] - Ep[1], Hp[0] - Ep[0]);
  if (nombre === 'telefono' && alOido) { // pegado a la oreja: se ve el dorso, casi vertical, de la oreja a la boca
    if (comico) { ctx.save(); ctx.translate(Hp[0] + 1, Hp[1] - 1); ctx.rotate(0.16); ctx.fillStyle = '#23262e'; ctx.strokeStyle = TRAZO; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(-4.5, -12.5, 9, 25, 2.2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#5a6474'; ctx.beginPath(); ctx.arc(-1.6, -9.3, 1.5, 0, PI2); ctx.fill(); ctx.restore(); return null; }
    ctx.save(); ctx.translate(Hp[0] + 1.5, Hp[1] + 3); ctx.rotate(0.28); ctx.fillStyle = '#121419'; ctx.strokeStyle = TRAZO; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.roundRect(-3, -7, 6, 14, 1.4); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(140,200,255,0.55)'; ctx.fillRect(2.3, -6, 0.7, 12); ctx.restore();
    return { tipo: 'brillo', local: [0, 0], alcance: 52, color: '#8fc8ff', fuerza: 0.75 };
  }
  ctx.save(); ctx.translate(Hp[0], Hp[1]); ctx.rotate(an); ctx.strokeStyle = TRAZO; ctx.lineWidth = 0.7;
  let luz = null;
  if (nombre === 'linterna') {
    ctx.fillStyle = '#2b2f38'; ctx.beginPath(); ctx.roundRect(-2, -2.6, 15, 5.2, 1.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3a404c'; ctx.beginPath(); ctx.roundRect(11, -3.6, 4.5, 7.2, 1); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff6d8'; ctx.fillRect(15.2, -3, 1.2, 6);
    luz = { tipo: 'cono', local: [16.5, 0], angulo: an, alcance: 260, apertura: 0.32, color: '#fff1cc', fuerza: 1 };
  } else if (nombre === 'telefono') {
    ctx.rotate(-Math.PI / 2); ctx.fillStyle = '#111317'; ctx.beginPath(); ctx.roundRect(-3.4, -1, 6.8, 12.5, 1.4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9fd3ff'; ctx.fillRect(-2.6, 0, 5.2, 10.5);
    luz = { tipo: 'brillo', local: [0, 6], alcance: 60, color: '#8fc8ff', fuerza: 0.7 };
  } else if (nombre === 'carta') {
    ctx.rotate(-0.25); ctx.fillStyle = '#e8e2d2'; ctx.beginPath(); ctx.rect(-2, -14, 15, 19); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(40,40,50,0.6)'; ctx.lineWidth = 0.5; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(0, -11 + i * 3.2); ctx.lineTo(10 - (i % 2) * 3, -11 + i * 3.2); ctx.stroke(); }
  } else if (nombre === 'vela') {
    ctx.rotate(-an - Math.PI / 2 + Math.PI / 2); ctx.fillStyle = '#e9e2cf'; ctx.fillRect(-2, -13, 4, 13); ctx.strokeRect(-2, -13, 4, 13);
    const f = 1 + 0.15 * Math.sin(t * 23) + 0.1 * Math.sin(t * 37); ctx.fillStyle = '#ffcf6b'; ctx.beginPath(); ctx.ellipse(0, -16, 1.6, 3.2 * f, 0, 0, PI2); ctx.fill();
    luz = { tipo: 'brillo', local: [0, -16], alcance: 190, color: '#ffb35c', fuerza: 0.9, parpadeo: true };
  } else if (nombre === 'celular_rojo') { // celular viejo de tapa, abierto
    ctx.rotate(-Math.PI / 2); ctx.fillStyle = '#a3171c'; ctx.beginPath(); ctx.roundRect(-3.2, -1, 6.4, 7, 1.2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.roundRect(-3.2, 6.4, 6.4, 7.5, 1.2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8fd0b8'; ctx.fillRect(-2.2, 7.6, 4.4, 4.2);
    luz = { tipo: 'brillo', local: [0, 9], alcance: 48, color: '#ff6a5a', fuerza: 0.6 };
  } else if (nombre === 'taza') {
    ctx.rotate(-an); ctx.fillStyle = '#d9d4c7'; ctx.beginPath(); ctx.roundRect(-3, -8, 8, 9, 1.5); ctx.fill(); ctx.stroke();
  } else if (nombre === 'llave') {
    ctx.fillStyle = '#b89b52'; ctx.beginPath(); ctx.arc(4, 0, 2.4, 0, PI2); ctx.fill(); ctx.stroke(); ctx.fillRect(6, -0.7, 8, 1.4);
  }
  ctx.restore();
  return luz;
}

// capa: 'atras' dibuja solo el pelo de atrás y 'frente' todo lo demás (en comedia el pelo suelto cae detrás de los hombros)
function cabeza(ctx, S, Q, F, x, y, ang, t, capa = null) {
  const m = S.m, g = Q.giro, w = m.cabezaW, h = m.cabezaH, piel = F.palidez > 0 ? mezcla(S.piel, '#b9c3cf', F.palidez * 0.8) : S.piel;
  const pelo = S.pelo, est = pelo.estilo, A = S.accesorios;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  // Pelo de atrás
  ctx.fillStyle = pelo.color; ctx.strokeStyle = TRAZO; ctx.lineWidth = 0.8;
  if (capa !== 'frente') {
  if (est === 'ondulado') { ctx.beginPath(); ctx.moveTo(-w * 0.6, -h * 0.1); ctx.quadraticCurveTo(-w * 0.8, h * 0.4, -w * 0.62, h * 0.7); for (let i = 0; i < 5; i++) ctx.quadraticCurveTo(-w * 0.55 + i * w * 0.27 + w * 0.07, h * (i % 2 ? 0.86 : 0.62), -w * 0.48 + (i + 1) * w * 0.25, h * 0.72); ctx.quadraticCurveTo(w * 0.7, h * 0.3, w * 0.5, -h * 0.1); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (est === 'suelto') { ctx.beginPath(); ctx.moveTo(-w * 0.58, -h * 0.1); ctx.quadraticCurveTo(-w * 0.78, h * 0.7, -w * 0.42 - g * 4, h * 1.12); ctx.lineTo(-w * 0.1, h * 0.98); ctx.quadraticCurveTo(w * 0.5, h * 0.62, w * 0.52, -h * 0.1); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (est === 'recogido') { for (const [cx_, cy_, r_] of [[-0.42, -0.5, 7], [-0.6, -0.32, 6], [-0.25, -0.66, 6], [-0.55, -0.6, 5.5]]) { ctx.beginPath(); ctx.arc(w * cx_ - g * 4, h * cy_, r_, 0, PI2); ctx.fill(); ctx.stroke(); } }
  if (est === 'largo' || est === 'melena') { ctx.beginPath(); ctx.moveTo(-w * 0.58, -h * 0.1); ctx.quadraticCurveTo(-w * 0.75, h * (est === 'largo' ? 0.9 : 0.5), -w * 0.2 - g * 4, h * (est === 'largo' ? 1.05 : 0.62)); ctx.lineTo(w * 0.25, h * (est === 'largo' ? 0.95 : 0.55)); ctx.quadraticCurveTo(w * 0.62, h * 0.4, w * 0.5, -h * 0.1); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (est === 'cola') { ctx.beginPath(); ctx.ellipse(-w * 0.55 - g * 3, h * 0.05, 4, 12, 0.35, 0, PI2); ctx.fill(); ctx.stroke(); }
  if (est === 'moño') { ctx.beginPath(); ctx.arc(-w * 0.18 - g * 5, -h * 0.55, 6, 0, PI2); ctx.fill(); ctx.stroke(); }
  }
  if (capa === 'atras') { ctx.restore(); return; }
  // Orejas
  const oreja = (ox) => { ctx.fillStyle = tono(piel, -0.08); ctx.beginPath(); ctx.ellipse(ox, h * 0.02, 2.6, 4.2, 0, 0, PI2); ctx.fill(); ctx.stroke(); };
  if (g < 0.45) oreja(w * 0.5); oreja(-w * 0.5 + g * w * 0.42);
  // Cráneo + mandíbula (la barbilla se adelanta al girar)
  const forma = new Path2D(), bx = g * 3.2;
  forma.ellipse(0, -h * 0.08, w * 0.5, h * 0.44, 0, 0, PI2);
  forma.moveTo(w * 0.49 + g * 1.5, -h * 0.05); forma.quadraticCurveTo(bx + w * 0.3 + g * 2, h * 0.42, bx - 2 + g * 2, h * 0.5); forma.quadraticCurveTo(-w * 0.46 + g * 3, h * 0.36, -w * 0.49, -h * 0.05); forma.closePath();
  ctx.lineWidth = 1.1; ctx.strokeStyle = TRAZO; ctx.stroke(forma); ctx.fillStyle = piel; ctx.fill(forma);
  // Sombra lateral de la cara (luz de lado: misterio; en comedia, apenas un borde)
  ctx.save(); ctx.clip(forma); if (S.comico) ctx.globalAlpha *= 0.4;
  const lz = F.luzLado ?? -1, gr = ctx.createLinearGradient(-lz * w * 0.6, 0, lz * w * 0.6, 0);
  gr.addColorStop(0, 'rgba(10,16,34,0)'); gr.addColorStop(0.5, 'rgba(10,16,34,0.05)'); gr.addColorStop(1, 'rgba(10,16,34,0.42)'); ctx.fillStyle = gr; ctx.fillRect(-w, -h, w * 2, h * 2);
  ctx.fillStyle = 'rgba(10,16,34,0.16)'; ctx.fillRect(-w, h * 0.38, w * 2, h); // bajo la barbilla
  if (S.comico) ctx.globalAlpha /= 0.4;
  if (A.has('barba') || A.has('barba_corta')) { ctx.fillStyle = rgba(pelo.color, A.has('barba') ? 0.92 : 0.22); ctx.beginPath(); ctx.moveTo(-w * 0.52, h * 0.02); ctx.quadraticCurveTo(bx, h * 0.25, w * 0.52, h * 0.02); ctx.lineTo(w * 0.6, h * 0.6); ctx.lineTo(-w * 0.6, h * 0.6); ctx.closePath(); ctx.fill(); }
  ctx.restore();

  const CM = S.comico ? medidasCara(w, h, g) : null;
  const fx = CM ? CM.fx : g * w * 0.27, es = w * 0.215, eyY = CM ? CM.eyY : -h * 0.04;
  const ojos = CM ? CM.ojos : [{ x: fx + es * (1 - 0.62 * g), s: 1 - 0.22 * g, n: true }, { x: fx - es * (1 + 0.05 * g) * (1 - 0.35 * g), s: 1 - 0.9 * g, n: false }];
  // Ojos
  const ew = CM ? CM.ew : w * 0.15, eh = CM ? CM.eh : ew * 0.58, abiertoBase = clamp(1 - (F.parpado + F.parpadeo * (1 - F.parpado)), 0, 1.35);
  if (!CM) for (const o of ojos) {
    if (o.s < 0.4) continue;
    const ow = ew * o.s, sup = clamp(F.parpado + (1 - F.parpado) * F.parpadeo, -0.4, 1), inf = F.inferior;
    ctx.save(); ctx.translate(o.x, eyY);
    const ojo = new Path2D(); ojo.ellipse(0, 0, ow, eh * (1 + Math.max(0, -sup) * 0.6), 0, 0, PI2);
    ctx.fillStyle = '#e9ebee'; ctx.fill(ojo);
    ctx.save(); ctx.clip(ojo);
    const px = (F.mirada?.[0] ?? 0) * ow * 0.42 + g * ow * 0.18, py = (F.mirada?.[1] ?? 0) * eh * 0.35;
    ctx.fillStyle = S.ojos; ctx.beginPath(); ctx.arc(px, py, eh * 0.92, 0, PI2); ctx.fill();
    ctx.fillStyle = '#07080b'; ctx.beginPath(); ctx.arc(px, py, eh * 0.48 * F.pupila, 0, PI2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(px + eh * 0.3, py - eh * 0.3, eh * 0.18, 0, PI2); ctx.fill();
    if (S.brillo) { ctx.fillStyle = 'rgba(220,240,255,0.95)'; ctx.beginPath(); ctx.arc(px - eh * 0.12, py + eh * 0.1, eh * 0.26, 0, PI2); ctx.fill(); ctx.fillStyle = 'rgba(160,220,255,0.35)'; ctx.beginPath(); ctx.arc(px, py, eh * 1.1, 0, PI2); ctx.fill(); }
    // párpados (piel) que tapan desde arriba y desde abajo
    const top = -eh * 1.7 + (eh * 1.7) * clamp(sup + 0.25, 0, 1.25) * 1.0;
    ctx.fillStyle = tono(piel, -0.06); ctx.fillRect(-ow * 1.5, -eh * 3, ow * 3, eh * 3 + top);
    ctx.fillRect(-ow * 1.5, eh * (1 - inf * 0.9), ow * 3, eh * 3);
    ctx.restore();
    ctx.strokeStyle = TRAZO; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(-ow * 1.05, top * 0.2 + 0.4); ctx.quadraticCurveTo(0, top - 0.6 + Math.min(0, top) * 0.1, ow * 1.05, top * 0.2 + 0.4); ctx.stroke();
    if (S.accesorios.has('ojeras') || F.palidez > 0.2) { ctx.strokeStyle = 'rgba(60,50,80,0.45)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(0, eh * 0.6, ow * 0.85, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke(); }
    if (S.accesorios.has('arrugas')) { ctx.strokeStyle = 'rgba(40,30,30,0.35)'; ctx.lineWidth = 0.5; const sx = o.n ? 1 : -1; ctx.beginPath(); ctx.moveTo(sx * ow * 1.2, 0); ctx.lineTo(sx * ow * 1.7, -1); ctx.moveTo(sx * ow * 1.2, 1.2); ctx.lineTo(sx * ow * 1.7, 2.2); ctx.stroke(); }
    // Ceja
    const cin = F.cejaIn + (o.n ? 0 : F.asim), cout = F.cejaOut + (o.n ? 0 : F.asim * 0.6), sgn = o.n ? 1 : -1, by = -eh * 2.1;
    ctx.strokeStyle = tono(pelo.color, -0.2); ctx.lineWidth = 1.35 * (S.genero === 'f' ? 0.8 : 1); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-sgn * ow * 0.85, by - cin * 2.6); ctx.quadraticCurveTo(0, by - 1 - (cin + cout) * 1.4, sgn * ow * 1.15, by - cout * 2.4 + 0.6); ctx.stroke();
    ctx.restore();
    void abiertoBase;
  }
  // Nariz
  const nx = fx + g * w * 0.2, ny = CM ? CM.ny : h * 0.13;
  if (CM) caraComica(ctx, S, Q, F, CM, { w, h, piel, t });
  ctx.fillStyle = tono(piel, -0.05); ctx.strokeStyle = TRAZO; ctx.lineWidth = 0.8;
  if (!CM) { ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(8,10,18,0.7)'; ctx.beginPath(); ctx.moveTo(nx + g * 1.5, ny - 2.6); ctx.quadraticCurveTo(nx + 1.2 + g * 3, ny - 0.5, nx + 0.6 + g * 2.6, ny + 1.2); ctx.quadraticCurveTo(nx - 0.6, ny + 2, nx - 1.8 + g, ny + 0.9); ctx.stroke(); }
  // Boca: visema (forma) × apertura (envolvente de la voz real)
  const mx = CM ? CM.mx : fx * 0.92 + g * 1.6, my = CM ? CM.my : h * 0.29, ab = clamp(F.abre + (F.habla?.abre || 0), 0, 1.1), vis = F.habla?.visema || 'reposo';
  const VS = { A: [1, 1], E: [1.12, 0.58], I: [1.05, 0.42], O: [0.72, 0.9], U: [0.52, 0.62], M: [0.95, 0.05], F: [0.9, 0.18], reposo: [1, 0.5] }[vis] || [1, 0.5];
  const mw = w * 0.2 * (1 - 0.3 * g) * VS[0], mh = 6.2 * ab * VS[1], curva = F.boca * 2.2;
  ctx.save(); ctx.translate(mx, my);
  if (CM) { /* la boca ya la dibujó caraComica */ } else if (mh > 0.6) {
    ctx.fillStyle = '#2a0f12'; ctx.beginPath(); ctx.moveTo(-mw, -curva * 0.4); ctx.quadraticCurveTo(0, -mh * 0.45 + curva * 0.3, mw, -curva * 0.4); ctx.quadraticCurveTo(0, mh + curva * 0.5, -mw, -curva * 0.4); ctx.fill();
    if (mh > 2.5 && vis !== 'U') { ctx.fillStyle = '#d9d6cf'; ctx.fillRect(-mw * 0.6, -mh * 0.32 + curva * 0.15, mw * 1.2, Math.min(1.6, mh * 0.25)); }
    ctx.strokeStyle = TRAZO; ctx.lineWidth = 0.9; ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(60,20,22,0.95)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-mw, -curva * 0.5); ctx.quadraticCurveTo(0, curva * 0.7, mw, -curva * 0.5); ctx.stroke();
  }
  ctx.restore();
  if (A.has('bigote')) { const bw = w * 0.21, by = (ny + my) / 2 + 0.6; ctx.fillStyle = tono(pelo.color, -0.08); ctx.strokeStyle = 'rgba(8,10,18,0.55)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(mx, by - 1.3); ctx.quadraticCurveTo(mx + bw * 0.6, by - 2.2, mx + bw, by + 2.2); ctx.quadraticCurveTo(mx + bw * 0.5, by + 0.6, mx, by + 1); ctx.quadraticCurveTo(mx - bw * 0.5, by + 0.6, mx - bw, by + 2.2); ctx.quadraticCurveTo(mx - bw * 0.6, by - 2.2, mx, by - 1.3); ctx.fill(); ctx.stroke(); }
  if (A.has('cicatriz')) { ctx.strokeStyle = 'rgba(120,50,50,0.7)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(fx + w * 0.25, -h * 0.2); ctx.lineTo(fx + w * 0.15, h * 0.08); ctx.stroke(); }
  if (A.has('arrugas')) { ctx.strokeStyle = 'rgba(40,30,30,0.3)'; ctx.lineWidth = 0.6; for (const yy of [-0.28, -0.32]) { ctx.beginPath(); ctx.moveTo(fx - w * 0.2, h * yy); ctx.quadraticCurveTo(fx, h * yy - 1, fx + w * 0.2, h * yy); ctx.stroke(); } }
  if (F.sudor) { ctx.fillStyle = 'rgba(200,230,255,0.85)'; ctx.beginPath(); ctx.ellipse(fx + w * 0.3 - g * 3, -h * 0.25 + ((t * 0.7) % 1) * 6, 1.4, 2.4, 0, 0, PI2); ctx.fill(); }
  if (F.lagrima) { ctx.fillStyle = 'rgba(190,225,255,0.8)'; ctx.beginPath(); ctx.ellipse(ojos[0].x, eyY + 4 + ((t * 0.5) % 1) * 9, 1.2, 2, 0, 0, PI2); ctx.fill(); }
  // Pelo de delante
  ctx.fillStyle = pelo.color; ctx.strokeStyle = TRAZO; ctx.lineWidth = 0.9;
  const casco = (linea, extra = 0) => { ctx.beginPath(); ctx.ellipse(0, -h * 0.1, w * 0.53 + extra, h * 0.46 + extra, 0, Math.PI * 1.02, Math.PI * 1.98); ctx.lineTo(w * 0.5, -h * 0.12); linea(); ctx.closePath(); ctx.fill(); ctx.stroke(); };
  if (est === 'despeinado') { casco(() => { ctx.lineTo(w * 0.42, -h * 0.3); ctx.lineTo(w * 0.3, -h * 0.24); ctx.lineTo(fx + w * 0.12, -h * 0.36); ctx.lineTo(fx - w * 0.02, -h * 0.27); ctx.lineTo(-w * 0.18, -h * 0.34); ctx.quadraticCurveTo(-w * 0.45, -h * 0.25, -w * 0.53, -h * 0.02); }, 1.2);
    for (const [px_, py_, a_] of [[-0.28, -0.5, -0.7], [0.06, -0.55, -0.2], [0.3, -0.47, 0.6], [-0.47, -0.3, -1.2]]) { const ex = w * px_ + Math.sin(a_) * 3.2, ey = h * py_ - Math.cos(a_) * 3.2; ctx.beginPath(); ctx.moveTo(w * px_ - 3.4, h * py_ + 2.5); ctx.quadraticCurveTo(ex - 1.5, ey - 0.5, ex + 0.8, ey); ctx.quadraticCurveTo(w * px_ + 1, h * py_ + 0.5, w * px_ + 3.4, h * py_ + 3); ctx.closePath(); ctx.fill(); } }
  else if (est === 'recogido') { casco(() => { ctx.quadraticCurveTo(0, -h * 0.3, -w * 0.53, 0); }, 1.2); for (let i = 0; i < 6; i++) { const a = Math.PI * (1.05 + i * 0.16); ctx.beginPath(); ctx.arc(Math.cos(a) * w * 0.5, -h * 0.1 + Math.sin(a) * h * 0.45, 3, 0, PI2); ctx.fill(); } }
  else if (est === 'ondulado' || est === 'suelto') { casco(() => { ctx.quadraticCurveTo(fx + w * 0.15, -h * 0.4, fx - w * 0.12, -h * 0.3); ctx.quadraticCurveTo(-w * 0.45, -h * 0.18, -w * 0.58, h * 0.3); }, 0.9);
    if (est === 'suelto' && g < 0.5) { ctx.beginPath(); ctx.moveTo(w * 0.46, -h * 0.2); ctx.quadraticCurveTo(w * 0.62, h * 0.3, w * 0.52, h * 0.66); ctx.lineTo(w * 0.44, h * 0.6); ctx.quadraticCurveTo(w * 0.52, h * 0.2, w * 0.38, -h * 0.15); ctx.closePath(); ctx.fill(); } }
  else if (est === 'corto' || est === 'cola' || est === 'moño') casco(() => { ctx.quadraticCurveTo(fx + w * 0.1, -h * 0.34, -w * 0.15, -h * 0.3); ctx.quadraticCurveTo(-w * 0.45, -h * 0.25, -w * 0.52, -h * 0.02); });
  else if (est === 'raya') casco(() => { ctx.quadraticCurveTo(fx + w * 0.3, -h * 0.2, fx - w * 0.05, -h * 0.36); ctx.quadraticCurveTo(-w * 0.4, -h * 0.3, -w * 0.53, 0); }, 0.6);
  else if (est === 'flequillo') casco(() => { ctx.lineTo(w * 0.5, -h * 0.18); ctx.lineTo(-w * 0.5, -h * 0.18); ctx.lineTo(-w * 0.52, 0); });
  else if (est === 'largo' || est === 'melena') { casco(() => { ctx.quadraticCurveTo(fx + w * 0.1, -h * 0.36, fx - w * 0.1, -h * 0.32); ctx.quadraticCurveTo(-w * 0.45, -h * 0.2, -w * 0.56, h * 0.25); }, 0.8);
    ctx.beginPath(); ctx.moveTo(-w * 0.55, -h * 0.05); ctx.quadraticCurveTo(-w * 0.62, h * 0.5, -w * 0.4 + g * 2, h * 0.62); ctx.lineTo(-w * 0.42, -h * 0.05); ctx.fill(); }
  else if (est === 'rizado') { casco(() => { ctx.quadraticCurveTo(0, -h * 0.3, -w * 0.53, 0); }, 1.5); for (let i = 0; i < 9; i++) { const a = Math.PI * (1.02 + i * 0.12); ctx.beginPath(); ctx.arc(Math.cos(a) * w * 0.52, -h * 0.1 + Math.sin(a) * h * 0.46, 3.6, 0, PI2); ctx.fill(); ctx.stroke(); } }
  else if (est === 'rapado') { ctx.globalAlpha = 0.55; casco(() => { ctx.quadraticCurveTo(0, -h * 0.33, -w * 0.5, -h * 0.05); }, -0.3); ctx.globalAlpha = 1; }
  else if (est === 'calvo' && S.edad === 'mayor') { ctx.strokeStyle = pelo.color; ctx.lineCap = 'round';
    const lado = (x0, sg) => { for (let i = 0; i < 5; i++) { ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x0, -h * 0.2 + i * 1.6); ctx.quadraticCurveTo(x0 - sg * 1.8, -h * 0.08 + i * 1.6, x0 - sg * 0.4, h * 0.02 + i * 1.2); ctx.stroke(); } };
    lado(-w * 0.49 + g * w * 0.42 - 1.5, 1); if (g < 0.45) lado(w * 0.49 + 1.5, -1); }
  if (A.has('gorra')) { ctx.fillStyle = S.ropa.color; ctx.beginPath(); ctx.ellipse(0, -h * 0.2, w * 0.55, h * 0.36, 0, Math.PI, PI2); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(w * 0.35 + g * 4, -h * 0.2, w * 0.4, 2.4, 0, 0, PI2); ctx.fill(); ctx.stroke(); }
  const C = S.colores;
  if (A.has('panuelo')) { ctx.fillStyle = C.panuelo; ctx.beginPath(); ctx.ellipse(0, -h * 0.12, w * 0.57, h * 0.48, 0, Math.PI * 1.04, Math.PI * 1.96); ctx.quadraticCurveTo(0, -h * 0.42, -w * 0.55, -h * 0.22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-w * 0.52 - g * 3, -h * 0.3); ctx.lineTo(-w * 0.82 - g * 3, -h * 0.42); ctx.lineTo(-w * 0.74 - g * 3, -h * 0.16); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-w * 0.35 + i * w * 0.15, -h * 0.38 + (i % 2) * 2, 0.8, 0, PI2); ctx.fill(); } }
  if (A.has('gorra_reves')) { ctx.fillStyle = C.gorra_reves; ctx.beginPath(); ctx.ellipse(0, -h * 0.2, w * 0.55, h * 0.36, 0, Math.PI, PI2); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(-w * 0.5 - g * 3, -h * 0.26, w * 0.2, 2, -0.25, 0, PI2); ctx.fill(); ctx.stroke(); }
  if (A.has('casco')) { ctx.fillStyle = C.casco; ctx.beginPath(); ctx.ellipse(0, -h * 0.2, w * 0.62, h * 0.44, 0, Math.PI, PI2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-w * 0.12, -h * 0.19, w * 0.82, 3.4, 0, 0, PI2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#c9c9c9'; ctx.fillRect(fx + w * 0.05, -h * 0.5, 4, 5); ctx.strokeRect(fx + w * 0.05, -h * 0.5, 4, 5); }
  if (A.has('sombrero')) { ctx.fillStyle = C.sombrero; ctx.beginPath(); ctx.ellipse(0, -h * 0.34, w * 0.82, 3, 0, 0, PI2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.roundRect(-w * 0.42, -h * 0.76, w * 0.84, h * 0.44, 4); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1a1612'; ctx.fillRect(-w * 0.42, -h * 0.42, w * 0.84, 2.6); }
  if (A.has('tizne')) { ctx.fillStyle = 'rgba(28,24,22,0.38)'; for (const [a, b, rx, ry] of [[0.25, 0.12, 4, 2.6], [-0.15, -0.3, 5, 2], [0.05, 0.32, 3, 2]]) { ctx.beginPath(); ctx.ellipse(fx + w * a, h * b, rx, ry, 0.3, 0, PI2); ctx.fill(); } }
  if (A.has('lentes_redondos')) { ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 1.1;
    for (const o of ojos) { if (o.s < 0.4) continue; ctx.beginPath(); ctx.ellipse(o.x, eyY, ew * 1.35 * o.s, eh * 1.9, 0, 0, PI2); ctx.stroke(); ctx.fillStyle = 'rgba(170,200,230,0.12)'; ctx.fill(); }
    if (ojos[1].s >= 0.4) { ctx.beginPath(); ctx.moveTo(ojos[1].x + ew * 1.35 * ojos[1].s, eyY - 0.5); ctx.lineTo(ojos[0].x - ew * 1.35 * ojos[0].s, eyY - 0.5); ctx.stroke(); } }
  if (A.has('lentes')) {
    ctx.strokeStyle = '#15171c'; ctx.lineWidth = 1.1;
    for (const o of ojos) { if (o.s < 0.4) continue; ctx.beginPath(); ctx.roundRect(o.x - ew * 1.35 * o.s, eyY - eh * 1.5, ew * 2.7 * o.s, eh * 2.9, 2.2); ctx.stroke(); ctx.fillStyle = 'rgba(170,200,230,0.12)'; ctx.fill(); }
    if (ojos[1].s >= 0.4) { ctx.beginPath(); ctx.moveTo(ojos[1].x + ew * 1.35 * ojos[1].s, eyY - 0.5); ctx.lineTo(ojos[0].x - ew * 1.35 * ojos[0].s, eyY - 0.5); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(ojos[1].s >= 0.4 ? ojos[1].x - ew * 1.35 * ojos[1].s : ojos[0].x - ew * 1.35 * ojos[0].s, eyY - 0.5); ctx.lineTo(-w * 0.5 + g * w * 0.42, eyY); ctx.stroke();
  }
  if (A.has('aretes')) { ctx.strokeStyle = C.aretes; ctx.lineWidth = 1.4; for (const ox of [w * 0.5, -w * 0.5 + g * w * 0.42]) { if (ox > 0 && g >= 0.45) continue; ctx.beginPath(); ctx.arc(ox, h * 0.16, 3, 0, PI2); ctx.stroke(); } }
  if (A.has('tubos')) { ctx.strokeStyle = TRAZO; ctx.lineWidth = 0.9; for (const [px_, py_, an_] of [[-0.44, -0.36, -0.9], [-0.27, -0.52, -0.4], [0, -0.58, 0], [0.27, -0.52, 0.4], [0.44, -0.36, 0.9]]) { ctx.save(); ctx.translate(w * px_, h * py_); ctx.rotate(an_); ctx.fillStyle = C.tubos; ctx.beginPath(); ctx.roundRect(-4.4, -3.4, 8.8, 6.8, 2.6); ctx.fill(); ctx.stroke(); ctx.fillStyle = tono(C.tubos, 0.45); ctx.fillRect(-2.8, -1.7, 5.6, 1.2); ctx.fillRect(-2.8, 0.7, 5.6, 1.2); ctx.restore(); } }
  if (A.has('lapiz_oreja')) { ctx.save(); ctx.translate(-w * 0.44 + g * w * 0.4, -h * 0.12); ctx.rotate(-0.25); ctx.fillStyle = '#f2b51d'; ctx.strokeStyle = TRAZO; ctx.lineWidth = 0.7; ctx.fillRect(-8, -1.3, 17, 2.6); ctx.strokeRect(-8, -1.3, 17, 2.6); ctx.fillStyle = '#e88a8a'; ctx.fillRect(-10.5, -1.3, 2.6, 2.6); ctx.restore(); }
  ctx.restore();
}

function torsoRopa(ctx, S, Q, hip, th, lzLado) {
  const m = S.m, g = Q.giro, L = m.torso, R = S.ropa, tipo = R.tipo, sw = m.hombros * (1 - 0.38 * g), ww = m.caderas * 0.95 * (1 - 0.3 * g) + 2, hw = m.caderas * (1 - 0.3 * g) + 2.5, cx = g * 2;
  ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(th); ctx.translate(0, -L);
  const largo = tipo === 'abrigo' || tipo === 'bata' ? 44 : tipo === 'vestido' ? 40 : tipo === 'bombero' ? 22 : tipo === 'harapos' ? 10 : 0;
  const A = S.accesorios, C = S.colores;
  if (A.has('mochila')) { ctx.fillStyle = C.mochila; ctx.strokeStyle = TRAZO; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.roundRect(cx - sw - 9 + g * 2, 4, 13, L * 0.62, 4); ctx.fill(); ctx.stroke(); ctx.fillStyle = tono(C.mochila, -0.25); ctx.fillRect(cx - sw - 8 + g * 2, L * 0.36, 11, 7); }
  // Falda del abrigo/bata/vestido (tapa los muslos)
  if (largo) {
    const col = tipo === 'bata' ? '#d7dbe0' : R.color;
    ctx.fillStyle = tono(col, -0.05); ctx.strokeStyle = TRAZO; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(cx - hw, L * 0.7); ctx.lineTo(cx - hw - 5 - (tipo === 'vestido' ? 3 : 0), L + largo); ctx.lineTo(cx + hw + 6 + g * 2, L + largo); ctx.lineTo(cx + hw, L * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  const cuerpo = new Path2D();
  cuerpo.moveTo(cx - sw + 1, 2); cuerpo.quadraticCurveTo(cx - sw - 2, 4, cx - sw - 1.5, 12); cuerpo.lineTo(cx - ww, L * 0.62); cuerpo.lineTo(cx - hw, L + 2);
  cuerpo.lineTo(cx + hw + g * 1.5, L + 2); cuerpo.lineTo(cx + ww + g * 2.5, L * 0.62); cuerpo.lineTo(cx + sw + 1.5 + g * 3, 12); cuerpo.quadraticCurveTo(cx + sw + 2, 4, cx + sw - 1, 2); cuerpo.closePath();
  const col = colorCuerpo(R);
  ctx.fillStyle = col; ctx.fill(cuerpo); ctx.lineWidth = 1; ctx.strokeStyle = TRAZO; ctx.stroke(cuerpo);
  ctx.save(); ctx.clip(cuerpo);
  if (tipo === 'cardigan') {
    ctx.fillStyle = R.interior; ctx.beginPath(); ctx.moveTo(cx - 5 + g * 2, 0); ctx.lineTo(cx + 6 + g * 2, 0); ctx.lineTo(cx + 3 + g * 3, L + 2); ctx.lineTo(cx - 1 + g * 3, L + 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(8,10,18,0.6)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(cx - 5 + g * 2, 0); ctx.lineTo(cx - 1 + g * 3, L + 2); ctx.moveTo(cx + 6 + g * 2, 0); ctx.lineTo(cx + 3 + g * 3, L + 2); ctx.stroke();
    ctx.fillStyle = '#d8cdb5'; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.arc(cx - 2.2 + g * 2.6 + i * 0.4, i * L * 0.2, 0.9, 0, PI2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(8,10,18,0.25)'; ctx.lineWidth = 0.5; for (let y = 6; y < L; y += 3) { ctx.beginPath(); ctx.moveTo(cx - sw - 2, y); ctx.lineTo(cx - 6 + g * 2, y + 0.5); ctx.moveTo(cx + 7 + g * 2, y + 0.5); ctx.lineTo(cx + sw + 4, y); ctx.stroke(); }
  } else if (tipo === 'chaqueta' || tipo === 'abrigo' || tipo === 'bata') {
    ctx.fillStyle = R.interior; ctx.beginPath(); ctx.moveTo(cx - 4 + g * 2, 0); ctx.lineTo(cx + 5 + g * 2, 0); ctx.lineTo(cx + 2 + g * 3, L * 0.62); ctx.lineTo(cx + g * 3 - 1, L * 0.62); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(8,10,18,0.6)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(cx - 5 + g * 2, 0); ctx.lineTo(cx - 1 + g * 3, L * 0.3); ctx.moveTo(cx + 6 + g * 2, 0); ctx.lineTo(cx + 3 + g * 3, L * 0.3); ctx.moveTo(cx + 2 + g * 3, L * 0.62); ctx.lineTo(cx + 2 + g * 3, L + 2); ctx.stroke();
  } else if (tipo === 'chaleco') { // chaleco de portero sobre camisa
    ctx.fillStyle = R.color; ctx.beginPath(); ctx.moveTo(cx - sw - 2, 0); ctx.lineTo(cx - 2 + g * 2, 0); ctx.lineTo(cx + 1 + g * 3, L * 0.55); ctx.lineTo(cx + 1 + g * 3, L + 3); ctx.lineTo(cx - hw - 2, L + 3); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + 5 + g * 2, 0); ctx.lineTo(cx + sw + 4, 0); ctx.lineTo(cx + hw + 4, L + 3); ctx.lineTo(cx + 3 + g * 3, L + 3); ctx.lineTo(cx + 3 + g * 3, L * 0.55); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9b25a'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(cx + 0.5 + g * 3, L * 0.62 + i * L * 0.12, 0.8, 0, PI2); ctx.fill(); }
  } else if (tipo === 'policia') {
    ctx.strokeStyle = 'rgba(8,10,18,0.5)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(cx + 1 + g * 2.5, 3); ctx.lineTo(cx + 1.5 + g * 3, L + 2); ctx.stroke();
    for (const ox of [-sw * 0.55, sw * 0.45]) { ctx.strokeRect(cx + ox + g * 2, L * 0.18, 7, 5); }
    ctx.fillStyle = '#d4b24a'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 1.4 : 3; ctx.lineTo(cx + sw * 0.5 + g * 2 + 3.5 + Math.cos(a) * r, L * 0.12 + Math.sin(a) * r); } ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#121418'; ctx.fillRect(cx - hw - 2, L - 3, hw * 2 + 6, 4); ctx.fillStyle = '#b9a35a'; ctx.fillRect(cx + g * 3 - 1, L - 3, 3, 4);
  } else if (tipo === 'blusa') {
    ctx.fillStyle = tono(R.color, -0.08); ctx.beginPath(); ctx.moveTo(cx - 6 + g * 2, 0); ctx.lineTo(cx + g * 2, 6); ctx.lineTo(cx - 2 + g * 2, 0); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(cx + 7 + g * 2, 0); ctx.lineTo(cx + 1 + g * 2, 6); ctx.lineTo(cx + 3 + g * 2, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(8,10,18,0.25)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(cx - ww * 0.5, L * 0.7); ctx.quadraticCurveTo(cx, L * 0.78, cx + ww * 0.6, L * 0.7); ctx.stroke();
  } else if (tipo === 'mezclilla') {
    ctx.fillStyle = R.interior; ctx.beginPath(); ctx.moveTo(cx - 4 + g * 2, 0); ctx.lineTo(cx + 5 + g * 2, 0); ctx.lineTo(cx + 2 + g * 3, L * 0.5); ctx.lineTo(cx + g * 3 - 1, L * 0.5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(214,150,80,0.75)'; ctx.lineWidth = 0.5; ctx.setLineDash([1.2, 1]); ctx.beginPath(); ctx.moveTo(cx - sw - 2, L * 0.3); ctx.lineTo(cx + sw + 3, L * 0.3); ctx.moveTo(cx - sw - 2, L * 0.82); ctx.lineTo(cx + hw + 3, L * 0.82); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(8,10,18,0.5)'; ctx.lineWidth = 0.7; for (const ox of [-sw * 0.6, sw * 0.4]) ctx.strokeRect(cx + ox + g * 2, L * 0.34, 7, 6);
  } else if (tipo === 'bombero') {
    ctx.fillStyle = '#cfd6d8'; for (const yy of [L * 0.55, L * 0.88]) ctx.fillRect(cx - sw - 4, yy, sw * 2 + 10, 3); ctx.fillStyle = 'rgba(8,10,18,0.55)'; ctx.fillRect(cx + 0.5 + g * 3, 0, 1.2, L + 4);
  } else if (tipo === 'harapos') {
    ctx.fillStyle = 'rgba(30,26,20,0.35)'; for (const [a, b, r] of [[-0.4, 0.3, 4], [0.3, 0.6, 5], [-0.1, 0.85, 3.5]]) { ctx.beginPath(); ctx.ellipse(cx + sw * a, L * b, r, r * 0.7, 0.4, 0, PI2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(8,10,18,0.55)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(cx + sw * 0.2, L * 0.4); ctx.lineTo(cx + sw * 0.35, L * 0.5); ctx.lineTo(cx + sw * 0.25, L * 0.56); ctx.stroke();
  } else if (tipo === 'delantal') {
    ctx.fillStyle = R.color; ctx.beginPath(); ctx.moveTo(cx - sw * 0.45 + g * 2, L * 0.12); ctx.lineTo(cx + sw * 0.55 + g * 2, L * 0.12); ctx.lineTo(cx + hw + 2, L + 4); ctx.lineTo(cx - hw - 1, L + 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(8,10,18,0.45)'; ctx.lineWidth = 0.6; ctx.stroke(); ctx.strokeRect(cx - 5 + g * 2, L * 0.6, 11, 8);
  } else if (tipo === 'sudadera') {
    ctx.strokeStyle = 'rgba(8,10,18,0.5)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.roundRect(cx - ww * 0.55 + g * 3, L * 0.62, ww * 1.1, L * 0.24, 3); ctx.stroke();
    ctx.strokeStyle = '#d0d4da'; ctx.beginPath(); ctx.moveTo(cx - 2 + g * 2, 3); ctx.lineTo(cx - 2.5 + g * 2, 14); ctx.moveTo(cx + 3 + g * 2, 3); ctx.lineTo(cx + 3.5 + g * 2, 14); ctx.stroke();
  } else if (tipo === 'camiseta') { // cuello redondo y, con «interior», una franja en el pecho
    ctx.fillStyle = tono(R.color, -0.18); ctx.beginPath(); ctx.ellipse(cx + g * 2, 0, 7.6, 4.8, 0, 0, PI2); ctx.fill(); ctx.fillStyle = R.interior; ctx.fillRect(cx - sw * 2, L * 0.34, sw * 4, L * 0.17);
  } else if (tipo === 'sueter') {
    ctx.strokeStyle = 'rgba(8,10,18,0.35)'; ctx.lineWidth = 0.6; for (let y = L - 4; y < L + 2; y += 1.6) { ctx.beginPath(); ctx.moveTo(cx - hw, y); ctx.lineTo(cx + hw + 2, y); ctx.stroke(); }
  } else if (tipo === 'camisa' || tipo === 'uniforme') {
    ctx.strokeStyle = 'rgba(8,10,18,0.45)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(cx + 1 + g * 2.5, 3); ctx.lineTo(cx + 1.5 + g * 3, L + 2); ctx.stroke();
    ctx.fillStyle = 'rgba(8,10,18,0.5)'; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.arc(cx + 2.6 + g * 3, i * L * 0.19, 0.6, 0, PI2); ctx.fill(); }
    if (tipo === 'uniforme') { ctx.fillStyle = '#c9b25a'; ctx.fillRect(cx + sw * 0.35, L * 0.2, 4, 3); }
  }
  // Volumen: lado en sombra
  const gr = ctx.createLinearGradient(-lzLado * sw * 1.2 + cx, 0, lzLado * sw * 1.2 + cx, 0); gr.addColorStop(0, 'rgba(255,255,255,0.06)'); gr.addColorStop(0.55, S.comico ? 'rgba(60,20,30,0)' : 'rgba(8,12,28,0.08)'); gr.addColorStop(1, S.comico ? 'rgba(60,20,30,0.2)' : 'rgba(8,12,28,0.45)');
  ctx.fillStyle = gr; ctx.fillRect(cx - sw * 2, -4, sw * 4, L + 10);
  ctx.restore();
  // Cuello de la ropa / capucha / bufanda
  if (tipo === 'sudadera') { ctx.fillStyle = tono(R.color, -0.15); ctx.strokeStyle = TRAZO; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(cx - sw * 0.75, 3); ctx.quadraticCurveTo(cx - sw * 0.7, -5, cx + g * 2, -4.5); ctx.quadraticCurveTo(cx + sw * 0.7, -5, cx + sw * 0.78, 3); ctx.quadraticCurveTo(cx + g * 2, 7, cx - sw * 0.75, 3); ctx.fill(); ctx.stroke(); }
  if (S.accesorios.has('bufanda')) { ctx.fillStyle = '#6e2b2e'; ctx.strokeStyle = TRAZO; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.roundRect(cx - sw * 0.6, -2, sw * 1.25, 7, 3); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.roundRect(cx + 2 + g * 2, 2, 5, 22, 2); ctx.fill(); ctx.stroke(); }
  if (tipo === 'delantal') { ctx.fillStyle = R.color; ctx.strokeStyle = TRAZO; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(cx - hw - 1, L + 2); ctx.lineTo(cx - hw - 3, L + 26); ctx.lineTo(cx + hw + 4, L + 26); ctx.lineTo(cx + hw + 2, L + 2); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (tipo === 'harapos') { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(cx - hw - 1, L); for (let i = 0; i <= 8; i++) ctx.lineTo(cx - hw - 1 + i * (hw * 2 + 3) / 8, L + 6 + (i % 2) * 5); ctx.lineTo(cx + hw + 2, L); ctx.closePath(); ctx.fill(); }
  if (S.accesorios.has('radio_hombro')) { ctx.fillStyle = C.radio_hombro; ctx.strokeStyle = TRAZO; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.roundRect(cx + sw * 0.45 + g * 2, 2, 5, 8, 1); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx + sw * 0.45 + g * 2 + 4, 2); ctx.lineTo(cx + sw * 0.45 + g * 2 + 4, -5); ctx.stroke(); }
  if (S.accesorios.has('llavero')) { ctx.strokeStyle = '#b7a46a'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(cx + hw + 1, L + 3, 2.2, 0, PI2); ctx.stroke(); ctx.fillStyle = '#b7a46a'; for (let i = 0; i < 3; i++) ctx.fillRect(cx + hw - 1 + i * 1.6, L + 5, 0.9, 5 + i); }
  if (S.accesorios.has('corbata')) { ctx.fillStyle = C.corbata; ctx.strokeStyle = TRAZO; ctx.lineWidth = 0.8; const kx = cx + g * 2.5; ctx.beginPath(); ctx.moveTo(kx - 2.6, 1); ctx.lineTo(kx + 2.8, 1); ctx.lineTo(kx + 1.6, 5); ctx.lineTo(kx + 4.2, L * 0.6); ctx.lineTo(kx + 0.3, L * 0.72); ctx.lineTo(kx - 3.6, L * 0.6); ctx.lineTo(kx - 1.4, 5); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (S.accesorios.has('collar')) { ctx.strokeStyle = '#c8c3b4'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(cx + g * 2, -2, 6.5, 0.2, Math.PI - 0.2); ctx.stroke(); }
  ctx.restore();
}

// Dibuja el personaje con los pies en (x, y) a «px» píxeles por unidad. estado: { pose (preparada), expr, parpadeo, mirada, habla, mira (1|-1), t, luzLado }
// Devuelve los emisores de luz que carga (linterna, teléfono, vela) en coordenadas del lienzo actual.
// Con S.silueta (o est.silueta) el personaje sale como una sombra negra recortada (el hombre sin cara, una figura a contraluz);
// est.alfa < 1 lo deja semitransparente (reflejos, fantasmas).
let capa = null;
export function dibujarPersonaje(ctx, S, est, x, y, px) {
  const sil = est.silueta ?? S.silueta, alfa = est.alfa ?? 1;
  if (!sil && alfa >= 1) return dibujarCuerpo(ctx, S, est, x, y, px);
  const cv = ctx.canvas; if (!capa || capa.width !== cv.width || capa.height !== cv.height) capa = createCanvas(cv.width, cv.height);
  const k = capa.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-over'; k.globalAlpha = 1; k.clearRect(0, 0, capa.width, capa.height);
  k.setTransform(ctx.getTransform()); const r = dibujarCuerpo(k, S, est, x, y, px);
  if (sil) { k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-atop'; k.fillStyle = typeof sil === 'string' ? sil : '#06070a'; k.fillRect(0, 0, capa.width, capa.height); k.globalCompositeOperation = 'source-over'; }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha *= alfa; ctx.drawImage(capa, 0, 0); ctx.restore();
  return sil ? { ...r, emisor: null } : r;
}
function dibujarCuerpo(ctx, S, est, x, y, px) {
  const Q = est.pose, K = esqueleto(Q, S), sx = est.mira < 0 ? -1 : 1, R = S.ropa, t = est.t || 0;
  const lz = (est.luzLado ?? -1) * sx; // en el marco local
  ctx.save(); ctx.translate(x, y); ctx.scale(px * sx, px);
  // Sombra en el piso
  ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.beginPath(); ctx.ellipse(K.hip[0] * 0.3, 0, 20 * S.m.grosor + 6, 3.4, 0, 0, PI2); ctx.fill();
  const piel = est.expr?.palidez > 0 ? mezcla(S.piel, '#b9c3cf', est.expr.palidez * 0.8) : S.piel;
  const falda = R.tipo === 'vestido';
  const pierna = (p, lejos) => {
    const osc = lejos ? -0.22 : 0, pant = tono(falda ? piel : R.pantalon, osc), r = S.m.grosor;
    miembro(ctx, p.Hj, p.K, 8.4 * r, 7 * r, pant, lz, S.comico); miembro(ctx, p.K, p.A, 6.9 * r, 5 * r, pant, lz, S.comico);
    ctx.fillStyle = tono(S.accesorios.has('descalzo') ? tono(piel, -0.1) : R.zapatos, osc); ctx.strokeStyle = TRAZO; ctx.lineWidth = 0.9;
    if (!lejos && S.accesorios.has('curita')) { ctx.save(); ctx.fillStyle = '#e8c9a0'; ctx.translate(p.K[0], p.K[1]); ctx.rotate(Math.atan2(p.A[1] - p.K[1], p.A[0] - p.K[0])); ctx.fillRect(-1.5, -3, 4, 6); ctx.restore(); ctx.fillStyle = tono(S.accesorios.has('descalzo') ? tono(piel, -0.1) : R.zapatos, osc); }
    const an = Math.atan2(p.T[1] - p.A[1], p.T[0] - p.A[0]); ctx.save(); ctx.translate(p.A[0], p.A[1]); ctx.rotate(an);
    const L = Math.hypot(p.T[0] - p.A[0], p.T[1] - p.A[1]); ctx.beginPath(); ctx.moveTo(-3.5, -3.2); ctx.quadraticCurveTo(L * 0.6, -4.5, L + 1, 0.8); ctx.lineTo(L + 1, 2.6); ctx.lineTo(-4, 2.6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  };
  const brazo = (b, lejos, tipoMano) => {
    const osc = lejos ? (S.comico ? -0.1 : -0.22) : 0, manga = colorManga(R), r = S.m.grosor;
    miembro(ctx, b.S, b.E, 5.9 * r, 5 * r, tono(manga, osc), lz, S.comico);
    miembro(ctx, b.E, b.H, 5 * r, 3.9 * r, tono(R.manga === 'corta' ? piel : manga, osc), lz, S.comico);
    // codo: pliegue de la tela en el lado de dentro
    const u1 = [b.E[0] - b.S[0], b.E[1] - b.S[1]], u2 = [b.H[0] - b.E[0], b.H[1] - b.E[1]], cr = u1[0] * u2[1] - u1[1] * u2[0];
    if (Math.abs(cr) > 60) { const an = Math.atan2(u2[1], u2[0]) - Math.sign(cr) * Math.PI / 2; ctx.strokeStyle = 'rgba(6,10,24,0.55)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(b.E[0], b.E[1], 3.2 * r, an - 0.5, an + 0.5); ctx.stroke(); }
    if (R.manga !== 'corta' && !['vestido'].includes(R.tipo)) { const k = 0.14, P1 = [b.H[0] + (b.E[0] - b.H[0]) * k, b.H[1] + (b.E[1] - b.H[1]) * k]; capsula(ctx, P1, b.H.map((v, i) => v + (b.E[i] - v) * 0.02), 4.1 * r, 4.1 * r, tono(manga, osc - 0.12)); }
    if (S.accesorios.has('reloj') && !lejos) capsula(ctx, b.H, b.E.map((v, i) => b.H[i] + (v - b.H[i]) * 0.12), 3.7, 3.7, '#20242c');
    if (R.tipo === 'bombero') capsula(ctx, b.E.map((v, i) => v + (b.H[i] - v) * 0.55), b.E.map((v, i) => v + (b.H[i] - v) * 0.68), 4.3 * r, 4.1 * r, tono('#cfd6d8', osc), 'rgba(0,0,0,0)', 0);
    (S.comico ? manoComica : mano)(ctx, b.H, b.E, tipoMano, tono(piel, osc), lejos ? -1 : 1);
  };
  if (S.comico) cabeza(ctx, S, Q, { ...est.expr }, K.cab[0], K.cab[1], K.ac, t, 'atras');
  brazo(K.bF, true, Q.manoF);
  pierna(K.pF, true); pierna(K.pN, false);
  // Cuello
  capsula(ctx, K.mundo(0, 2), [K.cuello[0] + Math.sin(K.ac) * S.m.cuello * 1.2, K.cuello[1] - Math.cos(K.ac) * S.m.cuello * 1.2], 3.4, 3.2, tono(piel, -0.12));
  torsoRopa(ctx, S, Q, K.hip, K.th, lz);
  cabeza(ctx, S, Q, { ...est.expr, parpadeo: est.parpadeo || 0, mirada: est.mirada, habla: est.habla, luzLado: lz }, K.cab[0], K.cab[1], K.ac, t, S.comico ? 'frente' : null);
  let emisor = null;
  const obj = est.objeto === 'nada' ? null : est.objeto ?? Q.objeto, alOido = obj === 'telefono' && K.bN.H[1] < K.cuello[1] + 2;
  if (!alOido) brazo(K.bN, false, Q.manoN);
  if (obj && S.comico && objetoComico(ctx, obj, K.bN.H, sx)) { /* objeto de comedia, sin luz propia */
  } else if (obj) {
    const luz = objetoMano(ctx, obj, K.bN.H, K.bN.E, t, K.bN.H[1] < K.cuello[1] + 2, S.comico);
    if (luz) { // a coordenadas del lienzo (antes del translate/scale propios)
      const an = Math.atan2(K.bN.H[1] - K.bN.E[1], K.bN.H[0] - K.bN.E[0]), [lx, ly] = rot(luz.local[0], luz.local[1], an);
      const wx = x + (K.bN.H[0] + lx) * px * sx, wy = y + (K.bN.H[1] + ly) * px;
      emisor = { ...luz, x: wx, y: wy, angulo: sx > 0 ? an : Math.PI - an, alcance: luz.alcance * px, t };
    }
  }
  if (alOido) brazo(K.bN, false, Q.manoN);
  ctx.restore();
  return { emisor, cabeza: [x + K.cab[0] * px * sx, y + K.cab[1] * px], cadera: [x + K.hip[0] * px * sx, y + K.hip[1] * px], alto: -K.cab[1] + S.m.cabezaH * 0.5 };
}
