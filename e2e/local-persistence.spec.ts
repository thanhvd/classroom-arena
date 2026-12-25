import { expect, test, type Page } from '@playwright/test'
import { COPY_PREFIX, STORAGE_KEY } from '../src/storage'
import { defaultState } from '../src/state'
import {
  classTab, copies, dialog, downloaded, drawer, fillStorage, lobby, lobbyClass, message, openClasses, openDisplaySettings,
  openWithSaved, saved, saveUnnoticed, withClasses, withStoppedTime,
} from './helpers'

const DAMAGED = '{"version":1,"settings":'

test('the first run uses the defaults and writes nothing before a change', async ({ page }) => {
  await page.goto('/')
  await openDisplaySettings(page)
  await drawer(page).light.click() // already selected, so not a change
  await page.keyboard.press('Escape')
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
  await expect(message(page)).toHaveCount(0)
  await lobby(page).theme.click()
  expect(await saved(page)).toEqual({ ...defaultState, settings: { ...defaultState.settings, theme: 'dark' } })
})

test('one value that is not allowed gets its default, the others are kept', async ({ page }) => {
  await openWithSaved(page, '{"version":1,"settings":{"theme":"pink","other":5}}')
  await expect(lobby(page).theme).toHaveAttribute('aria-pressed', 'false')
  await expect(message(page)).toHaveCount(0)
  await lobby(page).theme.click()
  expect(await saved(page)).toEqual({ ...defaultState, settings: { ...defaultState.settings, theme: 'dark', other: 5 } })
})

for (const [name, text] of [
  ['damaged data', DAMAGED],
  ['data from a newer version', '{"version":2,"settings":{"theme":"dark"}}'],
  ['classes that are not a list', '{"version":1,"settings":{"theme":"dark"},"classes":{"a":1}}'],
  ['a called list with a wrong structure', '{"version":1,"classes":[{"id":"A","name":"A","students":[],"calledIds":5}]}'],
  ['questions that are not a list', JSON.stringify({ ...JSON.parse(withClasses({ 'Lớp 6A': ['Lê An'] })), questions: { a: 1 } })],
  ['a question without an answer field', '{"version":1,"questions":[{"id":"q","subject":"Toán","text":"Tính."}]}'],
  ['a student without a name', withClasses({ 'Lớp 6A': [{ name: null }] })],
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

test('the drawer tells about a copy after its message is gone, also after a reload', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 25, 14, 30) })
  await openWithSaved(page, DAMAGED)
  await expect(message(page)).toBeVisible({ timeout: 10_000 })
  await page.clock.runFor(9000)
  await expect(message(page)).toHaveCount(0)
  for (const reload of [false, true]) {
    if (reload) await page.reload()
    await lobby(page).settings.click()
    for (const tab of [drawer(page).displayTab, drawer(page).classTab]) {
      await tab.click()
      await expect(drawer(page).root.locator('.note', { hasText: 'bản sao của dữ liệu cũ' })).toContainText(/14:3\d.*25\/12/)
    }
  }
})

test('without a copy the drawer says nothing about copies', async ({ page }) => {
  await page.goto('/')
  await lobby(page).settings.click()
  await expect(classTab(page).names).toBeVisible()
  await expect(drawer(page).root).not.toContainText('bản sao')
})

test.describe('copies of unreadable data', () => {
  const OLD = '{"version":1,"classes":[{"name":"Lớp 6A","students":["Lê An"'
  const at = (minute: number) => new Date(2026, 11, 25, 14, minute, 5).getTime()
  /** Opens the settings with a copy from 14:10 and one from 14:30. */
  const openWithCopies = async (page: Page, minutes = [10, 30]) => {
    await withStoppedTime(page, () => openWithSaved(page, JSON.stringify(defaultState)))
    for (const minute of minutes) {
      await page.evaluate(([key, text]) => localStorage.setItem(key!, text!), [COPY_PREFIX + at(minute), `${OLD}${minute}`])
    }
    await lobby(page).settings.click()
  }
  const items = (page: Page) => drawer(page).root.locator('.copies li')
  const button = (page: Page, name: RegExp) => drawer(page).root.getByRole('button', { name })

  test('all are listed, the newest first, and each downloads unchanged', async ({ page }) => {
    const requests: string[] = []
    await openWithCopies(page)
    page.on('request', (request) => requests.push(request.url()))
    await expect(items(page)).toHaveText([/14:30/, /14:10/])
    const download = page.waitForEvent('download')
    await button(page, /^Tải xuống bản sao tạo lúc 14:10/).click()
    const file = await download
    expect(file.suggestedFilename()).toBe('DuLieuCu_2026-12-25_14-10-05-000.txt')
    expect(new TextDecoder().decode(await downloaded(file))).toBe(`${OLD}10`)
    await expect(message(page)).toContainText('DuLieuCu_2026-12-25_14-10-05-000.txt')
    expect((await copies(page)).sort()).toEqual([`${OLD}10`, `${OLD}30`])
    expect(requests.filter((url) => !url.startsWith('blob:'))).toEqual([])
  })

  test('one is deleted after a question, the other and the current data stay', async ({ page }) => {
    await openWithCopies(page)
    const before = await saved(page)
    await button(page, /^Xóa bản sao tạo lúc 14:10/).click()
    await expect(dialog(page).root).toContainText('không lấy lại được')
    await dialog(page).cancel.click()
    await expect(items(page)).toHaveCount(2)
    expect(await copies(page)).toHaveLength(2)
    await button(page, /^Xóa bản sao tạo lúc 14:10/).click()
    await dialog(page).confirm.click()
    await expect(items(page)).toHaveText([/14:30/])
    await expect(message(page)).toHaveText('Đã xóa bản sao.')
    expect(await copies(page)).toEqual([`${OLD}30`])
    expect(await saved(page)).toEqual(before)
    await expect(drawer(page).root.locator(':focus')).toHaveCount(1)
  })

  test('after the last one the drawer says nothing about copies and keeps the focus', async ({ page }) => {
    await openWithCopies(page, [30])
    await button(page, /^Xóa bản sao/).click()
    await dialog(page).confirm.click()
    await expect(items(page)).toHaveCount(0)
    await expect(drawer(page).root).not.toContainText('bản sao')
    await expect(drawer(page).close).toBeFocused()
    expect(await copies(page)).toEqual([])
  })

  test('copies of one second can be told apart, also in the question, and a strange key does no harm', async ({ page }) => {
    await openWithCopies(page, [10])
    await drawer(page).close.click()
    await page.evaluate(
      ([prefix, next]) => {
        localStorage.setItem(`${prefix}${next}`, 'second')
        localStorage.setItem(`${prefix}abc`, 'strange')
      },
      [COPY_PREFIX, at(10) + 1] as const,
    )
    await lobby(page).settings.click()
    await expect(items(page)).toHaveText([/14:10:05,001/, /14:10:05,000/])
    const download = page.waitForEvent('download')
    await button(page, /^Tải xuống bản sao tạo lúc 14:10:05,001/).click()
    expect((await download).suggestedFilename()).toBe('DuLieuCu_2026-12-25_14-10-05-001.txt')
    await button(page, /^Xóa bản sao tạo lúc 14:10:05,001/).click()
    await expect(dialog(page).root).toContainText('14:10:05,001')
    await dialog(page).confirm.click()
    await expect(items(page)).toHaveText([/14:10:05,000/])
    expect((await copies(page)).sort()).toEqual(['strange', `${OLD}10`])
  })

  test('one that another window has deleted is not downloaded', async ({ page }) => {
    await openWithCopies(page)
    await page.evaluate((key) => localStorage.removeItem(key), COPY_PREFIX + at(10))
    await button(page, /^Tải xuống bản sao tạo lúc 14:10/).click()
    await expect(message(page)).toHaveText('Bản sao này đã bị xóa ở một cửa sổ khác.')
    await expect(items(page)).toHaveCount(1)
  })
})

test('windows follow each other, and a later change keeps both', async ({ page, context }) => {
  await openClasses(page, { 'Lớp 6A': ['Lê An'] })
  const other = await context.newPage()
  await other.goto('/')
  await lobby(other).settings.click()
  await classTab(other).add.click()
  await dialog(other).name.fill('Lớp 7B')
  await dialog(other).confirm.click()

  await expect(classTab(page).select).toContainText('Lớp 7B')
  await expect(classTab(page).select).toHaveValue('Lớp 6A') // each window keeps its own active class
  await classTab(page).rename.click()
  await dialog(page).name.fill('Lớp 9C')
  await dialog(page).confirm.click()
  await expect(lobbyClass(other).locator('option')).toHaveText(['Lớp 9C', 'Lớp 7B'])
  expect((await saved(page)).classes.map(({ name }: { name: string }) => name)).toEqual(['Lớp 9C', 'Lớp 7B'])
})

// Node's own; its types are not installed.
declare const Buffer: any

test('when another window empties the storage, the data stay here and the next change saves them', async ({ page, context }) => {
  await openClasses(page, { 'Lớp 6A': [{ name: 'Lê An', calledCount: 2 }], 'Lớp 7B': [] })
  const before = await saved(page)
  await classTab(page).names.fill('Lê An\nVũ Chi')
  const other = await context.newPage()
  await other.goto('/')
  await other.evaluate(() => localStorage.clear())
  await expect(classTab(page).students).toHaveText(['1. Lê An'])
  await expect(classTab(page).names).toHaveValue('Lê An\nVũ Chi')
  await expect(drawer(page).root).toContainText('thay đổi chưa lưu')
  await classTab(page).students.first().click()
  before.classes[0].students[0].absent = true
  expect(await saved(page)).toEqual(before)
  await classTab(page).save.click()
  await expect(message(page)).toContainText('Đã lưu 2 học sinh')
  await expect(drawer(page).root).not.toContainText('thay đổi chưa lưu')
})

test('a window that is out of date does not overwrite, and says so', async ({ page }) => {
  await openClasses(page, { 'Lớp 6A': ['Lê An'] })
  await classTab(page).names.fill('Lê An\nVũ Chi')
  const theirs = withClasses({ 'Lớp 6A': ['Lê An'], 'Lớp 7B': ['Đỗ Dung'] })
  await saveUnnoticed(page, theirs)
  await classTab(page).save.click()
  await expect(message(page)).toContainText('hãy làm lại')
  await expect(classTab(page).select.locator('option')).toHaveText(['Lớp 6A', 'Lớp 7B'])
  expect(await saved(page)).toEqual(JSON.parse(theirs))
  // The typed list is still there and can be saved now.
  await expect(classTab(page).names).toHaveValue('Lê An\nVũ Chi')
  await classTab(page).save.click()
  await expect(message(page)).toContainText('Đã lưu 2 học sinh')
  const { classes } = await saved(page)
  expect(classes).toHaveLength(2)
  expect(classes[0].students).toHaveLength(2)
})

test('an imported list stays in the field when another window has saved first', async ({ page }) => {
  await openClasses(page, { 'Lớp 6A': [] })
  await saveUnnoticed(page, withClasses({ 'Lớp 6A': [], 'Lớp 7B': [] }))
  await classTab(page).fileInput.setInputFiles({ name: 'lop.txt', mimeType: 'text/plain', buffer: Buffer.from('Lê An\nVũ Chi') })
  await expect(message(page)).toContainText('hãy làm lại')
  await expect(classTab(page).students).toHaveCount(0)
  await expect(classTab(page).names).toHaveValue('Lê An\nVũ Chi')
  await expect(drawer(page).root).toContainText('thay đổi chưa lưu')
})

test('names that could not be saved stay in the field when another window saves', async ({ page, context }) => {
  await openClasses(page, { 'Lớp 6A': [] })
  const other = await context.newPage()
  await other.goto('/')
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError')
    }
  })
  await classTab(page).names.fill('Lê An\nVũ Chi')
  await classTab(page).save.click()
  await expect(message(page)).toContainText('Không lưu được')
  await expect(classTab(page).students).toHaveCount(2)

  await lobby(other).theme.click()
  await expect(message(page)).toContainText('chưa lưu được ở trang này đã mất')
  await expect(classTab(page).students).toHaveCount(0)
  await expect(classTab(page).names).toHaveValue('Lê An\nVũ Chi')
  await expect(drawer(page).root).toContainText('thay đổi chưa lưu')
})

test('data of a newer version in another window is left alone', async ({ page, context }) => {
  const NEWER = '{"version":2,"classes":["precious"]}'
  await openClasses(page, { 'Lớp 6A': ['Lê An'] })
  const other = await context.newPage()
  await other.goto('/')
  await saveUnnoticed(other, NEWER) // the first window gets the event
  await expect(message(page)).toContainText('hãy tải lại trang')
  await classTab(page).students.first().click()
  await expect(message(page)).toContainText('hãy tải lại trang')
  await lobby(other).theme.click() // this one did not
  await expect(message(other)).toContainText('hãy tải lại trang')
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBe(NEWER)
})

test('every request goes to the app itself and carries no stored data', async ({ page, baseURL }) => {
  const requests: string[] = []
  const errors: string[] = []
  page.on('request', (request) => requests.push(`${request.url()} ${request.postData() ?? ''}`))
  page.on('websocket', (socket) => requests.push(socket.url()))
  page.on('console', (entry) => errors.push(entry.text())) // nothing at all, so no names either
  page.on('pageerror', (error) => errors.push(error.message))

  await page.goto('/')
  await lobby(page).theme.click()
  await openDisplaySettings(page)
  await drawer(page).light.click()
  await drawer(page).dark.click()
  await drawer(page).classTab.click()
  await classTab(page).names.fill('Zyxw Vuts')
  await classTab(page).save.click()
  await dialog(page).confirm.click()
  await expect(classTab(page).students).toHaveText(['1. Zyxw Vuts'])
  await page.reload()
  await expect(lobby(page).theme).toHaveAttribute('aria-pressed', 'true')
  await page.waitForLoadState('networkidle')

  expect(requests.length).toBeGreaterThan(4)
  for (const request of requests) {
    expect(new URL(request.split(' ')[0]!).origin).toBe(baseURL)
    expect(request).not.toMatch(/dark|light|version|Zyxw/)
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
