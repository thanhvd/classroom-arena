import { expect, test, type Page } from '@playwright/test'
import { PERKS } from '../src/perks'
import type { Student } from '../src/state'
import {
  drawer, finish, message, openDisplaySettings, openResult, openStage, openWithSaved, picked, refuseWrites, result, saved,
  saveUnnoticed, stage, withClasses,
} from './helpers'

const twelve = Array.from({ length: 12 }, (_, i) => `Trần Văn Em${i + 1}`)
const three = { settings: { turnSize: 3 } } as const

/** Turns the card at this place over and returns its title. */
async function choose(page: Page, place = 1) {
  await result(page).cards.nth(place).click()
  return (await result(page).cards.nth(place).locator('strong').textContent())!
}

/** Ids of the students of the first class who have a last card, each with its title. */
const lastPerks = async (page: Page) =>
  Object.fromEntries(
    (await saved(page)).classes[0].students
      .filter(({ lastPerk }: Student) => lastPerk)
      .map(({ id, lastPerk }: Student) => [id, lastPerk]),
  )
const all = (places: number[], title: string) => Object.fromEntries(places.map((i) => [`s${i}`, title]))

test('three face-down cards, and nothing in the page tells what they hold', async ({ page }) => {
  await openResult(page, { 'Lớp 6A': twelve })
  await expect(result(page).cards).toHaveText(['Thẻ 1', 'Thẻ 2', 'Thẻ 3'])
  const html = await result(page).root.evaluate((root) => root.outerHTML)
  for (const { title, text } of PERKS) {
    expect(html).not.toContain(title)
    expect(html).not.toContain(text)
  }
  const looks = await result(page).cards.evaluateAll((cards) =>
    cards.map((card) => card.outerHTML.replace(/Thẻ \d/, '')),
  )
  expect(new Set(looks).size).toBe(1)
})

test('one is chosen, the others show what was missed, and further clicks change nothing', async ({ page }) => {
  await openResult(page, { 'Lớp 6A': twelve })
  const before = await saved(page)
  const title = await choose(page)
  const { cards, cardStatus } = result(page)
  await expect(cards.nth(1)).toContainText('Đã chọn')
  await expect(cards.nth(1)).toHaveClass(/chosen/)
  for (const place of [0, 2]) {
    await expect(cards.nth(place)).toContainText('Bỏ lỡ')
    await expect(cards.nth(place)).not.toHaveClass(/chosen/)
  }
  const texts = await cards.allTextContents()
  const shown = PERKS.filter((perk) => texts.some((text) => text.includes(perk.title) && text.includes(perk.text)))
  expect(shown).toHaveLength(3)
  await expect(cardStatus).toContainText(`Thẻ của em: ${title}.`)
  await expect(cardStatus).toContainText('được lưu khi ghi nhận lượt')
  // While they turn over, they are too narrow to be clicked.
  await result(page).root.evaluate((root) => Promise.all(root.getAnimations({ subtree: true }).map(({ finished }) => finished)))
  for (const place of [0, 2, 1]) await cards.nth(place).click({ force: true })
  expect(await cards.allTextContents()).toEqual(texts)
  await expect(cardStatus).toContainText(title)
  expect(await saved(page)).toEqual(before) // turning a card over stores nothing
})

test('the second half of a double click does nothing, whatever lies under the pointer by then', async ({ page }) => {
  await openResult(page, { 'Lớp 6A': twelve })
  const box = (await result(page).cards.nth(0).boundingBox())!
  await page.evaluate(({ x, y }) => {
    new MutationObserver(() => {
      const record = [...document.querySelectorAll<HTMLElement>('.result .buttons button')][0]!
      record.style.cssText = `position: fixed; left: ${x}px; top: ${y}px; width: 200px; height: 100px`
    }).observe(document.querySelector('.perks')!, { childList: true, subtree: true })
  }, box)
  await page.mouse.dblclick(box.x + 50, box.y + 50)
  await expect(result(page).cards.nth(0)).toContainText('Đã chọn')
  await expect(result(page).root).toBeVisible()
  expect((await saved(page)).classes[0].calledIds).toEqual([])
})

for (const [turnSize, before, after] of [
  [1, 'Mời em chọn một thẻ', 'Thẻ của em'],
  [2, 'Mời hai em chọn chung một thẻ', 'Thẻ chung của cả hai em'],
  [3, 'Mời ba em chọn chung một thẻ', 'Thẻ chung của cả ba em'],
] as const) {
  test(`it is said that the card is for all picked students (${turnSize})`, async ({ page }) => {
    await openResult(page, { 'Lớp 6A': twelve }, { settings: { turnSize } })
    await expect(result(page).cardStatus).toContainText(before)
    const title = await choose(page, 0)
    await expect(result(page).cardStatus).toContainText(`${after}: ${title}.`)
  })
}

for (const action of ['record', 'next'] as const) {
  test(`recording stores the card for all picked students and for nobody else (${action})`, async ({ page }) => {
    await openResult(page, { 'Lớp 6A': twelve }, three)
    const places = await picked(page)
    const title = await choose(page)
    await result(page)[action].click()
    await expect(result(page).root).toHaveCount(0)
    expect(await lastPerks(page)).toEqual(all(places, title))
    if (action === 'record') await expect(message(page)).toContainText(`với thẻ “${title}”`)
    else {
      await finish(page)
      await expect(result(page).cards).toHaveText(['Thẻ 1', 'Thẻ 2', 'Thẻ 3'])
    }
    await page.reload()
    expect(await lastPerks(page)).toEqual(all(places, title))
  })
}

test('a turn recorded without a choice counts and keeps the earlier card', async ({ page }) => {
  await openResult(page, { 'Lớp 6A': [{ name: 'Lê An', lastPerk: 'Tự lực' }] })
  await result(page).record.click()
  await expect(message(page)).toHaveText('Đã ghi nhận lượt của Lê An.')
  const [{ students }] = (await saved(page)).classes
  expect(students).toEqual([expect.objectContaining({ calledCount: 1, lastPerk: 'Tự lực' })])
})

for (const way of ['the button', 'Esc'] as const) {
  test(`closing with ${way} after a choice stores nothing, and the next result has new cards`, async ({ page }) => {
    await openResult(page, { 'Lớp 6A': twelve })
    const before = await saved(page)
    await choose(page)
    if (way === 'Esc') await page.keyboard.press('Escape')
    else await result(page).close.click()
    await expect(result(page).root).toHaveCount(0)
    expect(await saved(page)).toEqual(before)
    await stage(page).start.click()
    await finish(page)
    await expect(result(page).cards).toHaveText(['Thẻ 1', 'Thẻ 2', 'Thẻ 3'])
  })
}

test.describe('what is told and stored when something is in the way', () => {
  test('another window has given a different student a card: both are kept', async ({ page }) => {
    await openResult(page, { 'Lớp 6A': twelve })
    const [place] = await picked(page)
    const other = (place! + 1) % 12
    const title = await choose(page)
    const theirs = twelve.map((name, i) => (i === other ? { name, lastPerk: 'Cả lớp góp ý' } : name))
    await saveUnnoticed(page, withClasses({ 'Lớp 6A': theirs }))
    await result(page).record.click()
    await expect(message(page)).toContainText(`với thẻ “${title}”`)
    expect(await lastPerks(page)).toEqual({ [`s${place}`]: title, [`s${other}`]: 'Cả lớp góp ý' })
  })

  test('one of three has left the class: the card is named and stored for the others only', async ({ page }) => {
    await openResult(page, { 'Lớp 6A': twelve }, three)
    const [gone, ...left] = await picked(page)
    const title = await choose(page)
    const theirs = JSON.parse(withClasses({ 'Lớp 6A': twelve }, three))
    Object.assign(theirs.classes[0].students[gone!], { id: 'new', name: 'Trần Văn Sửa' })
    await saveUnnoticed(page, JSON.stringify(theirs))
    await result(page).record.click()
    const [recorded, notRecorded] = (await message(page).textContent())!.split('Không ghi nhận cho')
    expect(recorded).toContain(`với thẻ “${title}”`)
    expect(recorded).not.toMatch(new RegExp(`${twelve[gone!]}(?!\\d)`))
    expect(notRecorded).not.toContain(title)
    expect(await lastPerks(page)).toEqual(all(left, title))
  })

  test('the class is gone: no card is named or stored', async ({ page }) => {
    await openResult(page, { 'Lớp 6A': twelve, 'Lớp 7B': ['Vũ Chi'] })
    const title = await choose(page)
    const theirs = withClasses({ 'Lớp 7B': ['Vũ Chi'] })
    await saveUnnoticed(page, theirs)
    await result(page).record.click()
    await expect(message(page)).toContainText('không được ghi nhận')
    await expect(message(page)).not.toContainText(title)
    expect(await saved(page)).toEqual(JSON.parse(theirs))
  })

  test('the device refuses to save: the message does not name the card', async ({ page }) => {
    await openResult(page, { 'Lớp 6A': twelve })
    const title = await choose(page)
    await refuseWrites(page)
    await result(page).record.click()
    await expect(message(page)).toContainText('Không lưu được')
    await expect(message(page)).not.toContainText(title)
    expect(await lastPerks(page)).toEqual({})
  })
})

test.describe('the switch', () => {
  test('off, also after a reload and in another class: no cards and no text about them', async ({ page }) => {
    await openWithSaved(page, withClasses({ 'Lớp 6A': twelve }, { settings: { turnSeconds: 8 } }))
    await openDisplaySettings(page)
    await expect(drawer(page).perks).toHaveAttribute('aria-checked', 'true')
    await drawer(page).perks.click()
    await expect(drawer(page).perks).toHaveAttribute('aria-checked', 'false')
    expect((await saved(page)).settings.perks).toBe(false)
    await openResult(page, { 'Lớp 7B': twelve }, { settings: (await saved(page)).settings })
    await expect(result(page).cards).toHaveCount(0)
    await expect(result(page).root).not.toContainText(/thẻ/i)
    await page.keyboard.press('Tab')
    await expect(result(page).record).toBeFocused()
  })

  test('a change during a turn counts from the next one', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': twelve })
    await stage(page).start.click()
    await page.clock.runFor(1000)
    await openDisplaySettings(page)
    await drawer(page).perks.click()
    await drawer(page).close.click()
    await finish(page)
    await expect(result(page).cards).toHaveCount(3)
    await result(page).next.click()
    await finish(page)
    await expect(result(page).root).toBeVisible()
    await expect(result(page).cards).toHaveCount(0)
  })

  test('data from before cards existed, or with wrong values: cards are on and the rest is kept', async ({ page }) => {
    for (const wrong of [undefined, 5]) {
      const data = JSON.parse(withClasses({ 'Lớp 6A': [{ name: 'Lê An', calledCount: 4 }] }, { settings: { theme: 'dark' } }))
      data.settings.perks = wrong
      data.classes[0].students[0].lastPerk = wrong
      await openWithSaved(page, JSON.stringify(data))
      await expect(message(page)).toHaveCount(0)
      await openDisplaySettings(page)
      await expect(drawer(page).perks).toHaveAttribute('aria-checked', 'true')
      await drawer(page).light.click()
      const now = await saved(page)
      expect(now.settings).toMatchObject({ theme: 'light', perks: true })
      expect(now.classes[0].students).toEqual([expect.objectContaining({ name: 'Lê An', calledCount: 4, lastPerk: '' })])
    }
  })
})

test('keyboard: Tab and Enter choose, the focus stays, and the next Tab leads to recording', async ({ page }) => {
  await openResult(page, { 'Lớp 6A': twelve })
  const { cards, record } = result(page)
  await page.keyboard.press('Tab')
  await expect(cards.first()).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(cards.first()).toContainText('Đã chọn')
  await expect(cards.first()).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(record).toBeFocused()
})

test('screen reader: the choice is announced with its text, and each card has its state in its name', async ({ page }) => {
  await openResult(page, { 'Lớp 6A': twelve })
  // The area must exist before its text changes, otherwise the change is not announced.
  const area = (await result(page).cardStatus.elementHandle())!
  const title = await choose(page, 2)
  const { text } = PERKS.find((perk) => perk.title === title)!
  expect(await area.evaluate((element) => element.isConnected && element.textContent)).toContain(text)
  await expect(result(page).cards.nth(2)).toHaveAccessibleName(`Đã chọn ${title} ${text}`)
  await expect(result(page).cards.nth(0)).toHaveAccessibleName(/^Bỏ lỡ /)
  await expect(result(page).cards.nth(0)).toBeDisabled()
})

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`the cards turn over ${reducedMotion === 'reduce' ? 'without movement' : 'once'} (${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion })
    await openResult(page, { 'Lớp 6A': twelve })
    await choose(page)
    const names = await result(page).cards.evaluateAll((cards) =>
      cards.map((card) => {
        const { animationName, animationIterationCount } = getComputedStyle(card)
        return `${animationName} ${animationIterationCount}`
      }),
    )
    expect(names).toEqual(Array(3).fill(reducedMotion === 'reduce' ? 'none 1' : 'perk-open 1'))
  })
}

for (const [turnSize, width, height] of [
  [1, 1280, 720], [2, 1280, 720], [3, 1280, 720], [2, 1366, 650], [2, 1536, 730], [3, 1536, 730],
] as const) {
  test(`at ${width} x ${height} the controls stay in view, and with a usual font everything is (${turnSize})`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    const names35 = Array(turnSize).fill('Trần Lê Nguyễn Phương Quỳnh Anh Thư')
    await openResult(page, { 'Lớp 6A': names35 }, { settings: { turnSize } })
    const { root, names, cards } = result(page)
    const check = async () => {
      for (const control of await root.locator('.buttons button').all()) await expect(control).toBeInViewport({ ratio: 0.99 })
      // The widest system font known, DejaVu Sans on Linux, needs up to 89 px more.
      expect(await root.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeLessThan(height / 7)
    }
    await check()
    await cards.first().click()
    await expect(cards.first()).toContainText('Đã chọn')
    // The cards are random; the longest text on each is the hardest case.
    const longest = PERKS.map(({ text }) => text).sort((a, b) => b.length - a.length)[0]!
    await cards.locator('> span:last-child').evaluateAll((texts, longest) => texts.forEach((text) => (text.textContent = longest)), longest)
    await check()
    expect(await names.first().evaluate((name) => parseFloat(getComputedStyle(name).fontSize))).toBeGreaterThanOrEqual(48)
  })
}
