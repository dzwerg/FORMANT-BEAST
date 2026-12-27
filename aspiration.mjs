// Optional paired comparison against e2cd05e:web/engine.js.
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { Engine } from './web/engine.js'
import { factory } from './web/patch.js'
import { speech } from './web/speech.js'
const Old = process.argv[2]
  ? (await import(pathToFileURL(process.argv[2]))).Engine
  : null
const p = structuredClone(factory.find((x) => x.name === 'Vox / Haut'))
p.speech = speech('NOTE')
function play(Type, line, i, groups) {
  const sr = i % 2 ? 48000 : 44100
  const e = new Type(sr)
  p.speech.line = [line]
  e.set(p)
  e.voices[0].seed = 1 + 197 * i
  e.note(1, 43 + (i % 31), [0.2, 0.6, 1][i % 3])
  const data = new Float32Array(128 * groups)
  for (let j = 0; j < groups; j++) {
    if (j === 100) e.note(1, 0, 0)
    e.render(data.subarray(j * 128, j * 128 + 128))
    if (Type === Engine && ['H', 'A H'].includes(line) && j === 160) {
      assert.equal(e.phone, 'H')
      assert(e.voices[0].aspiration > 0 && e.voices[0].aspiration < 0.12)
    }
  }
  return data
}
// Windowed DFT energy from 2.5–8 kHz in 256-sample frames.
function band(data, sr, start, ms) {
  const n = 256
  let total = 0
  for (let k = Math.ceil((2500 * n) / sr); k <= (8000 * n) / sr; k++) {
    const c = 2 * Math.cos((2 * Math.PI * k) / n)
    for (
      let j = Math.round((start * sr) / 1000);
      j + n <= ((start + ms) * sr) / 1000;
      j += n / 2
    ) {
      let u = 0,
        v = 0
      for (let t = 0; t < n; t++) {
        const z = data[j + t] * window[t] + c * u - v
        v = u
        u = z
      }
      total += u * u + v * v - c * u * v
    }
  }
  return total
}
const window = Float64Array.from(
  { length: 256 },
  (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 255),
)
const energy = (a) => a.reduce((s, x) => s + x * x, 0) / a.length
const db = (x) => 10 * Math.log10(x)
let worst = -Infinity
for (const line of ['HA', 'HE', 'HI', 'HO', 'HU', 'HÄ', 'HÖ', 'HÜ']) {
  let before = 0,
    after = 0
  for (let i = 0; i < 120; i++) {
    const sr = i % 2 ? 48000 : 44100
    const a = play(Engine, line, i, 43)
    const onset = a.subarray(0, sr * 0.05)
    assert(energy(onset) > 1e-8)
    after += band(a, sr, 0, 50)
    if (Old) {
      const b = play(Old, line, i, 43)
      before += band(b, sr, 0, 50)
      assert(band(a, sr, 0, 50) < band(b, sr, 0, 50) * 0.25)
    }
  }
  if (Old) worst = Math.max(worst, db(after / before))
}
if (Old) console.log('960 H onsets, worst mean high-band change dB', worst)
for (const line of ['H', 'A H']) {
  const a = play(Engine, line, 1, 365)
  assert(a.subarray(-128).every((x) => x === 0))
  if (Old) {
    const b = play(Old, line, 1, 365)
    const diff = db(band(a, 48000, 410, 50) / band(b, 48000, 410, 50))
    console.log(line, 'late release HF change dB', diff)
    assert(diff < -15)
  }
}
if (Old)
  for (const line of ['O', 'SCH O', 'CH E N', 'P AU L', 'L AH V', 'FA', 'SA']) {
    assert.deepEqual(play(Engine, line, 1, 365), play(Old, line, 1, 365))
  }
console.log('H checks passed')
