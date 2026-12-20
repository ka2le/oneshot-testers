// Renders each song offline exactly as the game does and writes a WAV of the
// full mix to qa/out/ for listening. Pass a song id to render only that one.
// Run: node qa/render.mjs [lantern|glass|tidal|forge|horizon]
import { mkdirSync, writeFileSync } from 'node:fs';
import { SONGS } from '../src/songs.js';
import { arrange } from '../src/compose.js';
import { renderSong, RATE } from '../src/synth.js';
const only = process.argv[2];
const out = new URL('./out/', import.meta.url);
mkdirSync(out, { recursive: true });
for (const song of SONGS) {
  if (only && song.id !== only) continue;
  const a = arrange(song);
  const t0 = performance.now();
  const pcm = await renderSong(a);
  const ms = performance.now() - t0;
  let nan = 0, peak = 0, rmsB = 0, rmsL = 0;
  for (let i = 0; i < pcm.length; i++) {
    const l = pcm.left[i], r = pcm.right[i], m = pcm.lead[i];
    if (!Number.isFinite(l + r + m)) nan++;
    peak = Math.max(peak, Math.abs(l + m), Math.abs(r + m));
    rmsB += (l * l + r * r) / 2; rmsL += m * m;
  }
  rmsB = Math.sqrt(rmsB / pcm.length); rmsL = Math.sqrt(rmsL / pcm.length);
  const db = x => (20 * Math.log10(x)).toFixed(1);
  console.log(`${song.title.padEnd(14)} render ${ms.toFixed(0)}ms  len ${(pcm.length / RATE).toFixed(1)}s  peak ${peak.toFixed(3)}  backRMS ${db(rmsB)}dB leadRMS ${db(rmsL)}dB nan ${nan}`);
  // 16-bit WAV of the full mix
  const n = pcm.length, buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(RATE, 24);
  buf.writeUInt32LE(RATE * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round((pcm.left[i] + pcm.lead[i]) * 32767))), 44 + i * 4);
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round((pcm.right[i] + pcm.lead[i]) * 32767))), 46 + i * 4);
  }
  writeFileSync(new URL(`${song.id}.wav`, out), buf);
  console.log(`  wrote qa/out/${song.id}.wav`);
}
