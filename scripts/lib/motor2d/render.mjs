// Dibuja un instante cualquiera de un episodio compilado (guion.mjs → compilar): escena con cámara, personajes,
// luces y atmósfera; transiciones; portada en el primer cuadro; gancho de 3 s; subtítulos palabra por palabra en la
// zona segura y tarjeta final «PARTE N+1 EN MI PERFIL». Cada cuadro depende solo de t.
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { W, H, FPS, SEGURA, clamp, lerp, ease, easeInOut, azar, hash, ruido1, PI2 } from './util.mjs';
import { preparar, poseBase, mezclar, mezclarExpr, dibujarPersonaje, esqueleto } from './personaje.mjs';
import { CICLOS, POSES } from './poses.mjs';
import { FONDOS, OBJETOS, pisoY, escalaZ } from './fondos.mjs';
import { iluminar, relampago, lluviaAfuera, lluviaVentana, niebla, polvo, acabado } from './luz.mjs';
import { PLANOS } from './guion.mjs';
import { envolvente } from './sonido.mjs';
import { dibujarInserto } from './pantallas.mjs';
import { relojDigital } from './fondos-depto.mjs';

const PX = 6.2; // píxeles por unidad del personaje con z = 0
const CACHE_ESC = 1.5;

export function fuentes(root) {
  const reg = (pkg, re, fam) => { const d = path.join(root, 'node_modules', '@fontsource', pkg, 'files'); for (const f of fs.readdirSync(d).filter((x) => re.test(x))) GlobalFonts.registerFromPath(path.join(d, f), fam); };
  reg('montserrat', /-latin(-ext)?-(800|900)-normal\.woff2$/, 'Montserrat');
  reg('playfair-display', /-latin(-ext)?-900-normal\.woff2$/, 'Playfair Display');
}

/* ---------- personajes: pista de estados en el tiempo ---------- */
const VEL_BASE = 76; // unidades por ciclo de caminar (dos pasos)
function aPx(v, fondo, def = 0.5) { if (typeof v === 'string') return (fondo.puntos?.[v]?.[0] ?? def) * W; return (v ?? def) * W; }
function aZ(v, z, fondo) { if (typeof v === 'string' && fondo.puntos?.[v]) return fondo.puntos[v][1]; return z ?? 0.2; }

function pistaActor(a, escena, eventos, S) {
  const F = escena.fondo, z0 = aZ(a.x, a.z, F);
  let st = { x: aPx(a.x, F), z: z0, pose: a.pose || 'de_pie', posePrev: a.pose || 'de_pie', poseT: -9, expr: a.expresion || 'neutral', exprPrev: a.expresion || 'neutral', exprT: -9,
    mira: a.mira === 'izq' ? -1 : 1, mirada: a.mirada || 'frente', objeto: a.objeto ?? null, visible: a.visible !== false, mov: null, saltoT: -9, sentado: !!a.sentado, ondas: !!a.ondas };
  const marcas = [];
  // «entra»: arranca fuera de cuadro y camina a su x
  if (a.entra) { const x1 = st.x, x0 = a.entra === 'izq' ? -160 : W + 160; st.x = x0; eventos = [{ t: escena.ini + (a.en ?? 0.3), a: x1 / W, z: a.z, pose: a.andar || 'caminar', luego: a.pose || 'de_pie', _abs: true }, ...eventos]; }
  marcas.push({ t: -Infinity, st: { ...st } });
  const xEn = (s, t) => { if (!s.mov) return [s.x, s.z]; const m = s.mov, k = clamp((t - m.t0) / (m.t1 - m.t0)); return [lerp(m.x0, m.x1, k), lerp(m.z0, m.z1, k)]; };
  for (const ev of [...eventos].sort((p, q) => p.t - q.t)) {
    const [x, z] = xEn(st, ev.t), n = { ...st, x, z };
    if (st.mov && ev.t >= st.mov.t1) { n.mov = null; }
    if (ev.expresion) { n.exprPrev = st.expr; n.expr = ev.expresion; n.exprT = ev.t; }
    if (ev.mira) n.mira = ev.mira === 'izq' ? -1 : 1;
    if (ev.mirada) n.mirada = ev.mirada;
    if (ev.objeto !== undefined) n.objeto = ev.objeto;
    if (ev.visible !== undefined) n.visible = ev.visible;
    if (ev.salto) n.saltoT = ev.t;
    if (ev.sentado !== undefined) n.sentado = !!ev.sentado;
    if (ev.ondas !== undefined) n.ondas = !!ev.ondas;
    const destino = ev.sale ? (ev.sale === 'izq' ? -200 / W : (W + 200) / W) : ev.a;
    if (destino != null) {
      const x1 = ev._abs ? destino * W : aPx(destino, F), z1 = ev.z ?? (typeof destino === 'string' ? aZ(destino, z, F) : z);
      const andar = ev.pose && CICLOS[ev.pose] ? ev.pose : 'caminar', c = CICLOS[andar];
      const vel = c.ritmo * VEL_BASE * PX * escalaZ((z + z1) / 2) * (ev.velocidad ?? 1) * (andar === 'correr' ? 2.2 : 1);
      const d = Math.max(0.5, Math.hypot(x1 - x, (z1 - z) * 900) / vel);
      n.posePrev = st.mov ? st.mov.andar : st.pose; n.mov = { t0: ev.t, t1: ev.t + d, x0: x, x1, z0: z, z1, andar };
      n.mira = x1 >= x ? 1 : -1; n.pose = ev.luego || (st.pose && !CICLOS[st.pose] ? st.pose : 'de_pie'); n.poseT = ev.t + d;
      if (ev.luego === undefined && ['de_pie', 'de_perfil'].includes(n.pose) === false) n.pose = 'de_pie';
    } else if (ev.pose) { n.posePrev = st.pose; n.pose = ev.pose; n.poseT = ev.t; }
    st = n; marcas.push({ t: ev.t, st: { ...st } });
  }
  const parpados = !S.parpadea ? [] : (() => { const r = azar(hash(S.id + escena.k)), l = []; for (let t = escena.ini + 0.8 + r() * 2; t < escena.fin + 5; t += 2.2 + r() * 3.4) l.push(t); return l; })();
  return function estado(t) {
    let i = marcas.length - 1; while (i > 0 && marcas[i].t > t) i--;
    const s = marcas[i].st;
    let x = s.x, z = s.z, poseQ;
    const P = (nombre, tt) => preparar(poseBase(nombre, tt, s.sentado && !CICLOS[nombre]), S);
    if (s.mov && t < s.mov.t1) {
      const m = s.mov, k = (t - m.t0) / (m.t1 - m.t0); x = lerp(m.x0, m.x1, k); z = lerp(m.z0, m.z1, k);
      const ciclo = P(m.andar, t - m.t0); poseQ = t - m.t0 < 0.25 ? mezclar(P(s.posePrev, t), ciclo, ease((t - m.t0) / 0.25)) : ciclo;
    } else {
      if (s.mov) { x = s.mov.x1; z = s.mov.z1; }
      const cur = P(s.pose, t - s.poseT);
      if (t - s.poseT < 0.35) { const prev = s.mov && Math.abs(s.poseT - s.mov.t1) < 1e-6 ? P(s.mov.andar, s.mov.t1 - s.mov.t0) : P(s.posePrev, t); poseQ = mezclar(prev, cur, easeInOut((t - s.poseT) / 0.35)); }
      else poseQ = cur;
    }
    const sa = t - s.saltoT; if (sa >= 0 && sa < 0.9) { poseQ = { ...poseQ, salto: poseQ.salto + (sa < 0.35 ? 12 * Math.sin(Math.PI * sa / 0.35) : 0), torso: poseQ.torso - 6 * Math.exp(-sa * 4) }; x += sa < 0.9 ? Math.sin(sa * 60) * 2 * (1 - sa) : 0; }
    const expr = mezclarExpr(s.exprPrev, s.expr, easeInOut((t - s.exprT) / 0.3));
    let parp = 0; for (const b of parpados) { const d = t - b; if (d >= 0 && d < 0.16) parp = 1 - Math.abs(d - 0.08) / 0.08; }
    return { x, z, pose: poseQ, expr, mira: s.mira, mirada: s.mirada, objeto: s.objeto, visible: s.visible, parpadeo: clamp(parp), ondas: s.ondas };
  };
}

/* ---------- subtítulos ---------- */
const DEBILES = new Set('el la los las lo un una unos unas al del de en a y e o u ni que con sin por para mi mis tu tus su sus me te se le les nos no muy más tan como cuando si pero porque hasta desde entre sobre'.split(' '));
function bloques(palabras) {
  const frases = []; let cur = [];
  for (const w of palabras) { cur.push(w); if (/[.,;:!?…]["»”)]*$/u.test(w.w)) { frases.push(cur); cur = []; } }
  if (cur.length) frases.push(cur);
  const out = [];
  for (const f of frases) {
    let i = 0;
    while (i < f.length) { const resto = f.length - i; let n = resto <= 4 ? resto : resto === 5 ? 3 : 3; if (n === 3 && resto > 4 && DEBILES.has(f[i + 2].w.toLowerCase().replace(/[^\p{L}]/gu, ''))) n = 4; if (resto - n === 1) n = resto <= 4 ? resto : n - 1; out.push(f.slice(i, i + n)); i += n; }
  }
  return out;
}
const limpiaSub = (w) => w.replace(/[.,;:…]+(["»”)]*)$/u, '$1').toLocaleUpperCase('es');
function medirFila(ctx, ws, size) { ctx.font = `900 ${size}px Montserrat`; const sp = ctx.measureText(' ').width, wd = ws.map((w) => ctx.measureText(w).width); return { wd, sp, ancho: wd.reduce((a, b) => a + b, 0) + sp * (ws.length - 1) }; }
function maquetar(ctx, textos, { size = 80, min = 54, ancho = SEGURA.x1 - SEGURA.x0 - 30 } = {}) {
  for (let s = size; s >= min; s -= 2) {
    const una = medirFila(ctx, textos, s); if (una.ancho <= ancho) return { size: s, filas: [{ ws: textos, ...una }] };
    if (textos.length > 1) { let mejor = null; for (let k = 1; k < textos.length; k++) { const a = medirFila(ctx, textos.slice(0, k), s), b = medirFila(ctx, textos.slice(k), s); const m = Math.max(a.ancho, b.ancho); if (m <= ancho && (!mejor || m < mejor.m)) mejor = { m, filas: [{ ws: textos.slice(0, k), ...a }, { ws: textos.slice(k), ...b }] }; } if (mejor) return { size: s, filas: mejor.filas }; }
  }
  return { size: min, filas: [{ ws: textos, ...medirFila(ctx, textos, min) }] };
}
function textoFilas(ctx, L, cy, { activo = -1, color = '#fff', colorActivo = '#FFD23C', trazo = 14, escala = 1, alfa = 1, fuente = 'Montserrat', peso = 900 } = {}) {
  const cx = (SEGURA.x0 + SEGURA.x1) / 2, lh = L.size * 1.1, y0 = cy - (L.filas.length - 1) * lh / 2;
  ctx.save(); ctx.globalAlpha = alfa; ctx.translate(cx, cy); ctx.scale(escala, escala); ctx.translate(-cx, -cy);
  ctx.font = `${peso} ${L.size}px ${fuente}`; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; let idx = 0;
  L.filas.forEach((f, fi) => { let x = cx - f.ancho / 2; const y = y0 + fi * lh; f.ws.forEach((w, wi) => {
    ctx.lineWidth = trazo; ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 4; ctx.strokeText(w, x, y);
    ctx.shadowColor = 'transparent'; ctx.fillStyle = idx === activo ? colorActivo : color; ctx.fillText(w, x, y); x += f.wd[wi] + f.sp; idx++; }); });
  ctx.restore();
  const anchoMax = Math.max(...L.filas.map((f) => f.ancho));
  return { x0: cx - anchoMax / 2 - trazo / 2, x1: cx + anchoMax / 2 + trazo / 2, y0: y0 - L.size * 0.62, y1: y0 + (L.filas.length - 1) * lh + L.size * 0.62 };
}

/* ---------- renderer ---------- */
export function crearRender(C, { root }) {
  fuentes(root);
  const { g, ep, escenas, lineas, personajes } = C, estilo = g.estilo || {};
  const cv = createCanvas(W, H), ctx = cv.getContext('2d'), aux = createCanvas(W, H), actx = aux.getContext('2d');
  const caches = new Map();
  const fondoCache = (nombre) => { if (!caches.has(nombre)) { const c = createCanvas(W * CACHE_ESC, H * CACHE_ESC), x = c.getContext('2d'); x.scale(CACHE_ESC, CACHE_ESC); FONDOS[nombre].pintar(x, {}); caches.set(nombre, c); } return caches.get(nombre); };
  // Pistas por escena
  for (const e of escenas) {
    e.pistas = {};
    const evs = C.eventos.filter((v) => v.escena === e.k);
    for (const a of e.spec.actores || []) e.pistas[a.id] = pistaActor(a, e, evs.filter((v) => v.quien === a.id), personajes[a.id]);
    e.camaras = [{ t: e.ini, ...(e.spec.camara || { plano: 'general' }), dur: 0 }, ...evs.filter((v) => v.camara).map((v) => ({ dur: 1.4, ...v.camara, t: v.t }))];
    e.efs = evs.filter((v) => v.efecto);
    e.cambios = evs.filter((v) => v.cambia).sort((p, q) => p.t - q.t);
    e.pantallas = evs.filter((v) => v.pantalla).sort((p, q) => p.t - q.t);
    // Objetos: los fijos del fondo + los de la escena (mismo id = se ajusta el fijo)
    const fijos = (e.fondo?.fijos || []).map((o) => ({ ...o })), propios = e.spec.objetos || [];
    for (const o of propios) { const i = fijos.findIndex((x) => x.id === o.id && !o.nuevo); if (i >= 0) fijos[i] = { ...fijos[i], ...o }; else fijos.push({ ...o }); }
    e.objetos = fijos;
  }
  // Boca: envolvente de cada línea
  for (const l of lineas) l.env = l.audio ? envolvente(l.audio, FPS) : null;
  const hablaDe = (id, t) => {
    const l = lineas.find((x) => x.quien === id && !x.fuera && t >= x.ini - 0.02 && t <= x.fin + 0.04); if (!l) return null;
    const v = l.env ? l.env[Math.min(l.env.length - 1, Math.max(0, Math.floor((t - l.ini) * FPS)))] || 0 : 0.5 + 0.5 * Math.sin(t * 18);
    const w = l.palabras.find((p) => t >= p.start && t < p.end);
    let vis = 'reposo';
    if (w) { const s = w.w.toLowerCase().replace(/[^a-záéíóúüñ]/g, ''), k = Math.floor(clamp((t - w.start) / (w.end - w.start), 0, 0.999) * s.length), c = s[k] || '';
      const vocal = s.slice(k).match(/[aeiouáéíóú]/)?.[0] || s.match(/[aeiouáéíóú]/)?.[0] || 'a';
      vis = /[mbp]/.test(c) ? 'M' : /[fv]/.test(c) ? 'F' : ({ a: 'A', á: 'A', e: 'E', é: 'E', i: 'I', í: 'I', o: 'O', ó: 'O', u: 'U', ú: 'U' })[vocal] || 'A'; }
    return { abre: clamp(v * 1.15), visema: v < 0.08 ? 'M' : vis };
  };

  // Arcos que salen del celular (se oye algo por la llamada)
  function ondasDe(c, x, y, px, mira, t) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    const a0 = mira > 0 ? Math.PI : 0; // salen hacia atrás de la cabeza
    for (let k = 0; k < 3; k++) { const f = (t * 0.8 + k / 3) % 1, r = (10 + f * 40) * px; c.strokeStyle = `rgba(150,205,255,${0.6 * (1 - f)})`; c.lineWidth = 2 * px * (1 - f * 0.5);
      c.beginPath(); c.arc(x, y, r, a0 - 0.55, a0 + 0.55); c.stroke(); }
    c.restore();
  }

  function camara(e, t, estados) {
    const desde = (c) => {
      const z0 = PLANOS[c.plano || 'general'] * (1 + (c.acercar || 0) * Math.max(0, t - c.t) / 10);
      const id = c.sigue || c.a; let cx = W / 2, cy = H / 2;
      if (typeof id === 'string' && estados[id]) {
        const s = estados[id], cab = s.cabeza;
        cx = cab[0];
        if (z0 >= 1.5) cy = cab[1] + 230 / z0; else if (z0 > 1.05) cy = (cab[1] + s.pies) / 2 + 20; else cy = H / 2;
      } else if (Array.isArray(id)) { cx = id[0] * W; cy = id[1] * H; }
      if (c.x != null) cx = c.x * W; if (c.y != null) cy = c.y * H;
      return { z: Math.max(1, z0), cx, cy, temblor: c.temblor ?? 0.25 };
    };
    let i = 0; for (let k = 0; k < e.camaras.length; k++) if (e.camaras[k].t <= t) i = k;
    const cur = desde(e.camaras[i]); let res = cur;
    if (i > 0 && e.camaras[i].dur > 0) { const k = easeInOut((t - e.camaras[i].t) / e.camaras[i].dur); if (k < 1) { const prev = desde(e.camaras[i - 1]); res = { z: lerp(prev.z, cur.z, k), cx: lerp(prev.cx, cur.cx, k), cy: lerp(prev.cy, cur.cy, k), temblor: lerp(prev.temblor, cur.temblor, k) }; } }
    // Golpe: acerca de un tirón y vuelve
    for (const f of e.efs) if (f.efecto === 'golpe' && t >= f.t && t < f.t + 1.2) res.z *= 1 + 0.08 * Math.exp(-(t - f.t) / 0.25);
    const z = res.z; res.cx = clamp(res.cx, W / 2 / z, W - W / 2 / z); res.cy = clamp(res.cy, H / 2 / z, H - H / 2 / z);
    let ox = (ruido1(t * 0.6, 3) - 0.5) * 18 * res.temblor, oy = (ruido1(t * 0.5, 7) - 0.5) * 14 * res.temblor, rot = (ruido1(t * 0.4, 11) - 0.5) * 0.008 * res.temblor;
    for (const f of e.efs) if (f.efecto === 'sacudida' && t >= f.t && t < f.t + (f.dur ?? 0.6)) { const a = (f.fuerza ?? 1) * 16 * (1 - (t - f.t) / (f.dur ?? 0.6)); ox += Math.sin(t * 61) * a; oy += Math.cos(t * 53) * a; }
    return { ...res, ox, oy, rot };
  }

  function dibujarEscena(c, e, t) {
    const F = e.fondo, sp = e.spec, I = relampago(C.relampagos, t);
    if (sp.inserto) {
      let est = { pantalla: sp.inserto.pantalla, desde: 0, piel: sp.inserto.mano ? personajes[sp.inserto.mano]?.piel : null };
      for (const p of e.pantallas) if (p.t <= t) est = { ...est, pantalla: p.pantalla, desde: p.t - e.ini };
      c.save(); dibujarInserto(c, sp.inserto, t - e.ini, t, est); c.restore();
      for (const f of e.efs) if (f.efecto === 'flash' && t >= f.t && t < f.t + 0.3) { c.fillStyle = `rgba(255,255,255,${0.8 * (1 - (t - f.t) / 0.3)})`; c.fillRect(0, 0, W, H); }
      return { cam: { cx: W / 2, cy: H / 2, z: 1 }, estados: {} };
    }
    // Estado de cada actor (antes de la cámara, que los sigue)
    const estados = {};
    for (const a of sp.actores || []) { const s = e.pistas[a.id](t), S = personajes[a.id]; const y = a.y != null ? a.y * H : pisoY(s.z), px = PX * (a.escala ?? escalaZ(s.z));
      const K = esqueleto(s.pose, S); estados[a.id] = { ...s, S, y, px, cabeza: [s.x + K.cab[0] * px * (s.mira < 0 ? -1 : 1), y + K.cab[1] * px], pies: y }; }
    const cam = camara(e, t, estados), z = cam.z;
    const M = [z * Math.cos(cam.rot), z * Math.sin(cam.rot), -z * Math.sin(cam.rot), z * Math.cos(cam.rot), W / 2 - cam.cx * z + cam.ox, H / 2 - cam.cy * z + cam.oy];
    const aplicar = (x) => x.setTransform(...M);
    c.save(); aplicar(c);
    c.drawImage(fondoCache(sp.fondo), 0, 0, W, H);
    if (sp.lluvia && F.ventanas?.length) lluviaVentana(c, F.ventanas, t, typeof sp.lluvia === 'number' ? sp.lluvia : 1);
    if (I > 0) for (const [x, y, w, h] of F.ventanas || []) { c.fillStyle = `rgba(225,235,255,${0.85 * I})`; c.fillRect(x, y, w, h); }
    const luces = [];
    const objetos = (delante) => { for (const o0 of e.objetos) { if (!!o0.delante !== delante) continue;
      let o = o0; for (const cb of e.cambios) if (cb.t <= t && cb.cambia[o0.id]) o = { ...o, ...cb.cambia[o0.id] };
      const oz = o.z ?? 0.3, y = o.y != null ? o.y * H : pisoY(oz), s = escalaZ(oz) * (o.escala ?? 1);
      let ab = o.abierta ?? 0; if (o.id === 'puerta') for (const f of e.efs) if (f.efecto === 'puerta' && t >= f.t) ab = lerp(ab, f.abrir ?? 1, easeInOut((t - f.t) / (f.dur ?? 1.4)));
      const l = OBJETOS[o.id](c, (o.x ?? 0.5) * W, y, s, t, { ...o, abierta: ab, ts: t - e.ini }); if (l) luces.push(l); } };
    objetos(false);
    for (const id of Object.keys(estados).sort((p, q) => estados[q].z - estados[p].z)) {
      const s = estados[id]; if (!s.visible) continue;
      const otro = typeof s.mirada === 'string' && estados[s.mirada];
      const g0 = s.pose.giro, mir = s.mirada === 'camara' ? [-0.55 * g0, 0] : s.mirada === 'arriba' ? [0.2, -1] : s.mirada === 'abajo' ? [0.2, 0.9] : s.mirada === 'izq' ? [-s.mira, 0] : s.mirada === 'der' ? [s.mira, 0] : otro ? [Math.sign(otro.x - s.x) * s.mira, 0] : [0.5, 0];
      mir[0] += (ruido1(t * 1.3, hash(id) % 97) - 0.5) * 0.25;
      const r = dibujarPersonaje(c, s.S, { pose: s.pose, expr: s.expr, mira: s.mira, mirada: mir, parpadeo: s.parpadeo, habla: hablaDe(id, t), objeto: s.objeto, t, luzLado: -1 }, s.x, s.y, s.px);
      if (r.emisor) luces.push(r.emisor.tipo === 'cono' ? r.emisor : { ...r.emisor, tipo: 'punto', radio: r.emisor.alcance * 1.5 });
      if (s.ondas && r.emisor) ondasDe(c, r.emisor.x, r.emisor.y, s.px, s.mira, t);
    }
    objetos(true);
    const exterior = !!F.exterior;
    if (sp.niebla || (exterior && sp.niebla !== 0)) niebla(c, t, { fuerza: typeof sp.niebla === 'number' ? sp.niebla : 0.7, y: exterior ? 1300 : 1450 });
    if (sp.fondo === 'atico') polvo(c, t, [380, 520, 400, 900]);
    c.restore();
    // Luces del fondo (se apagan con «apagon»)
    let on = sp.apagado ? 0 : 1; for (const f of e.efs) { const d = t - f.t; if (d < 0) continue; if (f.efecto === 'apagon') on = d < 0.5 ? (Math.floor(d * 20) % 2 ? 0.5 : 0.05) : 0; if (f.efecto === 'encender') on = d < 0.4 ? (Math.floor(d * 16) % 2 ? 0.2 : 0.8) : 1; }
    const base = F.luces({}).filter((_, i) => !(sp.apagar || []).includes(i)).map((l) => ({ ...l, fuerza: (l.fuerza ?? 0.7) * (l.tipo === 'rect' ? 1 : on) }));
    iluminar(c, { cam: aplicar, luces: [...base, ...(sp.luces || []), ...luces], oscuridad: (sp.oscuridad ?? F.oscuridad) + (1 - on) * 0.12, t, flash: I });
    if (exterior && sp.lluvia) lluviaAfuera(c, t, typeof sp.lluvia === 'number' ? sp.lluvia : 1);
    for (const f of e.efs) if (f.efecto === 'flash' && t >= f.t && t < f.t + 0.3) { c.fillStyle = `rgba(255,255,255,${0.8 * (1 - (t - f.t) / 0.3)})`; c.fillRect(0, 0, W, H); }
    return { cam, estados };
  }

  const sceneAt = (t) => { let i = 0; for (let k = 0; k < escenas.length; k++) if (escenas[k].ini <= t) i = k; return i; };
  const subs = lineas.flatMap((l) => { const bs = bloques(l.palabras); return bs.map((b, i) => ({ quien: l.quien, ini: b[0].start, fin: i + 1 < bs.length ? bs[i + 1][0].start : l.fin + 0.3, ws: b, textos: b.map((w) => limpiaSub(w.w)) })); });
  for (let i = 0; i < subs.length - 1; i++) subs[i].fin = Math.min(subs[i].fin, subs[i + 1].ini);
  const fueraZona = [];
  for (const s of subs) { s.L = maquetar(ctx, s.textos); const b = { y0: 1300 - (s.L.filas.length) * s.L.size * 0.6, y1: 1300 + s.L.filas.length * s.L.size * 0.6 }; if (b.y0 < SEGURA.y0 || b.y1 > SEGURA.y1) fueraZona.push(s.textos.join(' ')); }
  const colorDe = (q) => (q === 'narrador' ? '#FFFFFF' : g.personajes?.[q]?.subtitulo || '#BFE3FF');
  const titulo = String(ep.titulo || g.titulo).toLocaleUpperCase('es');
  const gancho = ep.gancho ? maquetar(ctx, ep.gancho.toLocaleUpperCase('es').split(/\s+/), { size: 64, min: 44 }) : null;
  const ultima = g.tipo !== 'serie' || n(ep) >= g.episodios.length;
  function n(e) { return e.parte; }

  function portada(t) {
    if (C.fragmento) return;
    const k = t < 1.4 ? 1 : 1 - ease((t - 1.4) / 0.4); if (k <= 0) return;
    ctx.save(); ctx.globalAlpha = k;
    const gr = ctx.createLinearGradient(0, 0, 0, 900); gr.addColorStop(0, 'rgba(0,0,0,0.78)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, 900);
    // Título grande (serif) con brillo rojo
    const pal = titulo.split(/\s+/); let size = 132, filas;
    for (; size >= 70; size -= 4) { ctx.font = `900 ${size}px "Playfair Display"`; filas = []; let cur = ''; for (const w of pal) { const p = cur ? cur + ' ' + w : w; if (ctx.measureText(p).width > SEGURA.x1 - SEGURA.x0 - 20 && cur) { filas.push(cur); cur = w; } else cur = p; } filas.push(cur); if (filas.length <= 3 && filas.every((f) => ctx.measureText(f).width <= SEGURA.x1 - SEGURA.x0 - 20)) break; }
    const cx = (SEGURA.x0 + SEGURA.x1) / 2; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (ep.portada?.reloj) { // reloj rojo enorme
      ctx.fillStyle = 'rgba(0,0,0,0.82)'; ctx.beginPath(); ctx.roundRect(cx - 400, 830, 800, 330, 40); ctx.fill(); ctx.strokeStyle = 'rgba(255,40,40,0.35)'; ctx.lineWidth = 4; ctx.stroke();
      relojDigital(ctx, ep.portada.reloj, cx, 995, 230); }
    filas.forEach((f, i) => { const y = 400 + i * size * 1.02; ctx.shadowColor = 'rgba(200,20,30,0.9)'; ctx.shadowBlur = 40; ctx.lineWidth = 12; ctx.strokeStyle = '#000'; ctx.strokeText(f, cx, y); ctx.fillStyle = '#F4EFE6'; ctx.fillText(f, cx, y); ctx.shadowBlur = 0; });
    ctx.restore();
  }
  function pastillaParte(t) {
    if (g.tipo !== 'serie' || t > 3.3 || C.fragmento) return;
    const a = t < 3 ? 1 : 1 - (t - 3) / 0.3, txt = `PARTE ${ep.parte}`;
    ctx.save(); ctx.globalAlpha = a; ctx.font = '900 46px Montserrat'; const w = ctx.measureText(txt).width + 60, cx = (SEGURA.x0 + SEGURA.x1) / 2;
    ctx.fillStyle = 'rgba(190,18,40,0.95)'; ctx.beginPath(); ctx.roundRect(cx - w / 2, 205, w, 76, 38); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, cx, 245); ctx.restore();
  }
  function tarjeta(t) {
    const a = t - C.finHistoria; if (a < 0 || C.fragmento) return;
    ctx.fillStyle = `rgba(0,0,0,${0.75 * clamp(a / 0.4)})`; ctx.fillRect(0, 0, W, H);
    const k = ease(a / 0.35), cx = (SEGURA.x0 + SEGURA.x1) / 2;
    ctx.save(); ctx.globalAlpha = clamp(a / 0.25); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (!ultima) {
      ctx.font = '900 150px Montserrat'; ctx.lineWidth = 18; ctx.strokeStyle = '#000'; ctx.save(); ctx.translate(cx, 760); ctx.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k); ctx.strokeText(`PARTE ${ep.parte + 1}`, 0, 0); ctx.fillStyle = '#FFD23C'; ctx.fillText(`PARTE ${ep.parte + 1}`, 0, 0); ctx.restore();
      ctx.font = '900 74px Montserrat'; ctx.strokeText('EN MI PERFIL', cx, 900); ctx.fillStyle = '#fff'; ctx.fillText('EN MI PERFIL', cx, 900);
    } else {
      ctx.font = '900 180px "Playfair Display"'; ctx.shadowColor = 'rgba(200,20,30,0.9)'; ctx.shadowBlur = 40; ctx.fillStyle = '#F4EFE6'; ctx.fillText('FIN', cx, 800);
    }
    ctx.restore();
  }

  function render(t, frame = Math.round(t * FPS)) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const i = sceneAt(t), e = escenas[i], ts = t - e.ini;
    const { cam, estados } = dibujarEscena(ctx, e, t);
    if (e.spec.desdeNegro && ts < e.spec.desdeNegro + 0.8) { ctx.fillStyle = `rgba(0,0,0,${1 - easeInOut(clamp((ts - e.spec.desdeNegro) / 0.8))})`; ctx.fillRect(0, 0, W, H); }
    // Transiciones de entrada
    const tr = e.transicion;
    if (i > 0 && tr === 'fundido' && ts < 0.8) { actx.setTransform(1, 0, 0, 1, 0, 0); actx.fillStyle = '#000'; actx.fillRect(0, 0, W, H); dibujarEscena(actx, escenas[i - 1], t); ctx.save(); ctx.globalAlpha = 1 - easeInOut(ts / 0.8); ctx.drawImage(aux, 0, 0); ctx.restore(); }
    if (i > 0 && tr === 'flash' && ts < 0.3) { ctx.fillStyle = `rgba(255,255,255,${0.9 * (1 - ts / 0.3)})`; ctx.fillRect(0, 0, W, H); }
    if (i > 0 && tr === 'negro' && ts < 0.7) { ctx.fillStyle = `rgba(0,0,0,${1 - easeInOut(ts / 0.7)})`; ctx.fillRect(0, 0, W, H); }
    const iris = (k, foco) => { if (k >= 1) return; ctx.save(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(foco[0], foco[1], Math.max(0.1, k * 1300), 0, PI2, true); ctx.fill('evenodd'); ctx.restore(); };
    const focoPantalla = (st) => { const a = Object.values(st)[0]; if (!a) return [W / 2, H * 0.45]; return [(a.cabeza[0] - cam.cx) * cam.z + W / 2, (a.cabeza[1] - cam.cy) * cam.z + H / 2]; };
    if (i > 0 && tr === 'iris' && ts < 0.7) iris(easeInOut(ts / 0.7), focoPantalla(estados));
    // Transiciones de salida (hacia una escena que entra con negro o iris)
    const sig = escenas[i + 1];
    if (sig && t > e.fin - 0.45) { const k = (t - (e.fin - 0.45)) / 0.45; if (sig.transicion === 'negro') { ctx.fillStyle = `rgba(0,0,0,${easeInOut(k)})`; ctx.fillRect(0, 0, W, H); } if (sig.transicion === 'iris') iris(1 - easeInOut(k), focoPantalla(estados)); }
    acabado(ctx, { vineta: estilo.vineta ?? 0.6, grano: estilo.grano ?? 0.07, frame, tonoFrio: estilo.tonoFrio ?? 0.22 });
    // Textos
    portada(t); pastillaParte(t);
    if (t < 3.35 && !C.fragmento && gancho) { const a = t < 3 ? 1 : 1 - (t - 3) / 0.35; textoFilas(ctx, gancho, t < 1.6 ? 720 : lerp(720, 470, ease((t - 1.6) / 0.4)), { color: '#FFD23C', trazo: 12, alfa: a, escala: 0.94 + 0.06 * ease(t / 0.2) }); }
    if (e.spec.rotulo && ts < 2.6) { const a = ts < 0.3 ? ts / 0.3 : ts > 2.2 ? 1 - (ts - 2.2) / 0.4 : 1; ctx.save(); ctx.globalAlpha = clamp(a); ctx.font = '900 112px "Playfair Display"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const txt = String(e.spec.rotulo).toLocaleUpperCase('es'), y = 330, cx = (SEGURA.x0 + SEGURA.x1) / 2; ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 30; ctx.fillStyle = '#F4EFE6'; ctx.fillText(txt, cx, y); ctx.shadowBlur = 0;
      const w = ctx.measureText(txt).width * Math.min(1, ts / 0.8); ctx.fillStyle = 'rgba(200,30,40,0.9)'; ctx.fillRect(cx - w / 2, y + 70, w, 6); ctx.restore(); }
    const s = subs.find((x) => t >= x.ini && t < x.fin);
    if (s && t < C.finHistoria) { let act = -1; s.ws.forEach((w, k) => { if (t >= w.start - 0.02) act = k; }); textoFilas(ctx, s.L, 1300, { activo: act, color: colorDe(s.quien), escala: 0.92 + 0.08 * ease((t - s.ini) / 0.1) }); }
    tarjeta(t);
    return cv;
  }
  return { render, fueraZona, subs };
}
