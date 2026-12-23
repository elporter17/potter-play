// Ritmo y tono de los explicadores (motor «explica»): funciones puras que usa scripts/explica-preparar.mjs.
//   conMomentos(g)      pone los tres momentos de tono (scripts/lib/tono.mjs · momentosDe) sin repetir lo que el guion ya trae
//   tiempos(…)          cuándo se dice cada palabra, anclado a las pausas reales de la voz
//   tomas(…)            los movimientos de cámara: algo cambia cada 2–3 s, encuadrando lo que se nombra y sin cortar ningún texto
import { GANCHOS } from './lib/ganchos.mjs';
import { PICARDIA } from './lib/picardia.mjs';
import { momentosDe, opTono } from './lib/tono.mjs';
import { numerosEnPalabras } from './lib/numeros.mjs';

export const W = 1080, H = 1920;
export const PORTADA = 1.3; // segundos que dura la portada en movimiento, antes de pasar a la escena 1
// Donde puede ir lo importante: debajo de los subtítulos y encima de la descripción de las redes
export const ZONA = { x0: 50, x1: 1030, y0: 520, y1: 1510 };

export const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ%]+/g, '');
export const proporcion = (svg) => { const m = /viewBox=["']\s*[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)/.exec(svg || ''); return m ? +m[2] / +m[1] : 1; };
const oraciones = (t) => String(t).match(/[^.!?…]+[.!?…]*["»]?\s*/g)?.map((x) => x.trim()).filter(Boolean) || [];
const contar = (t) => String(t).split(/\s+/).filter(Boolean).length;
const letras = (t) => norm(t).length;

// ---------- tono ----------
const PIDE = /s[ií]guenos|nos sigues/i, GENERICA = /^(s[ií]guenos( para (?!que).*)?|¿lo sab[ií]as\?|ahora ya lo sabes)[.!]?$/i;
// Pedir comentarios, compartidos o etiquetas está vetado (Meta lo castiga): esa frase del guion se cambia por la petición
const CEBO = /(^|[ ¡,])(comparte|comenta|etiqueta|m[aá]nda(se)?lo|env[ií]a(se)?lo)( |,|\.|!)/i;
// El cierre: un remate (el del guion si trae uno propio; si no, el final del hilo de tono) y UNA sola petición de like + seguir
export function cierreCon(texto, m) {
  if (/\blike\b/i.test(texto)) return { texto, pedir: null };
  const propias = oraciones(texto).filter((o) => !GENERICA.test(o) && !CEBO.test(o));
  const conPeticion = propias.find((o) => PIDE.test(o)), remate = propias.filter((o) => o !== conPeticion).join(' ');
  // «Síguenos, y la próxima vez que abras el mapa, acuérdate» trae su propia gracia: se queda y solo se le suma el like
  const pedir = conPeticion ? conPeticion.replace(/s[ií]guenos/i, (x) => (x[0] === 'S' ? 'Deja tu like y síguenos' : 'deja tu like y síguenos')) : m.pedir;
  return { texto: [remate || (conPeticion ? '' : m.final), pedir].filter(Boolean).join(' '), pedir };
}
// Los tres momentos (scripts/lib/tono.mjs · momentosDe): gancho al inicio, remate a la mitad y cierre con chiste + petición.
// Manda lo que traiga el guion («gancho», «picardia»: texto, o false para saltarlo); después lo escrito para ese tema (ganchos.mjs,
// picardia.mjs) y, si no hay, el hilo del tono. «tono»: false lo apaga todo
export function conMomentos(g) {
  if (g.tono === false) return { ...g, momentos: {} };
  const m = momentosDe(g.id, opTono(g)), propio = g.gancho ?? GANCHOS[g.id], gancho = propio ?? m.inicio, medio = g.picardia ?? PICARDIA[g.id] ?? m.medio;
  const escenas = g.escenas.map((e) => ({ ...e })), contenido = escenas.filter((e) => e.tipo !== 'cierre' && e.texto), n = contenido.length;
  // La voz abre con el gancho. Una frase general larga solo se lee en la portada: retrasaría el dato y la mayoría se va en el segundo 1–2
  if (gancho && n && (propio || contar(gancho) <= 7)) {
    const e = contenido[0]; e.ganchoN = contar(gancho); if (e.voz) e.voz = `${gancho} ${e.voz}`; e.texto = `${gancho} ${e.texto}`;
  }
  // Mismo lugar que en los 3D: la tercera escena de contenido desde el final
  if (medio && n >= 3) { const e = contenido[n >= 4 ? n - 3 : 1]; e.remateN = contar(medio); e.texto = `${e.texto} ${medio}`; if (e.voz) e.voz = `${e.voz} ${medio}`; }
  for (const e of escenas) if (e.tipo === 'cierre') {
    const c = cierreCon(e.texto, m); if (e.voz) e.voz = cierreCon(e.voz, m).texto; e.texto = c.texto;
    e.pedirN = c.pedir ? contar(c.pedir) : 0; // cuántas palabras del final son la petición
  }
  // En la portada (la miniatura) nunca va una grosería
  const inicio = gancho && (propio || m.registro !== 'picante') && gancho.length <= 66 ? gancho : null;
  return { ...g, escenas, momentos: { ...m, inicio, medio } };
}

// ---------- palabras ----------
// Quita el silencio de los extremos de la voz: la frase empieza en cuanto empieza la escena
export function recortar(a, SR, umbral = 0.012) {
  let i = 0, j = a.length - 1; while (i < j && Math.abs(a[i]) < umbral) i++; while (j > i && Math.abs(a[j]) < umbral) j--;
  return a.subarray(Math.max(0, i - Math.round(0.015 * SR)), Math.min(a.length, j + Math.round(0.05 * SR)));
}
// Las pausas de dentro de la voz (≥ 90 ms por debajo del 3 % del pico), en segundos
export function pausas(a, SR) {
  const n = Math.round(0.01 * SR), out = []; let ini = -1;
  for (let k = 0; k * n < a.length; k++) {
    let p = 0; for (let i = k * n; i < Math.min(a.length, (k + 1) * n); i++) p = Math.max(p, Math.abs(a[i]));
    if (p < 0.026) { if (ini < 0) ini = k; } else { if (ini > 0 && k - ini >= 9) out.push([ini * 0.01, k * 0.01]); ini = -1; }
  }
  return out;
}
// Cada palabra ocupa según lo que se tarda en decirla («2008» se lee «dos mil ocho») y cada signo de puntuación se ancla a la pausa
// real más cercana, para que el subtítulo y los dibujos entren con la voz
export function tiempos(texto, dur, silencios = []) {
  const ws = String(texto).split(/\s+/).filter(Boolean), corte = (w) => /[.,;:?!…]["»]?$/.test(w);
  const peso = ws.map((w) => Math.max(2, letras(numerosEnPalabras(w))) + (corte(w) ? 2 : 0)), out = [];
  let i = 0, t = 0, libres = [...silencios];
  while (i < ws.length) {
    const total = peso.slice(i).reduce((a, b) => a + b, 0), vel = Math.max(0.01, (dur - t) / total);
    let j = i, fin = t; while (j < ws.length) { fin += peso[j] * vel; if (corte(ws[j++])) break; }
    let sig = fin;
    if (j < ws.length) {
      const p = libres.filter(([a]) => a > t + 0.12 && Math.abs(a - fin) < Math.max(0.35, (fin - t) * 0.35)).sort((a, b) => Math.abs(a[0] - fin) - Math.abs(b[0] - fin))[0];
      if (p) { [fin, sig] = p; libres = libres.filter((q) => q[0] > p[0]); }
    }
    const suma = peso.slice(i, j).reduce((a, b) => a + b, 0); let x = t;
    for (let k = i; k < j; k++) { const d = (peso[k] / suma) * (fin - t); out.push({ w: ws[k], t0: +x.toFixed(3), t1: +(x + d).toFixed(3) }); x += d; }
    t = sig; i = j;
  }
  return out;
}
// Dónde empieza una frase dentro de las palabras (la primera vez desde la palabra «desde»), o -1
export function buscar(frase, palabras, desde = 0) {
  const o = String(frase || '').split(/\s+/).map(norm).filter(Boolean); if (!o.length) return -1;
  return palabras.findIndex((_, i) => i >= desde && o.every((x, k) => palabras[i + k] && norm(palabras[i + k].w).startsWith(x)));
}

// ---------- cámara ----------
// La caja de una capa en el lienzo (px), o null si no cuenta para encuadrar
export function caja(c, dibujos) {
  const x = (c.x ?? 0.5) * W, y = (c.y ?? 0.5) * H, de = (w, h, texto) => ({ x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2, texto });
  if (c.numero) return de(String(c.numero).length * (c.tam || 64) * 0.68 + 60, (c.tam || 64) * 1.4 + 20, true);
  if (c.etiqueta) return de(String(c.etiqueta).length * (c.tam || 40) * 0.58 + 52, (c.tam || 40) * 1.4 + 16, true);
  if (c.marca) return de((c.radio || 90) * 2, (c.radio || 90) * 2);
  if (c.presion) return de(((c.radioX || c.radio || 220) + 110) * 2, ((c.radioY || c.radio || 220) + 110) * 2);
  if (c.svg && dibujos[c.svg]) { const w = c.ancho || 500; return { ...de(w, c.alto || w * proporcion(dibujos[c.svg])), fondo: w >= 950 }; }
  return null;
}
const union = (cs) => cs.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1) }));
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
// Pone el centro de una caja en el centro de la zona visible con zoom z; nunca enseña el borde del lienzo
function mirar(b, zoom) {
  const z = +zoom.toFixed(3);
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  return { z, x: Math.round(lim((ZONA.x0 + ZONA.x1) / 2 - cx * z, W - W * z, 0)), y: Math.round(lim((ZONA.y0 + ZONA.y1) / 2 - cy * z, H - H * z, 0)) };
}
export const enPantalla = (b, v) => ({ x0: v.x + b.x0 * v.z, x1: v.x + b.x1 * v.z, y0: v.y + b.y0 * v.z, y1: v.y + b.y1 * v.z });
// Un texto está bien si se ve entero dentro de la zona o si quedó fuera de cuadro del todo; a medias, no
const textoBien = (b, v) => { const p = enPantalla(b, v); return (p.x0 >= 20 && p.x1 <= W - 20 && p.y0 >= 480 && p.y1 <= 1600) || p.x1 < 0 || p.x0 > W || p.y1 < 0 || p.y0 > H; };
// Un dibujo no puede quedar debajo de los subtítulos (a menos que ya estuviera ahí en el guion)
const dibujoBien = (b, v) => { const p = enPantalla(b, v); return p.y0 >= 450 || p.y1 <= 120 || p.x1 < 0 || p.x0 > W || b.y0 < 450; };
// El encuadre más cercano que deja «dentro» entero, no corta ningún texto y no mete dibujos en la franja de subtítulos
function encuadre(dentro, todas, zMax) {
  const b = union(dentro), tope = lim(Math.min((ZONA.x1 - ZONA.x0) / (b.x1 - b.x0), (ZONA.y1 - ZONA.y0) / (b.y1 - b.y0)), 1, zMax);
  for (let z = tope; z > 1.001; z -= 0.04) { const v = mirar(b, z); if (todas.every((b) => (b.texto ? textoBien : dibujoBien)(b, v))) return v; }
  return { z: 1, x: 0, y: 0 };
}
// Las tomas de una escena: [{ t, x, y, z, foco?, golpe? }]. Alterna plano general (todo lo que hay) y detalle (lo que se nombra)
export function tomas({ capas, palabras, dur, vozEn, clave, dibujos, desde = 0, ganchoN = 0 }) {
  const cs = capas.map((c, i) => ({ i, t: c.t, b: caja(c, dibujos), svg: !!c.svg })).filter((c) => c.b && !c.b.fondo);
  const cand = [];
  for (const c of cs) if (c.t > desde + 0.9) cand.push({ t: c.t, v: 2, foco: c });
  const k = buscar(clave, palabras, ganchoN); if (k >= 0) cand.push({ t: palabras[k].t0 + vozEn, v: 2.6, clave: true });
  palabras.forEach((p, i) => { if (i && /[.,;:?!…]$/.test(palabras[i - 1].w)) cand.push({ t: p.t0 + vozEn, v: 1 }); else if (i) cand.push({ t: p.t0 + vozEn, v: 0.4 }); });
  const cortes = [{ t: desde }];
  for (let u = desde; dur - u > 2.6;) {
    const s = cand.filter((c) => c.t >= u + 1.4 && c.t <= u + 2.8 && dur - c.t > 0.8).sort((a, b) => (b.v - Math.abs(b.t - u - 2.1)) - (a.v - Math.abs(a.t - u - 2.1)))[0] || (dur - u > 3.2 ? { t: u + 2.4 } : null);
    if (!s) break; cortes.push(s); u = s.t;
  }
  let detalle = true; const out = [];
  cortes.forEach((c, i) => {
    const fin = cortes[i + 1]?.t ?? dur, vis = cs.filter((x) => x.t < fin - 0.1);
    if (!vis.length) { out.push({ t: +c.t.toFixed(3), z: 1, x: 0, y: 0 }); return; }
    const todas = vis.map((x) => x.b), nuevas = vis.filter((x) => x.t > c.t - 0.3);
    const grande = [...vis].filter((x) => x.svg).sort((a, b) => (b.b.x1 - b.b.x0) - (a.b.x1 - a.b.x0))[0] || vis[0];
    // Solo se mira lo que ya está en pantalla (no el hueco donde algo va a salir), y un texto nunca va solo: con su dibujo
    const ya = vis.filter((x) => x.t < c.t + 0.35), grandeYa = ya.filter((x) => x.svg).sort((a, b) => (b.b.x1 - b.b.x0) - (a.b.x1 - a.b.x0))[0];
    const foco = c.foco || nuevas.find((x) => x.svg && ya.includes(x)) || grandeYa || grande, dentro = new Set([foco, ...nuevas, ...(ya.includes(foco) && foco.svg ? [] : [grandeYa || foco])]);
    detalle = !detalle;
    const general = encuadre(todas, todas, 1.45);
    let v = detalle ? encuadre([...dentro].map((x) => x.b), todas, 1.8) : general;
    const antes = out.at(-1), igual = antes && Math.abs(v.z - antes.z) < 0.12 && Math.hypot(v.x - antes.x, v.y - antes.y) < 120;
    out.push({ t: +c.t.toFixed(3), ...v, foco: foco.i, golpe: !!(igual || c.clave) });
  });
  return out;
}
// Una etiqueta suelta más abajo del 79 % queda bajo la descripción de TikTok y Facebook: sube si no tapa nada
export function subirEtiquetas(capas, dibujos) {
  return capas.map((c) => {
    if (!(c.etiqueta || c.numero) || c.a || (c.y ?? 0.5) <= 0.79) return c;
    const n = { ...c, y: 0.785 }, b = caja(n, dibujos), choca = capas.some((o) => { const q = o !== c && caja(o, dibujos); return q && !q.fondo && q.x0 < b.x1 && q.x1 > b.x0 && q.y0 < b.y1 && q.y1 > b.y0; });
    return choca ? c : n;
  });
}
