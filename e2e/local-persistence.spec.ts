import { expect, test } from '@playwright/test'
import { COPY_PREFIX } from '../src/storage'
import { copies, drawer, fillStorage, lobby, message, openWithSaved, saved } from './helpers'

const DAMAGED = '{"version":1,"settings":'

test('the first run uses the defaults and writes nothing before a change', async ({ page }) => {
  await page.goto('/')
  await lobby(page).settings.click()
  await drawer(page).light.click() // already selected, so not a change
  await page.keyboard.press('Escape')
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
  await expect(message(page)).toHaveCount(0)
  await lobby(page).theme.click()
  expect(await saved(page)).toEqual({ version: 1, settings: { theme: 'dark' } })
})

test('one value that is not allowed gets its default, the others are kept', async ({ page }) => {
  await openWithSaved(page, '{"version":1,"settings":{"theme":"pink","other":5}}')
  await expect(lobby(page).theme).toHaveAttribute('aria-pressed', 'false')
  await expect(message(page)).toHaveCount(0)
  await lobby(page).theme.click()
  expect(await saved(page)).toEqual({ version: 1, settings: { theme: 'dark', other: 5 } })
})

for (const [name, text] of [
  ['damaged data', DAMAGED],
  ['data from a newer version', '{"version":2,"settings":{"theme":"dark"}}'],
] as const) {
  test(`${name}: defaults, a copy and a message`, async ({ page }) => {
    await openWithSaved(page, text)
    await expect(lobby(page).theme).toHaveAttribute('aria-pressed', 'false')
    await expect(message(page)).toContainText('Không đọc được dữ liệu đã lưu')
    await expect(message(page)).toContainText('bản sao')
    await lobby(page).theme.click()
    expect((await saved(page)).settings.theme).toBe('dark')
    expect(await copies(page)).toEqual([text])
  })
}

test('the load message is added after the status area has been painted', async ({ page }) => {
  await page.addInitScript(() => {
    new MutationObserver(() => {
      if (document.querySelector('[role=status]')) performance.mark('area')
      if (document.querySelector('[role=status] p')) performance.mark('message')
    }).observe(document, { childList: true, subtree: true })
  })
  await openWithSaved(page, DAMAGED)
  await expect(message(page)).toBeVisible()
  const [area, paint, text] = await page.evaluate(() =>
    ['area', 'first-paint', 'message'].map((name) => performance.getEntriesByName(name)[0]!.startTime),
  )
  expect(area).toBeLessThan(paint!)
  expect(paint).toBeLessThan(text!)
})

test('an earlier copy is still there after a second problem', async ({ page }) => {
  await page.goto('/')
  await page.evaluate((key) => localStorage.setItem(key, 'earlier'), `${COPY_PREFIX}1`)
  await openWithSaved(page, DAMAGED)
  await expect(message(page)).toBeVisible()
  expect((await copies(page)).sort()).toEqual(['earlier', DAMAGED].sort())
})

test('unreadable data that cannot be copied is left untouched', async ({ page }) => {
  await page.goto('/')
  const text = DAMAGED + 'x'.repeat(3_000_000) // a second copy does not fit
  await openWithSaved(page, text)
  await expect(message(page)).toContainText('không tạo được bản sao')
  await lobby(page).theme.click()
  await expect(lobby(page).theme).toHaveAttribute('aria-pressed', 'true')
  await expect(message(page)).toContainText('Không lưu được')
  expect(await page.evaluate(() => Object.values({ ...localStorage }))).toEqual([text])
})

test('denied storage: defaults and a message', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('denied', 'SecurityError')
      },
    }),
  )
  await page.goto('/')
  await expect(message(page)).toContainText('Thay đổi sẽ mất')
  await lobby(page).theme.click()
  await expect(lobby(page).theme).toHaveAttribute('aria-pressed', 'true')
})

test('full storage: the change takes effect and a message says it was not saved', async ({ page }) => {
  await page.goto('/')
  await fillStorage(page)
  await lobby(page).theme.click()
  await expect(lobby(page).theme).toHaveAttribute('aria-pressed', 'true')
  await expect(message(page)).toContainText('Không lưu được')
  expect(await saved(page)).toBeNull()
})

test('every request goes to the app itself and carries no stored data', async ({ page, baseURL }) => {
  const requests: string[] = []
  const errors: string[] = []
  page.on('request', (request) => requests.push(`${request.url()} ${request.postData() ?? ''}`))
  page.on('websocket', (socket) => requests.push(socket.url()))
  page.on('console', (entry) => entry.type() === 'error' && errors.push(entry.text()))
  page.on('pageerror', (error) => errors.push(error.message))

  await page.goto('/')
  await lobby(page).theme.click()
  await lobby(page).settings.click()
  await drawer(page).light.click()
  await drawer(page).dark.click()
  await page.reload()
  await expect(lobby(page).theme).toHaveAttribute('aria-pressed', 'true')
  await page.waitForLoadState('networkidle')

  expect(requests.length).toBeGreaterThan(4)
  for (const request of requests) {
    expect(new URL(request.split(' ')[0]!).origin).toBe(baseURL)
    expect(request).not.toMatch(/dark|light|version/)
  }
  expect(errors).toEqual([])
})

test('the browser blocks data connections and foreign files', async ({ page }) => {
  await page.goto('/')
  const blocked = await page.evaluate(async () => {
    const violations: string[] = []
    document.addEventListener('securitypolicyviolation', (event) => violations.push(event.effectiveDirective))
    await fetch('/').catch(() => {})
    await new Promise((resolve) => {
      const image = new Image()
      image.onload = image.onerror = resolve
      image.src = 'https://example.invalid/x.png'
    })
    return violations
  })
  expect(blocked).toEqual(['connect-src', 'img-src'])
})

test('the privacy note is visible in the lobby', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('chỉ được lưu trong trình duyệt này, trên thiết bị này')).toBeVisible()
})
