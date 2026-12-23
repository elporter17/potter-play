# Retos nuevos (un archivo por tipo)

Cada `*.mjs` de esta carpeta es un tipo de reto. `index.mjs` los carga solos: para agregar uno basta con crear el archivo.
Con eso ya existe el formato `--formato <id>` (un video entero de ese reto) y el reto entra al formato `mixto` si `mezclable` es true.

```js
export const id = 'secuencia';            // nombre corto, sin espacios (también es el --formato)
export const mezclable = true;            // entra al video «mixto»
export const conRespuesta = true;         // false: no hay respuesta correcta (por ejemplo «elige uno, elimina uno»)
export const formato = {
  titulo: 'Completa la secuencia',        // título del video
  tema: 'matematicas',                    // id de TEMAS (scripts/lib/tarjetas.mjs): colores del fondo
  n: 8,                                   // cuántas rondas tiene el video (55 a 59 s en total: ~5 a 6 s por ronda)
  lineas: [{ texto: 'COMPLETA', size: 130, color: 'acento' }, { texto: 'LA SECUENCIA', size: 100 }], // portada
  iconos: ['🔢', '🧠', '❓'],              // emojis de la portada (opcional)
  descripcion: '🔢 Completa la secuencia: …',  // primera parte de la descripción del post
  tags: ['retos', 'logica']               // hashtags sin # (sin cta: la petición de like y seguir la pone el tono, una sola vez)
};
// nivel: 0 (difícil) … 4 (GOD). usados: lo que ya salió (lib/memoria.mjs): elige con porAntiguedad(lista, usados)[0], o con
// fresco(generar, usados, claveDe) si se arma al azar; nunca al azar entre todo. Devuelve id (y familia si el mismo acertijo está
// en otro banco; claves: lo demás que haya que recordar). Se comprueba con scripts/simular-repeticiones.mjs
// h: { azar, mezclar, entre } (azar(lista), mezclar(lista), entre(a, b) entero)
export function crear(nivel, usados, h) {
  return {
    id: 'opcional, para no repetir',     // si viene de un banco de datos
    piensa: 5,                            // segundos de cuenta atrás (desde que empieza la escena)
    relojDesde: 0,                        // opcional: el reloj empieza aquí (por ejemplo después de «memoriza»)
    pregunta: '¿Qué número sigue?',
    opciones: ['30', '28', '32'],         // 3 opciones (2 a 4 se aceptan con A.botones)
    respuesta: 0,                         // índice de la buena
    resp: '30 (suma 2, 4, 6, 8…)',        // texto corto para el repaso de respuestas del final
    datos: { /* lo que necesite dibujar() */ },
    sonidos: [[0, 'whoosh']]              // opcional (por defecto: tic-tac de la cuenta atrás)
  };
}
// Dibuja el contenido de la escena (el fondo, la barra de avance, la píldora de nivel, el reloj y el sello ya los pone el
// motor). lt: segundos desde que empezó la escena. Zona libre: y de 380 a 1270 (el reloj va en y = 1340).
// A: ayudas de scripts/lib/quiz-video.mjs (W, H, font, SANS, BLACK, caja, fit, bloque, back, ease, clamp, emoji, escala,
// alfa, botones, forma, panel, VERDE, ROJO). A.botones(ctx, e, lt, y0, { alto, sep }) dibuja las opciones A/B/C (por defecto 3 × 120 px, cada 145; con y0 = 880, alto 110 y sep 130 terminan en 1260).
export function dibujar(ctx, e, lt, A) { }
```

Reglas:
- Modo difícil: el motor nunca muestra la respuesta en la escena; todas salen juntas al final con `resp`.
- Nada de imágenes de internet ni logos reales de marcas: todo se dibuja con canvas.
- Texto en español neutro (con algo de Honduras si el reto es de Honduras). Revisa con `--still`:
  `node --env-file=.env scripts/curiosidades-video.mjs --dry-run --formato <id> --still 8`
  (`--still 4,9,13.5` saca varios cuadros y muestra la línea de tiempo de escenas).

## Opciones nuevas (2026-12-14, rama `feat/retos-ig`)

En `formato`:
- `sinRepaso: true`: sin la escena final de respuestas (para retos que revelan en cada ronda); quita también «Las respuestas, al final».
- `voz` / `cierre: [titulo, subtitulo, voz]`: narración de la intro y cierre propio.
- `consulta` (intro y cierre) y `consultaRondas`: búsqueda de Pixabay para poner un clip de fondo (necesita `PIXABAY_API_KEY`).
- `variante(h)`: se llama una vez por video (por ejemplo para elegir y no repetir trucos).

En lo que devuelve `crear()`:
- `fijo: true`: el modo difícil no acorta `piensa`. `finExtra`: segundos después de `piensa` (por defecto 0.8 en difícil, 1.6 normal). `pisoDur`: duración mínima de la escena.
- `revelaEnRonda: true`: la ronda se revela en la escena aunque sea modo difícil (sin «¿LA TIENES?»). Para `A.botones`, pasa `{ ...e, ocultar: false }`.
- `sello`: texto del sello si «¡ES LA B!» no sirve; `selloTras`: segundos que espera tras `piensa` (para que termine la animación).
- `sinReloj: true`: ni reloj ni sello. `yReloj`: dónde va el reloj (1340 por defecto).
- `voz` + `vozEn: [t…]`: varias frases, cada una empieza en su tiempo o al acabar la anterior; en `dibujar`, `e._vozIni` trae cuándo empezó cada una de verdad.
- Sonidos con argumentos: `[t, 'nota', midi, dur]`, `[t, 'redoble', dur]`, `[t, 'zumbido', dur]`, `'tada'`, `'brillo'`, `'clic'`, `'boom'`.

## Arranque y tono (2026-12-22)

`--arranque auto|rapido|clasico` (por defecto `auto`, lógica en `scripts/lib/arranque.mjs`): si la corrida va a Instagram, `clasico`
(portada de 3,5 s como máximo, con una sola frase hablada y en movimiento, y después el reto); si va solo a TikTok, a Facebook o al perfil, `rapido`: sin portada, el primer reto en pantalla desde el
cuadro 0 y el título encima 1,3 a 2,2 s. El cuadro 0 es la portada en TikTok: revísalo con `--tiktok draft --instagram no --facebook no --youtube no --still 0`.

- En `formato`, `nClasico`: rondas cuando hay portada, solo si con `n` el video pasa de 60 s (no escribas el número en los textos).
- En `formato`, `rapido: [['SIGUE', true], ['LA BOLITA', false]]`: título del arranque rápido (true: en color de acento). Si falta, sale de `lineas`.
- En `crear()`, `arranqueEn`: segundo de la animación en el que la primera ronda ya se entiende (por defecto 1.1; 0.6 si es `fijo` o usa `relojDesde`).
- El tono (inicio, remate a la mitad y chiste final) es un solo hilo de `tono.mjs`. El remate entra al acabarse el reloj de la ronda
  del medio, o después de la revelación si es `revelaEnRonda`; `yRemate` (en `crear()`) lo baja si ahí va un letrero propio. Si la voz no cabe en 59,5 s se quitan primero el chiste final y luego el remate.

Efectos (`scripts/lib/efectos.mjs`, también en `A`): `suave`, `suave5`, `elastico`, `campana`, `tramo`, `lerp`, `azarDe(semilla)`,
`ruido`, `bezier`, `arco(a, b, alto, u)`, `curva(puntos)`, `puntoEn(poly, u)`, `trazo(ctx, poly, u0, u1)`, `confeti`, `chispas`, `onda`,
`destello`, `brillo`, `revelar` (destello + onda + confeti), `temblor(ctx, amp, t, fn)`, `sacudida`, `foco`, `zoom(ctx, z, x, y, fn, hx, hy)`,
`entrar(ctx, u, fn, { dx, dy, escala })` y `escribir(texto, t, cps)`. Todo es determinista (mismo cuadro, mismo dibujo).

Ojo con los caracteres: el texto con `font()` cae al emoji si la fuente no tiene el carácter, pero algunos (por ejemplo ✓ U+2713)
salen como cuadro. Usa ✅ o dibújalo con canvas; nada de flechas ni ≈.
