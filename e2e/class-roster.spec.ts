import { expect, test, type Page } from '@playwright/test'
import { defaultState } from '../src/state'
import {
  classTab, dialog, drawer, lobby, lobbyClass, message, openClasses, openWithSaved, saved,
} from './helpers'

// Node's own; its types are not installed, and only these tests need it.
declare const Buffer: any

const HISTORY = { calledCount: 3, score: 18, lastPerk: 'Gợi ý' }

async function openSettings(page: Page) {
  await page.goto('/')
  await lobby(page).settings.click()
}

async function saveNames(page: Page, names: string) {
  await classTab(page).names.fill(names)
  await classTab(page).save.click()
}

async function importFile(page: Page, content: string | Uint8Array) {
  const chooser = page.waitForEvent('filechooser')
  await classTab(page).import.click()
  await (await chooser).setFiles({ name: 'lop.csv', mimeType: 'text/csv', buffer: Buffer.from(content) })
}

const students = async (page: Page) => (await saved(page)).classes[0].students
const names = async (page: Page) => (await students(page)).map(({ name }: { name: string }) => name)

test.describe('classes', () => {
  test('the first run has a sample class with 35 students', async ({ page }) => {
    await openSettings(page)
    await expect(classTab(page).select).toHaveValue('sample')
    await expect(classTab(page).select).toContainText('Lớp mẫu')
    await expect(classTab(page).students).toHaveCount(35)
  })

  test('names are not given to a spelling service of the browser', async ({ page }) => {
    await openSettings(page)
    await expect(classTab(page).names).toHaveJSProperty('spellcheck', false)
    await classTab(page).add.click()
    await expect(dialog(page).name).toHaveJSProperty('spellcheck', false)
  })

  test('data from before classes existed gets the sample class and keeps its settings', async ({ page }) => {
    await openWithSaved(page, '{"version":1,"settings":{"theme":"dark"}}')
    await expect(lobby(page).theme).toHaveAttribute('aria-pressed', 'true')
    await expect(message(page)).toHaveCount(0)
    await lobby(page).settings.click()
    await expect(classTab(page).students).toHaveCount(35)
  })

  test('a new class is active and empty', async ({ page }) => {
    await openSettings(page)
    await classTab(page).add.click()
    await expect(dialog(page).name).toBeFocused()
    await page.keyboard.type('  Lớp   7B ')
    await page.keyboard.press('Enter')
    await expect(dialog(page).root).toHaveCount(0)
    await expect(message(page)).toContainText('Lớp 7B')
    await expect(classTab(page).select.locator('option:checked')).toHaveText('Lớp 7B')
    await expect(classTab(page).names).toHaveValue('')
    await expect(classTab(page).students).toHaveCount(0)
    await expect(classTab(page).add).toBeFocused()
  })

  test('a blank name is refused for a new class, and can be corrected', async ({ page }) => {
    await openSettings(page)
    await classTab(page).add.click()
    await dialog(page).name.fill('   ')
    await dialog(page).confirm.click()
    await expect(dialog(page).root.getByRole('alert')).toHaveText('Hãy nhập tên lớp.')
    await expect(dialog(page).name).toBeFocused()
    await expect(dialog(page).name).toHaveAccessibleDescription('Hãy nhập tên lớp.')
    expect(await saved(page)).toBeNull()
    await dialog(page).name.fill('Lớp 7B')
    await dialog(page).confirm.click()
    await expect(classTab(page).select.locator('option')).toHaveText(['Lớp mẫu', 'Lớp 7B'])
  })

  test('a blank name is refused when renaming', async ({ page }) => {
    await openSettings(page)
    await classTab(page).rename.click()
    await expect(dialog(page).name).toHaveValue('Lớp mẫu')
    await dialog(page).name.fill('')
    await dialog(page).confirm.click()
    await expect(dialog(page).root.getByRole('alert')).toHaveText('Hãy nhập tên lớp.')
    await dialog(page).cancel.click()
    await expect(classTab(page).select).toContainText('Lớp mẫu')
    expect(await saved(page)).toBeNull()
  })

  test('cancel closes the class dialogs without a change', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': ['Lê An'], 'Lớp 7B': [] })
    const before = await saved(page)
    const { add, rename, remove } = classTab(page)
    for (const opener of [add, rename, remove]) {
      for (const close of ['button', 'Esc']) {
        await opener.click()
        await expect(dialog(page).root).toBeVisible()
        if (opener !== remove) await dialog(page).name.fill('Lớp khác')
        if (close === 'Esc') await page.keyboard.press('Escape')
        else await dialog(page).cancel.click()
        await expect(dialog(page).root).toHaveCount(0)
        await expect(drawer(page).root).toBeVisible()
        await expect(opener).toBeFocused()
      }
    }
    expect(await saved(page)).toEqual(before)
    await expect(classTab(page).select).toHaveValue('Lớp 6A')
  })

  test('Esc while composing letters does not close the drawer', async ({ page }) => {
    await openSettings(page)
    await classTab(page).names.evaluate((element) =>
      element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true })),
    )
    await expect(drawer(page).root).toBeVisible()
  })

  test('switching in the drawer changes roster, attendance and lobby', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': ['Lê An'], 'Lớp 7B': ['Vũ Chi', { name: 'Đỗ Dung', absent: true }] })
    await classTab(page).select.selectOption('Lớp 7B')
    await expect(classTab(page).names).toHaveValue('Vũ Chi\nĐỗ Dung')
    await expect(classTab(page).students).toHaveText(['1. Vũ Chi', '2. Đỗ Dung'])
    await expect(classTab(page).students.nth(1)).toHaveAttribute('aria-pressed', 'true')
    await drawer(page).close.click()
    await expect(lobbyClass(page)).toHaveValue('Lớp 7B')
  })

  test('switching in the lobby is kept after a reload', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': ['Lê An'], 'Lớp 7B': ['Vũ Chi'] })
    await drawer(page).close.click()
    await lobbyClass(page).selectOption('Lớp 7B')
    await page.reload()
    await expect(lobbyClass(page)).toHaveValue('Lớp 7B')
    await lobby(page).settings.click()
    await expect(classTab(page).students).toHaveText(['1. Vũ Chi'])
  })

  test('a new name shows in both selectors and keeps the students', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': ['Lê An'] })
    const before = await students(page)
    await classTab(page).rename.click()
    await dialog(page).name.fill('Lớp 9C')
    await dialog(page).confirm.click()
    await expect(message(page)).toContainText('Lớp 9C')
    await expect(classTab(page).select.locator('option')).toHaveText(['Lớp 9C'])
    await expect(page.locator('main select option')).toHaveText(['Lớp 9C'])
    expect(await students(page)).toEqual(before)
  })

  test('a class is deleted after a question that names it', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': ['Lê An', 'Vũ Chi'], 'Lớp 7B': [] })
    await classTab(page).remove.click()
    await expect(dialog(page).root).toHaveAccessibleName('Xóa lớp “Lớp 6A”?')
    await expect(dialog(page).root).toContainText('2 học sinh')
    await expect(dialog(page).cancel).toBeFocused()
    await dialog(page).confirm.click()
    await expect(classTab(page).select.locator('option')).toHaveText(['Lớp 7B'])
    await expect(classTab(page).select).toHaveValue('Lớp 7B')
  })

  test('the only class cannot be deleted', async ({ page }) => {
    await openSettings(page)
    await classTab(page).remove.click()
    await expect(message(page)).toContainText('ít nhất một lớp')
    await expect(dialog(page).root).toHaveCount(0)
    await expect(classTab(page).students).toHaveCount(35)
  })
})

test.describe('another window', () => {
  const three = { A: ['Lê An'], B: ['Vũ Chi', 'Đỗ Dung'], C: [] }
  const classNames = async (page: Page) => (await saved(page)).classes.map(({ name }: { name: string }) => name)

  /** Opens the same classes in a second window, both on class A. */
  async function openTwo(page: Page) {
    await openClasses(page, three)
    const other = await page.context().newPage()
    await other.goto('/')
    return other
  }
  async function deleteActive(page: Page) {
    await lobby(page).settings.click()
    await classTab(page).remove.click()
    await dialog(page).confirm.click()
    await expect(dialog(page).root).toHaveCount(0)
  }

  test('a question or a rename keeps its class when another window switches', async ({ page }) => {
    const other = await openTwo(page)
    await classTab(page).remove.click()
    await lobbyClass(other).selectOption('B')
    await expect.poll(async () => (await saved(page)).activeClassId).toBe('B')
    await expect(dialog(page).root).toHaveAccessibleName('Xóa lớp “A”?')
    await dialog(page).cancel.click()
    await classTab(page).rename.click()
    await dialog(page).name.fill('A mới')
    await lobbyClass(other).selectOption('C')
    await expect.poll(async () => (await saved(page)).activeClassId).toBe('C')
    await dialog(page).confirm.click()
    await expect(message(page)).toContainText('A mới')
    expect(await classNames(page)).toEqual(['A mới', 'B', 'C'])
    await classTab(page).remove.click()
    await dialog(page).confirm.click()
    await expect(dialog(page).root).toHaveCount(0)
    expect(await classNames(page)).toEqual(['B', 'C'])
  })

  for (const action of ['rename', 'remove'] as const) {
    test(`${action}: nothing happens when another window has deleted the class`, async ({ page }) => {
      const other = await openTwo(page)
      await classTab(page)[action].click()
      if (action === 'rename') await dialog(page).name.fill('A mới')
      await deleteActive(other)
      await expect(message(page)).toContainText('đã bị xóa ở một cửa sổ khác')
      const before = await saved(page)
      if (action === 'remove') await expect(dialog(page).root).toHaveAccessibleName('Xóa lớp “A”?')
      await dialog(page).confirm.click()
      await expect(message(page)).toContainText('Lớp “A” đã bị xóa ở một cửa sổ khác. Không có gì thay đổi')
      expect(await saved(page)).toEqual(before)
      expect(await classNames(page)).toEqual(['B', 'C'])
    })
  }

  test('a question about a list closes when another window deletes the class', async ({ page }) => {
    const other = await openTwo(page)
    await saveNames(page, 'Hồ Em')
    await expect(dialog(page).root).toBeVisible()
    await deleteActive(other)
    await expect(dialog(page).root).toHaveCount(0)
    await expect(message(page)).toContainText('đã bị xóa ở một cửa sổ khác')
    await expect(classTab(page).names).toHaveValue('Vũ Chi\nĐỗ Dung')
    expect((await saved(page)).classes[0].students).toHaveLength(2)
  })

  test('a file is not imported when its class is deleted while it is read', async ({ page }) => {
    const other = await openTwo(page)
    await page.evaluate(() => {
      const read = Blob.prototype.arrayBuffer
      Blob.prototype.arrayBuffer = async function () {
        await new Promise((resolve) => window.addEventListener('go', resolve, { once: true }))
        return read.call(this)
      }
    })
    await importFile(page, 'Hồ Em')
    await deleteActive(other)
    await expect(classTab(page).select).toHaveValue('B')
    const before = await saved(page)
    await page.evaluate(() => window.dispatchEvent(new Event('go')))
    await expect(message(page)).toContainText('Lớp “A” không còn được mở, nên tệp chưa được nhập')
    expect(await saved(page)).toEqual(before)
  })

  test('typing goes on when another window switches the class', async ({ page }) => {
    const other = await openTwo(page)
    await classTab(page).names.fill('Hồ')
    await lobbyClass(other).selectOption('B')
    await expect.poll(async () => (await saved(page)).activeClassId).toBe('B')
    await page.keyboard.type(' f')
    await expect(classTab(page).names).toBeFocused()
    await expect(classTab(page).names).toHaveValue('Hồ f')
    expect(await page.evaluate(() => document.fullscreenElement)).toBeNull()
  })
})

test.describe('name list', () => {
  test('12 pasted names become students 1 to 12', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': [] })
    const list = Array.from({ length: 12 }, (_, i) => `Học sinh ${String.fromCharCode(65 + i)}`)
    await page.evaluate((text) => {
      const field = document.querySelector('textarea')!
      field.focus()
      document.execCommand('insertText', false, text) // takes the same way as a paste
    }, list.join('\n'))
    await classTab(page).save.click()
    await expect(message(page)).toContainText('Đã lưu 12 học sinh')
    expect(await names(page)).toEqual(list)
    await expect(classTab(page).students.first()).toHaveText('1. sinh A')
    await expect(classTab(page).students.last()).toHaveText('12. sinh L')
  })

  test('60 names are stored and shown in order', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': [] })
    const list = Array.from({ length: 60 }, (_, i) => `Em ${i + 1}`)
    await saveNames(page, list.join('\n'))
    await expect(classTab(page).students).toHaveText(list.map((name, i) => `${i + 1}. ${name}`))
    expect(await names(page)).toEqual(list)
  })

  test('a messy list is cleaned', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': [] })
    await saveNames(page, '\n   Lê An  \n\n3. Trần  Bình\n4\tCường\n   \nHà, 8.5; nữ')
    await expect(message(page)).toContainText('Đã lưu 4 học sinh')
    expect(await names(page)).toEqual(['Lê An', 'Trần Bình', 'Cường', 'Hà, 8.5; nữ'])
    await expect(classTab(page).names).toHaveValue('Lê An\nTrần Bình\nCường\nHà, 8.5; nữ')
  })

  for (const [columns, text] of [
    ['number, name and mark', '1\tLê Văn An\t8\n2\tVũ Chi\t9'],
    ['family and given name', 'Lê Văn\tAn\nVũ\tChi'],
  ] as const) {
    test(`spreadsheet columns: ${columns}`, async ({ page }) => {
      await openClasses(page, { 'Lớp 6A': [] })
      await saveNames(page, text)
      await expect(classTab(page).students).toHaveCount(2)
      expect(await names(page)).toEqual(['Lê Văn An', 'Vũ Chi'])
    })
  }

  test('decomposed letters are the same student', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': [{ name: 'Nguyễn Thị Hồng', ...HISTORY }] })
    const before = await students(page)
    await saveNames(page, 'Nguyễn Thị  Hồng'.normalize('NFD'))
    await expect(message(page)).toContainText('Đã lưu 1 học sinh')
    expect(await students(page)).toEqual(before)
  })

  test('a list without names is refused', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': ['Lê An'] })
    const before = await saved(page)
    await saveNames(page, '  \n\n \t ')
    await expect(message(page)).toContainText('ít nhất một tên')
    expect(await saved(page)).toEqual(before)
  })

  test('history survives a saved list', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': [{ name: 'Lê An', absent: true, ...HISTORY }, 'Vũ Chi'] })
    const [an] = await students(page)
    await saveNames(page, 'Đỗ Dung\nVũ Chi\nLê An')
    await expect(classTab(page).students).toHaveCount(3)
    const after = await students(page)
    expect(after[2]).toEqual(an)
    expect(after[0]).toEqual({ id: expect.any(String), name: 'Đỗ Dung', absent: false, calledCount: 0, lastPerk: '', grades: {} })
  })

  test('the same name twice gives two students', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': [] })
    await saveNames(page, 'Lê An\nLê An')
    await classTab(page).students.nth(1).click()
    await expect(classTab(page).students.nth(0)).toHaveAttribute('aria-pressed', 'false')
    await expect(classTab(page).students.nth(1)).toHaveAttribute('aria-pressed', 'true')
  })

  test('of two students with one name, the first stays and the question shows the other', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': [{ name: 'Lê An', score: 1 }, 'Vũ Chi', { name: 'Lê An', score: 2 }] })
    await saveNames(page, 'Vũ Chi\nLê An')
    await expect(dialog(page).root.getByRole('listitem')).toHaveText(['3. Lê An'])
    await dialog(page).confirm.click()
    await expect(classTab(page).students).toHaveCount(2)
    expect((await students(page))[1]).toMatchObject({ name: 'Lê An', score: 1 })
  })

  test('the app asks before save, import and sample remove students; cancel changes nothing', async ({ page }) => {
    const many = Array.from({ length: 10 }, (_, i) => `Em ${i + 1}`)
    await openClasses(page, { 'Lớp 6A': ['Lê An', ...many] })
    const before = await saved(page)
    const actions = {
      import: () => importFile(page, 'Họ và tên\nLê An'),
      sample: () => classTab(page).sample.click(),
      save: () => saveNames(page, 'Lê An'),
    }
    for (const [name, act] of Object.entries(actions)) {
      await act()
      await expect(dialog(page).root).toContainText(`${name === 'sample' ? 11 : 10} học sinh`)
      await expect(dialog(page).root.getByRole('listitem')).toHaveCount(5)
      await expect(dialog(page).root).toContainText(`và ${name === 'sample' ? 6 : 5} em khác`)
      await expect(dialog(page).cancel).toBeFocused()
      if (name === 'import') await page.keyboard.press('Escape')
      else await dialog(page).cancel.click()
      await expect(dialog(page).root).toHaveCount(0)
      await expect(drawer(page).root).toBeVisible()
      expect(await saved(page)).toEqual(before)
    }
  })

  test('a confirmed list removes one student and keeps the history of the others', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': [{ name: 'Lê An', ...HISTORY }, 'Vũ Chi'] })
    const [an] = await students(page)
    await saveNames(page, 'Lê An')
    await expect(dialog(page).root.getByRole('listitem')).toHaveText(['2. Vũ Chi'])
    await dialog(page).confirm.click()
    await expect(message(page)).toContainText('Đã lưu 1 học sinh')
    expect(await students(page)).toEqual([an])
  })

  test('one more name is saved without a question', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': ['Lê An'] })
    await saveNames(page, 'Lê An\nVũ Chi')
    await expect(classTab(page).students).toHaveCount(2)
    await expect(dialog(page).root).toHaveCount(0)
  })

  test('a double click on the sample button does not answer the question', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 })
    await openClasses(page, { 'Lớp 6A': ['Lê An'] })
    const before = await saved(page)
    // Second click of the pair, right on the button that confirms.
    await classTab(page).sample.click()
    const box = (await dialog(page).confirm.boundingBox())!
    await page.mouse.move(box.x + 10, box.y + 10)
    await page.mouse.down({ clickCount: 2 })
    await page.mouse.up({ clickCount: 2 })
    await expect(dialog(page).root).toBeVisible()
    expect(await saved(page)).toEqual(before)
    await dialog(page).confirm.click()
    await expect(classTab(page).students).toHaveCount(35)
  })

  test('edits that are not saved survive closing the drawer and switching the class', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': [], 'Lớp 7B': ['Vũ Chi'] })
    const note = drawer(page).root.getByText('thay đổi chưa lưu')
    await expect(note).toHaveCount(0)
    await classTab(page).names.fill('Lê An\nĐỗ Dung')
    await expect(note).toBeVisible()
    await page.keyboard.press('Escape')
    await lobby(page).settings.click()
    await expect(classTab(page).names).toHaveValue('Lê An\nĐỗ Dung')
    await classTab(page).select.selectOption('Lớp 7B')
    await expect(classTab(page).names).toHaveValue('Vũ Chi')
    await expect(note).toHaveCount(0)
    await classTab(page).select.selectOption('Lớp 6A')
    await expect(classTab(page).names).toHaveValue('Lê An\nĐỗ Dung')
    await classTab(page).save.click()
    await expect(note).toHaveCount(0)
    expect(await names(page)).toEqual(['Lê An', 'Đỗ Dung'])
  })

  test('the app asks before sample or import replace edits that are not saved', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': [] })
    await classTab(page).names.fill('Lê An')
    for (const act of [() => classTab(page).sample.click(), () => importFile(page, 'Vũ Chi')]) {
      await act()
      await expect(dialog(page).root).toContainText('chưa được lưu')
      await dialog(page).cancel.click()
      await expect(classTab(page).names).toHaveValue('Lê An')
    }
    await classTab(page).sample.click()
    await dialog(page).confirm.click()
    await expect(classTab(page).students).toHaveCount(35)
    await expect(drawer(page).root.getByText('thay đổi chưa lưu')).toHaveCount(0)
  })

  test('the sample fills an empty class', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': [] })
    await classTab(page).sample.click()
    await expect(message(page)).toContainText('35 tên mẫu')
    expect(await names(page)).toEqual(defaultState.classes[0]!.students.map(({ name }) => name))
  })

  test('when saving fails, the failure is the message that stays', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': [] })
    await page.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('full', 'QuotaExceededError')
      }
    })
    await classTab(page).sample.click()
    await expect(classTab(page).students).toHaveCount(35)
    await expect(message(page)).toContainText('Không lưu được')
  })
})

test.describe('import', () => {
  const utf16 = (text: string) => Buffer.from('\uFEFF' + text, 'utf16le')
  for (const [name, content] of [
    ['comma, Vietnamese headers', 'STT,Họ và tên,Ngày sinh,Điểm\r\n1,"Lê Văn An",1/2/2013,8\r\n2,Vũ Chi,,9\r\n'],
    ['semicolon, code, split names', 'STT;Mã HS;Họ đệm;Tên;Lớp\r\n1;HS001;Lê Văn;An;8A1\r\n2;HS002;Vũ;Chi;8A1\r\n'],
    ['English headers', 'Student Name,Email\nLê Văn An,an@example.com\nVũ Chi,chi@example.com\n'],
    ['title and merged header', 'TRƯỜNG THCS A;;;\r\nSTT;Họ và tên;;Lớp\r\n1;Lê Văn;An;8A1\r\n2;Vũ;Chi;8A1\r\n'],
    ['tab, name and mark', 'Lê Văn An\t8\nVũ Chi\t9,5\n'],
    ['plain text', 'Lê Văn An\nVũ Chi\n'],
    ['UTF-8 with a byte-order mark', '\uFEFFHọ và tên;Điểm\r\nLê Văn An;8\r\nVũ Chi;9\r\n'],
    ['Excel Unicode text', utf16('STT\tHọ và tên\tĐiểm\r\n1\tLê Văn An\t8\r\n2\tVũ Chi\t9\r\n')],
  ] as const) {
    test(`reads: ${name}`, async ({ page }) => {
      await openClasses(page, { 'Lớp 6A': [] })
      await importFile(page, content)
      await expect(message(page)).toContainText('Đã nhập 2 học sinh')
      await expect(classTab(page).names).toHaveValue('Lê Văn An\nVũ Chi')
      expect(await names(page)).toEqual(['Lê Văn An', 'Vũ Chi'])
    })
  }

  test('history survives an import', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': [{ name: 'Lê An', ...HISTORY }] })
    const [an] = await students(page)
    await importFile(page, 'Họ và tên\nVũ Chi\nLê An')
    await expect(classTab(page).students).toHaveCount(2)
    expect(await students(page)).toEqual([{ id: expect.any(String), name: 'Vũ Chi', absent: false, calledCount: 0, lastPerk: '', grades: {} }, an])
  })

  test('lines that give no student are shown before the import', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': [] })
    const before = await saved(page)
    const file = 'STT;Họ và tên;;Lớp\n1;Lê;Bảo An;6A\n;Vũ;Chi;6A\n;Tổng số: 1 học sinh;;\n'
    await importFile(page, file)
    await expect(dialog(page).root).toContainText('2 dòng sẽ bị bỏ qua')
    await expect(dialog(page).root.getByRole('listitem')).toHaveText(['Vũ Chi 6A', 'Tổng số: 1 học sinh'])
    await dialog(page).cancel.click()
    expect(await saved(page)).toEqual(before)
    await importFile(page, file)
    await dialog(page).confirm.click()
    await expect(message(page)).toContainText('Đã nhập 1 học sinh')
    expect(await names(page)).toEqual(['Lê Bảo An'])
  })

  test('unusable files are refused, and the same file can be chosen again', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': ['Lê An'] })
    const before = await saved(page)
    for (const [content, text] of [
      ['', 'Không tìm thấy tên'],
      ['STT;Họ và tên;Lớp\n', 'Không tìm thấy tên'],
      ['Họ và tên;Lớp\nTr?n Bình;8A1', 'CSV UTF-8'],
      [Buffer.from([0x50, 0x4b, 0x03, 0x04, 0xff, 0x00]), 'CSV UTF-8'],
      ['Lê An\n'.repeat(200_000), 'lớn hơn 1 MB'],
    ] as const) {
      await importFile(page, content)
      await expect(message(page)).toContainText(text)
      expect(await saved(page)).toEqual(before)
    }
    await importFile(page, 'Lê An')
    await expect(message(page)).toContainText('Đã nhập 1 học sinh')
  })
})

test.describe('attendance', () => {
  test('names are shown as text', async ({ page }) => {
    await openClasses(page, { 'Lớp <i>6A</i>': [] })
    const list = ['<b>Lê An</b>', '<img src=x onerror=document.title=1>', 'Vũ &amp; Chi']
    await saveNames(page, list.join('\n'))
    await expect(classTab(page).students).toHaveText(['1. <b>Lê An</b>', '2. src=x onerror=document.title=1>', '3. &amp; Chi'])
    await expect(classTab(page).select).toContainText('Lớp <i>6A</i>')
    await saveNames(page, 'Vũ Chi')
    await expect(dialog(page).root.getByRole('listitem')).toHaveText(list.map((name, i) => `${i + 1}. ${name}`))
    await expect(page.locator('.drawer :is(b, i, img)')).toHaveCount(0)
  })

  test('short names, and full names when two would look the same', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': ['Nguyễn Hoàng Bảo Long', 'Lê An'], 'Lớp 7B': ['Nguyễn Bảo Long', 'Trần Bảo Long'] })
    await expect(classTab(page).students).toHaveText(['1. Bảo Long', '2. Lê An'])
    await classTab(page).select.selectOption('Lớp 7B')
    await expect(classTab(page).students).toHaveText(['1. Nguyễn Bảo Long', '2. Trần Bảo Long'])
  })

  test('two of twelve are marked, one is unmarked, and the mark lasts until the next day', async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 11, 25, 8) })
    await openClasses(page, { 'Lớp 6A': Array.from({ length: 12 }, (_, i) => `Em ${i + 1}`) })
    const { students: chips } = classTab(page)
    await chips.nth(1).click()
    await chips.nth(4).click()
    await expect(page.getByRole('heading', { name: 'Điểm danh (vắng 2/12)' })).toBeVisible()
    await expect(chips.nth(1)).toHaveAttribute('aria-pressed', 'true')
    await expect(chips.nth(1)).toHaveCSS('text-decoration-line', 'line-through')
    await expect(chips.nth(0)).toHaveCSS('text-decoration-line', 'none')
    await chips.nth(1).click()
    await expect(chips.nth(1)).toHaveAttribute('aria-pressed', 'false')
    await page.clock.setSystemTime(new Date(2026, 11, 26, 8))
    await page.reload()
    await lobby(page).settings.click()
    await expect(page.getByRole('heading', { name: 'Điểm danh (vắng 1/12)' })).toBeVisible()
    await expect(chips.nth(4)).toHaveAttribute('aria-pressed', 'true')
  })

  test('the text says that marks stay, and never "today"', async ({ page }) => {
    await openSettings(page)
    await expect(drawer(page).root).toContainText('Dấu vắng được giữ cho đến khi')
    await expect(drawer(page).root).not.toContainText(/hôm nay/i)
  })

  test('everyone present clears the active class only', async ({ page }) => {
    const absent = (name: string) => ({ name, absent: true })
    await openClasses(page, { 'Lớp 6A': [absent('Lê An'), 'Vũ Chi', absent('Đỗ Dung')], 'Lớp 7B': [absent('Hồ Em')] })
    await classTab(page).everyonePresent.click()
    await expect(page.getByRole('heading', { name: 'Điểm danh (vắng 0/3)' })).toBeVisible()
    await classTab(page).select.selectOption('Lớp 7B')
    await expect(page.getByRole('heading', { name: 'Điểm danh (vắng 1/1)' })).toBeVisible()
  })

  test('absent and present again keeps the history', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': [{ name: 'Lê An', ...HISTORY }] })
    const before = await students(page)
    await classTab(page).students.click()
    expect(await students(page)).toEqual([{ ...before[0], absent: true }])
    await classTab(page).students.click()
    expect(await students(page)).toEqual(before)
  })
})

test.describe('layout', () => {
  const long = ['Nguyễn Phan Hoàng Gia Bảo Long Thành Đạt Phúc Lộc Thọ', 'W'.repeat(70), `<b>${'Trần'.repeat(20)}</b>`]
  const sixty = [...long, ...Array.from({ length: 57 }, (_, i) => `Nguyễn Thị Hoàng Khánh ${i + 1}`)]
  for (const [width, size] of [[320, '100%'], [320, '200%'], [1280, '100%']] as const) {
    test(`60 students and long names fit at ${width} px with ${size} text`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 })
      await openClasses(page, { ['Lớp ' + 'M'.repeat(60)]: sixty, 'Lớp 7B': [] })
      await page.evaluate((fontSize) => (document.documentElement.style.fontSize = fontSize), size)
      await expect.poll(async () => (await drawer(page).root.boundingBox())!.x + (await drawer(page).root.boundingBox())!.width).toBe(width)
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
      await expect(classTab(page).students).toHaveCount(60)
      expect(await cut()).toEqual([])
      await classTab(page).sample.click()
      await expect(dialog(page).root).toBeVisible()
      expect(await cut()).toEqual([])
      await dialog(page).cancel.click()
      await classTab(page).remove.click()
      await expect(dialog(page).root).toBeVisible()
      expect(await cut()).toEqual([])
    })
  }
})
