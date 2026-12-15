# Motor 2D (historias y series narradas, sin IA de pago)

Hace videos verticales de 1080×1920 a 30 fps a partir de **un JSON**. Los personajes son muñecos articulados con poses, expresiones, parpadeo y boca sincronizada con la voz. Hay fondos dibujados con luces, lluvia y niebla, cámara con planos y transiciones, música y efectos sintetizados, y subtítulos palabra por palabra dentro de la zona segura (y = 170 a 1430). La voz es **Kokoro** local. Todo sale del proyecto, sin APIs de pago.

Primera serie: `historias2d/llamada-317.json` («Llamada de las 3:17», 4 partes). Guion maestro: `guiones/llamada-317.md`, fuera del repo.

## Comandos

```bash
node scripts/motor2d.mjs historias2d/<slug>.json --validar                  # revisa el guion y estima duraciones
node scripts/motor2d.mjs historias2d/<slug>.json --hoja                     # hoja de personajes y de fondos (PNG) para aprobar el estilo
node scripts/motor2d.mjs historias2d/<slug>.json --parte 1 --cuadros 0,4.5  # PNG de esos segundos
node scripts/motor2d.mjs historias2d/<slug>.json --parte 1 --escenas 3,5-8  # muestra: solo esas escenas, sin portada ni tarjeta
node scripts/motor2d.mjs historias2d/<slug>.json --parte 2                  # MP4 de una parte
node scripts/motor2d.mjs historias2d/<slug>.json --parte all                # todas las partes
```
Opciones: `--sin-voz` (tiempos estimados, sin audio de voz), `--sin-musica`, `--crf 20`, `--forzar` (deja pasar menos de 60 s, solo para pruebas) y `--salida <carpeta>`.

Salida en `out/motor2d/<slug>/`:
- `<slug>-parte-N.mp4`: H.264 con AAC a 48 kHz y loudnorm a −14 LUFS.
- `<slug>-parte-N-portada.png`: el primer cuadro.
- `<slug>-parte-N.json`: duración, gancho, descripción, hashtags, voces usadas, segundos de render y `cover_ms: 0`.
- `voz-cache/`: la voz de cada línea. Volver a renderizar no vuelve a sintetizar.

### Voz (Kokoro)
- Versiones iguales a las de producción: Python 3.12, `kokoro-onnx==0.6.1` y los modelos v1.0 (`kokoro-v1.0.onnx` y `voices-v1.0.bin`, de las releases `model-files-v1.0` de thewh1teagle/kokoro-onnx).
- En esta PC están en `C:\Users\elpor\pp-voz`, con el venv en `voz\` y los modelos en `kokoro\`. Están fuera del repo porque onnxruntime no carga sus DLL desde rutas de más de 260 caracteres.
- Antes de renderizar:
  ```powershell
  $env:VOZ_PYTHON = 'C:\Users\elpor\pp-voz\voz\Scripts\python.exe'; $env:VOZ_KOKORO = 'C:\Users\elpor\pp-voz\kokoro'
  ```
- Sin Kokoro, en Windows se usa SAPI (Sabina) solo para probar. El log y el `.json` lo marcan con `voz_respaldo: true`. Esa versión no se publica.

## Formato del guion

```jsonc
{
  "tipo": "serie",                       // o "historia" (una sola parte: «escenas» en la raíz)
  "titulo": "Llamada de las 3:17",
  "muestra": { "fondos": ["cuarto_noche", "sala"] },   // qué fondos salen en --hoja
  "estilo": { "grano": 0.08, "vineta": 0.62, "tonoFrio": 0.24, "musica": true },
  "pronunciar": { "3:17": "tres diecisiete" },          // lo que dice la voz; el subtítulo conserva «3:17»
  "narrador": { "voz": "kokoro:em_alex", "velocidad": 0.9, "tono": -1.5 },
  "personajes": {
    "daniel": { "genero": "m", "edad": "adulto", "piel": "media", "pelo": { "estilo": "despeinado", "color": "#1c1410" },
                "ropa": { "tipo": "sudadera", "color": "#5d6372" }, "accesorios": ["barba_corta", "ojeras"],
                "voz": { "voz": "kokoro:em_alex" }, "subtitulo": "#BFE3FF" },
    "otro":   { "...": "igual que daniel", "parpadeo": false, "brilloOjos": true, "voz": { "voz": "kokoro:em_alex", "filtro": "eco" } }
  },
  "episodios": [{
    "parte": 1, "gancho": "Su número lo llama cada noche", "portada": { "reloj": "3:17" },
    "sello": "PARTE 4 · FINAL",          // opcional: reemplaza «PARTE N» en la pastilla
    "cierre": "¿A qué hora te despertaste anoche?",   // opcional, solo la última parte: texto bajo «FIN»
    "descripcion": "…", "hashtags": ["suspenso", "parte1"],
    "escenas": [ /* ver abajo */ ]
  }]
}
```

### Escena
```jsonc
{
  "fondo": "cuarto_noche", "lluvia": 0.8, "niebla": 0.5, "oscuridad": 0.7, "dia": true,   // «dia»: variante de día del fondo, si la tiene
  "transicion": "negro",                 // corte | flash | negro | fundido | iris
  "desdeNegro": 2.4,                     // la escena aparece desde negro tras esos segundos
  "rotulo": "Noche 3",                   // texto grande arriba durante 2,6 s
  "musica": 0.4,                         // intensidad 0–1 o "silencio"
  "objetos": [{ "id": "reloj_digital", "hora": "3:16" }],   // mismo id que un objeto fijo del fondo = lo ajusta; «nuevo»: true agrega otro
  "actores": [{ "id": "daniel", "x": "cama", "sentado": true, "pose": "telefono", "expresion": "serio", "mira": "der", "mirada": "frente", "ondas": true }],
  "camara": { "plano": "primer", "a": "daniel", "acercar": 0.08, "temblor": 0.3 },
  "video": { "hora": "03:16:58", "fecha": "LUN 23/11", "etiqueta": "CAM 1 · SALA" },   // aspecto de cámara de seguridad
  "cola": 0.6,                           // segundos después de la última línea
  "lineas": [
    { "quien": "narrador", "texto": "Al principio, silencio. Luego, una respiración.", "antes": 0.8, "pausa": 0.3,
      "acciones": [
        { "en": "@respiración.", "sonido": "respiracion" },            // en: @palabra | segundos desde el inicio de la línea (negativos = antes) | "fin" | "50%"
        { "en": "@respiración.", "quien": "daniel", "expresion": "miedo", "pose": "telefono_miedo" },
        { "en": 0, "camara": { "plano": "detalle", "a": "daniel", "dur": 1.5 } },
        { "en": "fin", "cambia": { "reloj_digital": { "hora": "3:17" } } },
        { "en": "fin", "efecto": "golpe" }
      ] },
    { "quien": "otro", "fuera": true, "filtro": "pared", "texto": "Daniel… abre. Soy yo." }   // fuera: voz en off (no mueve la boca)
  ]
}
```

**Vistas especiales** (en lugar de `fondo` y `actores`):
- `"inserto": { "tipo": "celular", "pantalla": "llamando", "nombre": "Yo", "mano": "daniel", "vibra": true }`: el objeto ocupa toda la pantalla.
  - Tipos: `celular` (pantallas `bloqueo`, `llamando` y `en_llamada`, cambiables con la acción `pantalla`), `laptop` (`titulo`, `lineas`, `grande`), `celular_tapa` (`titulo`, `lineas`), `casete` (`etiqueta`), `grabadora` (`etiqueta`) y `mirilla` (`golpea`).
- `"repaso": [vista, vista, vista]`: «Anteriormente». Las vistas se reparten la duración de la escena y salen sin color, con grano y un destello en cada corte.
- `"dividida": [izquierda, derecha]`: pantalla dividida con un leve desfase. Cada vista tiene su fondo, actores, cámara y `centro` (0–1, la parte que se ve). Una acción con `"mitad": 0|1` se aplica solo a esa mitad.

**Acciones de actor**:
- `pose` y `luego`: la pose al llegar.
- `expresion`, `mirada` (frente, camara, izq, der, arriba, abajo o el id de otro actor) y `mira`.
- `objeto`: telefono, celular_rojo, linterna, taza, carta, vela o llave.
- `visible`, `sentado` y `ondas` (arcos de sonido junto a la cabeza).
- `a`, `z` y `velocidad`: caminar a un punto o a una x. Con `sale` sale por la izquierda o la derecha.
- `salto`.
- `desvanece: 1.6`: se deshace en estática durante esos segundos.

**Efectos**: relampago, sacudida, apagon, encender, flash, golpe, puerta (`abrir` 0–1, para el objeto `puerta`) y subida.

**Sonidos**: trueno, golpe, subida, puerta, toques, toc, paso, pasos, telefono, reloj (`dur`), latido, susurro, caida, vidrio, tono_llamada (`grave` en semitonos, `veces`, `distorsion`), vibra, contestar, respiracion, estatica (`dur`), zumbido (`dur`) y cierre.

**Filtros de voz**: telefono, pared, eco y casete.

### Catálogo
- **Fondos**: cuarto_noche, pasillo, sala (con `dia`), cocina, escalera (con `dia`; foco que falla, puerta 2B), depto_arturo, puerta_entrada (cadena y mirilla), dormitorio, estudio, ventana_lluvia, oficina, hospital, atico, casa_noche, bosque, carretera y sotano. Cada fondo tiene `puntos` con nombre (por ejemplo `cama` o `sofa_der`) que sirven en `x` y `a`.
- **Objetos**: puerta, puerta_principal (`cadena`, `tiembla`, `abierta`), cajon (`abierto`, `dentro`), celular_rojo (`suena`), grabadora (`suena`), reloj_digital (`hora`), celular (`vibra`, `encendido`), laptop, camara_seguridad, silla, mesa, caja, carta, vela, reloj, telefono_mesa, coche, farola y espejo.
- **Poses, expresiones, pelos, ropas y accesorios**: `--validar` lista los válidos cuando uno no existe.

## Reglas que aplica el motor
- **Portada (primer cuadro)**: reloj rojo (`portada.reloj`), título, pastilla «PARTE N» y gancho. Con `--escenas` no hay portada.
- **Gancho**: los primeros 3 s llevan el texto del gancho. En esta serie, además, suena el tono de llamada.
- **Duración**: cada parte dura al menos 60 s; si no, el render se detiene.
- **Tarjeta final**: «PARTE N+1 EN MI PERFIL». En la última parte va «FIN» y el `cierre`. Nunca se pide comentar ni compartir.
- **Texto**: sin flechas, ≈ ni emojis; el validador los rechaza porque salen como cuadros. Todo el texto va dentro de la zona segura y el render avisa si algún subtítulo se sale.
- **Planos cerrados**: llevan luz de relleno, así que la cara se ve aunque el cuarto esté a oscuras.

## Cómo encaja en la cola de publicación (propuesta, sin hacer)
1. **Render**: un workflow `historias2d.yml` (solo `workflow_dispatch`, lanzado por el relojero como los demás) instala Kokoro igual que `daily.yml`, exporta `VOZ_PYTHON` y `VOZ_KOKORO` y corre `node scripts/motor2d.mjs historias2d/<slug>.json --parte N`. El número de parte sale del historial de la serie, igual que el de las demás series.
2. **Publicación**: el MP4 y su `.json` (descripción y hashtags) pasan por las funciones que ya existen:
   - TikTok: borrador o directo con la API oficial.
   - Facebook: `publishReel`.
   - Instagram: `publishInstagram` con tipo `reel`.

   Las partes salen en orden, una por día, para que «Parte N+1 en mi perfil» sea cierto cuando se publica la parte N.
3. **Horario**: se agrega la entrada a `scripts/lib/horario.mjs`, o a la tabla `programacion` de Supabase si es la que manda. La tarjeta del tablero la toma de ahí.
4. **Tiempos**: una parte de unos 95 s se renderiza en algunos minutos en esta PC. En Actions sería más lento, pero cabe en una corrida.
