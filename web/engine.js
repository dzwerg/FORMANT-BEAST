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
  }
  start(id, n, velocity, time) {
    this.id = id
    this.hz = 440 * 2 ** ((n - 69) / 12)
    this.velocity = velocity
    this.age = 0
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
  render(buf, p, sr, pitch, head) {
    const count = buf.length,
      dt = count / sr,
      width = [2, 4, 8, 1][p.route]
    const ops = p.ops,
      env = this.env,
      phase = this.phase
    this.age += dt
    if (this.release >= 0) this.release += dt
    let alive = false
    for (let j = 15; j >= 0; j--) {
      const o = ops[j],
        before = env[j]
      const after =
        this.release >= 0
          ? this.tail[j] * Math.max(0, 1 - this.release / o.release)
          : this.age < o.attack
            ? this.age / o.attack
            : o.sustain +
              (1 - o.sustain) * Math.max(0, 1 - (this.age - o.attack) / o.decay)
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
    this.p = p
    for (const v of this.voices)
      for (let j = 0; j < 8; j++)
        v.peaks[j].tune(460 * p.ops[8 + j].ratio, 4, this.sr)
  }
  note(id, n, v) {
    for (const a of this.voices) if (a.active && a.id === id) a.stop()
    if (!v) return
    let voice = this.voices.find((a) => !a.active)
    if (!voice)
      voice = this.voices.reduce((a, b) =>
        a.release > b.release ||
        (a.release === b.release && a.startTime < b.startTime)
          ? a
          : b,
      )
    voice.start(id, n, v, ++this.clock)
  }
  render(buf) {
    buf.fill(0)
    const p = this.p,
      sr = this.sr,
      dt = buf.length / sr
    if (!p) return
    this.lfo = (this.lfo + p.rate * dt) % 1
    this.register = (this.register + p.flip * dt) % 1
    this.step = p.seq ? (this.step + (p.bpm * dt) / 30) % 8 : 0
    const l = sin(this.lfo)
    this.head +=
      ((p.jodel && this.register > 0.5 ? p.head : 0) - this.head) *
      Math.min(1, dt * 65)
    const pitch =
      2 ** ((this.bend + (l * p.vibrato) / 100 + p.jump * this.head) / 12)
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
