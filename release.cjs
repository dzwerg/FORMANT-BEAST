// Exercise the reported settings through the UI and the stereo Web Audio output.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox'],
  })
  try {
    const page = await browser.newPage()
    await page.addInitScript(() => {
      window.port = {}
      navigator.requestMIDIAccess = async () => ({
        inputs: new Map([[1, window.port]]),
      })
    })
    await page.goto(process.argv[2] || 'http://localhost:8210')
    await page.locator('#preset').selectOption({ label: '6 · Vox / Haut' })
    await page.getByRole('button', { name: 'SEQUENCE', exact: true }).click()
    await page.getByLabel('Sprache', { exact: true }).selectOption('EN')
    await page.getByLabel('Liedtext').fill('I love you')
    await page.getByRole('button', { name: '→ Silben' }).click()
    const values = await page
      .locator('.lyrics input')
      .evaluateAll((nodes) => nodes.map((x) => x.value))
    assert.deepEqual(values, ['EI', 'L AH V', 'J U'])
    for (const [label, value] of [
      ['Modus', 'NOTE'],
      ['Morph s', '0.035'],
      ['Release s', '0.68'],
    ])
      assert.equal(
        await page.getByLabel(label, { exact: true }).inputValue(),
        value,
      )
    assert(
      await page
        .locator('article button.active')
        .filter({ hasText: 'Auslaut bei Note Off' })
        .count(),
    )
    await page.locator('#midi').click()
    await page.waitForFunction(() => typeof port.onmidimessage === 'function')
    const result = await page.evaluate(async () => {
      const { scope } = await import('./audio.js?v=alpine1')
      scope.smoothingTimeConstant = 0
      const bins = new Float32Array(scope.frequencyBinCount)
      const send = (v) => port.onmidimessage({ data: [144, 55, v] })
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
      send(102)
      await wait(400)
      send(0)
      await wait(95)
      send(102)
      await wait(400)
      const ah = document.querySelector('#livePhone').textContent.trim()
      send(0)
      let bass = 0,
        friction = 0,
        frames = 0
      for (let k = 0; k < 14; k++) {
        await wait(20)
        if (!document.querySelector('#livePhone').textContent.endsWith('V'))
          continue
        frames++
        scope.getFloatFrequencyData(bins)
        for (let j = 1; j < bins.length; j++) {
          const hz = (j * scope.context.sampleRate) / scope.fftSize
          const power = 10 ** (bins[j] / 10)
          if (hz < 1500) bass += power
          if (hz >= 2500 && hz <= 8000) friction += power
        }
      }
      send(102)
      await wait(230)
      const u = document.querySelector('#livePhone').textContent.trim()
      send(0)
      return { ah, u, frames, ratio: 10 * Math.log10(friction / bass) }
    })
    console.log('Vox / Haut, I love you', result)
    assert(result.ah.endsWith('AH') && result.u.endsWith('U'))
    assert(
      result.frames >= 6 && Number.isFinite(result.ratio) && result.ratio < -9,
    )
  } finally {
    await browser.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
