const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox'],
  })
  try {
    const page = await b.newPage()
    await page.goto(process.argv[2] || 'http://localhost:8210')
    const results = await page.evaluate(async () => {
      const { factory } = await import('./patch.js?v=alpine1')
      const { speech } = await import('./speech.js')
      const p = structuredClone(factory[5])
      p.speech = speech('NOTE')
      const result = {}
      for (const line of ['HO', 'O', 'SCH O']) {
        p.speech.line = [line]
        const ctx = new OfflineAudioContext(1, 24000, 48000)
        await ctx.audioWorklet.addModule('./worklet.js?v=alpine1')
        const node = new AudioWorkletNode(ctx, 'beast', {
          outputChannelCount: [1],
        })
        node.connect(ctx.destination)
        node.port.postMessage(p)
        node.port.postMessage([1, 55, 0.8])
        const stop = ctx.suspend(0)
        const ready = ctx.startRendering()
        await stop
        await new Promise((r) => setTimeout(r, 60))
        await ctx.resume()
        const buf = await ready
        const data = buf.getChannelData(0)
        const db = (x) =>
          10 * Math.log10(x.reduce((s, n) => s + n * n, 0) / x.length)
        result[line] = [db(data.slice(0, 2400)), db(data.slice(16000, 20000))]
      }
      return result
    })
    console.log(results)
    assert(results.HO[0] > -55 && results.HO[0] < results['SCH O'][0] - 10)
    assert(Math.abs(results.HO[1] - results.O[1]) < 0.1)
  } finally {
    await b.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
