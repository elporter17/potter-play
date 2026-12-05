// ¿Lo recuerdas? Nostalgia de los 2000 (2026-12-05): objetos, redes sociales viejas, golosinas y costumbres, para todo
// Latinoamérica (sin precios ni monedas de un país). Cada escena: una foto real SIN derechos (solo CC0 o dominio público,
// de Wikimedia Commons u Openverse) o un dibujo propio en SVG, el nombre y una frase narrada.
// Datos: data/nostalgia/objetos.json · créditos: data/nostalgia/creditos.json · imágenes: assets/nostalgia/{fotos,dibujos}
import fs from 'node:fs';
import path from 'node:path';

export const id = 'recuerdas';
export const mezclable = false;
export const conRespuesta = false;
export const formato = {
  titulo: '¿Lo recuerdas?',
  tema: 'nostalgia',
  n: 8,
  lineas: [{ texto: '¿LO', size: 130 }, { texto: 'RECUERDAS?', size: 130, color: 'acento' }, { texto: 'Solo si creciste en los 2000 👀', size: 54, color: 'rgba(255,255,255,0.85)' }],
  iconos: ['📼', '💿', '📟', '🎮', '💾'],
  voz: 'Si recuerdas estas cosas, creciste en los dos mil.',
  cierre: ['¿CUÁL EXTRAÑAS MÁS?', 'Compártelo con quien lo vivió contigo 👇', 'Compártelo con alguien que lo vivió contigo.'],
  descripcion: '📼 ¿Lo recuerdas? Cosas que solo entiende quien creció en los 2000. ¿Cuál extrañas más? Compártelo con quien lo vivió contigo 👇',
  tags: ['nostalgia', 'dosmil', 'infancia', 'recuerdos', 'generacion2000', 'losdosmil'],
  cta: 'Compártelo con quien lo vivió contigo 👇'
};

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '../../..');
const DATOS = JSON.parse(fs.readFileSync(path.join(RAIZ, 'data/nostalgia/objetos.json'), 'utf8'));
const CREDITOS = JSON.parse(fs.readFileSync(path.join(RAIZ, 'data/nostalgia/creditos.json'), 'utf8'));
const CAT = { internet: '💻 INTERNET', tecnologia: '📟 TECNOLOGÍA', juguete: '🪀 JUGUETES', golosina: '🍬 GOLOSINAS', escuela: '✏️ ESCUELA', costumbres: '🏠 COSTUMBRES' };
const imagenDe = (o) => {
  const foto = path.join(RAIZ, 'assets/nostalgia/fotos', `${o.id}.jpg`), dib = path.join(RAIZ, 'assets/nostalgia/dibujos', `${o.id}.svg`);
  return fs.existsSync(foto) ? { archivo: foto, foto: true } : fs.existsSync(dib) ? { archivo: dib, foto: false } : null;
};
const corto = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
// Licencia abreviada para la pantalla: «CC BY-SA 4.0», «Dominio público»…
const lic = (l) => (/public domain|^pd/i.test(l) ? 'Dominio público' : l);

let ultimas = [];
export function crear(nivel, usados, h) {
  // Con imagen, sin repetir (del historial ni del mismo video) y sin dos seguidas de la misma categoría
  let lista = DATOS.filter((o) => imagenDe(o) && !usados.has(o.id));
  if (lista.length < 8) lista = DATOS.filter((o) => imagenDe(o) && !ultimas.includes(o.id)); // ya salieron todas: se reinicia
  const otraCat = lista.filter((o) => o.cat !== DATOS.find((x) => x.id === ultimas.at(-1))?.cat);
  const o = h.azar(otraCat.length ? otraCat : lista);
  ultimas = [...ultimas, o.id].slice(-8);
  const img = imagenDe(o), c = img.foto ? CREDITOS[o.id] : null;
  return {
    id: o.id, piensa: 4, sinReloj: true, etiqueta: CAT[o.cat] || '📼 LOS 2000',
    voz: o.linea, nombre: o.nombre, linea: o.linea, imagenObj: img.archivo, esFoto: img.foto,
    credito: c ? `Foto sin derechos (${c.licencia})${c.autor && c.autor !== 'desconocido' ? ` · ${corto(c.autor, 30)}` : ''}` : '',
    creditoLargo: c ? `${o.nombre}: ${c.autor} (${c.licencia}), ${c.fuente}` : '',
    sonidos: [[0, 'whoosh'], [2.6, 'pop']]
  };
}

// Texto extra para la descripción del post: los créditos de las fotos que salieron
export function extraTexto(rondas) {
  const cs = rondas.map((e) => e.creditoLargo).filter(Boolean);
  return cs.length ? `\n\n📷 Fotos sin derechos de autor (CC0 o dominio público):\n${cs.join('\n')}` : '';
}

export function dibujar(ctx, e, lt, A) {
  const { W, font, BLACK, caja, back, ease, escala, alfa, fit, bloque, wrap } = A;
  const im = e.imgObj, cx = W / 2, cy = 730, lado = 600;
  // La imagen: foto como polaroid un poco ladeada que se acerca despacio; el dibujo flota
  const s = back((lt - 0.05) / 0.45);
  if (im && s > 0.01) {
    escala(ctx, s, cx, cy, () => {
      ctx.save(); ctx.translate(cx, cy);
      if (e.esFoto) {
        ctx.rotate(((e.idx % 2 ? 1 : -1) * 2.2 * Math.PI) / 180);
        const m = 26, abajo = 70;
        ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
        ctx.fillStyle = '#fbf8f1'; ctx.fillRect(-lado / 2 - m, -lado / 2 - m, lado + 2 * m, lado + m + abajo);
        ctx.shadowColor = 'transparent';
        ctx.beginPath(); ctx.rect(-lado / 2, -lado / 2, lado, lado); ctx.clip();
        const z = 1.04 + 0.06 * Math.min(1, lt / 6), k = Math.max(lado / im.width, lado / im.height) * z;
        ctx.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k);
      } else {
        const f = 1 + 0.025 * Math.sin(lt * 2.2), k = Math.min(lado / im.width, lado / im.height) * 1.3 * f;
        ctx.translate(0, -8 * Math.sin(lt * 1.6));
        ctx.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k);
      }
      ctx.restore();
    });
  }
  // Nombre y frase
  const a = ease((lt - 0.35) / 0.35);
  alfa(ctx, a);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let k = 76; ctx.font = font(400, k, BLACK); while (ctx.measureText(e.nombre).width > W - 120 && k > 40) { k -= 2; ctx.font = font(400, k, BLACK); }
  ctx.fillStyle = '#fff'; ctx.fillText(e.nombre, cx, 1215);
  const ls = fit(ctx, e.linea, W - 180, 150, { from: 46, to: 32, peso: 600 });
  ctx.fillStyle = e.tema.acento; bloque(ctx, ls, cx, 1268, 150);
  alfa(ctx, 1);
  // Sello «¿LO RECUERDAS?» a los 2,6 s
  const t = lt - 2.6;
  if (t > 0) {
    const sc = back(t / 0.3), y = 1630;
    escala(ctx, sc, cx, y, () => {
      ctx.font = font(400, 66, BLACK); const w = ctx.measureText('¿LO RECUERDAS? 👀').width + 80;
      caja(ctx, (W - w) / 2, y - 58, w, 116, 58, '#7b4bb7', '#fff', 5);
      ctx.fillStyle = '#fff'; ctx.fillText('¿LO RECUERDAS? 👀', cx, y + 4);
    });
  }
}
