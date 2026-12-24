import { expect, test, type Page } from '@playwright/test'
import { defaultState } from '../src/state'
import { drawer, lobby, openDisplaySettings, saved } from './helpers'

const LIGHT = 'rgb(244, 241, 232)'
const DARK = 'rgb(15, 26, 22)'

async function expectPage(page: Page, color: string) {
  await expect(page.locator('body')).toHaveCSS('background-color', color)
}

test.describe('with a dark system preference', () => {
  test.use({ colorScheme: 'dark' })
  test('the first run is light', async ({ page }) => {
    await page.goto('/')
    await expectPage(page, LIGHT)
    await expect(lobby(page).theme).toHaveAttribute('aria-pressed', 'false')
  })
})

test('the toolbar switches lobby and drawer to dark, also after a reload', async ({ page }) => {
  await page.goto('/')
  await lobby(page).theme.click()
  await expectPage(page, DARK)
  await expect(lobby(page).theme).toHaveAttribute('aria-pressed', 'true')
  await openDisplaySettings(page)
  await expect(drawer(page).root).toHaveCSS('background-color', DARK)
  await expect(drawer(page).dark).toBeChecked()
  await expect(drawer(page).light).not.toBeChecked()

  await page.reload()
  await expectPage(page, DARK)
  await expect(lobby(page).theme).toHaveAttribute('aria-pressed', 'true')
  expect(await saved(page)).toEqual({ ...defaultState, settings: { ...defaultState.settings, theme: 'dark' } })
})

test('the drawer switches the whole app back to light', async ({ page }) => {
  await page.goto('/')
  await lobby(page).theme.click()
  await openDisplaySettings(page)
  await drawer(page).light.click()
  await expect(drawer(page).light).toBeChecked()
  await expect(drawer(page).dark).not.toBeChecked()
  await expect(drawer(page).root).toHaveCSS('background-color', LIGHT)
  await expectPage(page, LIGHT)
  await drawer(page).close.click()
  await expect(lobby(page).theme).toHaveAttribute('aria-pressed', 'false')
})

test('nothing is painted before the theme is set', async ({ page }) => {
  await page.route('**/*.js', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500))
    await route.continue()
  })
  await page.addInitScript(() => {
    new MutationObserver(() => performance.mark('theme')).observe(document, {
      attributes: true,
      attributeFilter: ['data-theme'],
      subtree: true,
    })
  })
  await page.goto('/')
  const times = async () =>
    page.evaluate(() => [
      performance.getEntriesByName('theme')[0]?.startTime,
      performance.getEntriesByName('first-paint')[0]?.startTime,
    ])
  await expect.poll(async () => (await times())[1]).toBeDefined()
  const [theme, paint] = await times()
  expect(theme).toBeGreaterThan(500)
  expect(paint).toBeGreaterThanOrEqual(theme!)
})
