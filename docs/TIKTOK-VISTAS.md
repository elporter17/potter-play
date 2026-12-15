# Vistas de TikTok: qué haría falta (investigado el 2026-12-14, sin tocar cuentas ni tokens)

**Hoy no se pueden leer.** La app «Circularte» pide solo `user.info.basic`, `video.upload` y `video.publish`
(`SCOPES` en `api/_tiktok.js` y en `minidramas/scripts/lib/tiktok.mjs`; `scripts/tiktok-connect.mjs` usa los mismos).
Para leer vistas hace falta `video.list` (Display API), y el token de @potter.play no lo tiene.

## Lo que da la API (documentación v2 de TikTok for Developers)
- `POST /v2/post/publish/status/fetch/` (`video.upload`, ya lo tenemos): con el `publish_id` que guardamos en
  `envios.post_id` (red `tt`). Estados `SEND_TO_USER_INBOX` → `PUBLISH_COMPLETE` cuando el dueño publica el borrador.
  El campo `publicaly_available_post_id` (así, mal escrito; es una lista porque de un borrador pueden salir varias
  publicaciones) trae el id público **después** de que pasa la moderación. La documentación no dice de forma
  explícita que se llene para borradores de la bandeja; hay que probarlo. Límite: 30 consultas por minuto por token.
- `POST /v2/video/query/?fields=id,create_time,view_count,like_count,comment_count,share_count` (`video.list`):
  `filters.video_ids` con hasta 20 ids del mismo usuario. Esto da las vistas.
- `POST /v2/video/list/?fields=…` (`video.list`): los videos **públicos** del usuario, de 20 en 20 (`max_count` ≤ 20,
  `cursor` = marca de tiempo en ms). Sirve de respaldo para emparejar por fecha si el estado no trae el id público.

## Pasos (todos los hace el dueño; nada de esto se hizo)
1. En el portal de desarrolladores, app «Circularte»: agregar el producto **Display API** / scope `video.list`.
   Puede pedir revisión de la app (la guía exige tener aprobados Login Kit y el producto de la API, y el scope
   concedido). Explicar el uso: «leer las vistas de los videos propios para el informe interno».
2. Sumar `video.list` a `SCOPES` en `api/_tiktok.js` y `minidramas/scripts/lib/tiktok.mjs`.
3. Volver a autorizar @potter.play para que el token traiga el scope nuevo (un token viejo no lo gana solo):
   `npm run tiktok:connect`, actualizar el secreto `TIKTOK_TOKEN_SEED` y lanzar el workflow con **reseed**.
   **No** usar «desconectar / Switch account» en la web: revoca todos los tokens de la cuenta (CLAUDE.md).
4. En `scripts/vistas.mjs`, para las filas `tt`: status/fetch con el `publish_id` → guardar el id público (por ejemplo
   en `envios.url` o una columna nueva) → `video/query` en grupos de 20 → `envio-vistas`. Si no hay id público,
   `video/list` y emparejar por `create_time` cercano al envío. Los borradores que el dueño nunca publica quedan sin dato.

## Ojo
- `envios` de TikTok: la huella es la del archivo subido, que a veces es una copia (sin música o muda, p. ej. en
  `gta6-guias.mjs` y `curiosidades-video.mjs`), así que esa fila puede no coincidir con la huella del video de
  Facebook/YouTube. Para sumar por video conviene unir por `run_id` además de por `huella`.
