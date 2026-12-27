const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox'],
  })
  try {
    const page = await b.newPage({ viewport: { width: 1024, height: 810 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(process.argv[2] || 'http://localhost:8210')
    await page.locator('#power').click()
    await page.waitForSelector('#power.active')
    await page.locator('nav button:text-is("TEACHER")').click()
    const names = await page.locator('article select option').allTextContents()
    assert.equal(names.length, 12)
    for (const name of names) {
      await page.locator('article select').selectOption(name)
      const pair = []
      for (const label of ['▶ A', '▶ B']) {
        await page.locator('article button').filter({ hasText: label }).click()
        const out = await page.evaluate(async () => {
          const { scope } = await import(
            new URL('./audio.js?v=alpine1', location.href)
          )
          const a = new Float32Array(scope.fftSize)
          let peak = 0,
            tail = 0
          const spectrum = new Uint8Array(scope.frequencyBinCount)
          const bands = new Array(32).fill(0)
          for (let i = 0; i < 42; i++) {
            await new Promise((resolve) => setTimeout(resolve, 50))
            scope.getFloatTimeDomainData(a)
            scope.getByteFrequencyData(spectrum)
            if (i > 4)
              for (const x of a) {
                peak = Math.max(peak, Math.abs(x))
                if (i > 35) tail = Math.max(tail, Math.abs(x))
              }
            if (i > 4)
              for (let k = 0; k < 256; k++) bands[k >> 3] += spectrum[k]
          }
          return { peak, tail, bands }
        })
        assert(out.peak > 0.002, name)
        if (name.startsWith('10 ')) assert(out.tail > 0.002)
        pair.push(out)
      }
      const diff = pair[0].bands.reduce(
        (a, x, i) => a + Math.abs(x - pair[1].bands[i]),
        0,
      )
      console.log(
        name,
        pair.map((x) => x.peak.toFixed(3)),
        diff,
      )
      assert(diff > 500, name)
    }
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
