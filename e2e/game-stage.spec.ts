import { expect, test, type Locator, type Page } from '@playwright/test'
import { STORAGE_KEY } from '../src/storage'
import {
  card, classTab, drawer, lobby, lobbyClass, message, openDisplaySettings, openStage, openWithSaved, result, saved, stage, withClasses,
} from './helpers'

const twelve = Array.from({ length: 12 }, (_, i) => `Trần Văn Em${i + 1}`)
const absent = (name: string) => ({ name, absent: true })
const run = (page: Page, ms: number) => page.clock.runFor(ms)
const width = (page: Page) =>
  stage(page).progress.evaluate((line) => line.getBoundingClientRect().width / innerWidth)

/** Chooses students for the next turn in the settings, which are open. */
async function designate(page: Page, ...places: number[]) {
  await classTab(page).designation.click()
  for (const i of places) await classTab(page).designate.nth(i).click()
}

/** Counts the animation frames the page asks for from now on. */
async function countFrames(page: Page) {
  await page.evaluate(() => {
    const original = window.requestAnimationFrame
    Object.assign(window, { frames: 0 })
    window.requestAnimationFrame = (callback) => {
      ;(window as any).frames++
      return original(callback)
    }
  })
  return () => page.evaluate(() => (window as any).frames as number)
}

test.describe('lobby and stage', () => {
  test('one card for the wheel, and nothing about other games', async ({ page }) => {
    await page.goto('/')
    const cards = page.locator('.games li')
    await expect(cards).toHaveCount(1)
    await expect(cards).toContainText('01 · May rủi')
    await expect(cards).toContainText('Vòng quay gọi tên')
    await expect(cards).toContainText('kim dừng ở ô nào thì mời em đó')
    await expect(cards.locator('svg')).toBeVisible()
    await expect(page.locator('.games')).not.toContainText(/sắp|chưa/i)
  })

  test('a card opens the stage without a turn, and the way back leads to the card', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': [absent('Lê An'), ...twelve.slice(1)] }, { called: { 'Lớp 6A': [3] } })
    await expect(page.getByRole('heading', { level: 1, name: '1. Vòng quay gọi tên' })).toBeVisible()
    await expect(stage(page).root).toContainText('Lớp 6A · Có thể gọi 10/12 em (vắng 1)')
    await expect(stage(page).picture).toHaveAccessibleName('Vòng quay gọi tên: 10 em')
    await expect(stage(page).start).toBeFocused()
    const before = await stage(page).picture.screenshot()
    await run(page, 9000)
    expect((await stage(page).picture.screenshot()).equals(before)).toBe(true)
    await expect(result(page).root).toHaveCount(0)
    await stage(page).back.click()
    await expect(stage(page).root).toHaveCount(0)
    await expect(card(page)).toBeFocused()
  })

  test('a double click on the card starts nothing', async ({ page }) => {
    // At this size the start button lies under the card.
    await page.setViewportSize({ width: 320, height: 900 })
    await openStage(page, { 'Lớp 6A': twelve })
    const target = (await stage(page).start.boundingBox())!
    await stage(page).back.click()
    await card(page).evaluate((element, y) => {
      element.style.cssText = `position: fixed; left: 0; top: ${y}px; height: 60px; overflow: hidden`
    }, target.y)
    await page.mouse.dblclick(target.x + target.width / 2, target.y + target.height / 2)
    await expect(stage(page).start).toBeVisible()
    await expect(stage(page).banner).toBeEmpty()
  })

  test('a held Enter key on the card opens the stage and starts nothing', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': twelve })
    await stage(page).back.click()
    await expect(card(page)).toBeFocused()
    for (let i = 0; i < 5; i++) await page.keyboard.down('Enter')
    await expect(stage(page).start).toBeFocused()
    await expect(stage(page).banner).toBeEmpty()
    await page.keyboard.up('Enter')
    await page.keyboard.press('Enter')
    await expect(stage(page).banner).not.toBeEmpty()
  })

  test('a held Enter key still makes empty lines in the name list', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': twelve })
    await lobby(page).settings.click()
    await classTab(page).names.fill('')
    for (let i = 0; i < 3; i++) await page.keyboard.down('Enter')
    await expect(classTab(page).names).toHaveValue('\n\n\n')
  })

  test('the theme can be changed during a turn', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': twelve })
    await stage(page).start.click()
    await run(page, 4000)
    const picture = () => page.locator('.picture canvas').evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL())
    const before = await picture()
    await lobby(page).theme.click()
    await run(page, 100)
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    const dark = await picture()
    expect(dark).not.toBe(before)
    // In the settings the turn stands still, but the picture follows.
    await openDisplaySettings(page)
    await drawer(page).light.click()
    await expect.poll(picture).not.toBe(dark)
    await drawer(page).close.click()
    await run(page, 4200)
    await expect(result(page).root).toBeVisible()
  })
})

test.describe('a turn', () => {
  test('runs from the button to the result, with texts and a line that shows the progress', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': twelve })
    const { start, banner } = stage(page)
    expect(await width(page)).toBe(0)
    await start.click()
    await expect(start).toHaveCount(0)
    await expect(banner).toHaveText('Vòng quay đang chạy…')
    const calm = await banner.evaluate((element) => getComputedStyle(element).backgroundColor)
    await run(page, 4000)
    expect(Math.abs((await width(page)) - 0.5)).toBeLessThan(0.01)
    await run(page, 1000)
    await expect(banner).toHaveText('Chậm dần… Ai đây?')
    expect(await banner.evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe(calm)
    await run(page, 1900)
    await expect(banner).toHaveText(/^Kim dừng ở Trần Văn Em\d+!$/)
    const name = (await banner.textContent())!.slice('Kim dừng ở '.length, -1)
    await expect(result(page).root).toHaveCount(0)
    await run(page, 1200)
    await expect(result(page).names).toHaveCount(1)
    await expect(result(page).names).toContainText(name)
    expect(await width(page)).toBe(1)
  })

  for (const seconds of [8, 15, 20] as const) {
    test(`lasts ${seconds} seconds when that is chosen, with story points in proportion`, async ({ page }) => {
      await openStage(page, { 'Lớp 6A': twelve }, { settings: { turnSeconds: seconds === 8 ? 15 : 8 } })
      await stage(page).back.click()
      await openDisplaySettings(page)
      await drawer(page).turnSeconds(seconds).check()
      await drawer(page).close.click()
      await card(page).click()
      await stage(page).start.click()
      await run(page, seconds * 500)
      await expect(stage(page).banner).not.toContainText('Chậm dần')
      await run(page, seconds * 100)
      await expect(stage(page).banner).toContainText('Chậm dần')
      await run(page, seconds * 400 - 150)
      await expect(result(page).root).toHaveCount(0)
      await run(page, 350)
      await expect(result(page).root).toBeVisible()
      await page.reload()
      await openDisplaySettings(page)
      await expect(drawer(page).turnSeconds(seconds)).toBeChecked()
    })
  }

  test('data without a turn length, or with a wrong one, gets 15 seconds and keeps the rest', async ({ page }) => {
    for (const turnSeconds of [undefined, 5]) {
      await openWithSaved(page, withClasses({ 'Lớp 6A': twelve }, { settings: { theme: 'dark', turnSeconds: turnSeconds as 8 } }))
      await expect(lobby(page).theme).toHaveAttribute('aria-pressed', 'true')
      await openDisplaySettings(page)
      await expect(drawer(page).turnSeconds(15)).toBeChecked()
      await drawer(page).close.click()
    }
  })

  test('a second start does nothing: one turn, one result', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': twelve })
    await stage(page).start.dblclick()
    await run(page, 3000)
    const before = await width(page)
    await page.keyboard.press('Space')
    await run(page, 100)
    expect(await width(page)).toBeGreaterThan(before)
    await run(page, 5000)
    await expect(result(page).root).toHaveCount(1)
    await result(page).close.click()
    await run(page, 9000)
    await expect(result(page).root).toHaveCount(0)
    await expect(stage(page).start).toBeVisible()
  })

  test('ends on the designated student', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': twelve })
    for (const place of [6, 0]) {
      await lobby(page).settings.click()
      await designate(page, place)
      await drawer(page).close.click()
      await expect(stage(page).root).not.toContainText(`Em${place + 1}`)
      await stage(page).start.click()
      await run(page, 8100)
      await expect(result(page).names).toHaveText(`Số ${place + 1} Trần Văn Em${place + 1}`)
      await expect(stage(page).live).toHaveText(`${place + 1}. Trần Văn Em${place + 1}`)
      await result(page).close.click()
    }
  })
})

test.describe('cancel', () => {
  for (const [moment, ms] of [['middle', 3000], ['last moment', 7950]] as const) {
    test(`leaving in the ${moment} records nothing and keeps the designation`, async ({ page }) => {
      await openStage(page, { 'Lớp 6A': twelve })
      const before = await saved(page)
      await lobby(page).settings.click()
      await designate(page, 4)
      await drawer(page).close.click()
      await stage(page).start.click()
      await run(page, ms)
      await expect(result(page).root).toHaveCount(0)
      const frames = await countFrames(page)
      await stage(page).back.click()
      await run(page, 9000)
      expect(await frames()).toBe(0)
      await expect(result(page).root).toHaveCount(0)
      await expect(card(page)).toBeVisible()
      expect(await saved(page)).toEqual(before)
      await lobby(page).settings.click()
      await expect(classTab(page).designation).toContainText('Đã chọn 1/1')
    })
  }

  test('a reload during a turn records nothing', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': twelve })
    const before = await saved(page)
    await stage(page).start.click()
    await run(page, 7500)
    await page.reload()
    await expect(card(page)).toBeVisible()
    expect(await saved(page)).toEqual(before)
  })

  test('no frames after the end of a turn, and no listeners after the stage', async ({ page }) => {
    await page.addInitScript(() => {
      const count = { listeners: 0, observers: 0 }
      Object.assign(window, { count })
      for (const target of [window, document, MediaQueryList.prototype]) {
        const { addEventListener: add, removeEventListener: remove } = target
        target.addEventListener = function (this: any, ...args: [any, any]) {
          count.listeners++
          add.apply(this ?? window, args)
        }
        target.removeEventListener = function (this: any, ...args: [any, any]) {
          count.listeners--
          remove.apply(this ?? window, args)
        }
      }
      const { observe, disconnect } = ResizeObserver.prototype
      ResizeObserver.prototype.observe = function (...args) {
        count.observers++
        observe.apply(this, args)
      }
      ResizeObserver.prototype.disconnect = function () {
        count.observers--
        disconnect.apply(this)
      }
    })
    const count = () => page.evaluate(() => (window as any).count)
    await openStage(page, { 'Lớp 6A': twelve })
    await stage(page).back.click()
    await expect(card(page)).toBeVisible()
    const before = await count()
    expect(before.observers).toBe(0)
    await card(page).click()
    expect((await count()).observers).toBe(1)
    expect((await count()).listeners).toBeGreaterThan(before.listeners)
    await stage(page).start.click()
    await run(page, 8100)
    await expect(result(page).root).toBeVisible()
    const frames = await countFrames(page)
    await run(page, 3000)
    expect(await frames()).toBe(0)
    await result(page).next.click()
    await run(page, 1000)
    expect(await frames()).toBeGreaterThan(30)
    await stage(page).back.click()
    await expect(card(page)).toBeVisible()
    expect(await count()).toEqual(before)
  })
})

test.describe('changes during a turn', () => {
  test('settings and attendance count from the next turn', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': twelve })
    await lobby(page).settings.click()
    await designate(page, 4)
    await drawer(page).close.click()
    await stage(page).start.click()
    await run(page, 2000)
    await lobby(page).settings.click()
    await classTab(page).students.nth(4).click()
    await drawer(page).displayTab.click()
    await drawer(page).turnSize(3).check()
    await drawer(page).turnSeconds(20).check()
    await drawer(page).noRepeat.click()
    await drawer(page).close.click()
    await run(page, 5800)
    await expect(result(page).root).toHaveCount(0)
    await run(page, 400)
    await expect(result(page).names).toHaveText('Số 5 Trần Văn Em5')
    await result(page).next.click()
    // Recorded with the no-repeat of its start.
    expect((await saved(page)).classes[0].calledIds).toEqual(['s4'])
    await run(page, 19_000)
    await expect(result(page).root).toHaveCount(0)
    await run(page, 1200)
    await expect(result(page).names).toHaveCount(3)
    await expect(result(page).root).not.toContainText('Em5')
  })

  test('another class cancels the turn', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': twelve, 'Lớp 7B': ['Vũ Chi', 'Đỗ Dung'] })
    const { classes } = await saved(page)
    await stage(page).start.click()
    await run(page, 2000)
    await lobby(page).settings.click()
    await classTab(page).select.selectOption('Lớp 7B')
    await expect(message(page)).toContainText('đã bị hủy')
    await expect(message(page)).toContainText('Lớp 7B')
    await drawer(page).close.click()
    await expect(stage(page).picture).toHaveAccessibleName(/: 2 em$/)
    await run(page, 9000)
    await expect(result(page).root).toHaveCount(0)
    await expect(stage(page).start).toBeVisible()
    expect((await saved(page)).classes).toEqual(classes)
  })

  test('a class deleted in another window cancels the turn', async ({ page, context }) => {
    await openStage(page, { 'Lớp 6A': twelve, 'Lớp 7B': ['Vũ Chi', 'Đỗ Dung'] })
    await stage(page).start.click()
    await run(page, 2000)
    const other = await context.newPage()
    await other.goto('/')
    await other.evaluate(([key, value]) => localStorage.setItem(key!, value!), [
      STORAGE_KEY,
      withClasses({ 'Lớp 7B': ['Vũ Chi', 'Đỗ Dung'] }),
    ])
    await expect(message(page)).toContainText('đã bị xóa ở một cửa sổ khác')
    await run(page, 7000)
    await expect(result(page).root).toHaveCount(0)
    await expect(stage(page).root).toContainText('Lớp 7B')
    await expect(stage(page).start).toBeVisible()
  })

  test('the turn stands still while the settings are open', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': twelve })
    await stage(page).start.click()
    await run(page, 4000)
    await lobby(page).settings.click()
    await run(page, 60_000)
    await expect(result(page).root).toHaveCount(0)
    await drawer(page).close.click()
    expect(Math.abs((await width(page)) - 0.5)).toBeLessThan(0.02)
    await run(page, 3800)
    await expect(result(page).root).toHaveCount(0)
    await run(page, 400)
    await expect(result(page).root).toBeVisible()
  })

  test('the turn stands still while the page is hidden', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': twelve })
    await stage(page).start.click()
    await run(page, 4000)
    // Like a hidden page: a minute passes and the browser sends one frame at the end of it.
    await page.clock.fastForward(60_000)
    await run(page, 100)
    await expect(result(page).root).toHaveCount(0)
    expect(await width(page)).toBeLessThan(0.56)
    await run(page, 4000)
    await expect(result(page).root).toBeVisible()
  })
})

test.describe('Space', () => {
  test('starts exactly one turn on a new stage, after a click beside the controls, and after a result', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': twelve })
    await page.keyboard.press('Space')
    await expect(stage(page).start).toHaveCount(0)
    await run(page, 8100)
    await expect(result(page).root).toHaveCount(1)
    await page.keyboard.press('Escape')
    await expect(stage(page).start).toBeFocused()
    await page.keyboard.press('Space')
    await expect(stage(page).start).toHaveCount(0)
    await run(page, 8100)
    await result(page).close.click()
    await page.getByRole('heading', { level: 1 }).click()
    await expect(stage(page).start).not.toBeFocused()
    await page.keyboard.press('Space')
    await expect(stage(page).start).toHaveCount(0)
  })

  test('does nothing in the lobby', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': twelve })
    await stage(page).back.click()
    await page.getByRole('heading', { level: 1 }).click()
    await page.keyboard.press('Space')
    await run(page, 9000)
    await expect(result(page).root).toHaveCount(0)
    await expect(card(page)).toBeVisible()
  })

  test('keeps its meaning in the settings', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': twelve })
    await lobby(page).settings.click()
    await classTab(page).names.focus()
    await page.keyboard.press('Control+End')
    await page.keyboard.press('Space')
    expect(await classTab(page).names.inputValue()).toMatch(/ /)
    expect((await classTab(page).names.inputValue()).length).toBe(twelve.join('\n').length + 1)
    await drawer(page).displayTab.click()
    await drawer(page).turnSize(2).focus()
    await page.keyboard.press('Space')
    await expect(drawer(page).turnSize(2)).toBeChecked()
    await drawer(page).root.getByRole('heading').click() // no control has the focus
    await page.keyboard.press('Space')
    await expect(stage(page).banner).toBeEmpty()
    await drawer(page).close.click()
    await expect(stage(page).start).toBeVisible()
  })

  test('belongs to another control that has the focus', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': twelve })
    await lobby(page).theme.focus()
    await page.keyboard.press('Space')
    await expect(lobby(page).theme).toHaveAttribute('aria-pressed', 'true')
    await expect(stage(page).start).toBeVisible()
  })

  test('changes nothing while a result is open', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': twelve })
    const before = await saved(page)
    await stage(page).start.click()
    await run(page, 8100)
    await expect(result(page).root).toBeVisible()
    await page.keyboard.press('Space')
    await run(page, 9000)
    await expect(result(page).root).toHaveCount(1)
    expect(await saved(page)).toEqual(before)
  })
})

test('nobody can be picked: no game, the reason, and the class settings', async ({ page }) => {
  await openStage(
    page,
    { called: ['Lê An', absent('Vũ Chi')], absent: [absent('Lê An')], empty: [] },
    { called: { called: [0] } },
  )
  // The display tab was used last.
  await lobby(page).settings.click()
  await drawer(page).displayTab.click()
  await drawer(page).close.click()
  for (const [name, reason] of [
    ['called', 'Hãy đặt lại danh sách đã gọi'],
    ['absent', 'Hãy sửa điểm danh'],
    ['empty', 'Hãy nhập danh sách'],
  ] as const) {
    await stage(page).back.click()
    await lobbyClass(page).selectOption(name)
    await card(page).click()
    await expect(stage(page).root.locator('.nobody')).toContainText(reason)
    await expect(stage(page).picture).toHaveCount(0)
    await stage(page).start.click()
    await expect(message(page)).toContainText(reason)
    await expect(classTab(page).names).toBeVisible()
    await expect(stage(page).banner).toBeEmpty()
    await drawer(page).displayTab.click()
    await drawer(page).close.click()
  }
})

test.describe('reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })
  test('the picture changes only with the story text, and ends on the picked student', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': twelve })
    await stage(page).start.click()
    const pictures: [string, string][] = []
    const names = new Set<string>()
    for (let i = 0; i < 19; i++) {
      await run(page, 400)
      const picture = await stage(page).picture.evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL())
      const text = (await stage(page).banner.textContent())!
      pictures.push([text, picture])
      // Nobody is named before the wheel has stopped.
      if (!text.startsWith('Kim dừng')) names.add((await stage(page).live.textContent())!)
    }
    expect(new Set(pictures.map(([text]) => text)).size).toBe(3)
    expect(new Set(pictures.map(([, picture]) => picture)).size).toBe(3)
    expect(new Set(pictures.map((pair) => pair.join())).size).toBe(3)
    expect([...names]).toEqual([''])
    const live = (await stage(page).live.textContent())!
    await run(page, 600)
    await expect(result(page).names).toContainText(live.split('. ')[1]!)
  })
})

test.describe('layout', () => {
  const long = ['Nguyễn Phan Hoàng Gia Bảo Long Thành Đạt', 'W'.repeat(70), 'Nguyễn Hoàng Phương Quỳnh']
  const sixty = Array.from({ length: 60 }, (_, i) => long[i % 3]!)
  /** Elements of the stage that lie partly outside the viewport, or hold more than they show. */
  const cut = (page: Page) =>
    page.evaluate(() =>
      [...document.querySelectorAll('.stage *, .result, .result *')]
        .filter((element) => {
          if (element.matches('svg *, .progress, .unseen')) return false
          const box = element.getBoundingClientRect()
          const inResult = element.closest('.result') !== null
          return (
            box.width > 0 &&
            box.height > 0 &&
            (box.left < -0.5 || box.right > innerWidth + 0.5 ||
              (!inResult && (box.top < -0.5 || box.bottom > innerHeight + 0.5)) ||
              element.scrollWidth > Math.max(element.clientWidth, 1) + 1)
          )
        })
        .map((element) => {
          const { left, top, right, bottom } = element.getBoundingClientRect()
          return `${element.tagName}.${element.className} ${[left, top, right, bottom].map(Math.round)} ${element.scrollWidth}/${element.clientWidth}`
        }),
    )
  for (const [w, h] of [[320, 640], [568, 320], [1280, 720], [1920, 1080]] as const) {
    test(`nothing is cut off at ${w} x ${h}, before, during and after a turn`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h })
      await openStage(page, { ['Lớp ' + 'M'.repeat(20)]: sixty }, { settings: { turnSize: 3 } })
      expect(await cut(page)).toEqual([])
      expect((await stage(page).picture.boundingBox())!.height).toBeGreaterThan(200)
      await lobby(page).settings.click()
      await designate(page, 0, 1, 2)
      await drawer(page).close.click()
      await stage(page).start.click()
      const seen = new Set<string>()
      for (let i = 0; i < 26; i++) {
        await run(page, 300)
        expect(await cut(page)).toEqual([])
        seen.add((await stage(page).live.textContent())!)
      }
      expect(seen.size).toBeGreaterThan(5)
      await run(page, 500)
      await expect(result(page).names).toHaveCount(3)
      expect(await cut(page)).toEqual([])
      const { cards, record, next, close } = result(page)
      const canBeReached = async (controls: Locator[]) => {
        for (const control of controls) {
          await control.scrollIntoViewIfNeeded()
          await expect(control).toBeInViewport({ ratio: 0.99 }) // cards can end on part of a pixel
        }
      }
      await canBeReached([...(await cards.all()), record, next, close])
      await cards.first().click()
      await expect(cards.first()).toContainText('Đã chọn')
      await cards.first().evaluate((card) => Promise.all(card.getAnimations().map(({ finished }) => finished)))
      expect(await cut(page)).toEqual([])
      await canBeReached([...(await cards.all()), record, next, close])
      const size = await result(page).names.first().evaluate((name) => parseFloat(getComputedStyle(name).fontSize))
      if (w >= 1280) expect(size).toBeGreaterThanOrEqual(48)
    })
  }

  test('with 200% text at 320 px everything stays inside the width, and the result starts at its top', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await openStage(page, { 'Lớp 6A': sixty.filter((name) => !name.startsWith('W')) }, { settings: { turnSize: 3 } })
    await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
    const outside = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('.stage *')]
          .filter((element) => {
            const { left, right } = element.getBoundingClientRect()
            return !element.matches('svg *, .progress') && right > left && (left < -0.5 || right > innerWidth + 0.5)
          })
          .map((element) => `${element.tagName}.${element.className}`),
      )
    expect(await outside()).toEqual([])
    await stage(page).start.click()
    await run(page, 2000)
    expect(await outside()).toEqual([])
    await run(page, 6200)
    await expect(result(page).root.getByText('Mời ba em lên bảng')).toBeInViewport()
    expect(await outside()).toEqual([])
  })

  for (const [w, h] of [[1280, 720], [1920, 1080]] as const) {
    test(`the live name and the result are large at ${w} px`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h })
      await openStage(page, { 'Lớp 6A': Array(35).fill('Nguyễn Hoàng Phương Quỳnh') })
      await stage(page).start.click()
      await run(page, 1000)
      const sizeOf = (element: Element) => parseFloat(getComputedStyle(element).fontSize)
      expect(await stage(page).live.evaluate(sizeOf)).toBeGreaterThanOrEqual(40)
      await run(page, 7100)
      expect(await result(page).names.evaluate(sizeOf)).toBeGreaterThanOrEqual(48)
    })
  }
})
