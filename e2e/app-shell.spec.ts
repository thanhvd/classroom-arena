import { expect, test } from '@playwright/test'
import { PRODUCT_NAME } from '../src/product'
import {
  classTab, drawer, fillStorage, lobby, message, openDisplaySettings, refuseFullscreen,
} from './helpers'

test('opens on the lobby with name and controls', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(PRODUCT_NAME)
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi')
  await expect(page.getByRole('heading', { level: 1, name: PRODUCT_NAME })).toBeVisible()
  const { theme, sound, fullscreen, settings } = lobby(page)
  await expect(theme).toBeVisible()
  await expect(sound).toBeVisible()
  await expect(fullscreen).toBeVisible()
  await expect(settings).toBeVisible()
})

test('a reload closes the drawer', async ({ page }) => {
  await page.goto('/')
  await lobby(page).settings.click()
  await expect(drawer(page).root).toBeVisible()
  await page.reload()
  await expect(lobby(page).settings).toBeVisible()
  await expect(drawer(page).root).toHaveCount(0)
})

test('opening the drawer moves focus to its close button', async ({ page }) => {
  await page.goto('/')
  await lobby(page).settings.click()
  await expect(drawer(page).close).toBeFocused()
})

// At these widths the second click lands on a theme option, the close button and the backdrop.
for (const [width, pause] of [[320, 350], [1024, 350], [1920, 80]] as const) {
  for (const input of ['mouse', 'touch'] as const) {
    test(`a double click (${input}) on settings leaves the drawer open at ${width} px`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width, height: 800 }, hasTouch: true })
      const page = await context.newPage()
      await page.goto('/')
      await openDisplaySettings(page) // so that this tab opens again
      await drawer(page).close.click()
      const box = (await lobby(page).settings.boundingBox())!
      const [x, y] = [box.x + box.width - 10, box.y + 6]
      if (input === 'touch') {
        // Chromium counts touches more than about 400 ms apart as two single ones. With times of their own
        // they are a double tap on a busy computer too.
        const cdp = await context.newCDPSession(page)
        const start = Date.now() / 1000
        for (const at of [0, 0.15]) {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }], timestamp: start + at })
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: start + at + 0.03 })
          await expect(drawer(page).root).toBeVisible()
        }
      } else {
        for (const clickCount of [1, 2]) {
          await page.mouse.move(x, y)
          await page.mouse.down({ clickCount })
          await page.mouse.up({ clickCount })
          await page.waitForTimeout(pause)
        }
      }
      await expect(drawer(page).root).toBeVisible()
      await expect(drawer(page).close).toBeFocused()
      await expect(drawer(page).light).toBeChecked()
      // The next click counts again.
      await drawer(page).dark.click()
      await expect(drawer(page).dark).toBeChecked()
      await drawer(page).close.click()
      await expect(drawer(page).root).toHaveCount(0)
      await context.close()
    })
  }
}

test('the page behind the drawer is blocked', async ({ page }) => {
  await page.goto('/')
  await openDisplaySettings(page)
  await expect(page.locator('main')).toHaveAttribute('inert')
  const visited = new Set<string>()
  for (const key of ['Tab', 'Shift+Tab']) {
    for (let i = 0; i < 16; i++) {
      await page.keyboard.press(key)
      const [place, name] = await page.evaluate(() => {
        const active = document.activeElement!
        return [active.closest('main') ? 'behind' : 'ok', active.getAttribute('role') ?? active.tagName]
      })
      expect(place).toBe('ok')
      visited.add(name!)
    }
  }
  expect([...visited]).toEqual(expect.arrayContaining(['BUTTON', 'INPUT', 'switch']))
})

test('Esc closes the drawer and returns focus', async ({ page }) => {
  await page.goto('/')
  await lobby(page).settings.click()
  await page.keyboard.press('Escape')
  await expect(drawer(page).root).toHaveCount(0)
  await expect(lobby(page).settings).toBeFocused()
})

test('a click on the backdrop closes the drawer and does not reach the page', async ({ page }) => {
  // At this width the theme control is under the backdrop and not under the drawer.
  await page.setViewportSize({ width: 1280, height: 700 })
  await page.goto('/')
  const box = (await lobby(page).theme.boundingBox())!
  await lobby(page).settings.click()
  await expect.poll(async () => (await drawer(page).root.boundingBox())!.x).toBe(1280 - 448) // has stopped
  expect(box.x + box.width).toBeLessThan(1280 - 448)
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await expect(drawer(page).root).toHaveCount(0)
  await expect(lobby(page).settings).toBeFocused()
  await expect(lobby(page).theme).toHaveAttribute('aria-pressed', 'false')
})

test('the close button closes the drawer and returns focus', async ({ page }) => {
  await page.goto('/')
  await lobby(page).settings.click()
  await drawer(page).close.click()
  await expect(drawer(page).root).toHaveCount(0)
  await expect(lobby(page).settings).toBeFocused()
})

test('a message shows above the open drawer and is announced without moving focus', async ({ page }) => {
  await refuseFullscreen(page)
  await page.goto('/')
  await openDisplaySettings(page)
  // Exists before the message does, is polite, and lies outside everything inert or modal.
  const area = page.getByRole('status')
  await expect(area).toBeAttached()
  expect(await area.evaluate((element) => element.closest('[inert], [aria-hidden], [role=dialog]'))).toBeNull()
  await expect(page.locator('[aria-modal]')).toHaveCount(0)

  await drawer(page).fullscreen.click()
  await expect(message(page)).toBeVisible()
  await expect(drawer(page).fullscreen).toBeFocused()
  const onTop = await message(page).evaluate((element) => {
    element.parentElement!.style.pointerEvents = 'auto' // so that elementFromPoint can see it
    const box = element.getBoundingClientRect()
    return {
      visible: document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) === element,
      right: innerWidth - box.right,
      bottom: innerHeight - box.bottom,
    }
  })
  expect(onTop.visible).toBe(true)
  expect(onTop.right).toBeLessThanOrEqual(24)
  expect(onTop.bottom).toBeLessThanOrEqual(24)
})

test('a new message replaces the old one and gets its full display time', async ({ page }) => {
  await refuseFullscreen(page)
  await page.clock.install({ time: new Date(2026, 11, 25, 8) })
  await page.goto('/')
  await page.clock.pauseAt(new Date(2026, 11, 25, 9)) // from here on only the test moves time
  await fillStorage(page)
  await lobby(page).fullscreen.click()
  await expect(message(page)).toContainText('toàn màn hình')
  await page.clock.runFor(6000)
  await lobby(page).theme.click()
  await expect(message(page)).toHaveCount(1)
  await expect(message(page)).toContainText('Không lưu được')
  await page.clock.runFor(7900) // the first message would have ended long before
  await expect(message(page)).toContainText('Không lưu được')
  await page.clock.runFor(200)
  await expect(message(page)).toHaveCount(0)
})

test('at 320 px every control lies inside the viewport and has a name', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/')
  const check = async (scope: string, count: number) => {
    const controls = page.locator(scope).locator('button, input:not([hidden]), select, textarea, a[href], [tabindex]')
    await expect(controls).toHaveCount(count)
    for (const control of await controls.all()) {
      await expect(control).toHaveAccessibleName(/\S/)
      await expect
        .poll(async () => {
          const box = (await control.boundingBox())!
          return box.x >= 0 && box.x + box.width <= 320
        })
        .toBe(true)
    }
    const widths = await page.evaluate(() =>
      [document.documentElement, ...document.querySelectorAll('.drawer, .drawer-body')].map(
        (element) => element.scrollWidth,
      ),
    )
    expect(Math.max(...widths)).toBeLessThanOrEqual(320)
  }
  await check('main', 18) // class selector, 3 turn sizes, theme, sound, fullscreen, settings, 10 games
  await lobby(page).settings.click()
  await classTab(page).designation.click()
  // Close, 3 tabs, class selector and 3 buttons, name list and 3 buttons, 35 students, everyone
  // present; designation: 35 students and cancel; reset of the called list; score file. The titles of
  // name list, attendance and called list take the focus.
  await check('[role=dialog]', 89)
  await drawer(page).questionTab.click()
  await check('[role=dialog]', 16) // close, 3 tabs, 3 fields, add, file, title that takes the focus, samples, 5 to delete
  await drawer(page).displayTab.click()
  // Close, 3 tabs, 2 themes, fullscreen, 3 text sizes, margin; sound, voice, shake, flash, motion;
  // 3 turn sizes, 3 lengths, no-repeat, cards, 3 answer times.
  await check('[role=dialog]', 27)
})

test('at 320 px with 200% text the drawer options and the switch stay visible', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/')
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
  await openDisplaySettings(page)
  await expect.poll(async () => (await drawer(page).root.boundingBox())!.x).toBe(0)
  const cut = await drawer(page).root.evaluate((root) => {
    const sideways = [root, ...root.querySelectorAll('*')]
      .filter((element) => element.clientWidth > 0 && element.scrollWidth > element.clientWidth)
      .map((element) => element.className)
    const outside = [...root.querySelectorAll('.option, .option input, .switch-label, .switch-track')]
      .filter((element) => {
        const box = element.getBoundingClientRect()
        const frame = element.closest('.group')!.getBoundingClientRect()
        return box.left < frame.left || box.right > frame.right || box.bottom > frame.bottom
      })
      .map((element) => element.className)
    return { sideways, outside }
  })
  expect(cut).toEqual({ sideways: [], outside: [] })
})

test('with forced colors the fullscreen switch looks different on and off', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto('/')
  await openDisplaySettings(page)
  const track = drawer(page).fullscreen.locator('.switch-track')
  const off = await track.screenshot({ animations: 'disabled' })
  await drawer(page).fullscreen.evaluate((element) => element.setAttribute('aria-checked', 'true'))
  const on = await track.screenshot({ animations: 'disabled' })
  expect(on.equals(off)).toBe(false)
})

test('with forced colors an active toolbar button looks different', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto('/')
  const { theme } = lobby(page)
  const off = await theme.screenshot({ animations: 'disabled' })
  await theme.evaluate((element) => element.setAttribute('aria-pressed', 'true'))
  const on = await theme.screenshot({ animations: 'disabled' })
  expect(on.equals(off)).toBe(false)
})

test('icon-only controls have a Vietnamese name', async ({ page }) => {
  await page.goto('/')
  const { theme, fullscreen, settings } = lobby(page)
  await expect(theme).toHaveAccessibleName('Dùng giao diện tối')
  await expect(fullscreen).toHaveAccessibleName('Mở toàn màn hình')
  await settings.click()
  await expect(drawer(page).close).toHaveAccessibleName('Đóng cài đặt')
})

test('the page can be enlarged with a pinch', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 400, height: 700 },
    isMobile: true,
    hasTouch: true,
  })
  const page = await context.newPage()
  await page.goto('/')
  const session = await context.newCDPSession(page)
  await session.send('Input.synthesizePinchGesture', { x: 200, y: 350, scaleFactor: 2 })
  await expect.poll(() => page.evaluate(() => visualViewport!.scale)).toBeGreaterThan(1.5)
  await context.close()
})

test('zoom keys and Ctrl with the wheel are left to the browser', async ({ page }) => {
  await page.goto('/')
  const blocked = await page.evaluate(() =>
    [
      new KeyboardEvent('keydown', { key: '+', ctrlKey: true, bubbles: true, cancelable: true }),
      new WheelEvent('wheel', { deltaY: -100, ctrlKey: true, bubbles: true, cancelable: true }),
    ].some((event) => !document.body.dispatchEvent(event)),
  )
  expect(blocked).toBe(false)
})

test('the drawer opens on the last tab of this visit, and on the class tab after a reload', async ({ page }) => {
  await page.goto('/')
  await lobby(page).settings.click()
  const { classTab: first, displayTab, light, close } = drawer(page)
  await expect(first).toHaveAttribute('aria-selected', 'true')
  await expect(classTab(page).names).toBeVisible()
  await displayTab.click()
  await expect(displayTab).toHaveAttribute('aria-selected', 'true')
  await expect(first).toHaveAttribute('aria-selected', 'false')
  await close.click()
  await lobby(page).settings.click()
  await expect(light).toBeVisible()
  await expect(classTab(page).names).toHaveCount(0)
  await page.reload()
  await lobby(page).settings.click()
  await expect(classTab(page).names).toBeVisible()
})

test('another tab starts at its top, with the pointer and with an arrow key', async ({ page }) => {
  await page.goto('/')
  await lobby(page).settings.click()
  const { classTab: first, questionTab, displayTab } = drawer(page)
  const body = page.locator('.drawer-body')
  const place = () => body.evaluate((element) => element.scrollTop)
  const toEnd = async () => {
    await body.evaluate((element) => (element.scrollTop = element.scrollHeight))
    expect(await place()).toBeGreaterThan(200)
  }
  await toEnd()
  await questionTab.click()
  await expect(questionTab).toHaveAttribute('aria-selected', 'true')
  expect(await place()).toBe(0)
  await toEnd()
  await page.keyboard.press('ArrowRight')
  await expect(displayTab).toBeFocused()
  expect(await place()).toBe(0)
  await toEnd()
  await first.click()
  await expect(classTab(page).names).toBeVisible()
  expect(await place()).toBe(0)
})

test('arrow keys select the neighboring tab', async ({ page }) => {
  await page.goto('/')
  await lobby(page).settings.click()
  const { root, classTab: first, questionTab, displayTab } = drawer(page)
  await page.keyboard.press('Tab')
  await expect(first).toBeFocused()
  for (const [key, tab] of [['ArrowRight', questionTab], ['ArrowRight', displayTab], ['ArrowRight', first], ['ArrowLeft', displayTab]] as const) {
    await page.keyboard.press(key)
    await expect(tab).toBeFocused()
    await expect(tab).toHaveAttribute('aria-selected', 'true')
  }
  await expect(root.getByRole('tabpanel', { name: 'Hiển thị' })).toBeVisible()
  // Only the selected tab is a stop, so the next stop is the content.
  await page.keyboard.press('Tab')
  await expect(drawer(page).light).toBeFocused()
})
