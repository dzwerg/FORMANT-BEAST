import { phones, glide, parse } from './speech.js'
const tau = 2 * Math.PI
const wave = Float32Array.from({ length: 16384 }, (_, i) =>
  Math.sin((tau * i) / 16384),
)
const sin = (x) => wave[((x * 16384) | 0) & 16383]
const vowels = [
  [780, 1170, 2600, 3400],
  [480, 1920, 2650, 3430],
  [280, 2270, 3010, 3550],
  [500, 850, 2450, 3300],
  [320, 720, 2240, 3230],
]
// Constant peak bandpass, transposed direct form II.
class Peak {
  constructor() {
    this.x = this.y = 0
  }
  tune(hz, q, sr) {
    const w = (tau * Math.min(sr * 0.44, hz)) / sr,
      a = Math.sin(w) / (2 * q)
    this.b = a / (1 + a)
    this.u = (2 * Math.cos(w)) / (1 + a)
    this.v = (a - 1) / (1 + a)
  }
  run(x) {
    const t = this.b * x,
      y = t + this.x
    this.x = this.u * y + this.y
    this.y = this.v * y - t
    return y
  }
}
class Voice {
  constructor() {
    this.peaks = Array.from({ length: 8 }, () => new Peak())
    this.phase = new Float64Array(8)
    this.env = new Float64Array(16)
    this.tail = new Float64Array(16)
    this.active = false
    this.tract = Array.from({ length: 4 }, () => new Peak())
    this.breathBand = new Peak()
    this.lip = new Peak()
    this.lipBand = new Peak()
    this.source = new Float32Array(128)
    this.freq = new Float64Array(3)
  }
  start(id, n, velocity, time) {
    this.id = id
    this.hz = 440 * 2 ** ((n - 69) / 12)
    this.velocity = velocity
    this.age = 0
    this.elapsed = this.phoneAge = this.hiss = this.transpose = 0
    this.breathBand.x = this.breathBand.y = 0
    this.aspiration = 0
    this.voicing = 1
    this.lastPhone = ''
    this.lipBurst = false
    for (const filter of this.tract) filter.x = filter.y = 0
    this.release = -1
    this.startTime = time
    this.active = true
    this.phase.fill(0)
    this.env.fill(0)
    for (const b of this.peaks) b.x = b.y = 0
  }
  stop() {
    if (this.release < 0) {
      this.tail.set(this.env)
      this.release = 0
    }
  }
  // Plan one block of a single singer. Cursor changes do not replace released tails.
  sing(out, engine, pitch) {
    const { p, sr } = engine,
      s = p.speech,
      dt = out.length / sr
    const clock = s.mode === 'CLOCK' || s.mode === 'ROBOT',
      robot = s.mode === 'ROBOT'
    const env = s.mode === 'ADSR' || s.mode === 'MANTRA'
    const released = this.release >= 0
    const length = 30 / p.bpm / (robot ? s.repeat : 1)
    if (clock && !released && this.tick !== engine.tick) {
      this.tick = engine.tick
      this.slot = engine.step | 0
      this.lastPhone = ''
      this.elapsed = 0
    }
    const { list, nucleus } = engine.lines[this.slot % engine.lines.length]
    const age = this.elapsed
    let sound,
      offset = 0
    if (env) {
      const phase = released
        ? 3
        : s.mode === 'MANTRA'
          ? 2
          : this.age < s.time[0]
            ? 0
            : this.age < s.time[0] + s.time[1]
              ? 1
              : 2
      sound = s.ph[phase]
      offset = s.pitch[phase]
    } else {
      const unit = clock ? Math.min(0.07, length / (list.length + 1)) : 0.075
      const end = list.length - nucleus - 1
      const delay = s.coda || s.mode === 'HOLD'
      let pos = Math.min(nucleus, Math.floor(age / unit))
      if (released && delay && end)
        pos = nucleus + 1 + Math.floor(this.release / 0.085)
      else if (
        !delay &&
        age > nucleus * unit + (clock ? length - list.length * unit : 0.21)
      )
        pos =
          nucleus +
          1 +
          Math.floor(
            (age -
              nucleus * unit -
              (clock ? length - list.length * unit : 0.21)) /
              unit,
          )
      sound = list[Math.min(list.length - 1, pos)]
    }
    this.elapsed += dt
    if (this.lastPhone !== sound) {
      this.phoneAge = 0
      this.lastPhone = sound
    }
    const t = this.phoneAge
    this.phoneAge += dt
    const f = phones[sound],
      to = phones[glide[sound]]
    const slide = to ? Math.min(1, Math.max(0, (t - 0.065) / 0.16)) : 0
    const mix =
      robot || !s.smooth || !this.age ? 1 : 1 - Math.exp(-dt / s.smooth)
    const jump = robot && this.tick % 2 ? s.shift : 0
    const size =
      p.size *
      (1 + 0.2 * engine.head + 0.09 * p.sweep * sin(engine.lfo)) *
      (jump ? 1.23 : 1)
    for (let i = 0; i < 3; i++) {
      const hz = (to ? f[i] + (to[i] - f[i]) * slide : f[i]) * size
      this.freq[i] += (hz - this.freq[i]) * mix
      this.tract[i].tune(this.freq[i], i === 0 ? 5 : 9, sr)
    }
    const burst = f[6] ? Math.exp((-t * 1000) / f[6]) : 1
    // A lip release is a low, compact burst. Keep its tail at the lip
    // resonance instead of retuning it to the default hiss band on P → AU.
    if (sound === 'P' && t === 0) {
      this.lip.x = this.lip.y = 0
      this.lipBand.x = this.lipBand.y = 0
      this.lipBand.tune(f[5], 2, sr)
      this.lip.tune(f[5], 1.5, sr)
      this.lipBurst = true
    } else if (sound !== 'P' && (f[4] || this.hiss < 1e-6)) {
      this.lipBurst = false
    }
    this.tract[3].tune(f[5] || 3000, 2, sr)
    this.voicing += ((f[3] ?? 1) - this.voicing) * mix
    // H is glottal aspiration. Feed it through the tract, never through
    // the direct sibilant path that retunes to 3 kHz on a vowel.
    const aspirated = sound === 'H'
    if (aspirated && !t) this.breathBand.tune(f[5] * 0.6, 1.4, sr)
    const breathTarget = aspirated
      ? f[4] * 0.78 * (released ? Math.exp(-this.release / 0.08) : 1)
      : 0
    let breath = this.aspiration
    const nextBreath =
      breath + (breathTarget - breath) * Math.min(1, dt / 0.009)
    const breathStep = (nextBreath - breath) / out.length
    this.aspiration = nextBreath < 1e-7 ? 0 : nextBreath
    if (released && sound === 'V') {
      // A voiced labiodental ends with brief, weak friction. It must not
      // sustain the onset noise for the full pitched release.
      const friction = f[4] * 0.18 * Math.exp(-this.release / 0.08)
      this.hiss += (friction - this.hiss) * mix
    } else {
      this.hiss +=
        ((aspirated ? 0 : f[4] || 0) * burst - this.hiss) *
        (f[6] ? 1 : Math.max(0.22, mix))
    }
    this.transpose += (offset - this.transpose) * mix
    const detune = (((this.startTime % 3) - 1) * s.spread) / 100
    const src = this.source
    src.fill(0)
    this.render(
      src,
      p,
      sr,
      pitch * 2 ** ((jump + this.transpose + detune) / 12),
      engine.head,
      true,
    )
    const [a, b, c, noise] = this.tract
    const fade = released
      ? Math.max(0, 1 - this.release / s.time[2])
      : Math.min(1, this.age / 0.012)
    const gate =
      robot && (age > length * 0.82 || Math.sin(150 * age) > 1 - s.glitch)
        ? 0.06
        : 1
    const trill = sound === 'R' ? 0.72 + 0.28 * sin(27 * t) : 1
    const nasal = sound === 'M' || sound === 'N' || sound === 'NG'
    const amount = this.velocity * fade * gate
    for (let i = 0; i < out.length; i++) {
      this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0
      const white = this.seed / 2147483648
      const turbulence = noise.run(white)
      // Normalize the energy of the two resonances (Q = 2 and 1.5).
      const air = this.lipBurst
        ? (this.lip.run(this.lipBand.run(white)) * 1.32 * this.hiss +
            turbulence * 0.045 * engine.head) *
          amount
        : turbulence * (this.hiss + 0.045 * engine.head) * amount
      const x = src[i] * this.voicing * trill * gate
      const excitation = breath
        ? x + breath * this.breathBand.run(white) * amount
        : x
      breath += breathStep
      const low = a.run(excitation),
        mid = b.run(excitation),
        high = c.run(excitation)
      const voiced = nasal
        ? low * 2 + 0.21 * mid + 0.07 * x
        : 2.1 * low + 1.65 * mid + 0.98 * high + 0.11 * x
      out[i] +=
        voiced * (0.45 + 0.65 * p.focus) + x * (1 - p.focus) * 0.6 + air * 1.65
    }
  }
  render(buf, p, sr, pitch, head, singing = false) {
    const count = buf.length,
      dt = count / sr,
      width = [2, 4, 8, 1][p.route]
    const ops = p.ops,
      env = this.env,
      phase = this.phase
    this.age += dt
    if (this.release >= 0) this.release += dt
    // Only vowels have three formants without consonant excitation parameters.
    const vowel = singing && phones[this.lastPhone].length === 3
    let alive = false
    for (let j = 15; j >= 0; j--) {
      const o = ops[j],
        before = env[j]
      let after =
        this.release >= 0
          ? this.tail[j] *
            Math.max(
              0,
              1 - this.release / (singing ? p.speech.time[2] : o.release),
            )
          : this.age < o.attack
            ? this.age / o.attack
            : o.sustain +
              (1 - o.sustain) * Math.max(0, 1 - (this.age - o.attack) / o.decay)
      if (singing && this.release < 0 && j === 0) after = Math.max(after, 0.75)
      // For vowels retain the breath attack time and steady level, without
      // retriggering the unvoiced bank's consonant peak on every key press.
      if (vowel && this.release < 0 && j >= 8)
        after = o.sustain * (this.age < o.attack ? this.age / o.attack : 1)
      env[j] = after
      if (!o.level || (!before && !after)) {
        if (j < 8 && j % width) this.bus.fill(0)
        continue
      }
      alive = true
      let amp = before * o.level
      const slope = ((after - before) * o.level) / count
      if (j >= 8) {
        if (!p.air) continue
        const b = this.peaks[j - 8]
        for (let i = 0; i < count; i++) {
          this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0
          buf[i] +=
            b.run(this.seed / 2147483648) * amp * p.air * this.velocity * 0.62
          amp += slope
        }
        continue
      }
      const inc = (this.hz * pitch * o.ratio) / sr
      let ph = phase[j]
      const carrier = j % width === 0,
        first = j % width === width - 1
      const mix = j === 0 ? p.reed * (1 - 0.65 * head) : 0
      const gain = this.velocity * (j === 0 ? 1 : 0.55)
      for (let i = 0; i < count; i++) {
        const mod = first ? 0 : this.bus[i] * p.fm * 0.15915
        let x = inc < 0.48 ? sin(ph + mod) : 0
        if (mix && inc < 0.45) {
          let saw = 1 - 2 * ph
          if (ph < inc) saw -= (1 - ph / inc) ** 2
          else if (ph > 1 - inc) saw += ((ph - 1) / inc + 1) ** 2
          x += mix * (saw - x)
        }
        x *= amp
        if (carrier) buf[i] += x * gain
        else this.bus[i] = x
        ph += inc
        ph -= Math.floor(ph)
        amp += slope
      }
      phase[j] = ph
    }
    this.active = alive
  }
}
export class Engine {
  constructor(sr) {
    this.sr = sr
    this.voices = Array.from({ length: 12 }, (_, i) => {
      const v = new Voice()
      v.seed = i + 1
      v.bus = new Float32Array(128)
      return v
    })
    this.form = Array.from({ length: 4 }, () => new Peak())
    this.clock =
      this.lfo =
      this.register =
      this.step =
      this.head =
      this.bend =
        0
  }
  set(p) {
    const s = p.speech
    const signature = [s?.mode, p.name, s?.line.length].join('|')
    if (this.signature !== signature) this.reset()
    this.signature = signature
    this.p = p
    this.singing = s && s.mode !== 'OFF'
    const serialized = JSON.stringify(s?.line)
    if (this.line !== serialized || this.lang !== s?.lang) {
      this.line = serialized
      this.lang = s?.lang
      this.lines = s?.line.map((x) => parse(x, s.lang))
    }
    for (const v of this.voices)
      for (let j = 0; j < 8; j++)
        v.peaks[j].tune(460 * p.ops[8 + j].ratio, 4, this.sr)
  }
  reset() {
    this.step = this.elapsed = this.tick = 0
    this.since = 1
    this.played = false
  }
  advance() {
    if (this.step + 1 < this.lines.length) this.step++
    else if (this.p.speech.loop) this.step = 0
  }
  note(id, n, v) {
    for (const a of this.voices) if (a.active && a.id === id) a.stop()
    const mode = this.p?.speech?.mode
    if (!v) {
      if (
        mode === 'RELEASE' &&
        this.played &&
        !this.voices.some((a) => a.active && a.release < 0)
      ) {
        this.advance()
        this.played = false
      }
      return
    }
    if (
      this.singing &&
      (this.since > 0.042 ||
        !this.voices.some((a) => a.active && a.release < 0))
    ) {
      if (this.played && (mode === 'NOTE' || mode === 'HOLD')) this.advance()
      this.since = 0
      this.played = true
    }
    let voice = this.voices.find((a) => !a.active)
    if (!voice)
      voice = this.voices.reduce((a, b) =>
        a.release > b.release ||
        (a.release === b.release && a.startTime < b.startTime)
          ? a
          : b,
      )
    voice.start(id, n, v, ++this.clock)
    voice.slot = this.step | 0
    voice.tick = this.tick
  }
  render(buf) {
    buf.fill(0)
    const p = this.p,
      sr = this.sr,
      dt = buf.length / sr
    if (!p) return
    this.lfo = (this.lfo + p.rate * dt) % 1
    this.register = (this.register + p.flip * dt) % 1
    this.since += dt
    if (this.singing) {
      const s = p.speech
      if ((s.mode === 'CLOCK' || s.mode === 'ROBOT') && this.played) {
        const repeats = s.mode === 'ROBOT' ? s.repeat : 1
        this.elapsed += (dt * p.bpm * repeats) / 30
        if (this.elapsed >= 1) {
          this.elapsed--
          if ((this.tick + 1) % repeats !== 0) this.tick++
          else if (s.loop || this.step + 1 < this.lines.length) {
            this.advance()
            this.tick++
          }
        }
      }
    } else this.step = p.seq ? (this.step + (p.bpm * dt) / 30) % 8 : 0
    const l = sin(this.lfo)
    this.head +=
      ((p.jodel &&
      (p.speech?.manual === 'HEAD' ||
        (p.speech?.manual !== 'CHEST' && this.register > 0.5))
        ? p.head
        : 0) -
        this.head) *
      Math.min(1, dt * 65)
    const pitch =
      2 ** ((this.bend + (l * p.vibrato) / 100 + p.jump * this.head) / 12)
    this.phone = ''
    if (this.singing) {
      let newest = 0
      for (const v of this.voices)
        if (v.active) {
          v.sing(buf, this, pitch)
          if (v.startTime > newest) {
            this.phone = v.lastPhone
            newest = v.startTime
          }
        }
      for (let i = 0; i < buf.length; i++) buf[i] = Math.tanh(buf[i] * 0.22)
      return
    }
    for (const v of this.voices)
      if (v.active) v.render(buf, p, sr, pitch, this.head)
    const target = Math.min(
      4,
      Math.max(
        0,
        (p.seq ? p.steps[this.step | 0] : p.vowel) + l * p.sweep + this.head,
      ),
    )
    this.vowel =
      (this.vowel ?? target) +
      (target - (this.vowel ?? target)) * Math.min(1, dt * 32)
    const k = Math.min(3, this.vowel | 0),
      t = this.vowel - k
    for (let j = 0; j < 4; j++)
      this.form[j].tune(
        (vowels[k][j] * (1 - t) + vowels[k + 1][j] * t) *
          p.size *
          (1 + 0.2 * this.head),
        [6, 10, 12, 14][j],
        sr,
      )
    const [a, b, c, d] = this.form
    for (let i = 0; i < buf.length; i++) {
      const x = buf[i],
        y = a.run(x) + 0.85 * b.run(x) + 0.48 * c.run(x) + 0.28 * d.run(x)
      buf[i] = Math.tanh(0.19 * ((1 - 0.94 * p.focus) * x + 3 * p.focus * y))
    }
  }
}
