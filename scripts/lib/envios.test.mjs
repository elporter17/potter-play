// node --test (npm test): el formato real que se guarda en videos.formato y videos.meta
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { anotarFormato, formatoVideo } from './envios.mjs';

test('sin anotación queda lo pedido por la corrida (como antes)', () => {
  process.env.CATS_INPUT = 'curiosidades-video'; process.env.FIGURA_INPUT = 'variado';
  anotarFormato(null);
  assert.deepEqual(formatoVideo(), { formato: 'curiosidades-video:variado', meta: null });
});

test('con anotación: «formato>subformato» y meta con lo pedido', () => {
  process.env.CATS_INPUT = 'curiosidades-video'; process.env.FIGURA_INPUT = 'variado'; process.env.GITHUB_WORKFLOW = 'Quiz y curiosidades en video a Facebook';
  anotarFormato({ formato: 'variado', subformato: 'vasos', tema: undefined, duracion: 52.8 });
  const r = formatoVideo();
  assert.equal(r.formato, 'variado>vasos');
  assert.deepEqual(r.meta, { formato: 'variado', subformato: 'vasos', duracion: 52.8, pedido: 'curiosidades-video:variado', workflow: 'Quiz y curiosidades en video a Facebook' });
  anotarFormato({ formato: 'banderas', subformato: 'banderas' });
  assert.equal(formatoVideo().formato, 'banderas');
  anotarFormato({ formato: 'video3d:dos2', subformato: 'curiosidad', guion_id: 'g-181', categoria: 'curiosidad' });
  assert.equal(formatoVideo().formato, 'video3d:dos2>curiosidad');
  assert.equal(formatoVideo().meta.guion_id, 'g-181');
});
