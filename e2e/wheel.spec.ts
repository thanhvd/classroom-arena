import { expect, test, type Page } from '@playwright/test'
import { lobby, openStage, result, stage } from './helpers'

const names = (count: number) => Array.from({ length: count }, (_, i) => `Trần Văn Em${i + 1}`)
const run = (page: Page, ms: number) => page.clock.runFor(ms)

/** The color of the wheel just before the tip of the pointer, where no name reaches. */
const colorAtPointer = (page: Page) =>
  stage(page).picture.evaluate((element) => {
    const canvas = element as HTMLCanvasElement
    const { clientWidth: width, clientHeight: height } = canvas
    const radius = Math.min(height / 2, width / 2.15) - 4
    const center = Math.min(width / 2, width - 4 - radius * 1.15)
    const ratio = canvas.width / width
    // Names end at 0.85 and the tip begins at 0.88 of the radius.
    const [r, g, b] = canvas.getContext('2d')!.getImageData((center + radius * 0.86) * ratio, (height / 2) * ratio, 1, 1).data
    return `rgb(${r}, ${g}, ${b})`
  })

const colorOf = (page: Page, number: number) =>
  page.evaluate((i) => {
    const probe = document.body.appendChild(document.createElement('i'))
    probe.style.color = `var(--student-${((i - 1) % 10) + 1})`
    const { color } = getComputedStyle(probe)
    probe.remove()
    return color
  }, number)

for (const count of [1, 2, 12, 60]) {
  test(`with ${count} students the wheel stops on the student of the result`, async ({ page }) => {
    await openStage(page, { 'Lớp 6A': names(count) })
    await stage(page).start.click()
    await run(page, 7400) // the picture lights up for a moment when the wheel stops
    const live = await stage(page).live.textContent()
    const number = parseInt(live!)
    expect(await colorAtPointer(page)).toBe(await colorOf(page, number))
    await run(page, 500)
    await expect(stage(page).live).toHaveText(live!)
    await run(page, 200)
    await expect(result(page).names).toHaveText(`Số ${number} Trần Văn Em${number}`)
    const badge = result(page).names.locator('.number')
    await expect(badge).toHaveCSS('background-color', await colorOf(page, number))
  })
}

test('three students: three stops, in the order of the result', async ({ page }) => {
  await openStage(page, { 'Lớp 6A': names(35) }, { settings: { turnSize: 3 } })
  await stage(page).start.click()
  const stops: string[] = []
  for (let i = 0; i < 3; i++) {
    await run(page, i === 0 ? 2200 : 2667)
    await expect(stage(page).banner).toContainText(`Em ${['thứ nhất', 'thứ hai', 'thứ ba'][i]}: `)
    const live = (await stage(page).live.textContent())!
    await expect(stage(page).banner).toContainText(live.split('. ')[1]!)
    expect(await colorAtPointer(page)).toBe(await colorOf(page, parseInt(live)))
    stops.push(live)
  }
  expect(new Set(stops).size).toBe(3)
  await run(page, 1000)
  await expect(result(page).names).toHaveText(stops.map((live) => `Số ${live.replace('.', '')}`))
})

test('a resize during the turn: same student, and a sharp picture in the new size', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await openStage(page, { 'Lớp 6A': names(35) })
  await stage(page).start.click()
  await run(page, 3000)
  await page.setViewportSize({ width: 500, height: 800 })
  await run(page, 4400)
  const live = (await stage(page).live.textContent())!
  const number = parseInt(live)
  expect(await colorAtPointer(page)).toBe(await colorOf(page, number))
  // Also while it stands still, and before and after a turn.
  for (const [width, height, wait] of [[1000, 600, 0], [700, 900, 1500]] as const) {
    await page.setViewportSize({ width, height })
    await expect
      .poll(() =>
        stage(page).picture.evaluate((element) => {
          const canvas = element as HTMLCanvasElement
          return [canvas.width - canvas.clientWidth * devicePixelRatio, canvas.height - canvas.clientHeight * devicePixelRatio]
        }),
      )
      .toEqual([0, 0])
    expect(await colorAtPointer(page)).toBe(await colorOf(page, number))
    await run(page, wait)
  }
  await expect(result(page).names).toHaveText(`Số ${number} Trần Văn Em${number}`)
})

test('a screen with other pixels: the picture of the same size becomes sharp there', async ({ page }) => {
  await openStage(page, { 'Lớp 6A': names(12) })
  const session = await page.context().newCDPSession(page)
  const pixels = () =>
    stage(page).picture.evaluate((element) => {
      const canvas = element as HTMLCanvasElement
      return [devicePixelRatio, canvas.width / canvas.clientWidth, canvas.height / canvas.clientHeight]
    })
  expect(await pixels()).toEqual([1, 1, 1])
  // The emulated screen reports its pixels only together with another window size. With a fixed size
  // of the picture, as on a second screen, nothing but the pixels can cause a new drawing.
  await stage(page).picture.evaluate((canvas) => (canvas.style.cssText = 'width: 600px; height: 400px'))
  for (const [ratio, width] of [[2, 1281], [3, 1280], [1, 1281]] as const) {
    await session.send('Emulation.setDeviceMetricsOverride', { width, height: 720, deviceScaleFactor: ratio, mobile: false })
    await expect.poll(pixels).toEqual([ratio, ratio, ratio])
    expect(await colorAtPointer(page)).toBe(await colorOf(page, 1))
  }
})

test('names are drawn a few times and then copied, always finer than the screen', async ({ page }) => {
  await openStage(page, { 'Lớp 6A': names(60) })
  await page.evaluate(() => {
    const { fillText, drawImage } = CanvasRenderingContext2D.prototype
    const count = Object.assign(window, { count: { drawn: 0, copied: 0, coarsest: Infinity } }).count
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      count.drawn++
      fillText.apply(this, args)
    }
    CanvasRenderingContext2D.prototype.drawImage = function (this: CanvasRenderingContext2D, ...args: any[]) {
      const [picture, , , width] = args
      const { a, b } = this.getTransform()
      count.copied++
      count.coarsest = Math.min(count.coarsest, picture.width / (width * Math.hypot(a, b)))
      drawImage.apply(this, args as any)
    }
  })
  await stage(page).start.click()
  await run(page, 7900)
  const { drawn, copied, coarsest } = await page.evaluate(() => (window as any).count)
  expect(copied).toBeGreaterThan(60 * 300) // a name in nearly every picture
  expect(drawn).toBeLessThan(60 * 6)
  expect(coarsest).toBeGreaterThan(1.1)
})

test('colors follow the place in the list when the first student is absent', async ({ page }) => {
  await openStage(page, { 'Lớp 6A': [{ name: 'Lê An', absent: true }, 'Vũ Chi'] })
  expect(await colorAtPointer(page)).toBe(await colorOf(page, 2))
  await stage(page).start.click()
  await run(page, 8100)
  await expect(result(page).names.locator('.number')).toHaveCSS('background-color', await colorOf(page, 2))
})

for (const input of ['mouse', 'touch'] as const) {
  test(`a swipe by ${input} starts a turn, a tap does not, and a second swipe changes nothing`, async ({ browser }) => {
    const context = await browser.newContext({ hasTouch: input === 'touch', viewport: { width: 800, height: 700 } })
    const page = await context.newPage()
    await openStage(page, { 'Lớp 6A': names(12) })
    const box = (await stage(page).picture.boundingBox())!
    const [x, y] = [box.x + box.width / 2 + 100, box.y + box.height / 2]
    const session = await context.newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: [number, number][]) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([px, py]) => ({ x: px, y: py })) })
    const swipe = async (way: number) => {
      if (input === 'mouse') {
        await page.mouse.move(x, y)
        await page.mouse.down()
        await page.mouse.move(x - 10, y + way, { steps: 8 })
        await page.mouse.up()
      } else {
        await touch('touchStart', [x, y])
        for (let i = 1; i <= 8; i++) await touch('touchMove', [x, y + (way * i) / 8])
        await touch('touchEnd')
      }
    }
    await swipe(4)
    await page.mouse.move(x, y + 150) // without a pressed button
    await run(page, 300)
    await expect(stage(page).start).toBeVisible()

    await swipe(150)
    await expect(stage(page).start).toHaveCount(0)
    await expect(stage(page).banner).toContainText('Cú vuốt đẹp!')
    await run(page, 4000)
    await swipe(150)
    await run(page, 3800)
    await expect(result(page).root).toHaveCount(0)
    await run(page, 300)
    await expect(result(page).root).toHaveCount(1)
    await context.close()
  })
}

test('the live name is hidden from screen readers, the story text is announced', async ({ page }) => {
  await openStage(page, { 'Lớp 6A': names(12) })
  const { live, banner, picture } = stage(page)
  await expect(banner).toBeAttached() // known before its text changes
  await stage(page).start.click()
  await expect(live).toHaveAttribute('aria-hidden', 'true')
  await expect(banner).toHaveRole('status')
  await expect(picture).toHaveAccessibleName('Vòng quay gọi tên: 12 em')
  await expect(lobby(page).settings).toBeVisible()
})
