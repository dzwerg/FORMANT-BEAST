// node release.mjs [archive of 666418d:web/engine.js]
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { Engine } from './web/engine.js'
import { factory } from './web/patch.js'
import { speech, syllables } from './web/speech.js'
const Old = process.argv[2]
  ? (await import(pathToFileURL(process.argv[2]))).Engine
  : null
const p = structuredClone(factory.find((x) => x.name === 'Vox / Haut'))
p.speech = speech('NOTE')
Object.assign(p.speech, {
  lang: 'EN',
  text: 'I love you',
  line: syllables('I love you', 'EN'),
  smooth: 0.035,
  coda: true,
})
p.speech.time[2] = 0.68
assert.deepEqual(p.speech.line, ['EI', 'L AH V', 'J U'])
const db = (x) => 10 * Math.log10(x)
const cases = 120
let maxRatio = -Infinity,
  maxHiss = 0,
  minReduction = Infinity
function trace(Type, i, dry = false) {
  const rate = i % 2 ? 44100 : 48000
  const e = new Type(rate),
    b = new Float32Array(128)
  e.set(p)
  const tone = [42, 49, 55, 60, 67, 74][Math.floor(i / 2) % 6],
    vel = [0.21, 0.55, 0.8, 1][Math.floor(i / 12) % 4]
  function blocks(n) {
    for (let j = 0; j < n; j++) e.render(b)
  }
  e.note(1, tone, vel)
  blocks(130)
  assert.equal(e.phone, 'EI')
  e.note(1, tone, 0)
  blocks(35)
  e.note(1, tone, vel)
  blocks(60 + i)
  assert.equal(e.phone, 'AH')
  const v = e.voices.find((x) => x.active && x.release < 0)
  assert.equal(v.hiss, 0)
  // Null only the noise path after note off. Keep the oscillator and PRNG intact.
  if (dry) v.tract[3].run = () => 0
  e.note(1, tone, 0)
  const out = new Float32Array(Math.ceil((0.7 * rate) / 128) * 128)
  let peak = 0
  for (let j = 0; j < out.length; j += 128) {
    e.render(out.subarray(j, j + 128))
    if (j < rate * 0.6) {
      assert.equal(e.phone, p.speech.line[1].split(' ').at(-1))
      peak = Math.max(peak, v.hiss)
    }
  }
  assert(!v.active)
  assert(out.subarray(-128).every((x) => x === 0))
  e.note(1, tone, vel)
  blocks(60)
  assert.equal(e.phone, 'U')
  return { out, peak }
}
for (let i = 0; i < cases; i++) {
  const { out, peak } = trace(Engine, i)
  const dry = trace(Engine, i, true).out
  maxHiss = Math.max(maxHiss, peak)
  assert(peak > 0.025 && peak < 0.09)
  let voiced = 0,
    noise = 0,
    prevNoise = 0
  const prev = Old && trace(Old, i)
  if (Old) assert.deepEqual(trace(Old, i, true).out, dry)
  for (let j = 0; j < out.length; j++) {
    voiced += dry[j] ** 2
    noise += (out[j] - dry[j]) ** 2
    if (prev) prevNoise += (prev.out[j] - dry[j]) ** 2
  }
  assert(noise > 0)
  maxRatio = Math.max(maxRatio, db(noise / voiced))
  if (prev) minReduction = Math.min(minReduction, db(prevNoise / noise))
}
assert(maxRatio < -10)
if (Old) {
  assert(minReduction > 17)
  for (const c of ['F', 'S', 'SCH', 'CH', 'Z']) {
    p.speech.line[1] = 'L AH ' + c
    assert.deepEqual(trace(Engine, 0).out, trace(Old, 0).out)
  }
}
console.log({
  cases,
  maxHiss,
  maxRatio,
  minReduction: Old ? minReduction : null,
})
