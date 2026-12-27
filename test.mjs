import { Engine } from './web/engine.js'
import { factory, valid, sound } from './web/patch.js'
import assert from 'node:assert/strict'
assert.equal(new Set(factory.map((x) => x.name)).size, 140)
for (let i = 0; i < 1000; i++)
  for (const c of [false, true]) assert(valid(sound(i % 128, true, c)))
const b = new Float32Array(128)
let min = 1,
  max = 0
for (const p of factory) {
  assert(valid(p))
  const e = new Engine(48000)
  e.set(p)
  e.note(1, 57, 1)
  let sum = 0
  for (let i = 0; i < 375; i++) {
    e.render(b)
    for (const x of b) {
      assert(Number.isFinite(x) && Math.abs(x) <= 1)
      sum += x * x
    }
  }
  let rms = Math.sqrt(sum / 48000)
  assert(rms > 0.001, p.name)
  min = Math.min(min, rms)
  max = Math.max(max, rms)
  e.note(1, 57, 0)
  for (let i = 0; i < 1500; i++) e.render(b)
  assert(b.every((x) => Math.abs(x) < 0.00001))
}
console.log({ min, max })
for (const sr of [44100, 48000]) {
  const e = new Engine(sr)
  e.set(factory[113])
  const start = performance.now()
  for (let i = 0; i < 3000; i++) {
    if (i % 50 === 0) for (let j = 0; j < 4; j++) e.note(i + j, 45 + j * 4, 1)
    e.render(b)
    assert(b.every(Number.isFinite))
  }
  console.log(
    sr,
    '12 voices, render/audio',
    ((performance.now() - start) * sr) / 384000000,
  )
}

// Isolate every operator. Use a single additive carrier or noise band.
function render(p, n = 57) {
  const e = new Engine(48000)
  e.set(p)
  e.note('test', n, 1)
  const out = new Float32Array(48000)
  for (let i = 0; i < out.length; i += 128) {
    e.render(b)
    out.set(b, i)
  }
  return out
}
const pure = structuredClone(factory[0])
Object.assign(pure, {
  route: 3,
  focus: 0,
  vibrato: 0,
  reed: 0,
  air: 1,
  sweep: 0,
})
for (const o of pure.ops) Object.assign(o, { level: 0, sustain: 1, attack: 0 })
assert(render(pure).every((x) => x === 0))
for (const o of pure.ops) {
  o.level = 1
  const a = render(pure)
  assert(a.every(Number.isFinite) && a.some((x) => Math.abs(x) > 0.01))
  o.level = 0
}
pure.ops[0].level = 1
const tone = render(pure)
let cycles = 0
for (let i = 1; i < tone.length; i++)
  if (tone[i] > 0 && tone[i - 1] <= 0) cycles++
assert(Math.abs(cycles - 220) <= 1)
const different = (a, b) =>
  a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0) > 50
const vox = { ...factory[0], sweep: 0 }
const reference = render(vox)
for (const other of [
  { vowel: 2 },
  { jodel: 1 },
  { seq: 1, steps: [2, 4, 0, 1, 3, 2, 4, 1] },
  { route: 3 },
  { fm: 5 },
])
  assert(different(reference, render({ ...vox, ...other })))
assert(!valid({ ...pure, ops: [] }))
assert(!valid({ ...pure, vowel: NaN }))
console.log(
  '16 isolated operators, tuning, morph, register, steps, routing and validation OK',
)
