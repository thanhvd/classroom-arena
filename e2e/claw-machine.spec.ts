import { expect, test, type Page } from '@playwright/test'
import { measureFlashes } from './flashes'
import {
  card, cut, largeNames, openWithSaved, result, runToResult, seedRandom, stage, watchTexts, withClasses, withStoppedTime,
} from './helpers'

const TITLE = 'Cua máy gắp bóng'
const names = (count: number) => Array.from({ length: count }, (_, i) => `Trần Văn Em${i + 1}`)
const run = (page: Page, ms: number) => page.clock.runFor(ms)
type Settings = NonNullable<Parameters<typeof withClasses>[1]>['settings']

async function openMachine(page: Page, students: string[], settings: Settings = {}) {
  await withStoppedTime(page, () => openWithSaved(page, withClasses({ 'Lớp 6A': students }, { settings: { turnSeconds: 8, ...settings } })))
  await card(page, TITLE).click()
}
/** The names on the signs, from the top. In the claw they are smaller. */
const signs = async (page: Page) => (await largeNames(page, 0, 45)).filter((text) => text.startsWith('Văn'))
const inResult = async (page: Page) =>
  (await result(page).names.allTextContents()).map((text) => text.replace(/^Số \d+ Trần /, ''))

for (const [count, turnSize] of [[1, 1], [2, 1], [4, 2], [35, 1], [3, 3], [60, 3]] as const) {
  test(`${turnSize} of ${count}: those with a sign at the end are the students of the result`, async ({ page }) => {
    await openMachine(page, names(count), { turnSize })
    await expect(stage(page).picture).toHaveAccessibleName(`${TITLE}: ${count} em`)
    await watchTexts(page)
    await stage(page).start.click()
    await run(page, 2100)
    // Now some balls hang in the claw with small names, and nobody has a sign.
    expect(await signs(page)).toEqual([])
    const hanging = (await largeNames(page, 0, 20)).filter((text) => text.startsWith('Văn'))
    expect(hanging).toHaveLength(Math.min(count, turnSize + 2))
    await runToResult(page)
    const picked = await inResult(page)
    expect(picked).toHaveLength(turnSize)
    expect(await signs(page)).toEqual(picked)
    for (const name of picked) await expect(stage(page).banner).toContainText(name)
  })
}

for (const seconds of [8, 15, 20] as const) {
  test(`with ${seconds} seconds the turn lasts that long`, async ({ page }) => {
    await openMachine(page, names(35), { turnSeconds: seconds, turnSize: 3 })
    await stage(page).start.click()
    await run(page, (seconds - 0.3) * 1000)
    await expect(result(page).root).toHaveCount(0)
    await run(page, 600)
    await expect(result(page).root).toBeVisible()
  })
}

test('with reduced motion the picture changes only with the story, and the last one shows the result', async ({ page }) => {
  await openMachine(page, names(35), { turnSize: 2, reduceMotion: true })
  await watchTexts(page)
  await stage(page).start.click()
  const pictures = new Map<string, Set<string>>()
  while ((await result(page).root.count()) === 0) {
    const text = (await stage(page).banner.textContent())!
    const picture = await stage(page).picture.evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL())
    pictures.set(text, (pictures.get(text) ?? new Set()).add(picture))
    await run(page, 200)
  }
  expect(pictures.size).toBe(5) // start, hanging balls, last mark, those who stay, signs
  for (const [text, seen] of pictures) expect(seen.size, text).toBe(1)
  expect(new Set([...pictures.values()].flatMap((seen) => [...seen])).size).toBe(5)
  expect(await signs(page)).toEqual(await inResult(page))
})

test('leaving during the game ends it without a result', async ({ page }) => {
  await openMachine(page, names(12))
  await stage(page).start.click()
  await run(page, 4000)
  await stage(page).back.click()
  await run(page, 12000)
  await expect(result(page).root).toHaveCount(0)
  await expect(card(page, TITLE)).toBeFocused()
})

const LONG = 'Nguyễn Phan Hoàng Gia BảoLongThànhĐạtPhúcLộcThọ'
for (const [width, height, textSize] of [[320, 640, 100], [320, 640, 150], [568, 320, 100], [1280, 720, 150], [1920, 1080, 100]] as const) {
  test(`nothing on the stage is cut off at ${width} x ${height} with ${textSize}% text`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    // All names are long, so whoever is drawn, the last story text has three of them.
    await openMachine(page, Array.from({ length: 60 }, (_, i) => `${LONG} ${i}`), { textSize, turnSize: 3 })
    expect(await cut(page)).toEqual([])
    await stage(page).start.click()
    while ((await result(page).root.count()) === 0) {
      expect(await cut(page, 0, 0, '.stage *')).toEqual([])
      await run(page, 700)
    }
  })
}

// With a seed the turn is always the same one. The limit is 0.25; the reserve is for the other turns that chance makes.
for (const [count, theme, width, height, textSize, seed, turnSeconds = 8, turnSize = 3] of [
  [3, 'light', 1920, 1080, 100, 100], [4, 'dark', 1400, 1050, 150, 101], [8, 'light', 1920, 1080, 150, 102], [12, 'dark', 1920, 1080, 100, 103],
  [12, 'light', 1400, 1050, 150, 104], [12, 'light', 1280, 720, 100, 105], [35, 'dark', 1400, 1050, 100, 106], [35, 'light', 1920, 1080, 150, 107],
  [60, 'light', 1920, 1080, 100, 108], [60, 'dark', 1400, 1050, 150, 109],
  // The hardest moment: three large balls gather above the chute.
  [3, 'dark', 1400, 1050, 100, 114, 20, 3],
  [3, 'light', 1400, 1050, 150, 110, 15, 1], [35, 'light', 1400, 1050, 150, 111, 20, 2],
] as const) {
  test(`the claw machine stays within the limit for flashing (${count} students, ${theme}, ${width} x ${height}, ${textSize}% text, ${turnSeconds} seconds)`, async ({ page }) => {
    test.slow()
    await page.setViewportSize({ width, height })
    await seedRandom(page, seed)
    await openMachine(page, Array(count).fill('Nguyễn Bảo Khánh Phương'), { shake: 100, turnSeconds, turnSize, theme, textSize })
    const flashes = await measureFlashes(page)
    await stage(page).start.click()
    await runToResult(page, turnSeconds)
    const { share, frames } = await flashes()
    test.info().annotations.push({ type: 'share', description: share.toFixed(3) })
    expect(frames).toBeGreaterThan(400)
    expect(share).toBeLessThan(0.2)
  })
}
