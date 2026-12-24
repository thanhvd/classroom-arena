import { expect, test, type Page } from '@playwright/test'
import { STORAGE_KEY } from '../src/storage'
import {
  classTab, dialog, drawer, lobby, lobbyClass, message, openClasses, openDisplaySettings, openWithSaved, saved, withClasses,
} from './helpers'

const HISTORY = { calledCount: 3, score: 18, lastPerk: 'Gợi ý' }
const twelve = Array.from({ length: 12 }, (_, i) => `Em ${i + 1}`)
const absent = (name: string) => ({ name, absent: true })

/** Stores data as another window would, which this one gets to know at once. */
async function saveInOtherWindow(page: Page, text: string) {
  const other = await page.context().newPage()
  await other.goto('/')
  await other.evaluate(([key, value]) => localStorage.setItem(key!, value!), [STORAGE_KEY, text])
  await other.close()
}

test.describe('turn size and no-repeat', () => {
  test('the default is 1; lobby and drawer agree, also after a reload and in another class', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': twelve, 'Lớp 7B': ['Vũ Chi'] })
    await drawer(page).close.click()
    await expect(lobby(page).turnSize(1)).toBeChecked()
    await lobby(page).turnSize(3).check()
    await openDisplaySettings(page)
    await expect(drawer(page).turnSize(3)).toBeChecked()
    await drawer(page).turnSize(2).check()
    await drawer(page).close.click()
    await expect(lobby(page).turnSize(2)).toBeChecked()
    await page.reload()
    await expect(lobby(page).turnSize(2)).toBeChecked()
    await lobbyClass(page).selectOption('Lớp 7B')
    await expect(lobby(page).turnSize(2)).toBeChecked()
    await expect(page.getByRole('radiogroup', { name: 'Số học sinh mỗi lượt' }).getByRole('radio')).toHaveCount(3)
  })

  test('data without a turn size, or with a wrong one, gets 1 and keeps the rest', async ({ page }) => {
    for (const turnSize of [undefined, 7]) {
      await openClasses(page, { 'Lớp 6A': twelve }, { settings: { theme: 'dark', turnSize: turnSize as 1 } })
      await expect(classTab(page).students).toHaveCount(12)
      await drawer(page).close.click()
      await expect(lobby(page).turnSize(1)).toBeChecked()
      await expect(lobby(page).theme).toHaveAttribute('aria-pressed', 'true')
      await expect(message(page)).toHaveCount(0)
    }
  })

  test('with no-repeat off called students count again; the list stays', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': twelve }, { called: { 'Lớp 6A': [4] } })
    const { count } = lobby(page)
    await expect(count).toHaveText('Có thể gọi 11/12 em')
    await expect(drawer(page).root).toContainText('không được chọn nữa')
    await drawer(page).displayTab.click()
    await expect(drawer(page).noRepeat).toHaveAttribute('aria-checked', 'true')
    await drawer(page).noRepeat.click()
    await expect(count).toHaveText('Có thể gọi 12/12 em')
    await drawer(page).classTab.click()
    await expect(classTab(page).called).toHaveText(['5. Em 5'])
    await expect(drawer(page).root).toContainText('vẫn có thể được chọn')
    await drawer(page).displayTab.click()
    await drawer(page).noRepeat.click()
    await page.reload()
    await expect(count).toHaveText('Có thể gọi 11/12 em')
  })

  test('no-repeat off is kept after a reload', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': twelve })
    await drawer(page).displayTab.click()
    await drawer(page).noRepeat.click()
    await page.reload()
    await openDisplaySettings(page)
    await expect(drawer(page).noRepeat).toHaveAttribute('aria-checked', 'false')
  })
})

test.describe('count in the lobby', () => {
  test('counts who can be called and who is absent', async ({ page }) => {
    const students = [absent('Lê An'), absent('Vũ Chi'), ...twelve.slice(2)]
    // The first called student is absent, and so already left out.
    await openClasses(page, { 'Lớp 6A': students, 'Lớp 7B': twelve }, { called: { 'Lớp 6A': [0, 5] } })
    await drawer(page).close.click()
    await expect(lobby(page).count).toHaveText('Có thể gọi 9/12 em (vắng 2)')
    await expect(lobbyClass(page).locator('option').first()).toHaveText('Lớp 6A') // no second count
    await lobbyClass(page).selectOption('Lớp 7B')
    await expect(lobby(page).count).toHaveText('Có thể gọi 12/12 em')
    await expect(page.locator('main .error')).toHaveCount(0)
  })

  test('says why nobody can be called', async ({ page }) => {
    await openClasses(
      page,
      { called: ['Lê An', absent('Vũ Chi')], absent: [absent('Lê An')], empty: [] },
      { called: { called: [0] } },
    )
    await drawer(page).close.click()
    for (const [name, count, reason] of [
      ['called', '0/2 em (vắng 1)', 'Hãy đặt lại danh sách đã gọi'],
      ['absent', '0/1 em (vắng 1)', 'Hãy sửa điểm danh'],
      ['empty', '0/0 em', 'Hãy nhập danh sách'],
    ] as const) {
      await lobbyClass(page).selectOption(name)
      await expect(lobby(page).count).toHaveText(`Có thể gọi ${count}`)
      await expect(page.locator('main .error')).toContainText(reason)
      await lobby(page).settings.click()
      await classTab(page).designation.click()
      await expect(classTab(page).designate).toHaveCount(0)
      await expect(drawer(page).root).toContainText(reason)
      await drawer(page).close.click()
    }
  })
})

test.describe('called list', () => {
  const four = ['Nguyễn Bảo Long', { name: 'Trần Thị Bình', ...HISTORY }, absent('Vũ Chi'), 'Đỗ Dung']

  test('shows number and full name in calling order, and is kept after a reload', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': four, 'Lớp 7B': ['Hồ Em'] }, { called: { 'Lớp 6A': [3, 0] } })
    for (const reload of [false, true]) {
      if (reload) {
        await page.reload()
        await lobby(page).settings.click()
      }
      await expect(classTab(page).called).toHaveText(['4. Đỗ Dung', '1. Nguyễn Bảo Long'])
      await expect(classTab(page).calledTitle).toHaveText('Đã lên bảng (2)')
    }
    await classTab(page).select.selectOption('Lớp 7B')
    await expect(classTab(page).calledTitle).toHaveText('Đã lên bảng (0)')
    await expect(drawer(page).root).toContainText('Chưa có em nào được gọi.')
  })

  test('data from before the called list keeps classes, names and absences', async ({ page }) => {
    const data = JSON.parse(withClasses({ 'Lớp 6A': four }))
    delete data.settings.turnSize
    delete data.settings.noRepeat
    for (const one of data.classes) delete one.calledIds
    for (const student of data.classes[0].students) delete student.calledCount
    await openWithSaved(page, JSON.stringify(data))
    await expect(message(page)).toHaveCount(0)
    await expect(lobby(page).count).toHaveText('Có thể gọi 3/4 em (vắng 1)')
    await lobby(page).settings.click()
    await expect(classTab(page).calledTitle).toHaveText('Đã lên bảng (0)')
    await classTab(page).students.first().click()
    // Fields that this version does not know, such as points, are kept as well.
    const binh = { name: 'Trần Thị Bình', ...HISTORY, calledCount: 0 }
    expect(await saved(page)).toEqual(JSON.parse(withClasses({ 'Lớp 6A': [absent('Nguyễn Bảo Long'), binh, ...four.slice(2)] })))
  })

  test('a changed name list keeps the marks of those who stay', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': four }, { called: { 'Lớp 6A': [1, 0] } })
    await classTab(page).names.fill('Đỗ Dung\nHồ Em\nTrần Thị Bình\nVũ Chi')
    await classTab(page).save.click()
    await dialog(page).confirm.click()
    await expect(classTab(page).called).toHaveText(['3. Trần Thị Bình'])
    await expect(classTab(page).calledTitle).toHaveText('Đã lên bảng (1)')
    // A student who comes back under the same name is a new one.
    await classTab(page).names.fill('Đỗ Dung\nHồ Em\nTrần Thị Bình\nVũ Chi\nNguyễn Bảo Long')
    await classTab(page).save.click()
    await expect(classTab(page).students).toHaveCount(5)
    await expect(classTab(page).called).toHaveCount(1)
  })

  test('attendance does not change the called list', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': four }, { called: { 'Lớp 6A': [0] } })
    const before = await saved(page)
    for (let i = 0; i < 2; i++) {
      await classTab(page).students.first().click()
      await expect(classTab(page).called).toHaveText(['1. Nguyễn Bảo Long'])
    }
    expect(await saved(page)).toEqual(before)
  })

  test('one student is put back with the history unchanged', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': four }, { called: { 'Lớp 6A': [3, 1, 0] } })
    const before = await saved(page)
    await expect(lobby(page).count).toContainText('0/4')
    await classTab(page).called.nth(1).click()
    await expect(classTab(page).called).toHaveText(['4. Đỗ Dung', '1. Nguyễn Bảo Long'])
    await expect(message(page)).toContainText('Đã bỏ Trần Thị Bình khỏi danh sách đã gọi')
    await expect(lobby(page).count).toContainText('1/4')
    before.classes[0].calledIds = ['s3', 's0']
    expect(await saved(page)).toEqual(before)
  })

  test('a double click puts back only one student', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': ['Lê An', 'Lê Ba', 'Lê Tư'] }, { called: { 'Lớp 6A': [0, 1, 2] } })
    await classTab(page).called.first().dblclick()
    await expect(classTab(page).called).toHaveText(['2. Lê Ba', '3. Lê Tư'])
  })

  test('the focus stays in the called list, also after the last student', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': ['Lê An', 'Lê Ba'] }, { called: { 'Lớp 6A': [0, 1] } })
    await classTab(page).called.first().focus()
    await page.keyboard.press('Enter')
    await expect(classTab(page).calledTitle).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(classTab(page).called).toBeFocused()
    await page.keyboard.press('Space')
    await expect(classTab(page).calledTitle).toHaveText('Đã lên bảng (0)')
    await expect(classTab(page).calledTitle).toBeFocused()
  })

  test('the reset asks first, and changes only the list of this class', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': four, 'Lớp 7B': ['Hồ Em'] }, { called: { 'Lớp 6A': [1, 2], 'Lớp 7B': [0] } })
    const before = await saved(page)
    await classTab(page).resetCalled.click()
    await expect(dialog(page).root).toHaveAccessibleName('Đặt lại danh sách đã gọi của lớp “Lớp 6A”?')
    await expect(dialog(page).root).toContainText('2 em')
    await expect(dialog(page).cancel).toBeFocused()
    await dialog(page).cancel.click()
    await expect(classTab(page).called).toHaveCount(2)
    expect(await saved(page)).toEqual(before)

    await classTab(page).resetCalled.click()
    await dialog(page).confirm.click()
    await expect(classTab(page).calledTitle).toHaveText('Đã lên bảng (0)')
    await expect(message(page)).toContainText('Đã đặt lại')
    await expect(classTab(page).resetCalled).toBeFocused()
    before.classes[0].calledIds = []
    expect(await saved(page)).toEqual(before)
  })

  test('an empty list is not asked about', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': four })
    await classTab(page).resetCalled.click()
    await expect(message(page)).toContainText('Chưa có em nào được gọi')
    await expect(dialog(page).root).toHaveCount(0)
  })

  test('another window: its marks show here, and its deleted class closes the question', async ({ page }) => {
    const classes = { 'Lớp 6A': four, 'Lớp 7B': ['Hồ Em'] }
    await openClasses(page, classes)
    await saveInOtherWindow(page, withClasses(classes, { called: { 'Lớp 6A': [3], 'Lớp 7B': [0] } }))
    await expect(classTab(page).called).toHaveText(['4. Đỗ Dung'])
    await classTab(page).resetCalled.click()
    const after = withClasses({ 'Lớp 7B': ['Hồ Em'] }, { called: { 'Lớp 7B': [0] } })
    await saveInOtherWindow(page, after)
    await expect(dialog(page).root).toHaveCount(0)
    await expect(classTab(page).called).toHaveText(['1. Hồ Em'])
    expect(await saved(page)).toEqual(JSON.parse(after))
  })

  test('names are shown as text', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': ['<b>Lê An</b>', '<img src=x>'] }, { called: { 'Lớp 6A': [0] } })
    await expect(classTab(page).called).toHaveText(['1. <b>Lê An</b>'])
    await classTab(page).called.click()
    await expect(message(page)).toContainText('<b>Lê An</b>')
    await classTab(page).designation.click()
    await expect(classTab(page).designate.nth(1)).toHaveText('2. <img src=x>')
    await expect(page.locator('.drawer :is(b, img), .messages b')).toHaveCount(0)
  })
})

test.describe('designation', () => {
  const chosen = (page: Page) => drawer(page).root.locator('[aria-label="Học sinh được chỉ định"] [aria-pressed=true]')
  const status = (page: Page) => classTab(page).designation.locator('.status')

  /** Opens the class settings with the designation open. */
  async function openDesignation(page: Page, turnSize: 1 | 2 | 3, more = {}) {
    await openClasses(page, { 'Lớp 6A': twelve, 'Lớp 7B': ['Vũ Chi'] }, { settings: { turnSize }, ...more })
    await expect(status(page)).toHaveText('Ngẫu nhiên')
    await classTab(page).designation.click()
  }

  test('with turn size 1 a second choice replaces the first', async ({ page }) => {
    await openDesignation(page, 1)
    await classTab(page).designate.nth(3).click()
    await expect(chosen(page)).toHaveText(['4. Em 4'])
    await classTab(page).designate.nth(6).click()
    await expect(chosen(page)).toHaveText(['7. Em 7'])
    await expect(status(page)).toHaveText('Đã chọn 1/1')
    await expect(chosen(page)).toHaveCSS('text-decoration-line', 'none') // not like an absent student
  })

  test('with turn size 3 the fourth choice replaces the earliest; one or all can be taken back', async ({ page }) => {
    await openDesignation(page, 3)
    for (const i of [8, 0, 4, 2]) await classTab(page).designate.nth(i).click()
    await expect(chosen(page)).toHaveText(['1. Em 1', '3. Em 3', '5. Em 5'])
    await expect(status(page)).toHaveText('Đã chọn 3/3')
    await classTab(page).designate.nth(0).click()
    await expect(chosen(page)).toHaveText(['3. Em 3', '5. Em 5'])
    await expect(status(page)).toHaveText('Đã chọn 2/3')
    await classTab(page).cancelDesignation.click()
    await expect(chosen(page)).toHaveCount(0)
    await expect(status(page)).toHaveText('Ngẫu nhiên')
    await expect(classTab(page).cancelDesignation).toBeFocused()
  })

  test('only students who can be picked are offered, with their roll numbers', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': ['Lê An', absent('Lê Ba'), 'Lê Tư', 'Lê Sáu'] }, { called: { 'Lớp 6A': [2] } })
    await classTab(page).designation.click()
    await expect(classTab(page).designate).toHaveText(['1. Lê An', '4. Lê Sáu'])
  })

  test('absent, a changed list, another class and a smaller turn size end it', async ({ page }) => {
    await openDesignation(page, 3)
    const choose = async (...places: number[]) => {
      for (const i of places) await classTab(page).designate.nth(i).click()
      await expect(status(page)).toHaveText(`Đã chọn ${places.length}/3`)
    }
    await choose(1, 2)
    await classTab(page).students.nth(1).click()
    await classTab(page).students.nth(1).click()
    await expect(chosen(page)).toHaveText(['3. Em 3'])

    await classTab(page).cancelDesignation.click()
    await choose(3, 5)
    await classTab(page).names.fill(twelve.filter((name) => name !== 'Em 4').join('\n'))
    await classTab(page).save.click()
    await dialog(page).confirm.click()
    await expect(chosen(page)).toHaveText(['5. Em 6'])

    await classTab(page).select.selectOption('Lớp 7B')
    await expect(classTab(page).designate).not.toBeVisible() // closed again
    await classTab(page).select.selectOption('Lớp 6A')
    await expect(status(page)).toHaveText('Ngẫu nhiên')

    await classTab(page).designation.click()
    await choose(0, 1)
    await drawer(page).close.click()
    await lobby(page).turnSize(1).check()
    await lobby(page).turnSize(3).check()
    await lobby(page).settings.click()
    await expect(status(page)).toHaveText('Ngẫu nhiên')
  })

  test('another window ends it by calling the student, marking an absence or deleting the class', async ({ page }) => {
    await openDesignation(page, 1)
    const classes = { 'Lớp 6A': twelve, 'Lớp 7B': ['Vũ Chi'] }
    await classTab(page).designate.nth(3).click()
    await expect(status(page)).toHaveText('Đã chọn 1/1')
    await saveInOtherWindow(page, withClasses(classes, { called: { 'Lớp 6A': [3] } }))
    await expect(status(page)).toHaveText('Ngẫu nhiên')
    await classTab(page).designate.nth(0).click()
    await expect(status(page)).toHaveText('Đã chọn 1/1')
    await saveInOtherWindow(page, withClasses({ ...classes, 'Lớp 6A': [absent('Em 1'), ...twelve.slice(1)] }))
    await expect(status(page)).toHaveText('Ngẫu nhiên')
    await classTab(page).designate.nth(0).click()
    await expect(status(page)).toHaveText('Đã chọn 1/1')
    await saveInOtherWindow(page, withClasses({ 'Lớp 7B': ['Vũ Chi'] }))
    await expect(classTab(page).select).toHaveValue('Lớp 7B')
    await expect(status(page)).toHaveText('Ngẫu nhiên')
  })

  test('it is not stored, other windows do not get it, and a reload ends it', async ({ page, context }) => {
    await openDesignation(page, 1)
    const other = await context.newPage()
    await other.goto('/')
    const everything = () => page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href]))
    const before = await everything()
    await classTab(page).designate.nth(3).click()
    await expect(status(page)).toHaveText('Đã chọn 1/1')
    expect(await everything()).toBe(before)
    await lobby(other).settings.click()
    await expect(status(other)).toHaveText('Ngẫu nhiên')
    await page.reload()
    await lobby(page).settings.click()
    await expect(status(page)).toHaveText('Ngẫu nhiên')
  })

  test('the lobby looks the same, no message appears, and the names are hidden when the drawer opens', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': twelve })
    await drawer(page).close.click()
    const look = () => page.screenshot({ animations: 'disabled' })
    const html = () => page.evaluate(() => document.title + document.querySelector('#app')!.innerHTML.replace(/ (id|name)="[^"]*"/g, ''))
    const [picture, content] = [await look(), await html()]
    await lobby(page).settings.click()
    await classTab(page).designation.click()
    await classTab(page).designate.nth(3).click()
    await expect(status(page)).toHaveText('Đã chọn 1/1')
    await expect(message(page)).toHaveCount(0)
    await drawer(page).close.click()
    await expect(drawer(page).root).toHaveCount(0)
    expect(await html()).toBe(content)
    expect((await look()).equals(picture)).toBe(true)
    await lobby(page).settings.click()
    await expect(status(page)).toHaveText('Đã chọn 1/1')
    await expect(classTab(page).designate.first()).not.toBeVisible()
  })
})

test.describe('layout', () => {
  const long = ['Nguyễn Phan Hoàng Gia Bảo Long Thành Đạt Phúc Lộc Thọ', 'W'.repeat(70), 'Trần'.repeat(20)]
  const sixty = [...long, ...Array.from({ length: 57 }, (_, i) => `Nguyễn Thị Hoàng Khánh ${i + 1}`)]
  const all = sixty.map((_, i) => i)
  for (const [width, size] of [[320, '100%'], [320, '200%'], [1280, '100%']] as const) {
    test(`60 called or designated students fit at ${width} px with ${size} text`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 })
      const cut = () =>
        page.evaluate(() =>
          [...document.querySelectorAll('main *, .drawer, .drawer *, dialog, dialog *')]
            .filter((element) => {
              if (element.matches('option, select, svg *')) return false // the browser shortens a select
              const box = element.getBoundingClientRect()
              const sideways = element.clientWidth > 0 && element.scrollWidth > element.clientWidth
              return box.width > 0 && (sideways || box.left < 0 || box.right > innerWidth + 0.5)
            })
            .map((element) => `${element.tagName}.${element.className}`),
        )
      const name = 'Lớp ' + 'M'.repeat(60)
      for (const called of [all, []]) {
        await openClasses(page, { [name]: sixty }, { called: { [name]: called }, settings: { turnSize: 3 } })
        await page.evaluate((fontSize) => (document.documentElement.style.fontSize = fontSize), size)
        await classTab(page).designation.click()
        await expect(called.length ? classTab(page).called : classTab(page).designate).toHaveCount(60)
        await expect.poll(cut).toEqual([])
        if (called.length > 0) {
          await classTab(page).resetCalled.click()
          await expect(dialog(page).root).toBeVisible()
          expect(await cut()).toEqual([])
        }
      }
      await drawer(page).displayTab.click()
      expect(await cut()).toEqual([])
    })
  }
})
