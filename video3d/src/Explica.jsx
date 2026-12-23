// «Explica»: explicador animado 2D vectorial (motor: "explica"), al estilo de los videos virales de «cómo funciona / por qué
// es así»: un objeto dibujado (SVG) que se corta, se señala y se mueve, fondos que cambian, cámara con zoom y paneo, y
// subtítulos grandes que siguen la voz con la palabra clave resaltada. Abre con el protagonista y el título en movimiento
// (portada), la cámara cambia de encuadre cada 2–3 s (e.tomas, de scripts/explica-ritmo.mjs), a la mitad hay un remate con
// reacción y el cierre trae el chiste y una sola petición de like + seguir. Lee public/render.json (lo escribe
// scripts/explica-preparar.mjs). Sin WebGL: renderiza rápido en la PC y también con la CPU de GitHub.
//
// Escena: { texto, voz?, fondo: cocina|plano|fabrica|cielo|mar|oscuro|liso, camara?: { de:[x,y,zoom], a:[x,y,zoom] },
//           («camara» solo manda con fija: true; si no, el encuadre se calcula midiendo los dibujos)
//           clave?: "palabra(s) que se resaltan", nota?: "etiqueta bajo la palabra clave", tipo?: "cierre",
//           capas: [ ...capa ] }
// Capa (x, y en fracción del lienzo 1080x1920; «en»: palabra de la narración o segundos):
//   { svg: "nombre en dibujos", x, y, ancho, anim: pop|fade|slideIn|crecer|caer|ninguna, desde: abajo|arriba|izquierda|derecha,
//     idle: flotar|balanceo|latido|sacudir, rot, en }
//   { etiqueta: "Texto", x, y, a: [x2, y2], color, en }        píldora con línea punteada que se dibuja hasta el punto
//   { presion: true, x, y, radio, n, en }                      flechas que empujan hacia afuera
//   { burbujas: true, x, y, ancho, alto, n, en }               burbujas que suben
//   { marca: true, x, y, radio, en }                           círculo que se dibuja alrededor de algo
//   { numero: "1971", x, y, color, en }                        globo con un número o dato corto
// Guion (todo opcional): gancho y picardia (texto propio para abrir y para el remate de la mitad, o false para saltarlo) y
//   tono: false (sin frases de tono). Sin ellos, salen de ganchos.mjs, picardia.mjs y momentosDe (scripts/lib/tono.mjs)
import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig, interpolate, spring, Easing } from 'remotion';

const W = 1080, H = 1920, CRUCE = 7;
const AMARILLO = '#ffe14d', TINTA = '#120d2e';
const suave = Easing.bezier(0.45, 0, 0.25, 1);
const salida = Easing.out(Easing.cubic);
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const svgUrl = (s) => `data:image/svg+xml;utf8,${encodeURIComponent(s)}`;
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ%]+/g, '');
const azar = (i, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const proporcion = (svg) => { const m = /viewBox=["']\s*[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)/.exec(svg || ''); return m ? +m[2] / +m[1] : 1; };

// ---------- fondos ----------
function Fondo({ tipo, pal, t = 0 }) {
  const s = { position: 'absolute', left: 0, top: 0 };
  if (tipo === 'plano') return (
    <svg width={W} height={H} style={s}>
      <defs>
        <pattern id="pl-m" width="54" height="54" patternUnits="userSpaceOnUse"><path d="M54 0V54H0" fill="none" stroke="#ffffff16" strokeWidth="2" /></pattern>
        <pattern id="pl-M" width="270" height="270" patternUnits="userSpaceOnUse"><path d="M270 0V270H0" fill="none" stroke="#ffffff30" strokeWidth="3" /></pattern>
        <radialGradient id="pl-v" cx="50%" cy="45%" r="75%"><stop offset="0" stopColor="#2a62ad" /><stop offset="1" stopColor="#173a6e" /></radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#pl-v)" /><rect width={W} height={H} fill="url(#pl-m)" /><rect width={W} height={H} fill="url(#pl-M)" />
    </svg>);
  if (tipo === 'fabrica') return (
    <svg width={W} height={H} style={s}>
      <defs><pattern id="fa-z" width="80" height="40" patternUnits="userSpaceOnUse"><rect width="80" height="40" fill="#1d1d1d" /><path d="M0 40L40 0H80L40 40Z" fill="#f2c230" /></pattern></defs>
      <rect width={W} height={H} fill="#28394b" />
      {[0, 1, 2, 3].map((i) => (<g key={i}><rect x={60 + i * 250} y={120} width={200} height={460} rx={8} fill="#3d5672" /><path d={`M${160 + i * 250} 120V580M${60 + i * 250} 350H${260 + i * 250}`} stroke="#28394b" strokeWidth="10" /></g>))}
      <rect y={820} width={W} height={18} fill="#e9b52c" /><rect y={872} width={W} height={12} fill="#c4473a" />
      <rect y={1380} width={W} height={40} fill="url(#fa-z)" />
      <rect y={1440} width={W} height={56} rx={6} fill="#1a2430" />
      {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={45 + i * 90} cy={1468} r={14} fill="#3a4a5c" />)}
      <rect y={1496} width={W} height={424} fill="#202b37" />
      {[160, 540, 920].map((x) => <rect key={x} x={x - 14} y={1496} width={28} height={424} fill="#16202a" />)}
    </svg>);
  if (tipo === 'cielo') return (
    <svg width={W} height={H} style={s}>
      <defs><linearGradient id="ci-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4aa8ef" /><stop offset="1" stopColor="#c8ecff" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#ci-g)" />
      {[[220, 560, 1], [800, 680, 0.8], [420, 1000, 1.2], [880, 1300, 0.9]].map(([x, y, k], i) => (<g key={i} fill="#ffffffd8" transform={`translate(${((i % 2 ? -1 : 1) * t * 26 * k).toFixed(1)} 0)`}><ellipse cx={x} cy={y} rx={130 * k} ry={46 * k} /><ellipse cx={x - 60 * k} cy={y - 26 * k} rx={70 * k} ry={52 * k} /><ellipse cx={x + 50 * k} cy={y - 34 * k} rx={84 * k} ry={60 * k} /></g>))}
    </svg>);
  if (tipo === 'mar') return (
    <svg width={W} height={H} style={s}>
      <defs><linearGradient id="ma-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7fd3f7" /><stop offset="0.28" stopColor="#bfeaff" /><stop offset="0.3" stopColor="#1f8fc4" /><stop offset="1" stopColor="#08304d" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#ma-g)" />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M0 ${640 + i * 150} Q 270 ${610 + i * 150} 540 ${640 + i * 150} T 1080 ${640 + i * 150}`} stroke="#ffffff22" strokeWidth="6" fill="none" transform={`translate(${(Math.sin(t * 0.9 + i) * 30 - 32).toFixed(1)} 0) scale(1.06 1)`} />)}
    </svg>);
  if (tipo === 'oscuro') return (
    <svg width={W} height={H} style={s}>
      <defs><radialGradient id="os-g" cx="50%" cy="42%" r="70%"><stop offset="0" stopColor="#2b2163" /><stop offset="1" stopColor="#0b0820" /></radialGradient></defs>
      <rect width={W} height={H} fill="url(#os-g)" />
      {Array.from({ length: 46 }, (_, i) => <circle key={i} cx={azar(i, 6) * W} cy={azar(i, 8) * H} r={1.5 + azar(i, 2) * 3} fill="#ffffff" opacity={(0.25 + 0.35 * Math.abs(Math.sin(t * 1.6 + i))).toFixed(2)} />)}
    </svg>);
  if (tipo === 'liso') return (
    <svg width={W} height={H} style={s}>
      <defs><linearGradient id="li-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={pal.a || '#ffcf6b'} /><stop offset="1" stopColor={pal.b || '#ff8f5a'} /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#li-g)" />
      {[[180, 700, 210], [930, 480, 150], [860, 1420, 260], [140, 1560, 170]].map(([x, y, r], i) => <circle key={i} cx={x + Math.sin(t * 0.7 + i * 2) * 26} cy={y + Math.cos(t * 0.6 + i) * 26} r={r} fill="#ffffff" opacity={0.13} />)}
    </svg>);
  // cocina (por defecto): pared de azulejos, repisa con frascos y mesón de madera
  return (
    <svg width={W} height={H} style={s}>
      <defs>
        <pattern id="co-a" width="90" height="90" patternUnits="userSpaceOnUse"><rect width="90" height="90" fill="#3f6688" /><path d="M90 0V90H0" fill="none" stroke="#335876" strokeWidth="5" /></pattern>
        <linearGradient id="co-m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b47645" /><stop offset="1" stopColor="#8d5a33" /></linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#co-a)" />
      <rect x={600} y={600} width={430} height={20} rx={6} fill="#7a4a2c" />
      {[[660, 70, '#e0a73a'], [760, 90, '#c9553f'], [880, 60, '#e8d7b0'], [960, 80, '#5b8a5a']].map(([x, h, c], i) => (<g key={i}><rect x={x} y={600 - h} width={64} height={h} rx={10} fill={c} /><rect x={x + 6} y={600 - h - 14} width={52} height={16} rx={4} fill="#5a3a24" /></g>))}
      <rect y={1450} width={W} height={46} fill="#c98a55" />
      <rect y={1496} width={W} height={424} fill="url(#co-m)" />
      {[1560, 1650, 1760, 1860].map((y) => <path key={y} d={`M0 ${y} H${W}`} stroke="#7a4a2a55" strokeWidth="4" />)}
    </svg>);
}

// ---------- capas ----------
// «colores»: { '#viejo': '#nuevo' } recolorea un dibujo de la biblioteca sin redibujarlo
function recolorear(svg, colores) {
  if (svg) for (const [de, a] of Object.entries(colores || {})) svg = svg.split(de).join(a).split(de.toUpperCase()).join(a).split(de.toLowerCase()).join(a);
  return svg;
}
// Un latido corto de lo que se acaba de nombrar (las tomas con «golpe»)
const latido = (t, golpes) => golpes.reduce((k, g) => (t >= g ? k + 0.13 * Math.exp(-(t - g) * 5) * Math.sin(Math.min(1, (t - g) * 7) * Math.PI / 2) : k), 1);
// «979 metros» sube hasta 979 en medio segundo; los años y los rangos entran tal cual
function subir(txt, d) {
  const m = /^(\D*?)(\d{1,3}(?:\.\d{3})+|\d+)(,\d+)?(\D*)$/.exec(txt), p = interpolate(d, [0, 15], [0, 1], { ...clamp, easing: salida });
  if (!m || p >= 1 || (/^(1[0-9]|20)\d\d$/.test(m[2]) && !m[3])) return txt;
  const v = String(Math.round(+m[2].replace(/\./g, '') * p));
  return m[1] + (m[2].includes('.') ? v.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : v) + (m[3] || '') + m[4];
}
function Capa({ c, f, fps, t, dibujos, golpes = [] }) {
  const fr = Math.round(c.t * fps), d = f - fr;
  if (c.anim !== 'ninguna' && d < 0) return null;
  const sp = spring({ frame: Math.max(0, d), fps, config: { damping: 11, stiffness: 150, mass: 0.7 } });
  const lin = interpolate(d, [0, 12], [0, 1], { ...clamp, easing: salida });
  const x = (c.x ?? 0.5) * W, y = (c.y ?? 0.5) * H;

  if (c.etiqueta) return <Etiqueta c={c} x={x} y={y} d={d} fps={fps} lin={lin} sp={sp} />;
  if (c.presion) return <Presion c={c} x={x} y={y} t={t} lin={lin} />;
  if (c.burbujas) return <Burbujas c={c} x={x} y={y} t={t} lin={lin} />;
  if (c.marca) return <Marca c={c} x={x} y={y} d={d} />;
  if (c.numero) return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${sp * latido(t, golpes)})`, background: c.color || '#1d1d2b', color: '#fff', fontFamily: 'Archivo Black', fontSize: c.tam || 64, padding: '10px 30px', borderRadius: 999, whiteSpace: 'nowrap', boxShadow: '0 8px 0 #00000040' }}>{subir(String(c.numero), d)}</div>);

  const svg = recolorear(dibujos[c.svg], c.colores); if (!svg) return null;
  const ancho = c.ancho || 500, alto = c.alto || ancho * proporcion(svg);
  const fase = azar(fr, 3) * 6.28;
  let tr = '', op = 1, origen = '50% 50%';
  const anim = c.anim || 'pop';
  if (anim === 'pop') tr += ` scale(${sp})`;
  else if (anim === 'fade') op = lin;
  else if (anim === 'slideIn') { const k = (1 - lin) * 1400, de = c.desde || 'abajo'; tr += de === 'abajo' ? ` translateY(${k}px)` : de === 'arriba' ? ` translateY(${-k}px)` : de === 'izquierda' ? ` translateX(${-k}px)` : ` translateX(${k}px)`; }
  else if (anim === 'crecer') { tr += ` scaleY(${sp})`; origen = '50% 100%'; }
  else if (anim === 'caer') { const k = spring({ frame: Math.max(0, d), fps, config: { damping: 9, stiffness: 120 } }); tr += ` translateY(${(1 - k) * -1300}px)`; }
  const idle = c.idle;
  if (idle === 'flotar') tr += ` translateY(${Math.sin(t * 2.2 + fase) * 14}px)`;
  else if (idle === 'balanceo') { tr += ` rotate(${Math.sin(t * 3.2 + fase) * 5}deg)`; origen = '50% 100%'; }
  else if (idle === 'latido') tr += ` scale(${1 + Math.sin(t * 6 + fase) * 0.035})`;
  else if (idle === 'sacudir') tr += ` translateX(${Math.sin(t * 38) * 7}px) rotate(${Math.sin(t * 29) * 2.5}deg)`;
  if (c.rot) tr += ` rotate(${c.rot}deg)`;
  if (golpes.length) tr += ` scale(${latido(t, golpes)})`;
  return (
    <div style={{ position: 'absolute', left: x - ancho / 2, top: y - alto / 2, width: ancho, height: alto, opacity: op, transform: tr, transformOrigin: origen, filter: c.sombra === false ? undefined : 'drop-shadow(0 18px 14px rgba(0,0,0,0.28))' }}>
      <Img src={svgUrl(svg)} style={{ width: ancho, height: alto }} />
    </div>);
}

function Etiqueta({ c, x, y, d, lin, sp }) {
  const a = c.a ? [c.a[0] * W, c.a[1] * H] : null, color = c.color || '#1d1d2b';
  const L = a ? Math.hypot(a[0] - x, a[1] - y) : 0, dib = interpolate(d, [4, 18], [0, 1], { ...clamp, easing: salida });
  return (<>
    {a && (<svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
      <line x1={x} y1={y} x2={x + (a[0] - x) * dib} y2={y + (a[1] - y) * dib} stroke="#fff" strokeWidth="6" strokeDasharray="16 12" strokeLinecap="round" />
      <circle cx={a[0]} cy={a[1]} r={14 * interpolate(d, [16, 22], [0, 1], clamp)} fill="#fff" stroke={color} strokeWidth="5" />
    </svg>)}
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${sp})`, background: color, color: '#fff', fontFamily: 'Plex', fontWeight: 700, fontSize: c.tam || 40, padding: '8px 26px', borderRadius: 999, whiteSpace: 'nowrap', boxShadow: '0 6px 0 #00000035', opacity: lin }}>{c.etiqueta}</div>
  </>);
}

function Presion({ c, x, y, t, lin }) {
  const n = c.n || 10, r = c.radio || 220, rx = c.radioX || r, ry = c.radioY || r;
  return (<svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, opacity: lin }}>
    {Array.from({ length: n }, (_, i) => {
      const ang = (i / n) * Math.PI * 2, pulso = 0.5 + 0.5 * Math.sin(t * 7 - i * 0.6), len = 70 + 40 * pulso;
      const x1 = x + Math.cos(ang) * rx, y1 = y + Math.sin(ang) * ry, x2 = x + Math.cos(ang) * (rx + len), y2 = y + Math.sin(ang) * (ry + len);
      const hx = Math.cos(ang), hy = Math.sin(ang), px = -hy, py = hx;
      return (<g key={i} stroke="#ff4d3d" strokeWidth="12" strokeLinecap="round" fill="#ff4d3d">
        <line x1={x1} y1={y1} x2={x2 - hx * 18} y2={y2 - hy * 18} />
        <path d={`M${x2} ${y2} L${x2 - hx * 34 + px * 22} ${y2 - hy * 34 + py * 22} L${x2 - hx * 34 - px * 22} ${y2 - hy * 34 - py * 22} Z`} stroke="none" />
      </g>);
    })}
  </svg>);
}

function Burbujas({ c, x, y, t, lin }) {
  const n = c.n || 18, w = (c.ancho || 0.2) * W, h = (c.alto || 0.3) * H;
  return (<svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, opacity: lin }}>
    {Array.from({ length: n }, (_, i) => {
      const vel = 90 + azar(i, 2) * 160, yy = y + h / 2 - ((t * vel + azar(i, 5) * h) % h), xx = x - w / 2 + azar(i, 9) * w + Math.sin(t * 3 + i) * 6;
      return <circle key={i} cx={xx} cy={yy} r={5 + azar(i, 4) * 10} fill="#ffffff55" stroke="#ffffffcc" strokeWidth="3" />;
    })}
  </svg>);
}

function Marca({ c, x, y, d }) {
  const r = c.radio || 90, L = 2 * Math.PI * r, p = interpolate(d, [0, 14], [0, 1], { ...clamp, easing: salida });
  return (<svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
    <circle cx={x} cy={y} r={r} fill="none" stroke="#ffffff" strokeWidth="7" strokeDasharray={L} strokeDashoffset={L * (1 - p)} transform={`rotate(-90 ${x} ${y})`} />
  </svg>);
}

// ---------- subtítulos palabra por palabra ----------
function paginas(palabras) {
  // Se corta en la puntuación y cada trozo se reparte parejo en grupos de hasta 4 palabras (nunca queda una suelta al final)
  const trozos = []; let cur = [];
  for (const p of palabras) { cur.push(p); if (/[.,;:?!…]["»]?$/.test(p.w)) { trozos.push(cur); cur = []; } }
  if (cur.length) trozos.push(cur);
  return trozos.flatMap((x) => { const n = Math.ceil(x.length / 4); return Array.from({ length: n }, (_, i) => x.slice(Math.round(i * x.length / n), Math.round((i + 1) * x.length / n))); });
}
// La frase se ve completa desde que empieza (no se recoloca con cada palabra) y la que se está diciendo salta en amarillo
function Subtitulos({ e, t }) {
  const tv = t - (e.vozEn ?? 0.2), pags = paginas(e.palabras || []);
  if (!pags.length || tv < -0.1) return null;
  let pag = pags[0]; for (const p of pags) if (p[0].t0 <= tv + 0.05) pag = p;
  const actual = pag.filter((p) => p.t0 <= tv + 0.02).at(-1), pagT = tv - pag[0].t0;
  // La letra se ajusta a la palabra más larga para que ninguna se salga de la zona segura
  const tam = Math.min(88, 900 / (Math.max(...pag.map((p) => p.w.length)) * 0.68));
  const entra = interpolate(pagT, [-0.05, 0.1], [0.9, 1], { ...clamp, easing: salida });
  let notaPuesta = false;
  return (
    <div style={{ position: 'absolute', top: 215, left: 60, right: 60, textAlign: 'center', textWrap: 'balance', fontFamily: 'Archivo Black', fontSize: tam, lineHeight: 1.2, color: '#fff', WebkitTextStroke: `12px ${TINTA}`, paintOrder: 'stroke fill', textShadow: `0 7px 0 ${TINTA}`, transform: `scale(${entra})` }}>
      {pag.map((p, i) => {
        const dicha = p.t0 <= tv + 0.02, salto = p === actual ? 1 + 0.07 * Math.exp(-Math.max(0, tv - p.t0) * 9) : 1;
        const nota = p.clave && e.nota && !notaPuesta; if (nota) notaPuesta = true;
        const estilo = { display: 'inline-block', margin: '0 14px', position: 'relative', transform: `scale(${salto})`, color: p === actual || p.remate ? AMARILLO : '#fff', opacity: dicha ? 1 : 0.72 };
        if (p.clave && dicha) return (
          <span key={i} style={{ ...estilo, margin: '4px 9px', padding: '0 18px', background: '#6b4fe0', borderRadius: 16, color: AMARILLO, boxShadow: `0 8px 0 ${TINTA}`, textShadow: 'none' }}>
            {p.w}
            {nota && <span style={{ position: 'absolute', left: '50%', top: '104%', transform: 'translateX(-50%)', background: '#3d8bff', color: '#fff', fontFamily: 'Plex', fontSize: 38, lineHeight: 1.3, fontWeight: 700, padding: '2px 18px', borderRadius: 12, whiteSpace: 'nowrap', WebkitTextStroke: '0' }}>{e.nota}</span>}
          </span>);
        return <span key={i} style={estilo}>{p.w}</span>;
      })}
    </div>);
}

// ---------- portada (primer cuadro, lo que las redes muestran como miniatura) ----------
// El cuadro 0 ya tiene el título completo y el protagonista a medio golpe: las palabras laten en ola, los rayos giran y el dibujo
// entra de cerca. A los render.portada.dura segundos el fondo se cierra en iris y el protagonista vuela a su sitio de la escena 1.
// Guion: portada (texto, por defecto el título), portadaClave (palabra que se resalta, por defecto la más larga) y
// portadaEtiqueta (píldora de arriba; por defecto, el gancho que se está oyendo).
const SALIDA = 10, RAYOS = [['#ff8a00', '#ffb11f'], ['#0a9e8f', '#1cc4ae'], ['#e5345f', '#ff5f82'], ['#1f6fe5', '#4592ff'], ['#2f9e44', '#4cc264']];
const COMUNES = new Set('tiene tienen puede pueden porque cuando donde hasta desde tener hacen hacer nuestro nuestra fuera entre sobre como para solo'.split(' '));
const finPortada = (render, fps) => Math.round((render.portada?.dura ?? 0.9) * fps);
const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
function FondoPortada({ render, f, fin }) {
  if (f >= fin + SALIDA) return null;
  const rayos = render.portada?.honduras ? RAYOS[3] : RAYOS[hash(render.id) % RAYOS.length];
  const radio = interpolate(f, [fin, fin + SALIDA], [1500, 0], { ...clamp, easing: Easing.in(Easing.quad) });
  return (
    <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, clipPath: f < fin ? undefined : `circle(${radio}px at 540px 1100px)` }}>
      <defs><radialGradient id="po-v" cx="50%" cy="58%" r="70%"><stop offset="0.35" stopColor="#00000000" /><stop offset="1" stopColor="#00000070" /></radialGradient></defs>
      <rect width={W} height={H} fill={rayos[0]} />
      <g transform={`rotate(${f * 1.1} 540 1100)`}>
        {Array.from({ length: 16 }, (_, i) => { const a1 = (i / 16) * Math.PI * 2, a2 = a1 + Math.PI / 16, R = 2400;
          return <path key={i} d={`M540 1100L${540 + Math.cos(a1) * R} ${1100 + Math.sin(a1) * R}L${540 + Math.cos(a2) * R} ${1100 + Math.sin(a2) * R}Z`} fill={rayos[1]} />; })}
      </g>
      <circle cx={540} cy={1100} r={430 + 40 * Math.sin(f * 0.35)} fill="#ffffff" opacity={0.28} />
      {/* Líneas de impacto que salen del protagonista */}
      {Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2 + 0.2, d = 470 + ((f * 26 + azar(i, 4) * 420) % 620);
        return <line key={i} x1={540 + Math.cos(a) * d} y1={1100 + Math.sin(a) * d} x2={540 + Math.cos(a) * (d + 110)} y2={1100 + Math.sin(a) * (d + 110)} stroke="#ffffff" strokeWidth="12" strokeLinecap="round" opacity={0.75} />; })}
      <rect width={W} height={H} fill="url(#po-v)" />
    </svg>);
}
function TituloPortada({ render, f, fin }) {
  if (f >= fin + 6) return null;
  const po = render.portada || { texto: render.titulo || '' }, hn = !!po.honduras, palabras = String(po.texto).split(/\s+/).filter(Boolean);
  const claves = new Set(String(po.clave || '').split(/\s+/).map(norm).filter(Boolean));
  if (!claves.size) claves.add(palabras.map(norm).sort((a, b) => COMUNES.has(a) - COMUNES.has(b) || b.length - a.length)[0]);
  const largo = String(po.texto).length, tam = Math.min(largo <= 18 ? 136 : largo <= 28 ? 120 : largo <= 38 ? 104 : 90, 860 / (Math.max(...palabras.map((w) => w.length)) * 0.68));
  const etq = String(po.etiqueta || ''), va = interpolate(f, [fin, fin + 6], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const ola = (i) => { const d = f - i * 3; return d < 0 ? 1 : 1 + 0.1 * Math.exp(-d / 4); };
  return (
    <div style={{ position: 'absolute', left: 50, right: 50, top: 160, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26, opacity: 1 - va, transform: `translateY(${-260 * va}px) scale(${1 + 0.25 * va})` }}>
      {etq && <div style={{ maxWidth: 900, textWrap: 'balance', fontFamily: 'Archivo Black', fontSize: etq.length <= 22 ? 46 : 38, lineHeight: 1.15, textAlign: 'center', color: TINTA, background: hn ? '#ffd60a' : '#ffffff', padding: '12px 34px', borderRadius: 40, transform: `rotate(${-2 + Math.sin(f * 0.3) * 1.2}deg)`, boxShadow: `0 8px 0 ${TINTA}` }}>{etq}</div>}
      <div style={{ textAlign: 'center', textWrap: 'balance', fontFamily: 'Archivo Black', fontSize: tam, lineHeight: 1.12, color: '#fff', WebkitTextStroke: `14px ${TINTA}`, paintOrder: 'stroke fill', textShadow: `0 10px 0 ${TINTA}` }}>
        {palabras.map((w, i) => claves.has(norm(w))
          ? <span key={i} style={{ display: 'inline-block', margin: '6px 17px', padding: '0 22px', background: '#6b4fe0', borderRadius: 18, transform: `rotate(-2deg) scale(${ola(i)})`, color: AMARILLO, boxShadow: `0 10px 0 ${TINTA}` }}>{w}</span>
          : <span key={i} style={{ display: 'inline-block', margin: '6px 17px', transform: `scale(${ola(i)})` }}>{w}</span>)}
      </div>
    </div>);
}
// El protagonista: grande en la portada; al cerrarse, vuela a la posición y el tamaño que tiene en la escena 1
function Heroe({ c, f, fin, dibujos, vista }) {
  const svg = recolorear(dibujos[c.svg], c.colores); if (!svg) return null;
  const pr = proporcion(svg), w0 = Math.min(c.ancho >= 1000 ? 1000 : 840, 840 / Math.max(pr, 0.3)), k = interpolate(f, [fin, fin + SALIDA], [0, 1], { ...clamp, easing: suave });
  const w1 = (c.ancho || 500) * vista.z, x1 = vista.x + (c.x ?? 0.5) * W * vista.z, y1 = vista.y + (c.y ?? 0.5) * H * vista.z;
  const w = w0 + (w1 - w0) * k, x = 540 + (x1 - 540) * k, y = 1120 + (y1 - 1120) * k, h = w * pr;
  const golpe = 1 + 0.22 * Math.exp(-f / 4), vivo = 1 - k;
  return <Img src={svgUrl(svg)} style={{ position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, transformOrigin: '50% 85%', transform: `translateY(${-Math.abs(Math.sin(f * 0.26)) * 46 * vivo}px) scale(${1 + (golpe - 1) * vivo}) rotate(${(-3 + Math.sin(f * 0.26) * 4) * vivo + (c.rot || 0) * k}deg)`, filter: 'drop-shadow(0 22px 26px #0007)' }} />;
}

// ---------- final: una barra corta con la única petición (like + seguir), mientras el protagonista sigue en pantalla ----------
function Pedir({ t, desde }) {
  const d = t - desde; if (d < 0) return null;
  const sube = interpolate(d, [0, 0.3], [1, 0], { ...clamp, easing: Easing.out(Easing.back(1.6)) }), toque = (x) => interpolate(d, [x, x + 0.14, x + 0.4], [0, 1, 0], clamp);
  const boton = (txt, x, fondo, color) => { const k = toque(x); return <div style={{ fontFamily: 'Archivo Black', fontSize: 46, background: fondo, color, padding: '20px 40px', borderRadius: 999, whiteSpace: 'nowrap', transform: `scale(${1 + 0.16 * k})`, boxShadow: `0 0 0 ${k * 22}px ${fondo}55` }}>{txt}</div>; };
  return (
    <div style={{ position: 'absolute', left: 90, right: 90, top: 1170, transform: `translateY(${sube * 900}px)`, borderRadius: 48, background: 'linear-gradient(160deg,#5a45a8,#2c2266)', boxShadow: '0 26px 50px #0008', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 28, padding: '34px 0 40px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
        <div style={{ width: 104, height: 104, borderRadius: '50%', overflow: 'hidden', border: '6px solid #fff' }}><Img src={staticFile('marca/logo.jpg')} style={{ width: 104, height: 104, objectFit: 'cover' }} /></div>
        <div style={{ fontFamily: 'Archivo Black', fontSize: 60, color: '#fff' }}>Potter Play</div>
      </div>
      <div style={{ display: 'flex', gap: 30 }}>{boton('👍 Me gusta', 0.5, '#ffffff', '#2c2266')}{boton('Seguir', 1.0, '#ff3b3b', '#ffffff')}</div>
    </div>);
}

// La reacción del remate: el emoji del tono cae y tiembla en una esquina
function Reaccion({ t, desde, emoji }) {
  const d = t - desde; if (d < 0 || !emoji) return null;
  const k = interpolate(d, [0, 0.16, 0.26], [2.2, 0.9, 1], clamp);
  return <div style={{ position: 'absolute', left: 790, top: 1230, width: 230, textAlign: 'center', fontSize: 190, lineHeight: 1.15, transform: `scale(${k}) rotate(${12 + Math.sin(d * 22) * 9 * Math.exp(-d * 1.4)}deg)`, filter: 'drop-shadow(0 14px 12px #0006)' }}>{emoji}</div>;
}

// ---------- cámara ----------
// Encuadre del instante t: cada toma llega en 0,38 s y después empuja despacio hacia lo que se mira
function camara(e, t) {
  if (!e.tomas?.length) {
    const cam = e.camara || {}, de = cam.de || [0.5, 0.5, 1], a = cam.a || de, p = interpolate(t, [0, e.dur], [0, 1], { ...clamp, easing: suave });
    const z = Math.min(1.15, de[2] + (a[2] - de[2]) * p), cx = de[0] + (a[0] - de[0]) * p, cy = de[1] + (a[1] - de[1]) * p;
    return { z, x: Math.min(0, Math.max(W - W * z, W / 2 - cx * W * z)), y: Math.min(0, Math.max(H - H * z, H / 2 - cy * H * z)) };
  }
  let v = e.tomas[0];
  for (const n of e.tomas.slice(1)) { const p = interpolate(t, [n.t - 0.06, n.t + 0.32], [0, 1], { ...clamp, easing: salida }); if (p > 0) v = { z: v.z + (n.z - v.z) * p, x: v.x + (n.x - v.x) * p, y: v.y + (n.y - v.y) * p }; }
  const ult = e.tomas.filter((n) => n.t <= t).at(-1) || e.tomas[0], lento = 1 + 0.011 * Math.min(3, Math.max(0, t - ult.t));
  return { z: v.z * lento, x: Math.min(0, v.x * lento - 540 * (lento - 1)), y: Math.min(0, v.y * lento - 1015 * (lento - 1)) };
}
// Tres planos: el fondo se mueve menos que los dibujos y, en medio, flotan unas motas desenfocadas (los fondos con suelo casi no se separan)
const FIRME = { cocina: 0.85, fabrica: 0.85, mar: 0.8 };
const plano = ({ z, x, y }, k, base = 1) => ({ position: 'absolute', width: W, height: H, transformOrigin: '0 0', transform: `translate(${x * k - W * (base - 1) / 2}px,${y * k - H * (base - 1) / 2}px) scale(${(1 + (z - 1) * k) * base})` });
function Motas({ cam, t, semilla }) {
  return (<div style={plano(cam, 0.7)}>
    {Array.from({ length: 7 }, (_, i) => { const r = 18 + azar(i, semilla) * 46, x = azar(i, semilla + 3) * W, y = 520 + azar(i, semilla + 5) * 1300 - t * (14 + r * 0.4);
      return <div key={i} style={{ position: 'absolute', left: x + Math.sin(t + i) * 18, top: y, width: r * 2, height: r * 2, borderRadius: '50%', background: 'radial-gradient(circle,#ffffff66 0%,#ffffff22 55%,#ffffff00 72%)' }} />; })}
  </div>);
}

// ---------- una escena ----------
function Escena({ e, render, i }) {
  const cuadro = useCurrentFrame(), { fps } = useVideoConfig(), { dibujos = {}, paleta = {} } = render, primera = i === 0;
  // La escena empieza CRUCE cuadros antes (la entrada); el reloj de la voz y de las capas arranca después
  const f = cuadro - (primera ? 0 : CRUCE), t = f / fps, fin = primera ? finPortada(render, fps) : 0;
  const cam = camara(e, t), cierre = e.tipo === 'cierre', heroe = primera && e.heroe !== undefined ? e.capas[e.heroe] : null, volando = heroe && f < fin + SALIDA;
  // Entrada: la escena nueva empuja desde un lado distinto cada vez
  const p = primera ? 1 : interpolate(cuadro, [0, CRUCE], [0, 1], { ...clamp, easing: salida }), lado = [[1, 0], [0, 1], [-1, 0]][i % 3];
  const golpes = (n) => (e.tomas || []).filter((x) => x.golpe && x.foco === n).map((x) => x.t);
  return (
    <AbsoluteFill style={{ overflow: 'hidden', transform: p < 1 ? `translate(${lado[0] * (1 - p) * W}px,${lado[1] * (1 - p) * H}px)` : undefined }}>
      <div style={plano(cam, FIRME[e.fondo || 'cocina'] || 0.4, 1.04)}><Fondo tipo={cierre && !e.fondo ? 'oscuro' : e.fondo} pal={paleta} t={t} /></div>
      {/* Luz sobre lo que se mira y bordes más oscuros: separa los dibujos del fondo */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 62% 40% at 50% 54%,#ffffff3d 0%,#ffffff00 70%),radial-gradient(ellipse 85% 75% at 50% 52%,#00000000 55%,#0a062466 100%)' }} />
      <Motas cam={cam} t={t} semilla={i + 2} />
      <div style={plano(cam, 1)}>
        {(e.capas || []).map((c, n) => (volando && n === e.heroe ? null : <Capa key={n} c={c} f={f} fps={fps} t={t} dibujos={dibujos} golpes={golpes(n)} />))}
      </div>
      {primera && <FondoPortada render={render} f={f} fin={fin} />}
      {volando && <Heroe c={heroe} f={f} fin={fin} dibujos={dibujos} vista={cam} />}
      {e.reaccion !== undefined && <Reaccion t={t} desde={e.reaccion} emoji={render.emoji} />}
      {cierre && <Pedir t={t} desde={e.pedirT ?? 0.3} />}
      {primera && <TituloPortada render={render} f={f} fin={fin} />}
      {(!primera || f >= fin + 4) && <Subtitulos e={e} t={t} />}
    </AbsoluteFill>);
}

export const Explica = ({ render }) => {
  const { fps } = useVideoConfig();
  if (!render) return null;
  const { escenas } = render;
  return (
    <AbsoluteFill style={{ background: '#0b0820' }}>
      {escenas.map((e, i) => (
        <Sequence key={i} from={Math.max(0, Math.round(e.inicio * fps) - (i ? CRUCE : 0))} durationInFrames={Math.ceil(e.dur * fps) + (i ? CRUCE : 0) + 1}>
          <Escena e={e} render={render} i={i} />
        </Sequence>))}
      <div style={{ position: 'absolute', left: 40, bottom: 120, fontFamily: 'Plex', fontWeight: 700, fontSize: 30, color: '#ffffffaa' }}>{render.marca}</div>
      {escenas.map((x, i) => (<Sequence key={`v${i}`} from={Math.round((x.inicio + (x.vozEn ?? 0.2)) * fps)} durationInFrames={Math.ceil((x.voz + 0.2) * fps)}><Audio src={staticFile(x.audio)} /></Sequence>))}
      {(render.sfx || []).map((s, i) => (<Sequence key={`s${i}`} from={Math.max(0, Math.round(s.t * fps))} durationInFrames={Math.round(2 * fps)}><Audio src={staticFile(`sfx/${s.s}.wav`)} volume={s.v ?? 0.4} /></Sequence>))}
      <Audio src={staticFile('musica.wav')} volume={0.12} />
    </AbsoluteFill>);
};
