import { expect, test, type Page } from '@playwright/test'
import { STORAGE_KEY } from '../src/storage'
import {
  classTab, dialog, drawer, fillStorage, lobby, message, openStage, result, saved, stage, withClasses,
} from './helpers'

const twelve = Array.from({ length: 12 }, (_, i) => `Trần Văn Em${i + 1}`)
const finish = (page: Page) => page.clock.runFor(8100)

async function openResult(page: Page, ...args: Parameters<typeof openStage> extends [Page, ...infer Rest] ? Rest : never) {
  await openStage(page, ...args)
  await stage(page).start.click()
  await finish(page)
  await expect(result(page).root).toBeVisible()
}

/** The picked students as places in the list, from the numbers in the result. */
const picked = async (page: Page) =>
  (await result(page).names.allTextContents()).map((text) => Number(text.match(/Số (\d+)/)![1]) - 1)

test('heading, full names and roll numbers for one, two and three students', async ({ page }) => {
  for (const [turnSize, heading] of [[1, 'Mời em lên bảng'], [2, 'Mời hai em lên bảng'], [3, 'Mời ba em lên bảng']] as const) {
    await openResult(page, { 'Lớp 6A': twelve }, { settings: { turnSize } })
    await expect(result(page).root).toHaveAccessibleName(heading)
    await expect(result(page).names).toHaveCount(turnSize)
    const places = await picked(page)
    expect(new Set(places).size).toBe(turnSize)
    await expect(result(page).names).toHaveText(places.map((i) => `Số ${i + 1} ${twelve[i]}`))
  }
})

test('fewer students than the turn size: all of them, with the heading for two', async ({ page }) => {
  await openResult(page, { 'Lớp 6A': ['Lê An', 'Vũ Chi'] }, { settings: { turnSize: 3 } })
  await expect(result(page).root).toHaveAccessibleName('Mời hai em lên bảng')
  expect((await picked(page)).sort()).toEqual([0, 1])
})

for (const noRepeat of [true, false]) {
  test(`recording with no-repeat ${noRepeat ? 'on' : 'off'}`, async ({ page }) => {
    await openResult(page, { 'Lớp 6A': twelve }, { settings: { turnSize: 2, noRepeat } })
    const places = await picked(page)
    await result(page).record.click()
    await expect(result(page).root).toHaveCount(0)
    await expect(message(page)).toContainText('Đã ghi nhận lượt của')
    for (const i of places) await expect(message(page)).toContainText(twelve[i]!)
    const [{ students, calledIds }] = (await saved(page)).classes
    expect(calledIds).toEqual(noRepeat ? places.map((i) => `s${i}`) : [])
    students.forEach(({ calledCount }: { calledCount: number }, i: number) =>
      expect(calledCount).toBe(places.includes(i) ? 1 : 0),
    )
    await expect(stage(page).count).toContainText(noRepeat ? '10/12' : '12/12')
    await expect(stage(page).picture).toHaveAccessibleName(noRepeat ? /: 10 em/ : /: 12 em/)
    await expect(stage(page).start).toBeFocused()
  })
}

test('a double click on record records once and starts nothing', async ({ page }) => {
  await openResult(page, { 'Lớp 6A': twelve })
  const box = (await result(page).record.boundingBox())!
  // Puts the start button under the pointer as soon as it appears.
  await page.evaluate(({ x, y }) => {
    new MutationObserver(() => {
      const start = document.querySelector<HTMLElement>('.start')
      if (start) start.style.cssText = `position: fixed; left: ${x}px; top: ${y}px`
    }).observe(document.querySelector('.stage')!, { childList: true, subtree: true })
  }, box)
  await result(page).record.dblclick()
  await expect(result(page).root).toHaveCount(0)
  await finish(page)
  await expect(result(page).root).toHaveCount(0)
  await expect(stage(page).start).toBeVisible()
  const [{ students }] = (await saved(page)).classes
  expect(students.filter(({ calledCount }: { calledCount: number }) => calledCount > 0)).toEqual([
    expect.objectContaining({ calledCount: 1 }),
  ])
})

for (const action of ['record', 'next'] as const) {
  test(`a held Enter key presses once (${action})`, async ({ page }) => {
    await openResult(page, { 'Lớp 6A': twelve })
    await result(page)[action].focus()
    for (let i = 0; i < 5; i++) await page.keyboard.down('Enter') // from the second on as a repeat
    await expect(result(page).root).toHaveCount(0)
    if (action === 'record') {
      await expect(stage(page).start).toBeFocused()
      await expect(stage(page).banner).toBeEmpty()
    } else {
      await finish(page)
      for (let i = 0; i < 5; i++) await page.keyboard.down('Enter')
      await expect(result(page).root).toBeVisible()
    }
    expect((await saved(page)).classes[0].calledIds).toHaveLength(1)
    // A new press works again.
    await page.keyboard.up('Enter')
    if (action === 'record') {
      await page.keyboard.press('Enter')
      await expect(stage(page).banner).not.toBeEmpty()
    }
  })
}

test('going on until everybody has been called, then the reason and the class settings', async ({ page }) => {
  await openResult(page, { 'Lớp 6A': ['Lê An', 'Vũ Chi', 'Đỗ Dung'] })
  // The display tab was used last.
  const order: number[] = []
  for (let i = 0; i < 3; i++) {
    order.push(...(await picked(page)))
    await result(page).next.dblclick()
    await expect(result(page).root).toHaveCount(0)
    if (i < 2) await finish(page)
  }
  expect([...order].sort()).toEqual([0, 1, 2])
  await expect(message(page)).toContainText('đều đã lên bảng')
  await expect(classTab(page).resetCalled).toBeVisible()
  await expect(classTab(page).called).toHaveCount(3)
  const [{ students, calledIds }] = (await saved(page)).classes
  expect(calledIds).toEqual(order.map((i) => `s${i}`))
  expect(students.map(({ calledCount }: { calledCount: number }) => calledCount)).toEqual([1, 1, 1])
  await expect(stage(page).banner).toBeEmpty()
  await page.keyboard.press('Escape')
  await expect(lobby(page).settings).toBeFocused()
})

test('going on with no-repeat off leaves the called list as it is', async ({ page }) => {
  await openResult(page, { 'Lớp 6A': twelve }, { settings: { noRepeat: false } })
  await result(page).next.click()
  await expect(stage(page).banner).not.toBeEmpty()
  const [{ calledIds, students }] = (await saved(page)).classes
  expect(calledIds).toEqual([])
  expect(students.filter(({ calledCount }: { calledCount: number }) => calledCount === 1)).toHaveLength(1)
})

for (const way of ['the button', 'Esc'] as const) {
  test(`closing with ${way} records nothing, ends the designation, and frees the stage`, async ({ page }) => {
    await openStage(page, { 'Lớp 6A': twelve })
    const before = await saved(page)
    await lobby(page).settings.click()
    await classTab(page).designation.click()
    await classTab(page).designate.nth(2).click()
    await drawer(page).close.click()
    await stage(page).start.click()
    await finish(page)
    expect(await picked(page)).toEqual([2])
    if (way === 'Esc') await page.keyboard.press('Escape')
    else await result(page).close.click()
    await expect(result(page).root).toHaveCount(0)
    await expect(stage(page).start).toBeFocused()
    expect(await saved(page)).toEqual(before)
    await expect(stage(page).count).toContainText('12/12')
    await lobby(page).settings.click()
    await expect(classTab(page).designation).toContainText('Ngẫu nhiên')
  })
}

test('a designation made during the turn stays for the next one', async ({ page }) => {
  await openStage(page, { 'Lớp 6A': twelve })
  const designate = async (i: number) => {
    await lobby(page).settings.click()
    await classTab(page).designation.click()
    await classTab(page).designate.nth(i).click()
    await drawer(page).close.click()
  }
  await designate(2)
  await stage(page).start.click()
  await page.clock.runFor(1000)
  await designate(8)
  await finish(page)
  expect(await picked(page)).toEqual([2])
  await result(page).next.click()
  await finish(page)
  expect(await picked(page)).toEqual([8])
})

test.describe('another window', () => {
  /** Stores text without the event that this window normally gets. */
  const saveUnnoticed = (page: Page, text: string) =>
    page.evaluate(([key, value]) => localStorage.setItem(key!, value!), [STORAGE_KEY, text])

  test('has saved first: its data and the turn are both kept', async ({ page }) => {
    await openResult(page, { 'Lớp 6A': twelve })
    const [place] = await picked(page)
    await saveUnnoticed(page, withClasses({ 'Lớp 6A': twelve, 'Lớp 7B': ['Vũ Chi'] }))
    await result(page).record.click()
    await expect(result(page).root).toHaveCount(0)
    await expect(message(page)).toContainText('Đã ghi nhận')
    const { classes } = await saved(page)
    expect(classes).toHaveLength(2)
    expect(classes[0].calledIds).toEqual([`s${place}`])
  })

  test('deletes the class while the result is open: it stays for the class to see', async ({ page, context }) => {
    await openResult(page, { 'Lớp 6A': twelve, 'Lớp 7B': ['Vũ Chi'] })
    const names = await result(page).names.allTextContents()
    const theirs = withClasses({ 'Lớp 7B': ['Vũ Chi'] })
    const other = await context.newPage()
    await other.goto('/')
    await saveUnnoticed(other, theirs) // this window gets the event
    await expect(message(page)).toContainText('Lớp đang mở đã bị xóa')
    await expect(stage(page).root).toContainText('Lớp 7B')
    await expect(result(page).names).toHaveText(names)
    await result(page).record.click()
    await expect(result(page).root).toHaveCount(0)
    await expect(message(page)).toContainText('không được ghi nhận, vì lớp “Lớp 6A” đã bị xóa')
    expect(await saved(page)).toEqual(JSON.parse(theirs))
  })

  for (const action of ['record', 'next'] as const) {
    test(`has deleted the class: nothing is recorded and no turn starts (${action})`, async ({ page }) => {
      await openResult(page, { 'Lớp 6A': twelve, 'Lớp 7B': ['Vũ Chi'] })
      const theirs = withClasses({ 'Lớp 7B': ['Vũ Chi'] })
      await saveUnnoticed(page, theirs)
      await result(page)[action].click()
      await expect(result(page).root).toHaveCount(0)
      await expect(message(page)).toContainText('“Lớp 6A” đã bị xóa')
      await expect(stage(page).start).toBeVisible()
      await expect(stage(page).root).toContainText('Lớp 7B')
      expect(await saved(page)).toEqual(JSON.parse(theirs))
    })
  }
})

test.describe('picked students who are no longer in the class', () => {
  const numbersCalled = async (page: Page) => {
    const [{ students, calledIds }] = (await saved(page)).classes
    const called = students.filter(({ calledCount }: { calledCount: number }) => calledCount > 0)
    return { called: called.map(({ id }: { id: string }) => id).sort(), calledIds: [...calledIds].sort() }
  }
  const save = (page: Page, text: string) =>
    page.evaluate(([key, value]) => localStorage.setItem(key!, value!), [STORAGE_KEY, text])

  test('some are left: they are recorded, the others are named', async ({ page }) => {
    await openResult(page, { 'Lớp 6A': twelve }, { settings: { turnSize: 3 } })
    const [gone, ...left] = await picked(page)
    // Another window has corrected a name, which makes a new student.
    const theirs = JSON.parse(withClasses({ 'Lớp 6A': twelve }, { settings: { turnSize: 3 } }))
    Object.assign(theirs.classes[0].students[gone!], { id: 'new', name: 'Trần Văn Sửa' })
    await save(page, JSON.stringify(theirs))
    await result(page).record.click()
    const text = (await message(page).textContent())!
    const [recorded, notRecorded] = text.split('Không ghi nhận cho')
    expect(recorded).toContain('Đã ghi nhận')
    for (const i of left) expect(recorded).toMatch(new RegExp(`${twelve[i]}(?!\\d)`))
    expect(recorded).not.toMatch(new RegExp(`${twelve[gone!]}(?!\\d)`))
    expect(notRecorded).toContain(`${twelve[gone!]}, vì không còn trong danh sách lớp`)
    const ids = left.map((i) => `s${i}`).sort()
    expect(await numbersCalled(page)).toEqual({ called: ids, calledIds: ids })
  })

  test('none is left, after a change in the settings during the turn: nothing is recorded', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': ['Lê An'] })
    await stage(page).start.click()
    await page.clock.runFor(2000)
    await lobby(page).settings.click()
    await classTab(page).names.fill('Lê Ân')
    await classTab(page).save.click()
    await dialog(page).confirm.click() // a student is removed
    await drawer(page).close.click()
    await finish(page)
    await result(page).record.click()
    await expect(message(page)).toHaveText('Không ghi nhận cho Lê An, vì không còn trong danh sách lớp.')
    expect(await numbersCalled(page)).toEqual({ called: [], calledIds: [] })
    await expect(stage(page).count).toContainText('1/1')
  })

  test('the list was emptied and the teacher goes on: both facts are told', async ({ page }) => {
    await openResult(page, { 'Lớp 6A': ['Lê An'] })
    await save(page, withClasses({ 'Lớp 6A': [] }))
    await result(page).next.click()
    await expect(message(page)).toContainText('Không ghi nhận cho Lê An')
    await expect(message(page)).toContainText('chưa có học sinh')
    await expect(message(page)).not.toContainText('Đã ghi nhận')
  })
})

test.describe('a problem with saving is told together with the reason why nobody is left', () => {
  const three = ['Lê An', 'Vũ Chi', 'Đỗ Dung']
  const openLast = (page: Page) => openResult(page, { 'Lớp 6A': three }, { settings: { turnSize: 3 } })
  const refuseWrites = (page: Page) =>
    page.evaluate((key) => {
      const original = Storage.prototype.setItem
      Storage.prototype.setItem = function (name, value) {
        if (name === key) throw new DOMException('full', 'QuotaExceededError')
        original.call(this, name, value)
      }
      Object.assign(window, { allowWrites: () => (Storage.prototype.setItem = original) })
    }, STORAGE_KEY)

  test('not saved', async ({ page }) => {
    await openLast(page)
    await refuseWrites(page)
    await result(page).next.click()
    await expect(message(page)).toContainText('Không lưu được thay đổi')
    await expect(message(page)).toContainText('đều đã lên bảng')
    await expect(classTab(page).called).toHaveCount(3)
    await page.clock.runFor(9000) // two facts take longer to read than one
    await expect(message(page)).toBeVisible()
    await page.clock.runFor(9000)
    await expect(message(page)).toHaveCount(0)
  })

  test('data of a newer version in the storage', async ({ page }) => {
    await openLast(page)
    await page.evaluate((key) => localStorage.setItem(key, '{"version":99}'), STORAGE_KEY)
    await result(page).next.click()
    await expect(message(page)).toContainText('trang này không đọc được')
    await expect(message(page)).toContainText('đều đã lên bảng')
    expect(await saved(page)).toEqual({ version: 99 })
  })

  test('changes that could not be saved are lost', async ({ page }) => {
    await openLast(page)
    await refuseWrites(page)
    await page.keyboard.press('Escape')
    await lobby(page).theme.click()
    await expect(message(page)).toContainText('Không lưu được thay đổi')
    await stage(page).start.click()
    await finish(page)
    const theirs = withClasses({ 'Lớp 6A': three }, { settings: { turnSize: 3 } })
    await page.evaluate(([key, value]) => {
      ;(window as any).allowWrites()
      localStorage.setItem(key!, value!)
    }, [STORAGE_KEY, theirs])
    await result(page).next.click()
    await expect(message(page)).toContainText('đã mất')
    await expect(message(page)).toContainText('Đã ghi nhận lượt của')
    await expect(message(page)).toContainText('đều đã lên bảng')
  })
})

test('full storage: the turn counts for this visit, and a message says it was not saved', async ({ page }) => {
  await openResult(page, { 'Lớp 6A': twelve }, { settings: { turnSize: 3 } }) // more than any gap that is left
  await fillStorage(page)
  await result(page).record.click()
  await expect(message(page)).toContainText('Không lưu được')
  await expect(stage(page).count).toContainText('9/12')
})

test('the result takes the focus on the names, not on a control', async ({ page }) => {
  await openResult(page, { 'Lớp 6A': twelve }, { settings: { turnSize: 2 } })
  const names = result(page).root.getByRole('heading', { level: 2 })
  await expect(names).toBeFocused()
  await expect(names).toHaveAccessibleName(/^Số \d+ Trần Văn Em\d+ Số \d+ Trần Văn Em\d+$/)
  await page.keyboard.press('Tab')
  await expect(result(page).record).toBeFocused()
})

test('F during a result keeps it in front', async ({ page }) => {
  await openResult(page, { 'Lớp 6A': twelve })
  await page.keyboard.press('f')
  await expect.poll(() => page.evaluate(() => document.fullscreenElement !== null)).toBe(true)
  await result(page).record.click()
  await expect(result(page).root).toHaveCount(0)
})
