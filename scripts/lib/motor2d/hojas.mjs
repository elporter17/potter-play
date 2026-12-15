// Hojas de muestra para aprobar el estilo de una serie antes de producirla: todos sus personajes en varias poses y
// expresiones (primeros planos), y sus fondos con la luz de cada uno.
import { createCanvas } from '@napi-rs/canvas';
import { normalizar, preparar, poseBase, dibujarPersonaje, mezclarExpr } from './personaje.mjs';
import { FONDOS, OBJETOS, pisoY, escalaZ } from './fondos.mjs';
import { iluminar, lluviaVentana, niebla, acabado } from './luz.mjs';
import { W, H } from './util.mjs';

const POSES_MUESTRA = [['de_pie', 'de pie'], ['caminar', 'caminar'], ['brazos_cruzados', 'brazos cruzados'], ['telefono', 'al teléfono'], ['mirar_telefono', 'mirar celular', true], ['asustado', 'asustado']];
const EXPR_MUESTRA = ['neutral', 'sospecha', 'miedo', 'terror', 'triste', 'sonrisa'];

function etiqueta(ctx, txt, x, y, size = 30, color = '#E8EEF8', centro = true) { ctx.font = `800 ${size}px Montserrat`; ctx.fillStyle = color; ctx.textAlign = centro ? 'center' : 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y); }

export function hojaPersonajes(g) {
  const ids = Object.keys(g.personajes || {}), cw = 340, fila = 760, caras = 360, cab = 110;
  const poses = g.muestra?.poses || POSES_MUESTRA, exprs = g.muestra?.expresiones || EXPR_MUESTRA;
  const cv = createCanvas(cw * poses.length, ids.length * (fila + caras + cab)), ctx = cv.getContext('2d');
  const fondo = ctx.createLinearGradient(0, 0, 0, cv.height); fondo.addColorStop(0, '#1b2233'); fondo.addColorStop(1, '#0d111b'); ctx.fillStyle = fondo; ctx.fillRect(0, 0, cv.width, cv.height);
  const tmp = createCanvas(cw, caras), tc = tmp.getContext('2d');
  ids.forEach((id, k) => {
    const d = g.personajes[id], S = normalizar(id, d), y0 = k * (fila + caras + cab);
    etiqueta(ctx, `${d.nombre || id}  ·  ${id}`, 30, y0 + 50, 44, '#FFD23C', false);
    const v = typeof d.voz === 'string' ? d.voz : d.voz?.voz; if (v) etiqueta(ctx, `voz ${v}${d.voz?.filtro ? ' + ' + d.voz.filtro : ''}${d.parpadeo === false ? ' · no parpadea' : ''}`, 30, y0 + 92, 24, '#9fb0c8', false);
    const exprBase = d.parpadeo === false ? 'sonrisa_rara' : 'neutral';
    poses.forEach(([p, nombre, sentado], i) => {
      const x = i * cw + cw / 2, piso = y0 + cab + fila - 50;
      ctx.fillStyle = 'rgba(255,255,255,0.03)'; ctx.fillRect(i * cw + 6, y0 + cab, cw - 12, fila - 10);
      if (sentado) { ctx.fillStyle = '#2a3142'; ctx.fillRect(x - 150, piso - 150, 170, 150); }
      const Q = preparar(poseBase(p, 0.3, !!sentado), S);
      dibujarPersonaje(ctx, S, { pose: Q, expr: mezclarExpr(exprBase, exprBase, 1), mira: 1, t: 0.3, mirada: [0.3, p === 'mirar_telefono' ? 0.8 : 0], objeto: Q.objeto }, x, piso, 3.4);
      etiqueta(ctx, nombre, x, y0 + cab + fila - 22, 24, '#c9d3e3');
    });
    exprs.forEach((e, i) => { // primeros planos
      const yC = y0 + cab + fila; tc.setTransform(1, 0, 0, 1, 0, 0); tc.clearRect(0, 0, cw, caras);
      const px = 8.2, alto = (S.m.muslo + S.m.pierna + S.m.torso + S.m.cuello + S.m.cabezaH * 0.5 + 5) * px;
      dibujarPersonaje(tc, S, { pose: preparar(poseBase('de_pie'), S), expr: mezclarExpr(e, e, 1), mira: 1, t: 0.5, mirada: e === 'sospecha' ? [0.6, 0] : [-0.2, 0] }, cw / 2 - 10, alto + caras * 0.45, px);
      ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fillRect(i * cw + 6, yC, cw - 12, caras - 10);
      ctx.drawImage(tmp, i * cw, yC); etiqueta(ctx, e, i * cw + cw / 2, yC + caras - 34, 24, '#c9d3e3');
    });
  });
  return cv;
}

export function hojaFondos(g) {
  const usados = [...new Set((g.episodios || []).flatMap((e) => e.escenas.map((s) => s.fondo)).filter((f) => FONDOS[f]))];
  const lista = (g.muestra?.fondos || usados), cols = 2, esc = 0.5, cv = createCanvas(W * esc * cols, H * esc * Math.ceil(lista.length / cols)), o = cv.getContext('2d');
  const c = createCanvas(W, H), ctx = c.getContext('2d');
  lista.forEach((n, i) => {
    const F = FONDOS[n]; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    F.pintar(ctx, {}); if (F.ventanas?.length) lluviaVentana(ctx, F.ventanas, 3.3, 0.8);
    const luces = F.luces({});
    for (const ob of F.fijos || []) { const z = ob.z ?? 0.3, y = ob.y != null ? ob.y * H : pisoY(z); const l = OBJETOS[ob.id](ctx, ob.x * W, y, escalaZ(z) * (ob.escala ?? 1), 3.3, ob); if (l) luces.push(l); }
    if (F.exterior) niebla(ctx, 2, { fuerza: 0.7 });
    iluminar(ctx, { cam: (x) => x.setTransform(1, 0, 0, 1, 0, 0), luces, oscuridad: F.oscuridad, t: 3.3 });
    acabado(ctx, { frame: i, vineta: 0.6, grano: 0.07, tonoFrio: 0.22 });
    const x = (i % cols) * W * esc, y = Math.floor(i / cols) * H * esc; o.drawImage(c, x, y, W * esc, H * esc);
    o.fillStyle = 'rgba(0,0,0,0.6)'; o.fillRect(x, y, W * esc, 56); etiqueta(o, n, x + 20, y + 29, 30, '#FFD23C', false);
  });
  return cv;
}
