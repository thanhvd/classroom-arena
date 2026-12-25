import { expect, test, type Page } from '@playwright/test'
import { measureFlashes } from './flashes'
import { card, cut, openWithSaved, result, stage, withClasses, withStoppedTime } from './helpers'

const TITLE = 'Đường bi xuống dốc'
const names = (count: number) => Array.from({ length: count }, (_, i) => `Trần Văn Em${i + 1}`)
const run = (page: Page, ms: number) => page.clock.runFor(ms)
type Settings = NonNullable<Parameters<typeof withClasses>[1]>['settings']

async function openRace(page: Page, students: string[], settings: Settings = {}) {
  await withStoppedTime(page, () => openWithSaved(page, withClasses({ 'Lớp 6A': students }, { settings: { turnSeconds: 8, ...settings } })))
  await card(page, TITLE).click()
}

/** Runs the turn to its result, which comes at most three seconds after the time in the settings. */
async function finishRace(page: Page, seconds = 8) {
  for (let i = 0; i < (seconds + 4) * 4 && (await result(page).root.count()) === 0; i++) await run(page, 250)
  await expect(result(page).root).toBeVisible()
}

/** From now on remembers the large names of the last picture. */
const watchNames = (page: Page) =>
  page.evaluate(() => {
    const { fillText, clearRect } = CanvasRenderingContext2D.prototype
    const seen = Object.assign(window, { seen: [] as { text: string; y: number; size: number }[] })
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      seen.seen = []
      clearRect.apply(this, args)
    }
    CanvasRenderingContext2D.prototype.fillText = function (this: CanvasRenderingContext2D, ...args: any[]) {
      seen.seen.push({ text: args[0], y: args[2], size: parseFloat(this.font.match(/([\d.]+)px/)![1]!) })
      fillText.apply(this, args as any)
    }
  })
/** What stands on the board below the finish line, from its top. */
const board = (page: Page) =>
  page.evaluate(() => {
    const { height } = document.querySelector('.picture')!.getBoundingClientRect()
    return (window as any).seen
      .filter(({ text, y, size }: any) => y > height * 0.55 && size > 30 && /\D/.test(text))
      .sort((a: any, b: any) => a.y - b.y)
      .map(({ text }: any) => text) as string[]
  })

for (const [count, turnSize] of [[1, 1], [2, 1], [35, 1], [3, 3], [60, 3]] as const) {
  test(`${turnSize} of ${count}: the first over the line are the students of the result`, async ({ page }) => {
    await openRace(page, names(count), { turnSize })
    await expect(stage(page).picture).toHaveAccessibleName(`${TITLE}: ${count} em`)
    await watchNames(page)
    await stage(page).start.click()
    await run(page, 3000)
    expect(await board(page)).toEqual([])
    await finishRace(page)
    const picked = (await result(page).names.allTextContents()).map((text) => text.replace(/^Số \d+ Trần /, ''))
    expect(picked).toHaveLength(turnSize)
    expect(await board(page)).toEqual(picked)
    await expect(stage(page).banner).toContainText(`${picked.at(-1)!}`)
  })
}

for (const seconds of [8, 15, 20] as const) {
  test(`with ${seconds} seconds the turn lasts about that long`, async ({ page }) => {
    await openRace(page, names(35), { turnSeconds: seconds })
    await stage(page).start.click()
    await run(page, (seconds - 1.1) * 1000)
    await expect(result(page).root).toHaveCount(0)
    await run(page, 4200)
    await expect(result(page).root).toBeVisible()
  })
}

test('with reduced motion the picture changes only with the story, and the last one shows the result', async ({ page }) => {
  await openRace(page, names(35), { turnSize: 2, reduceMotion: true })
  await watchNames(page)
  await stage(page).start.click()
  const pictures = new Map<string, Set<string>>()
  while ((await result(page).root.count()) === 0) {
    const text = (await stage(page).banner.textContent())!
    const picture = await stage(page).picture.evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL())
    pictures.set(text, (pictures.get(text) ?? new Set()).add(picture))
    await run(page, 200)
  }
  expect(pictures.size).toBe(6) // change of places, gate, windmill, bumpers, two finishes
  for (const [text, seen] of pictures) expect(seen.size, text).toBe(1)
  expect(new Set([...pictures.values()].flatMap((seen) => [...seen])).size).toBe(6)
  expect(await board(page)).toEqual((await result(page).names.allTextContents()).map((text) => text.replace(/^Số \d+ Trần /, '')))
})

test('leaving during the race ends it without a result', async ({ page }) => {
  await openRace(page, names(12))
  await stage(page).start.click()
  await run(page, 4000)
  await stage(page).back.click()
  await run(page, 12000)
  await expect(result(page).root).toHaveCount(0)
  await expect(card(page, TITLE)).toBeFocused()
})

for (const [width, height, textSize] of [[320, 640, 100], [320, 640, 150], [568, 320, 100], [1280, 720, 150], [1920, 1080, 100]] as const) {
  test(`nothing on the stage is cut off at ${width} x ${height} with ${textSize}% text`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await openRace(page, names(60), { textSize, turnSize: 3 })
    expect(await cut(page)).toEqual([])
    await stage(page).start.click()
    while ((await result(page).root.count()) === 0) {
      expect(await cut(page, 0, 0, '.stage *')).toEqual([])
      await run(page, 700)
    }
  })
}

// With this seed the race is always the same one. For 3 and for 60 students these gave the highest values that were
// measured, before the race was made calmer; for 4, the hardest class, it is the worst of 90 races of today.
// The limit is 0.25. Where it is 0.2, the reserve is for the other races that chance makes.
for (const [count, theme, width, height, seed, limit] of [
  [3, 'light', 1920, 1080, 104, 0.2], [4, 'light', 1920, 1080, 1026, 0.25], [12, 'dark', 1280, 720, 101, 0.2],
  [60, 'light', 1280, 720, 101, 0.2], [60, 'light', 1920, 1080, 101, 0.2], [60, 'dark', 1920, 1080, 101, 0.2],
] as const) {
  test(`the race stays within the limit for flashing (${count} students, ${theme}, ${width} x ${height})`, async ({ page }) => {
    test.slow()
    await page.setViewportSize({ width, height })
    await page.addInitScript((start) => {
      let seed: number = start
      Math.random = () => {
        seed = (seed + 0x6d2b79f5) | 0
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
      }
    }, seed)
    await openRace(page, names(count), { shake: 100, turnSize: 3, theme })
    const flashes = await measureFlashes(page)
    await stage(page).start.click()
    await finishRace(page)
    const { share, frames } = await flashes()
    test.info().annotations.push({ type: 'share', description: share.toFixed(3) })
    expect(frames).toBeGreaterThan(400)
    expect(share).toBeLessThan(limit)
  })
}
