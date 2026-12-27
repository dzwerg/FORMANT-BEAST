// node attack.mjs [path to an archived web/engine.js for paired measurements]
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { Engine } from './web/engine.js'
import { factory } from './web/patch.js'
import { speech, syllables } from './web/speech.js'
const Old = process.argv[2]
  ? (await import(pathToFileURL(process.argv[2]))).Engine
  : null
const sr = 48000,
  count = sr / 20,
  block = 128
const vowels = 'A E I O U Ä Ö Ü AX ER IH AE AH UH AW AU EI EU EY OW'.split(' ')
const word = syllables('PAULCHEN')
assert.deepEqual(word, ['P AU L', 'CH E N'])
const db = (x) => 10 * Math.log10(Math.max(1e-24, x))
const rms2 = (x) => x.reduce((s, n) => s + n * n, 0) / x.length
// Offline measurement only. Symmetric 4 kHz high-pass FIR, discard edge windows.
const taps = Float64Array.from({ length: 49 }, (_, i) => {
  const t = i - 24
  return t === 0
    ? 1 - 8000 / sr
    : (-Math.sin((Math.PI * 8000 * t) / sr) / (Math.PI * t)) *
        (0.54 + 0.46 * Math.cos((Math.PI * t) / 24))
})
function highs(x) {
  let energy = 0,
    peak = 0
  for (let i = 0; i <= x.length - taps.length; i++) {
    let n = 0
    for (let k = 0; k < taps.length; k++) n += x[i + k] * taps[k]
    energy += n * n
    peak = Math.max(peak, Math.abs(n))
  }
  return [energy / (x.length - taps.length + 1), peak]
}
function chunks(e, n) {
  const b = new Float32Array(block)
  while (n-- > 0) e.render(b)
}
function render(e, n = count) {
  const samples = new Float32Array(Math.ceil(n / block) * block)
  for (let i = 0; i < samples.length; i += block)
    e.render(samples.subarray(i, i + block))
  return samples.subarray(0, n)
}
function setup(Type, p) {
  const engine = new Type(sr)
  engine.set(p)
  return engine
}
function patch(i, line) {
  const p = structuredClone(factory[[0, 5, 21, 48, 114][i % 5]])
  p.speech = speech('NOTE')
  p.speech.line = line
  p.speech.time[2] = 0.04
  p.ops[0].attack = [0, 0.003, 0.035, 0.15][i % 4]
  return p
}
function muteU(p) {
  const q = structuredClone(p)
  // Nonzero level keeps PRNG advancement identical even during noise null tests.
  for (const op of q.ops.slice(8)) op.level = 1e-20
  return q
}
const delta = (x, y) => x.map((v, i) => v - y[i])
const stats = () => ({ energy: 0, peak: 0 })
function collect(st, x, velocity) {
  const [energy, peak] = highs(x)
  assert(Number.isFinite(energy) && Number.isFinite(peak))
  st.energy += energy / velocity ** 2
  st.peak = Math.max(st.peak, peak / velocity)
}
const runs = 120
let maxPeak = 0,
  worstReduction = Infinity
for (const phone of vowels) {
  const old = stats(),
    now = stats()
  const engines = [new Engine(sr), new Engine(sr), Old && new Old(sr)]
  for (let i = 0; i < runs; i++) {
    const p = patch(i, [phone]),
      vel = [0.15, 0.42, 0.75, 1][Math.floor(i / 5) % 4],
      note = [36, 48, 55, 60, 67, 76][Math.floor(i / 20) % 6]
    const [a, dry, prev] = engines.map((e, j) => {
      if (!e) return null
      e.set(j === 1 ? muteU(p) : p)
      e.note(1, note, vel)
      const x = render(e)
      if (j === 0) {
        const v = e.voices.find((v) => v.active)
        assert.equal(v.hiss, 0)
        for (let k = 8; k < 16; k++)
          assert(
            v.env[k] <= p.ops[k].sustain + 1e-8,
            phone + ' unexpected noise envelope peak',
          )
      }
      e.note(1, 0, 0)
      chunks(e, 18)
      return x
    })
    assert(rms2(a) > 0)
    collect(now, delta(a, dry), vel)
    if (prev) collect(old, delta(prev, dry), vel)
  }
  maxPeak = Math.max(now.peak, maxPeak)
  const level = db(now.energy / runs)
  assert(level < -56, phone + ' ' + level)
  if (Old) {
    const reduction = db(old.energy / now.energy)
    worstReduction = Math.min(reduction, worstReduction)
    assert(reduction > 12, phone + ' ' + reduction)
  }
  console.log(
    phone,
    runs,
    'attacks, HF noise dBFS',
    Old ? db(old.energy / runs).toFixed(1) + ' →' : '',
    level.toFixed(1),
  )
}
console.log(
  'Worst normalized HF noise peak dBFS',
  db(maxPeak ** 2),
  'minimum reduction dB',
  Old ? worstReduction : 'n/a',
)
assert(maxPeak < 0.02)
let body = 0,
  prevBody = 0
const lip = stats(),
  oldLip = stats()
for (let i = 0; i < runs; i++) {
  const p = patch(i, word)
  const velocity = [0.2, 0.6, 1][i % 3]
  function paul(Type) {
    const e = setup(Type, p)
    e.voices[0].seed = 12345 + 98765 * i
    const result = []
    for (const expected of ['P', 'CH']) {
      e.note(1, 48 + (i % 25), velocity)
      result.push(render(e))
      assert.equal(e.phone, expected)
      chunks(e, 80)
      assert.equal(e.phone, expected === 'P' ? 'AU' : 'E')
      e.note(1, 0, 0)
      chunks(e, 1)
      assert.equal(e.phone, expected === 'P' ? 'L' : 'N')
      chunks(e, 20)
    }
    return result
  }
  const [a, ch] = paul(Engine)
  body += rms2(a) / velocity ** 2
  collect(lip, a, velocity)
  assert(db(highs(a)[0] / rms2(a)) < -20)
  if (Old) {
    const [b, bch] = paul(Old)
    assert(ch.every((x, j) => x === bch[j]))
    prevBody += rms2(b) / velocity ** 2
    collect(oldLip, b, velocity)
  }
}
console.log(
  'PAULCHEN',
  runs,
  'P high band',
  db(lip.energy / runs),
  'body',
  db(body / runs),
)
if (Old) {
  console.log(
    'before P high band',
    db(oldLip.energy / runs),
    'body',
    db(prevBody / runs),
  )
  assert(Math.abs(db(body / prevBody)) < 1)
  assert(db(oldLip.energy / lip.energy) > 11)
}
for (const phone of 'S SCH CH F H T K B D G Z V TH DH ZH R L M N NG J W'.split(
  ' ',
)) {
  const p = patch(0, [phone])
  const attack = (Type) => {
    const e = setup(Type, p)
    e.note('x', 60, 0.9)
    return render(e)
  }
  const x = attack(Engine)
  assert(rms2(x) > 1e-7, phone)
  if (Old && phone === 'H') assert(highs(x)[0] < highs(attack(Old))[0] / 10)
  else if (Old) assert.deepEqual(x, attack(Old), phone)
}
// Rapid chords, repeated keys, steals and tails. A stolen voice must start clean.
for (const rate of [44100, 48000]) {
  const p = patch(0, ['SCH', 'A', 'P', 'Ü', 'CH', 'O'])
  p.speech.time[2] = 1.7
  const e = new Engine(rate)
  e.set(p)
  for (let group = 0; group < 120; group++) {
    for (let j = 0; j < 4; j++) {
      const id = group * 4 + j
      if (group) e.note(id - 4, 0, 0)
      e.note(id, 40 + j * 7, 0.8)
      const v = e.voices.find((a) => a.id === id)
      assert.equal(v.hiss, 0)
      assert(!v.lipBurst)
      for (const b of [...v.peaks, ...v.tract]) assert(b.x === 0 && b.y === 0)
    }
    const chord = render(e, Math.round(rate * 0.05))
    assert(chord.every(Number.isFinite))
    const latest = e.voices.filter((v) => v.id >= group * 4)
    assert.equal(latest.length, 4)
    if (group % 2) for (const v of latest) assert.equal(v.hiss, 0)
  }
  assert.equal(e.voices.filter((v) => v.active).length, 12)
}
// Legacy sounds, steady vowel colours and voiced glottal path must null.
if (Old)
  for (const original of factory.slice(0, 128)) {
    const compare = (Type, p) => {
      const e = setup(Type, p)
      e.note(1, 55, 1)
      return render(e)
    }
    assert.deepEqual(compare(Engine, original), compare(Old, original))
  }
for (const v of vowels) {
  const p = patch(0, [v])
  for (const air of [0, p.air]) {
    p.air = air
    const trace = (Type) => {
      const e = setup(Type, p)
      e.note('a', 53, 0.7)
      if (air) chunks(e, 340)
      return render(e)
    }
    if (Old) assert.deepEqual(trace(Engine), trace(Old))
  }
}

// Isolate the burst tail at P → AU. Keep generator cadence and ADSRs,
// remove voiced harmonics so they cannot mask a shift into the hiss band.
if (Old) {
  const p = patch(0, word)
  for (const op of p.ops) op.level = 1e-20
  const tail = (Type) => {
    const e = setup(Type, p)
    e.note(1, 55, 1)
    return highs(render(e, 4800).subarray(3712))[0]
  }
  const improvement = db(tail(Old) / tail(Engine))
  console.log('P → AU high-band reduction dB', improvement)
  assert(improvement > 10)
}
// Compare a stolen SCH voice with a fresh one under identical phase, seed,
// pitch and gain. Silence the other eleven slots without changing allocation.
for (const previous of ['SCH', 'P', 'CH', 'H']) {
  const p = patch(0, [previous, 'I'])
  p.sweep = p.vibrato = p.speech.spread = 0
  const e = setup(Engine, p)
  for (let j = 0; j < 12; j++) e.note(j, 60, 1)
  chunks(e, 24)
  const seed = e.voices[0].seed
  e.note(12, 60, 0.75)
  assert.equal(e.voices[0].id, 12)
  for (const v of e.voices.slice(1)) v.active = false
  const fresh = setup(Engine, { ...p, speech: { ...p.speech, line: ['I'] } })
  fresh.voices[0].seed = seed
  fresh.note(12, 60, 0.75)
  const actual = render(e)
  const expected = render(fresh)
  assert(
    actual.every((x, j) => Math.abs(x - expected[j]) < 1e-6),
    previous,
  )
}
console.log('Attack checks passed')
