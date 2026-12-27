const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox'],
  })
  try {
    const page = await b.newPage({
      hasTouch: true,
      viewport: { width: 1100, height: 940 },
    })
    const errors = []
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message)
    })
    page.setDefaultTimeout(7000)
    await page.addInitScript(() => {
      window.port = {}
      navigator.requestMIDIAccess = async () => ({
        inputs: new Map([[1, window.port]]),
      })
    })
    await page.goto(process.argv[2] || 'http://localhost:8210')
    const click = (t) =>
      page.getByRole('button', { name: t, exact: true }).click()
    const set = (name, v) =>
      page.getByLabel(name, { exact: true }).selectOption(v)
    const shot = async (n) => {
      await page.screenshot({ path: '/tmp/' + n + '.png', fullPage: true })
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        n,
      )
    }
    await page.locator('#preset').click()
    const contrast = async (locator) => {
      const ratio = await locator.evaluate((select) => {
        if (!select.matches(':open')) return 0
        const lum = (color) => {
          const [r, g, b] = color
            .match(/\d+/g)
            .map(Number)
            .map((x) => x / 255)
            .map((x) =>
              x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4,
            )
          return 0.2126 * r + 0.7152 * g + 0.0722 * b
        }
        return Math.min(
          ...[...select.options].map((opt) => {
            const style = getComputedStyle(opt)
            const a = lum(style.color),
              b = lum(style.backgroundColor)
            return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
          }),
        )
      })
      console.log('menu contrast', ratio)
      assert(ratio >= 4.5)
    }
    await contrast(page.locator('#preset'))
    await shot('menu')
    await page.keyboard.press('Escape')
    await click('PHONES')
    await page.getByLabel('Start', { exact: true }).click()
    await contrast(page.getByLabel('Start', { exact: true }))
    await shot('phonemenu')
    await page.keyboard.press('Escape')
    await set('Start', 'AU')
    await set('Auslaut', 'NG')
    await click('+ Phasen')
    await set('Decay', 'Ä')
    await set('Sustain', 'Ü')
    const svg = await page.locator('svg').boundingBox()
    await page.mouse.move(svg.x + svg.width * 0.75, svg.y + 35)
    await page.mouse.down()
    await page.mouse.move(svg.x + svg.width * 0.78, svg.y + 35)
    await page.mouse.up()
    await shot('adsr')
    await page.setViewportSize({ width: 390, height: 844 })
    await shot('phonesMobile')
    await page.setViewportSize({ width: 1100, height: 940 })
    await click('SEQUENCE')
    const input = page.getByLabel('Liedtext')
    await input.fill('Hollarei du li öh')
    await click('→ Silben')
    assert.equal(await page.getByLabel('Silbe 3').inputValue(), 'R EI')
    await page.getByLabel('Silbe 3').fill('R AU')
    await shot('sequence')
    await page.locator('#midi').click()
    await page.waitForFunction(() => typeof port.onmidimessage === 'function')
    const send = (...data) =>
      page.evaluate((data) => port.onmidimessage({ data }), data)
    await send(144, 51, 100)
    await send(144, 58, 100)
    assert.equal(await page.locator('#letter').textContent(), 'HO')
    await page.waitForTimeout(100)
    await send(128, 51, 0)
    await send(128, 58, 0)
    await send(144, 60, 100)
    await page.waitForFunction(
      () => document.querySelector('#letter').textContent === 'LA',
    )
    await page.getByLabel('Silbe 2').fill('L U')
    await page.waitForFunction(
      () => document.querySelector('#letter').textContent === 'LU',
    )
    await send(128, 60, 0)
    await page.locator('#learn').click()
    await page.getByLabel('Morph s', { exact: true }).click()
    await send(176, 34, 127)
    assert.equal(
      await page.getByLabel('Morph s', { exact: true }).inputValue(),
      '2',
    )
    const download = page.waitForEvent('download')
    await page.locator('#export').click()
    const file = await (await download).path()
    await page.locator('#dice').click()
    await page.setInputFiles('#file', file)
    await page.waitForFunction(
      () => document.querySelector('[aria-label="Silbe 2"]')?.value === 'L U',
    )
    assert.equal(
      await page.getByLabel('Morph s', { exact: true }).inputValue(),
      '2',
    )
    await set('Sprache', 'EN')
    await input.fill('Hello world')
    await click('→ Silben')
    assert.equal(await page.getByLabel('Silbe 3').inputValue(), 'W ER L D')
    for (const mode of ['HOLD', 'RELEASE', 'CLOCK', 'ROBOT'])
      await set('Modus', mode)
    await shot('robot')
    await click('JODEL')
    await click('Kopf')
    await click('Brust')
    await click('HO LA REI DU DO DL DU')
    await shot('jodel')
    await set('Preset', '132')
    await click('PHONES')
    await shot('monk')
    await click('TEACHER')
    await shot('teach')
    await click('▶ A · Ausgang')
    await page.waitForFunction(() =>
      document.querySelector('#power').classList.contains('active'),
    )
    await page.waitForTimeout(200)
    await click('▶ B · Vergleich')
    for (const width of [820, 390, 320]) {
      await page.setViewportSize({ width, height: 844 })
      for (const tab of [
        'TEACHER',
        'JODEL',
        'SEQUENCE',
        'PHONES',
        'VOICE',
        'OPERATORS',
        'FX / LFO',
      ]) {
        await click(tab)
        await shot(tab.split(' ')[0] + width)
      }
    }
    assert.deepEqual(errors, [])
    console.log('Alpine UI OK')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
