// Volumen final de un WAV en varias pasadas: mide, sube lo que falta con un compresor suave y un limitador de pico real, y
// corrige hasta quedar a ±0,2 LU del objetivo. El loudnorm de una sola pasada trabaja en modo dinámico: con picos cerca de
// 0 dB (un redoble, un grito) no puede subir todo lo que hace falta y se queda unos 2 LU corto.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const correr = (ffmpeg, args) => { const r = spawnSync(ffmpeg, ['-hide_banner', '-nostats', ...args], { encoding: 'utf8', maxBuffer: 16 << 20 }); return { ok: r.status === 0, err: String(r.stderr || '') }; };

export function medir(ffmpeg, archivo) {
  const { ok, err } = correr(ffmpeg, ['-i', archivo, '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-']);
  const n = (re) => { const m = [...err.matchAll(re)].at(-1); return m ? Number(m[1]) : NaN; };
  const i = n(/\bI:\s+(-?[\d.]+) LUFS/g), pico = n(/\bPeak:\s+(-?[\d.]+) dBFS/g);
  return ok && Number.isFinite(i) && Number.isFinite(pico) ? { lufs: i, pico } : null;
}

// Devuelve { lufs, pico, ganancia } con «salida» escrita a 48 kHz, o null si algo falla (entonces se usa el loudnorm de siempre).
// «techo» va por debajo de −1 dBTP porque el AAC agrega unas décimas de pico al comprimir.
export function nivelar(ffmpeg, entrada, salida, { objetivo = -14, techo = -1.8 } = {}) {
  const m = medir(ffmpeg, entrada); if (!m || m.lufs < -60) return null;
  let g = objetivo - m.lufs, mejor = null; const tmp = `${salida}.tmp.wav`;
  try {
    for (let k = 0; k < 6; k++) {
      // Primero a estéreo: ffmpeg reparte el mono con −3 dB por canal, y ese margen evita comprimir de más. El limitador corre
      // a 192 kHz para ver los picos que quedan entre muestras
      const af = `aformat=channel_layouts=stereo,volume=${g.toFixed(2)}dB,acompressor=threshold=-14dB:ratio=1.6:attack=8:release=120:knee=6,aresample=192000,alimiter=limit=${(10 ** (techo / 20)).toFixed(4)}:attack=4:release=60:level=disabled,aresample=48000`;
      if (!correr(ffmpeg, ['-y', '-i', entrada, '-af', af, '-c:a', 'pcm_s16le', tmp]).ok) break;
      const r = medir(ffmpeg, tmp); if (!r) break;
      if (!mejor || Math.abs(r.lufs - objetivo) < Math.abs(mejor.lufs - objetivo)) { fs.copyFileSync(tmp, salida); mejor = { ...r, ganancia: +g.toFixed(2) }; }
      if (Math.abs(r.lufs - objetivo) <= 0.2) break;
      g += (objetivo - r.lufs) * 1.2;
    }
  } finally { fs.rmSync(tmp, { force: true }); }
  return mejor;
}
