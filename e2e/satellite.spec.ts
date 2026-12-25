import { expect, test, type Page } from '@playwright/test'
import { measureFlashes } from './flashes'
import {
  card, cut, openWithSaved, result, runToResult, seedRandom, stage, watchTexts, withClasses, withStoppedTime,
} from './helpers'

const TITLE = 'Vệ tinh gửi lời chào'
const names = (count: number) => Array.from({ length: count }, (_, i) => `Trần Văn Em${i + 1}`)
const run = (page: Page, ms: number) => page.clock.runFor(ms)
type Settings = NonNullable<Parameters<typeof withClasses>[1]>['settings']

async function openGame(page: Page, students: string[], settings: Settings = {}) {
  await withStoppedTime(page, () => openWithSaved(page, withClasses({ 'Lớp 6A': students }, { settings: { turnSeconds: 8, ...settings } })))
  await card(page, TITLE).click()
}
/** The texts of the last picture, in the order in which they were drawn. */
const seen = (page: Page) => page.evaluate(() => (window as unknown as { seen: { text: string }[] }).seen.map(({ text }) => text))
/** The names beside the pillars. */
const few = async (page: Page) => (await seen(page)).filter((text) => text.startsWith('Văn')).sort()
/** The names on the signs, in the drawn order. Each sign has its place in the order right after the name. */
const signs = async (page: Page) => {
  const texts = await seen(page)
  return texts.flatMap((text, i) => (/^\d\.$/.test(text) ? [[text, texts[i - 1]!]] : [])).sort().map(([, name]) => name)
}
const inResult = async (page: Page) =>
  (await result(page).names.allTextContents()).map((text) => text.replace(/^Số \d+ Trần /, ''))

for (const [count, turnSize] of [[1, 1], [2, 1], [4, 2], [35, 1], [3, 3], [60, 3]] as const) {
  test(`${turnSize} of ${count}: those who are greeted are the students of the result`, async ({ page }) => {
    await openGame(page, names(count), { turnSize })
    await expect(stage(page).picture).toHaveAccessibleName(`${TITLE}: ${count} em`)
    await watchTexts(page)
    await stage(page).start.click()
    await run(page, 1500)
    expect(await few(page)).toEqual([])
    // Now four at most are left, with large names, and nobody has been greeted.
    await run(page, 2100)
    const left = await few(page)
    expect(left).toHaveLength(Math.min(count, 4))
    expect(await seen(page)).not.toContain('Rõ 100%')
    await runToResult(page)
    const picked = await inResult(page)
    expect(picked).toHaveLength(turnSize)
    expect(await few(page)).toEqual(left)
    for (const name of picked) expect(left).toContain(name)
    expect((await seen(page)).filter((text) => text === 'Rõ 100%')).toHaveLength(turnSize)
    if (turnSize > 1) expect(await signs(page)).toEqual(picked)
    for (const name of picked) await expect(stage(page).banner).toContainText(name)
  })
}

for (const seconds of [8, 15, 20] as const) {
  test(`with ${seconds} seconds the turn lasts that long`, async ({ page }) => {
    await openGame(page, names(35), { turnSeconds: seconds, turnSize: 3 })
    await stage(page).start.click()
    await run(page, (seconds - 0.3) * 1000)
    await expect(result(page).root).toHaveCount(0)
    await run(page, 600)
    await expect(result(page).root).toBeVisible()
  })
}

test('with reduced motion the picture changes only with the story, and the last one shows the result', async ({ page }) => {
  await openGame(page, names(35), { turnSize: 2, reduceMotion: true })
  await watchTexts(page)
  await stage(page).start.click()
  const pictures = new Map<string, Set<string>>()
  while ((await result(page).root.count()) === 0) {
    const text = (await stage(page).banner.textContent())!
    const picture = await stage(page).picture.evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL())
    pictures.set(text, (pictures.get(text) ?? new Set()).add(picture))
    const percentage = text.match(/\d+%/)
    if (percentage) expect(await seen(page)).toContain(`Rõ ${percentage[0]}`)
    await run(page, 200)
  }
  expect(pictures.size).toBe(6) // all signals, ten, four, the cloud, the first greeting, signs
  for (const [text, all] of pictures) expect(all.size, text).toBe(1)
  expect(new Set([...pictures.values()].flatMap((all) => [...all])).size).toBe(6)
  expect(await signs(page)).toEqual(await inResult(page))
})

test('leaving during the game ends it without a result', async ({ page }) => {
  await openGame(page, names(12))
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
    await openGame(page, Array.from({ length: 60 }, (_, i) => `${LONG} ${i}`), { textSize, turnSize: 3 })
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
  [3, 'light', 1920, 1080, 100, 1], [4, 'dark', 1400, 1050, 150, 1], [8, 'light', 1920, 1080, 150, 2], [12, 'dark', 1400, 1050, 100, 2],
  [35, 'dark', 1920, 1080, 100, 2], [35, 'light', 1400, 1050, 150, 1], [60, 'light', 1280, 720, 100, 2], [60, 'dark', 1920, 1080, 150, 2],
  [60, 'dark', 1400, 1050, 150, 2, 8, 1], [60, 'light', 1400, 1050, 150, 1, 15, 3], [35, 'dark', 1400, 1050, 100, 1, 20, 2], [60, 'dark', 1920, 1080, 150, 1, 20, 2],
] as const) {
  test(`the satellite game stays within the limit for flashing (${count} students, ${theme}, ${width} x ${height}, ${textSize}% text, ${turnSeconds} seconds, ${turnSize} drawn)`, async ({ page }) => {
    test.slow()
    await page.setViewportSize({ width, height })
    await seedRandom(page, seed)
    await openGame(page, Array(count).fill('Nguyễn Bảo Khánh Phương'), { shake: 100, turnSeconds, turnSize, theme, textSize })
    const flashes = await measureFlashes(page)
    await stage(page).start.click()
    await runToResult(page, turnSeconds)
    const { share, frames } = await flashes()
    test.info().annotations.push({ type: 'share', description: share.toFixed(3) })
    expect(frames).toBeGreaterThan(400)
    expect(share).toBeLessThan(0.15)
  })
}
