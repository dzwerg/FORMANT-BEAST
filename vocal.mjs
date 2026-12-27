import { Engine } from './web/engine.js'
import { factory, valid } from './web/patch.js'
import { speech, phones, syllables, parse } from './web/speech.js'
import assert from 'node:assert/strict'
assert.deepEqual(syllables('Hollarei du li öh'), [
  'H O',
  'L A',
  'R EI',
  'D U',
  'L I',
  'Ö',
])
assert.deepEqual(syllables('Hello world', 'EN'), ['H AX', 'L OW', 'W ER L D'])
assert.deepEqual(parse('REI').list, ['R', 'EI'])
const e = new Engine(48000),
  b = new Float32Array(128)
function run(n) {
  let power = 0
  for (let i = 0; i < n; i++) {
    e.render(b)
    for (const x of b) power += x * x
  }
  assert(Number.isFinite(power))
  return power
}
const p = structuredClone(factory[132])
for (const phone of Object.keys(phones)) {
  p.speech = speech()
  p.speech.ph.fill(phone)
  e.set(p)
  e.note('test', 53, 1)
  assert(run(120) > 0.001, phone)
  e.note('test', 0, 0)
  run(320)
}
p.speech = speech('MANTRA')
e.set(p)
e.note('a', 53, 1)
assert(run(3750) > 0 && run(30) > 1)
e.note('a', 53, 0)
e.note('b', 60, 1)
run(50)
assert.equal(e.voices[0].lastPhone, 'M')
assert.equal(e.voices[1].lastPhone, 'O')
e.note('b', 60, 0)
run(400)
for (const mode of ['NOTE', 'RELEASE', 'HOLD']) {
  p.speech = speech(mode)
  p.speech.line = ['HAN', 'LA']
  e.set(structuredClone(p))
  e.note(1, 51, 1)
  run(5)
  e.note(2, 55, 1)
  run(100)
  assert.equal(e.step, 0)
  assert.equal(e.voices[0].lastPhone, 'A')
  e.note(1, 0, 0)
  run(3)
  assert.equal(e.voices[0].lastPhone, 'N')
  assert.equal(e.step, 0)
  e.note(2, 0, 0)
  if (mode === 'RELEASE') assert.equal(e.step, 1)
  e.note(3, 60, 1)
  assert.equal(e.step, 1)
  e.note(3, 0, 0)
  run(400)
}
for (const mode of ['CLOCK', 'ROBOT']) {
  p.speech = speech(mode)
  p.speech.loop = false
  p.bpm = 120
  e.set(structuredClone(p))
  e.note(1, 48, 1)
  run(100)
  assert.equal(e.step, 1)
  run(670)
  assert.equal(e.step, 5)
  p.speech.loop = true
  e.set(structuredClone(p))
  run(94)
  assert.equal(e.step, 0)
  e.note(1, 0, 0)
  run(300)
}
for (const patch of factory.slice(128)) {
  assert(valid(JSON.parse(JSON.stringify(patch))))
  assert(!valid({ ...patch, speech: { ...patch.speech, ph: ['bad'] } }))
}
for (const sr of [44100, 48000]) {
  const engine = new Engine(sr)
  engine.set(factory[129])
  const start = performance.now()
  for (let i = 0; i < 3750; i++) {
    if (i % 36 === 0)
      for (let k = 0; k < 4; k++) {
        engine.note(i - 36 + k, 0, 0)
        engine.note(i + k, 42 + k * 5, 1)
      }
    engine.render(b)
    assert(b.every(Number.isFinite))
  }
  assert.equal(engine.voices.filter((v) => v.active).length, 12)
  console.log(
    sr,
    '12 singers with tails, render/audio',
    ((performance.now() - start) * sr) / 480000000,
  )
}
