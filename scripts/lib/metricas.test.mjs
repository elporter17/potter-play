// node --test (npm test): las reglas de scripts/lib/metricas.mjs con la Graph API simulada (sin claves ni red)
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.FB_PAGE_ID = 'pagina'; process.env.FB_PAGE_TOKEN = 'token-de-prueba';
const respuestas = new Map(); // «ruta?metric» → { status, body }
const pedidas = [];
globalThis.fetch = async (u) => {
  const url = new URL(u), clave = `${url.pathname.replace(/^\/v\d+\.\d+/, '')}?${url.searchParams.get('metric') || ''}`;
  pedidas.push(clave);
  if (url.searchParams.get('fields') === 'access_token') return new Response(JSON.stringify({ access_token: 'token-de-pagina' }));
  const r = respuestas.get(clave) || { status: 400, body: { error: { code: 100, message: '(#100) The value must be a valid insights metric' } } };
  return new Response(JSON.stringify(r.body), { status: r.status || 200 });
};
const { vistasReelFb, vistasReelIg, valores } = await import('./metricas.mjs');
const fila = (name, value) => ({ name, period: 'lifetime', values: [{ value }] });

test('valores: el mayor de cada métrica, total_value y números en texto', () => {
  assert.deepEqual(valores([fila('views', 3), { name: 'views', values: [{ value: 7 }, { value: 5 }] }, { name: 'reach', total_value: { value: '12' } }, fila('otra', 9)], ['views', 'reach']), { views: 7, reach: 12 });
  assert.deepEqual(valores([{ name: 'views', values: [{ value: { SHARE: 2 } }] }], ['views']), {});
});

test('Facebook: la mayor de las candidatas, no la primera (una en 0 no tapa a las demás)', async () => {
  respuestas.set('/111/video_insights?', { body: { data: [fila('fb_reels_total_plays', 0), fila('blue_reels_play_count', 245), fila('post_video_view_time', 999999)] } });
  const r = await vistasReelFb('111');
  assert.equal(r.vistas, 245); assert.equal(r.metrica, 'blue_reels_play_count');
});

test('Facebook: si el juego por defecto falla o da 0, pide cada métrica sola', async () => {
  respuestas.set('/222/video_insights?', { body: { data: [fila('blue_reels_play_count', 0)] } });
  respuestas.set('/222/video_insights?total_video_views', { body: { data: [fila('total_video_views', 231)] } });
  const r = await vistasReelFb('222');
  assert.equal(r.vistas, 231); assert.equal(r.metrica, 'total_video_views');
  // fb_reels_total_plays y post_video_views no existen (#100): se marcan y no se piden otra vez en la corrida
  pedidas.length = 0;
  await vistasReelFb('333');
  assert.ok(!pedidas.includes('/333/video_insights?post_video_views'));
});

test('Facebook: un error no es 0 (null, para no pisar lo guardado)', async () => {
  const r = await vistasReelFb('999');
  assert.equal(r.vistas, null);
});

test('Instagram: views; reach solo si views no llega; error = null', async () => {
  respuestas.set('/17800000000000001/insights?views', { body: { data: [fila('views', 183)] } });
  assert.equal((await vistasReelIg('17800000000000001')).vistas, 183);
  respuestas.set('/17800000000000002/insights?views', { body: { data: [] } });
  respuestas.set('/17800000000000002/insights?reach', { body: { data: [fila('reach', 140)] } });
  const r = await vistasReelIg('17800000000000002');
  assert.equal(r.vistas, 140); assert.equal(r.metrica, 'reach');
  respuestas.set('/17800000000000003/insights?views', { status: 400, body: { error: { code: 10, message: 'Application does not have permission' } } });
  respuestas.set('/17800000000000003/insights?reach', { status: 400, body: { error: { code: 10, message: 'Application does not have permission' } } });
  assert.equal((await vistasReelIg('17800000000000003')).vistas, null);
});
