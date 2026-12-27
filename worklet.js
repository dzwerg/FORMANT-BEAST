import { Engine } from './engine.js?v=alpine1'
class Beast extends AudioWorkletProcessor {
  constructor() {
    super()
    const engine = (this.engine = new Engine(sampleRate))
    this.port.onmessage = ({ data }) => {
      if (data.ops) engine.set(data)
      else if (data.bend !== undefined) engine.bend = data.bend
      else if (data === 'reset') engine.reset()
      else if (data === 'stop') for (const v of engine.voices) v.stop()
      else engine.note(...data)
    }
  }
  process(_, out) {
    this.engine.render(out[0][0])
    const step = this.engine.step | 0
    const phone = this.engine.phone || ''
    if (step !== this.last || phone !== this.phone) {
      this.last = step
      this.phone = phone
      this.port.postMessage({ step, phone })
    }
    return true
  }
}
class Tape extends AudioWorkletProcessor {
  constructor() {
    super()
    this.port.onmessage = ({ data }) => {
      this.rec = data
      if (data) {
        this.buf = new Int16Array(16384)
        this.pos = 0
      } else {
        this.port.postMessage(this.buf.slice(0, this.pos))
        this.port.postMessage(null)
      }
    }
  }
  process([input], [out]) {
    for (let ch = 0; ch < 2; ch++) if (input[ch]) out[ch].set(input[ch])
    if (this.rec)
      for (let i = 0; i < out[0].length; i++) {
        for (let ch = 0; ch < 2; ch++)
          this.buf[this.pos++] = 32767 * Math.max(-1, Math.min(1, out[ch][i]))
        if (this.pos === this.buf.length) {
          this.port.postMessage(this.buf)
          this.pos = 0
        }
      }
    return true
  }
}
registerProcessor('beast', Beast)
registerProcessor('tape', Tape)
