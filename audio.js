export let scope
let ctx, node, filter, wet, send, tape, master, ready
export function update(p) {
  if (!node) return
  node.port.postMessage(p)
  for (const [param, value] of [
    [filter.frequency, p.cutoff],
    [filter.Q, p.res],
    [wet.gain, p.chorus * 0.65],
    [send.gain, p.room * 1.6],
  ])
    param.setTargetAtTime(value, ctx.currentTime, 0.015)
}
export function audio(p, onStep, onWav) {
  if (!ctx) ctx = new AudioContext({ latencyHint: 'interactive' })
  const running = ctx.resume()
  ready ??= setup(p, onStep, onWav).catch((err) => {
    ready = null
    throw err
  })
  return Promise.all([ready, running])
}
async function setup(p, onStep, onWav) {
  await ctx.audioWorklet.addModule('./worklet.js?v=alpine1')
  node = new AudioWorkletNode(ctx, 'beast', { outputChannelCount: [1] })
  node.port.onmessage = (e) => onStep(e.data)
  filter = ctx.createBiquadFilter()
  master = ctx.createGain()
  master.gain.value = 0.68
  node.connect(filter).connect(master)
  wet = ctx.createGain()
  const stereo = ctx.createChannelMerger(2)
  for (let i = 0; i < 2; i++) {
    const delay = ctx.createDelay(0.05),
      osc = ctx.createOscillator(),
      depth = ctx.createGain()
    delay.delayTime.value = 0.014 + i * 0.007
    depth.gain.value = 0.003
    osc.frequency.value = 0.26 + i * 0.13
    osc.connect(depth).connect(delay.delayTime)
    osc.start()
    filter.connect(delay).connect(stereo, 0, i)
  }
  stereo.connect(wet).connect(master)
  const ir = ctx.createBuffer(2, ctx.sampleRate * 2, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const a = ir.getChannelData(ch)
    for (let i = 0; i < a.length; i++)
      a[i] = (2 * Math.random() - 1) * (1 - i / a.length) ** 4
  }
  const reverb = ctx.createConvolver()
  reverb.buffer = ir
  send = ctx.createGain()
  filter.connect(send).connect(reverb).connect(master)
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -10
  limiter.knee.value = 5
  limiter.ratio.value = 18
  limiter.attack.value = 0.002
  tape = new AudioWorkletNode(ctx, 'tape', {
    channelCount: 2,
    channelCountMode: 'explicit',
    outputChannelCount: [2],
  })
  scope = ctx.createAnalyser()
  scope.fftSize = 1024
  master.connect(limiter).connect(scope).connect(tape).connect(ctx.destination)
  let parts = []
  tape.port.onmessage = ({ data }) => {
    if (data) parts.push(data)
    else {
      onWav(wav(parts, ctx.sampleRate))
      parts = []
    }
  }
  update(p)
}
export function message(data) {
  node?.port.postMessage(data)
}
export function volume(v) {
  master?.gain.setTargetAtTime(v, ctx.currentTime, 0.01)
}
export function record(flag) {
  tape.port.postMessage(flag)
}
function wav(parts, sr) {
  const bytes = parts.reduce((s, b) => s + b.byteLength, 0)
  const header = new DataView(new ArrayBuffer(44))
  for (const [offset, str] of [
    [0, 'RIFF'],
    [8, 'WAVEfmt '],
    [36, 'data'],
  ])
    for (let i = 0; i < str.length; i++)
      header.setUint8(offset + i, str.charCodeAt(i))
  for (const [i, n] of [
    [4, bytes + 36],
    [16, 16],
    [20, 1],
    [22, 2],
    [24, sr],
    [28, sr * 4],
    [32, 4],
    [34, 16],
    [40, bytes],
  ])
    header[
      i === 20 || i === 22 || i === 32 || i === 34 ? 'setUint16' : 'setUint32'
    ](i, n, true)
  return new Blob([header, ...parts], { type: 'audio/wav' })
}
