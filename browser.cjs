const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox'],
  })
  try {
    const page = await browser.newPage({ hasTouch: true })
    page.setDefaultTimeout(20000)
    const errors = []
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message)
    })
    await page.addInitScript(() => {
      window.port = {}
      navigator.requestMIDIAccess = async () => ({
        inputs: new Map([[1, port]]),
      })
    })
    await page.goto(process.argv[2] || 'http://localhost:8210')
    const click = (s) => page.locator(s).click()
    await page.waitForSelector('#keys button')
    assert.equal(await page.locator('option').count(), 140)
    for (const width of [1280, 820, 390]) {
      await page.setViewportSize({ width, height: 1024 })
      for (const label of [
        'OPERATORS',
        'SEQUENCE',
        'JODEL',
        'FX / LFO',
        'VOICE',
      ]) {
        await click('nav button:text-is("' + label + '")')
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          width + ' ' + label,
        )
      }
    }
    await page.setViewportSize({ width: 1100, height: 910 })
    await page.screenshot({ path: '/tmp/panel.png' })
    await click('#midi')
    await page.waitForFunction(() => typeof port.onmidimessage === 'function')
    await click('#learn')
    await click('[data-path=fm]')
    const send = (...data) =>
      page.evaluate((data) => port.onmidimessage({ data }), data)
    await send(176, 23, 127)
    assert.equal(await page.inputValue('[data-path=fm]'), '6')
    await send(176, 23, 0)
    assert.equal(await page.inputValue('[data-path=fm]'), '0')
    await click('#rec')
    await send(144, 60, 112)
    await page.waitForTimeout(500)
    assert.equal(await page.locator('#keys .active').count(), 1)
    await send(128, 60, 0)
    assert.equal(await page.locator('#keys .active').count(), 0)
    const dl = page.waitForEvent('download')
    await click('#rec')
    const wav = require('fs').readFileSync(await (await dl).path())
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF')
    assert.equal(wav.toString('ascii', 36, 40), 'data')
    assert(
      await page.evaluate(async (data) => {
        const ctx = new AudioContext()
        const buf = await ctx.decodeAudioData(
          Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer,
        )
        await ctx.close()
        return buf.numberOfChannels === 2 && buf.duration > 0.35
      }, wav.toString('base64')),
    )
    assert.equal(wav.readUInt32LE(40), wav.length - 44)
    const peak = new Int16Array(
      wav.buffer,
      wav.byteOffset + 44,
      (wav.length - 44) / 2,
    ).reduce((a, b) => Math.max(a, Math.abs(b)), 0)
    console.log('WAV bytes, peak', wav.length, peak)
    assert(peak > 100)
    const cdp = await page.context().newCDPSession(page)
    const points = []
    for (const n of [48, 52]) {
      const { x, y, width, height } = await page
        .locator('[data-n="' + n + '"]')
        .boundingBox()
      points.push({ x: x + width / 2, y: y + 0.8 * height, id: n })
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: points,
      })
    }
    assert.equal(await page.locator('#keys .active').count(), 2)
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    })
    assert.equal(await page.locator('#keys .active').count(), 0)
    for (const id of ['dice', 'chaos', 'undo']) await click('#' + id)
    assert.match(await page.innerText('#name'), /Wild/)
    page.once('dialog', (d) => d.accept('Local'))
    await click('#save')
    await click('#next')
    await click('#prev')
    assert.equal(await page.innerText('#name'), 'Local')
    const json = page.waitForEvent('download')
    await click('#export')
    const file = await (await json).path()
    await click('#next')
    await page.setInputFiles('#file', file)
    await page.waitForFunction(
      () => document.querySelector('#name').textContent === 'Local',
    )
    assert.deepEqual(errors, [])
    console.log('Browser OK')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
