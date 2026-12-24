// Lo que dice la voz al revelar cada respuesta de los retos («La respuesta es India.», «Es la casilla 7.»).
// Si la respuesta es larga o no se puede leer en voz alta, solo «Esta es la respuesta.»: ya está escrita en pantalla.
const FEM = /^(cuerda|fila|casilla|estrella|figura)\b/i, MASC = /^(vaso|cuadrado|círculo|rombo|triángulo|corazón|hexágono)(?!\p{L})/iu;
export function dichoDe(resp, i = 0, { mayusculas = false, solo = false } = {}) {
  let x = String(resp ?? '').replace(/\([^)]*\)/g, '').replace(/[^\p{L}\p{N}\p{P}\s+=×÷%°$]/gu, '')
    .replace(/^([A-D])\).*/s, 'la $1').replace(/^.*: /, '') // «B) Rumania» → «la B»; «Belice: América» → «América»
    .replace(/\s*·\s*$/, '').replace(/\s*·\s*/g, ', ').replace(/\s+/g, ' ').replace(/[\s.:,]+$/, '').trim();
  // Los retos visuales la traen toda en mayúsculas; en las marcas (LG, IKEA) son parte del nombre
  if (mayusculas && x === x.toUpperCase()) x = x.toLowerCase().replace(/^\p{L}/u, (c) => c.toUpperCase());
  x = x.replace(/^L\.? ?(\d[\d.,]*)$/, '$1 lempiras').replace(/^(\d+) cm$/, '$1 centímetros');
  if (FEM.test(x)) x = `la ${x[0].toLowerCase()}${x.slice(1)}`;
  else if (MASC.test(x)) x = `el ${x[0].toLowerCase()}${x.slice(1)}`;
  if (!x || x.length > 26 || /\//.test(x)) return 'Esta es la respuesta.';
  if (solo || /^(Son|No|Sí)\b/.test(x)) return `${x}.`; // «Elefante.», «Son iguales.»
  x = x.replace(/^(La|El|Las|Los) (?=de )/, (m) => m.toLowerCase());
  x = x.replace(/^R\. ?D\. /, 'la República Democrática '); // se escribe corto en pantalla
  if (/^([2-9]|\d{2,}) \p{L}/u.test(x)) return `Son ${x}.`;
  return i % 3 === 0 ? `La respuesta es ${x}.` : `Es ${x}.`;
}
