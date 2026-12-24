import { expect, test } from '@playwright/test'
import { drawer, inFullscreen, lobby, message, openDisplaySettings, refuseFullscreen } from './helpers'

test('F enters and leaves fullscreen', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('f')
  await expect.poll(() => inFullscreen(page)).toBe(true)
  await expect(lobby(page).fullscreen).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('f')
  await expect.poll(() => inFullscreen(page)).toBe(false)
  await expect(lobby(page).fullscreen).toHaveAttribute('aria-pressed', 'false')
})

test('capital F works too, and holding F toggles only once', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => {
    const exit = document.exitFullscreen
    document.exitFullscreen = function () {
      document.title = 'left'
      return exit.call(this)
    }
  })
  await page.keyboard.down('F')
  await expect.poll(() => inFullscreen(page)).toBe(true)
  await page.keyboard.down('F') // pressed again without a release: the browser reports a repeat
  expect(await page.title()).not.toBe('left')
  await page.keyboard.up('F')
})

test('both controls enter and leave fullscreen', async ({ page }) => {
  await page.goto('/')
  await lobby(page).fullscreen.click()
  await expect(lobby(page).fullscreen).toHaveAttribute('aria-pressed', 'true')
  expect(await inFullscreen(page)).toBe(true)
  await openDisplaySettings(page)
  await expect(drawer(page).fullscreen).toBeChecked()
  await drawer(page).fullscreen.click()
  await expect(drawer(page).fullscreen).not.toBeChecked()
  expect(await inFullscreen(page)).toBe(false)
})

test('both controls follow when fullscreen is left by other means', async ({ page }) => {
  await page.goto('/')
  await lobby(page).fullscreen.click()
  await openDisplaySettings(page)
  await expect(drawer(page).fullscreen).toBeChecked()
  await page.evaluate(() => document.exitFullscreen())
  await expect(drawer(page).fullscreen).not.toBeChecked()
  await drawer(page).close.click()
  await expect(lobby(page).fullscreen).toHaveAttribute('aria-pressed', 'false')
})

test('a refusal is reported and the app stays usable', async ({ page }) => {
  await refuseFullscreen(page)
  await page.goto('/')
  await lobby(page).fullscreen.click()
  await expect(message(page)).toContainText('không cho mở toàn màn hình')
  await expect(lobby(page).fullscreen).toHaveAttribute('aria-pressed', 'false')
  await openDisplaySettings(page)
  await expect(drawer(page).root).toBeVisible()
})

test('without fullscreen support the controls are not shown', async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(Document.prototype, 'fullscreenEnabled')
    Reflect.deleteProperty(Element.prototype, 'requestFullscreen')
  })
  await page.goto('/')
  await openDisplaySettings(page)
  await expect(drawer(page).dark).toBeVisible()
  await expect(drawer(page).fullscreen).toHaveCount(0)
  await drawer(page).close.click()
  await expect(lobby(page).settings).toBeVisible()
  await expect(lobby(page).fullscreen).toHaveCount(0)
})

for (const field of ['<input>', '<textarea></textarea>', '<div contenteditable></div>']) {
  test(`F is typed in ${field}`, async ({ page }) => {
    await page.goto('/')
    await page.evaluate((html) => document.body.insertAdjacentHTML('beforeend', html), field)
    const added = page.locator('body > :last-child')
    await added.focus()
    await page.keyboard.press('f')
    expect(await added.evaluate((element) => (element as HTMLInputElement).value ?? element.textContent)).toBe('f')
    expect(await inFullscreen(page)).toBe(false)
  })
}

test('F still works while a theme option has focus', async ({ page }) => {
  await page.goto('/')
  await openDisplaySettings(page)
  await drawer(page).light.focus()
  await page.keyboard.press('f')
  await expect(drawer(page).fullscreen).toBeChecked()
})

for (const modifier of ['Control', 'Meta', 'Alt']) {
  test(`${modifier}+F is left to the browser`, async ({ page }) => {
    await page.goto('/')
    await page.evaluate(() =>
      window.addEventListener('keydown', (event) => {
        if (event.key === 'f') document.title = `prevented: ${event.defaultPrevented}`
      }),
    )
    await page.keyboard.press(`${modifier}+f`)
    await expect(page).toHaveTitle('prevented: false')
    expect(await inFullscreen(page)).toBe(false)
  })
}
