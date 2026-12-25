import { expect, test, type Page } from '@playwright/test'
import { measureFlashes } from './flashes'
import {
  card, cut, openWithSaved, result, runToResult, seedRandom, stage, watchTexts, withClasses, withStoppedTime,
} from './helpers'

const TITLE = 'Gói thẻ ba manh mối'
const names = (count: number) => Array.from({ length: count }, (_, i) => `Trần Văn Em${i + 1}`)
const run = (page: Page, ms: number) => page.clock.runFor(ms)
type Settings = NonNullable<Parameters<typeof withClasses>[1]>['settings']

async function openPack(page: Page, students: (string | object)[], settings: Settings = {}) {
  await withStoppedTime(page, () => openWithSaved(page, withClasses({ 'Lớp 6A': students }, { settings: { turnSeconds: 8, ...settings } })))
  await card(page, TITLE).click()
}
const texts = (page: Page) => page.evaluate(() => (window as any).seen.map(({ text }: any) => text) as string[])
/** The names on the cards from the top. Only there the family name stands above. */
const onCards = async (page: Page) => (await texts(page)).filter((_, i, all) => all[i - 1] === 'Trần')
const inResult = async (page: Page) =>
  (await result(page).names.allTextContents()).map((text) => text.replace(/^Số \d+ Trần /, ''))

for (const [count, turnSize] of [[1, 1], [2, 1], [4, 2], [35, 1], [3, 3], [60, 3]] as const) {
  test(`${turnSize} of ${count}: the names on the cards at the end are the students of the result`, async ({ page }) => {
    await openPack(page, names(count), { turnSize })
    await expect(stage(page).picture).toHaveAccessibleName(`${TITLE}: ${count} em`)
    await watchTexts(page)
    await stage(page).start.click()
    await run(page, 4900)
    // All clues lie open, and nobody is named yet.
    const seen = await texts(page)
    expect(seen.filter((text) => text.startsWith('TRẦN') || text === 'E')).toHaveLength(2 * turnSize)
    expect(await onCards(page)).toEqual([])
    await runToResult(page)
    const picked = await inResult(page)
    expect(picked).toHaveLength(turnSize)
    expect(await onCards(page)).toEqual(picked)
    for (const name of picked) await expect(stage(page).banner).toContainText(name)
  })
}

test('students who are absent or were called are not counted', async ({ page }) => {
  // 1 to 12, without 3 and 5: 1, 2, 4, 6, 7 and 8 to 12. The lower half goes from 1 to 7.
  const list = names(12).map((name, i) => ({ name, absent: i === 2 || i === 4 }))
  await openPack(page, list)
  await watchTexts(page)
  await stage(page).start.click()
  await run(page, 3500)
  const seen = await texts(page)
  const at = seen.findIndex((text) => /^Số (lẻ|chẵn)/.test(text))
  const range = `${seen[at]}, ${seen[at + 1]}`
  const counts = { 'Số lẻ, từ 1 đến 7': 2, 'Số chẵn, từ 1 đến 7': 3, 'Số lẻ, từ 8 đến 12': 2, 'Số chẵn, từ 8 đến 12': 3 }
  expect(Object.keys(counts)).toContain(range)
  expect(seen).toContain(`${counts[range as keyof typeof counts]} em khớp`)
  await expect(stage(page).banner).toContainText(`Còn ${counts[range as keyof typeof counts]} em khớp!`)
})

for (const seconds of [8, 15, 20] as const) {
  test(`with ${seconds} seconds the turn lasts that long`, async ({ page }) => {
    await openPack(page, names(35), { turnSeconds: seconds, turnSize: 3 })
    await stage(page).start.click()
    await run(page, (seconds - 0.3) * 1000)
    await expect(result(page).root).toHaveCount(0)
    await run(page, 600)
    await expect(result(page).root).toBeVisible()
  })
}

test('with reduced motion the picture changes only with the story, and the last one shows the result', async ({ page }) => {
  await openPack(page, names(35), { turnSize: 2, reduceMotion: true })
  await watchTexts(page)
  await stage(page).start.click()
  const pictures: { text: string; picture: string }[] = []
  while ((await result(page).root.count()) === 0) {
    const text = (await stage(page).banner.textContent())!
    const picture = await stage(page).picture.evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL())
    if (pictures.at(-1)?.text !== text || pictures.at(-1)?.picture !== picture) pictures.push({ text, picture })
    await run(page, 100)
  }
  // Three levels; three clues, of which the first two have one text; "???"; two names.
  expect(new Set(pictures.map(({ picture }) => picture)).size).toBe(9)
  expect(pictures).toHaveLength(9)
  expect(await onCards(page)).toEqual(await inResult(page))
})

test('leaving during the game ends it without a result', async ({ page }) => {
  await openPack(page, names(12))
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
    await openPack(page, Array.from({ length: 60 }, (_, i) => `${LONG} ${i}`), { textSize, turnSize: 3 })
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
  [3, 'light', 1920, 1080, 100, 1], [4, 'dark', 1400, 1050, 150, 1], [8, 'light', 1920, 1080, 150, 2, 8, 1], [12, 'dark', 1920, 1080, 100, 2],
  [12, 'light', 1400, 1050, 150, 1, 8, 1], [35, 'dark', 1920, 1080, 100, 2, 8, 1], [35, 'light', 1400, 1050, 150, 1],
  [60, 'light', 1280, 720, 100, 2, 8, 2], [60, 'dark', 1920, 1080, 150, 2], [60, 'dark', 1400, 1050, 150, 2, 8, 1],
  [60, 'light', 1920, 1080, 150, 1, 15, 3], [35, 'dark', 1400, 1050, 100, 1, 20, 2],
] as const) {
  test(`the card pack stays within the limit for flashing (${count} students, ${theme}, ${width} x ${height}, ${textSize}% text, ${turnSeconds} seconds, ${turnSize} drawn)`, async ({ page }) => {
    test.slow()
    await page.setViewportSize({ width, height })
    await seedRandom(page, seed)
    await openPack(page, Array(count).fill('Nguyễn Bảo Khánh Phương'), { shake: 100, turnSeconds, turnSize, theme, textSize })
    const flashes = await measureFlashes(page)
    await stage(page).start.click()
    await runToResult(page, turnSeconds)
    const { share, frames } = await flashes()
    test.info().annotations.push({ type: 'share', description: share.toFixed(3) })
    expect(frames).toBeGreaterThan(400)
    expect(share).toBeLessThan(0.2)
  })
}
