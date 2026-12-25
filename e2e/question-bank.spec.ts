import { expect, test, type Page } from '@playwright/test'
import {
  classTab, dialog, drawer, lobby, lobbyClass, message, openClasses, openQuestions, openWithSaved, questionTab, saved, saveUnnoticed,
} from './helpers'

// Node's own; its types are not installed.
declare const Buffer: any
const R = String.raw

const questions = async (page: Page) =>
  (await saved(page)).questions.map(({ subject, text, answer }: Record<string, string>) => [subject, text, answer])

async function add(page: Page, text: string, { subject = '', answer = '' } = {}) {
  await questionTab(page).subject.fill(subject)
  await questionTab(page).text.fill(text)
  await questionTab(page).answer.fill(answer)
  await questionTab(page).add.click()
}

async function chooseFile(page: Page, content: string | Uint8Array, name = 'cau-hoi.csv') {
  const chooser = page.waitForEvent('filechooser')
  await questionTab(page).import.click()
  await (await chooser).setFiles({ name, mimeType: 'text/csv', buffer: Buffer.from(content) })
}

test.describe('bank', () => {
  test('the first run has five samples, with formulas that can all be read', async ({ page }) => {
    await openQuestions(page)
    const { items, title } = questionTab(page)
    await expect(items).toHaveCount(5)
    await expect(title).toHaveText('Kho câu hỏi (5)')
    for (const summary of await items.locator('summary').all()) await summary.click()
    expect(await items.locator('math').count()).toBeGreaterThan(3)
    await expect(items.locator('.invalid')).toHaveCount(0)
    await expect(items.filter({ hasText: /[$\\]|\*/ })).toHaveCount(0)
    expect(await saved(page)).toBeNull()
  })

  test('data from before questions existed gets the samples and keeps the rest', async ({ page }) => {
    await openWithSaved(page, '{"version":1,"settings":{"theme":"dark"},"classes":[{"id":"A","name":"Lớp 6A","students":[]}]}')
    await expect(message(page)).toHaveCount(0)
    await expect(lobby(page).theme).toHaveAttribute('aria-pressed', 'true')
    await expect(lobbyClass(page)).toHaveValue('A')
    await lobby(page).settings.click()
    await drawer(page).questionTab.click()
    await expect(questionTab(page).items).toHaveCount(5)
  })

  test('a new question is first, is confirmed and stays after a reload', async ({ page }) => {
    await openQuestions(page)
    await add(page, 'Tính:\n$1 + 1$', { subject: '  Toán   1 ', answer: '$2$' })
    await expect(message(page)).toHaveText('Đã thêm câu hỏi.')
    const { title, items, subject, text, answer, notAdded } = questionTab(page)
    await expect(title).toHaveText('Kho câu hỏi (6)')
    await expect(items.first()).toContainText('Toán 1')
    // Ready for the next one with the same subject.
    await expect(subject).toHaveValue('  Toán   1 ')
    await expect(text).toHaveValue('')
    await expect(answer).toHaveValue('')
    await expect(notAdded).toHaveCount(0)
    await page.reload()
    await lobby(page).settings.click()
    await drawer(page).questionTab.click()
    await expect(items).toHaveCount(6)
    expect((await questions(page))[0]).toEqual(['Toán 1', 'Tính:\n$1 + 1$', '$2$'])
  })

  test('a double click on add adds one question and keeps its message', async ({ page }) => {
    await openQuestions(page, [])
    await questionTab(page).text.fill('Nêu ý nghĩa.')
    // At its upper edge the second click still meets the button, which has moved up a line.
    await questionTab(page).add.dblclick({ position: { x: 20, y: 2 } })
    await expect(message(page)).toHaveText('Đã thêm câu hỏi.')
    await expect(questionTab(page).items).toHaveCount(1)
  })

  test('a question without text is refused', async ({ page }) => {
    await openQuestions(page, [])
    const before = await saved(page)
    await add(page, ' \n \n', { subject: 'Toán', answer: '2' })
    await expect(message(page)).toHaveText('Hãy nhập nội dung câu hỏi.')
    await expect(questionTab(page).text).toBeFocused()
    await expect(questionTab(page).answer).toHaveValue('2')
    expect(await saved(page)).toEqual(before)
  })

  test('a question without a subject gets the default one', async ({ page }) => {
    await openQuestions(page, [])
    await add(page, 'Nêu ý nghĩa.', { subject: '  ' })
    await expect(questionTab(page).items).toContainText('Câu hỏi chung')
    expect(await questions(page)).toEqual([['Câu hỏi chung', 'Nêu ý nghĩa.', '']])
  })

  test('deleting asks first and shows the question; cancel and confirm', async ({ page }) => {
    await openQuestions(page, [{ text: 'một' }, { subject: 'Lí', text: 'hai $x^2$' }, { text: 'ba' }])
    const { remove, items, title } = questionTab(page)
    await expect(remove.nth(1)).toHaveAccessibleName('Xóa câu hỏi thứ 2: Lí')
    await remove.nth(1).click()
    await expect(dialog(page).root).toContainText('Lí')
    await expect(dialog(page).root).toContainText('hai')
    await expect(dialog(page).root.locator('msup')).toHaveCount(1)
    await expect(dialog(page).cancel).toBeFocused()
    await dialog(page).cancel.click()
    await expect(items).toHaveCount(3)
    await expect(remove.nth(1)).toBeFocused()
    await remove.nth(1).click()
    await dialog(page).confirm.click()
    await expect(message(page)).toHaveText('Đã xóa câu hỏi.')
    await expect(title).toBeFocused()
    await page.reload()
    expect((await questions(page)).map(([, text]: string[]) => text)).toEqual(['một', 'ba'])
  })

  test('an emptied bank stays empty and says how to go on', async ({ page }) => {
    await openQuestions(page, [{}])
    await questionTab(page).remove.click()
    await dialog(page).confirm.click()
    await expect(questionTab(page).items).toHaveCount(0)
    await page.reload()
    await lobby(page).settings.click()
    await drawer(page).questionTab.click()
    await expect(questionTab(page).title).toHaveText('Kho câu hỏi (0)')
    await expect(drawer(page).root).toContainText('Kho đang trống. Hãy thêm câu hỏi')
  })

  test('the samples fill an empty bank without a question', async ({ page }) => {
    await openQuestions(page, [])
    await questionTab(page).samples.click()
    await expect(dialog(page).root).toHaveCount(0)
    await expect(questionTab(page).items).toHaveCount(5)
    expect(await questions(page)).toHaveLength(5)
  })

  test('the samples replace own questions only after an answer', async ({ page }) => {
    await openQuestions(page, [{ text: 'của tôi 1' }, { text: 'của tôi 2' }])
    const { samples, items } = questionTab(page)
    await samples.dblclick() // the second click must not answer
    await expect(dialog(page).root).toContainText('2 câu hỏi khác trong kho sẽ mất')
    await dialog(page).cancel.click()
    await expect(items).toHaveCount(2)
    await samples.click()
    await dialog(page).confirm.click()
    await expect(items).toHaveCount(5)
    await expect(items.filter({ hasText: 'của tôi' })).toHaveCount(0)
    await samples.click() // only samples are left, so nothing would be lost
    await expect(dialog(page).root).toHaveCount(0)
  })

  test('all classes have the same questions', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': ['Lê An'], 'Lớp 7B': ['Vũ Chi'] })
    await drawer(page).questionTab.click()
    await add(page, 'Câu của cả hai lớp')
    await drawer(page).classTab.click()
    await classTab(page).select.selectOption('Lớp 7B')
    await drawer(page).questionTab.click()
    await expect(questionTab(page).items.first()).toContainText('Câu của cả hai lớp')
    await expect(questionTab(page).items).toHaveCount(6)
  })

  test('an answer is hidden until it is opened, and missing answers are not offered', async ({ page }) => {
    await openQuestions(page, [{ answer: R`Đó là $\frac{3}{4}$` }, {}])
    const [first, second] = [questionTab(page).items.first(), questionTab(page).items.nth(1)]
    await expect(first.locator('mfrac')).toBeHidden()
    await first.getByText('Đáp án').click()
    await expect(first.locator('mfrac')).toBeVisible()
    await expect(first.getByText('Đó là')).toBeVisible()
    await expect(second.locator('summary')).toHaveCount(0)
  })

  test('a saved question with an empty id does not disturb the fields', async ({ page }) => {
    await openQuestions(page, [{ id: '', text: 'cũ' }])
    await questionTab(page).text.fill('mới')
    await expect(questionTab(page).text).toHaveValue('mới')
    await questionTab(page).add.click()
    await expect(questionTab(page).items).toHaveCount(2)
  })

  test('the fields for question and answer are described by the hint on formulas', async ({ page }) => {
    await openQuestions(page)
    for (const field of [questionTab(page).text, questionTab(page).answer]) {
      await expect(field).toHaveAccessibleDescription(/công thức LaTeX giữa hai dấu \$/)
    }
  })

  test('the fields are not given to a spelling service or the memory of the browser', async ({ page }) => {
    await openQuestions(page)
    for (const field of [questionTab(page).subject, questionTab(page).text, questionTab(page).answer]) {
      await expect(field).toHaveJSProperty('spellcheck', false)
      await expect(field).toHaveAttribute('autocomplete', 'off')
    }
  })
})

test.describe('typed text', () => {
  const fill = async (page: Page) => {
    await questionTab(page).subject.fill('Sử')
    await questionTab(page).text.fill('Nêu ý nghĩa.')
    await questionTab(page).answer.fill('Ý một')
  }
  const expectTyped = async (page: Page) => {
    await expect(questionTab(page).subject).toHaveValue('Sử')
    await expect(questionTab(page).text).toHaveValue('Nêu ý nghĩa.')
    await expect(questionTab(page).answer).toHaveValue('Ý một')
    await expect(questionTab(page).notAdded).toBeVisible()
  }
  test('survives another tab and closing the drawer', async ({ page }) => {
    await openQuestions(page)
    await expect(questionTab(page).notAdded).toHaveCount(0)
    await fill(page)
    await drawer(page).displayTab.click()
    await drawer(page).questionTab.click()
    await expectTyped(page)
    await drawer(page).close.click()
    await lobby(page).settings.click()
    await expectTyped(page)
  })

  test('does not come back after it was added and then removed', async ({ page }) => {
    await openQuestions(page, [])
    const expectEmpty = async () => {
      await expect(questionTab(page).text).toHaveValue('')
      await expect(questionTab(page).answer).toHaveValue('')
      await expect(questionTab(page).notAdded).toHaveCount(0)
    }
    await fill(page)
    await questionTab(page).add.click()
    await questionTab(page).remove.click()
    await dialog(page).confirm.click()
    await expect(questionTab(page).items).toHaveCount(0)
    await expectEmpty()
    await fill(page)
    await questionTab(page).add.click()
    await questionTab(page).samples.click()
    await dialog(page).confirm.click()
    await expect(questionTab(page).items).toHaveCount(5)
    await expectEmpty()
  })

  test('does not come back when it could not be saved and is deleted', async ({ page }) => {
    await openQuestions(page, [])
    await page.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('full', 'QuotaExceededError')
      }
    })
    await fill(page)
    await questionTab(page).add.click()
    await expect(message(page)).toContainText('Không lưu được')
    await questionTab(page).remove.click()
    await dialog(page).confirm.click()
    await expect(questionTab(page).items).toHaveCount(0)
    await expect(questionTab(page).text).toHaveValue('')
    await expect(questionTab(page).notAdded).toHaveCount(0)
  })

  test('stays when another window has saved first, and can be added again', async ({ page }) => {
    await openQuestions(page, [])
    await fill(page)
    const { settings, ...rest } = await saved(page)
    await saveUnnoticed(page, JSON.stringify({ ...rest, settings: { ...settings, theme: 'dark' } }))
    await questionTab(page).add.click()
    await expect(message(page)).toContainText('hãy làm lại')
    await expect(questionTab(page).items).toHaveCount(0)
    await expectTyped(page)
    await questionTab(page).add.click()
    await expect(message(page)).toHaveText('Đã thêm câu hỏi.')
    expect(await questions(page)).toEqual([['Sử', 'Nêu ý nghĩa.', 'Ý một']])
    expect((await saved(page)).settings.theme).toBe('dark')
    await expect(questionTab(page).text).toHaveValue('')
  })

  test('comes back when an unsaved question is replaced by another window', async ({ page, context }) => {
    await openQuestions(page, [])
    const other = await context.newPage()
    await other.goto('/')
    await page.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('full', 'QuotaExceededError')
      }
    })
    await fill(page)
    await questionTab(page).add.click()
    await expect(message(page)).toContainText('Không lưu được')
    await expect(questionTab(page).items).toHaveCount(1)
    await expect(questionTab(page).text).toHaveValue('') // it is in the list, so far
    await lobby(other).theme.click()
    await expect(message(page)).toContainText('câu hỏi vừa nhập, nếu có, vẫn còn trong khung nhập')
    await expect(questionTab(page).items).toHaveCount(0)
    await expectTyped(page)
  })

  test('a question deleted in another window: nothing else is deleted', async ({ page, context }) => {
    await openQuestions(page, [{ text: 'một' }, { text: 'hai' }])
    const other = await context.newPage()
    await other.goto('/')
    await questionTab(page).remove.first().click()
    const state = await saved(other)
    await saveUnnoticed(other, JSON.stringify({ ...state, questions: state.questions.slice(1) })) // this one gets the event
    await expect(questionTab(page).items).toHaveCount(1)
    await expect(dialog(page).root).toContainText('một')
    await dialog(page).confirm.click()
    await expect(message(page)).toContainText('đã bị xóa ở một cửa sổ khác')
    await expect(questionTab(page).title).toBeFocused()
    expect((await questions(page)).map(([, text]: string[]) => text)).toEqual(['hai'])
  })
})

test.describe('files', () => {
  for (const [name, separator] of [['commas', ','], ['semicolons', ';'], ['tabs', '\t']] as const) {
    test(`a table with ${name} adds its questions before the others`, async ({ page }) => {
      await openQuestions(page, [{ text: 'cũ' }])
      const rows = [['Môn', 'Câu hỏi', 'Đáp án'], ['Toán', '"Giải, rồi thử; lại:\n$$x^2 = 4$$"', '$x = 2$'], ['', 'Vì sao?', '']]
      await chooseFile(page, '\uFEFF' + rows.map((row) => row.join(separator)).join('\r\n'))
      await expect(message(page)).toHaveText('Đã thêm 2 câu hỏi từ tệp.')
      expect(await questions(page)).toEqual([
        ['Toán', 'Giải, rồi thử; lại:\n$$x^2 = 4$$', '$x = 2$'],
        ['Câu hỏi chung', 'Vì sao?', ''],
        ['Toán', 'cũ', ''],
      ])
      await expect(questionTab(page).items.first().locator('msup')).toHaveCount(1)
    })
  }

  test('one question for each line, and UTF-16 as Excel writes it', async ({ page }) => {
    await openQuestions(page, [])
    const text = '\uFEFFCâu hỏi\r\n"Truyện Kiều" là của ai, viết khi nào?\r\nNêu 2 ý.\r\n'
    await chooseFile(page, Buffer.from(text, 'utf16le'), 'cau-hoi.txt')
    await expect(message(page)).toHaveText('Đã thêm 2 câu hỏi từ tệp.')
    expect(await questions(page)).toEqual([
      ['Câu hỏi chung', '"Truyện Kiều" là của ai, viết khi nào?', ''],
      ['Câu hỏi chung', 'Nêu 2 ý.', ''],
    ])
  })

  test('rows without a question are reported', async ({ page }) => {
    await openQuestions(page, [])
    await chooseFile(page, 'Môn;Câu hỏi\nToán;\nSử;Nêu ý nghĩa.\nĐịa;')
    await expect(message(page)).toHaveText('Đã thêm 1 câu hỏi từ tệp. 2 hàng bị bỏ qua vì không có nội dung câu hỏi.')
  })

  test('columns that are left out are named', async ({ page }) => {
    await openQuestions(page, [])
    await chooseFile(page, 'STT;Câu hỏi;Đáp số;Mức độ;Ghi chú\n1;Tính 1+1;2;Dễ;ôn tập')
    await expect(message(page)).toHaveText('Đã thêm 1 câu hỏi từ tệp. Các cột không được thêm: “Mức độ”, “Ghi chú”.')
    expect(await questions(page)).toEqual([['Câu hỏi chung', 'Tính 1+1', '2']])
  })

  test('the same file can be chosen twice', async ({ page }) => {
    await openQuestions(page, [])
    for (const count of [1, 2]) {
      await chooseFile(page, 'Câu hỏi\nTính 1+1')
      await expect(questionTab(page).items).toHaveCount(count)
      // The browser reports no change when the field still holds the file.
      await expect(questionTab(page).fileInput).toHaveValue('')
    }
  })

  test('a quotation mark without its partner does not stop the page', async ({ page }) => {
    await openQuestions(page, [])
    await chooseFile(page, 'Câu hỏi\n"Truyện Kiều là của ai, viết trong hoàn cảnh nào?')
    await expect(message(page)).toHaveText('Đã thêm 1 câu hỏi từ tệp.')
    expect((await questions(page))[0][1]).toBe('"Truyện Kiều là của ai, viết trong hoàn cảnh nào?')
  })

  test('unusable files change nothing and say why', async ({ page }) => {
    await openQuestions(page, [{ text: 'cũ' }])
    const before = await saved(page)
    for (const [content, reason] of [
      ['Toán;Tính 1+1;2', 'cần có tên cột “Câu hỏi”'],
      ['', 'cần có tên cột “Câu hỏi”'],
      ['Môn;Câu hỏi\nToán;', 'không có câu hỏi nào'],
      ['Câu hỏi\nGi?i ph??ng trình', 'CSV UTF-8'],
      [new Uint8Array([0x43, 0xe2, 0x75, 0x20, 0x68, 0xf4]), 'CSV UTF-8'],
      ['Câu hỏi\n' + 'x'.repeat(1_000_001), 'lớn hơn 1 MB'],
    ] as const) {
      await chooseFile(page, content)
      await expect(message(page)).toContainText(reason)
      expect(await saved(page)).toEqual(before)
    }
  })
})

test.describe('formatting', () => {
  const show = async (page: Page, text: string) => {
    await openQuestions(page, [{ text }])
    return questionTab(page).items.locator('.question-text')
  }

  test('formulas in the line and on their own line', async ({ page }) => {
    const shown = await show(page, R`Tính $\frac{1}{2}$ rồi giải $$x^2 - 5x + 6 = 0$$`)
    await expect(shown.locator('mfrac > mn')).toHaveText(['1', '2'])
    await expect(shown.locator('msup')).toHaveText('x2')
    await expect(shown).not.toContainText('$')
    const box = async (selector: string) => (await shown.locator(selector).boundingBox())!
    const [all, fraction, block, base, raised] = [
      (await shown.boundingBox())!, await box('mfrac'), await box('math[display=block]'), await box('msup > mi'), await box('msup > mn'),
    ]
    expect(block.y).toBeGreaterThan(fraction.y + fraction.height)
    expect(raised.y + raised.height).toBeLessThan(base.y + base.height)
    // Centered: the free room is the same on both sides.
    const first = await box('math[display=block] msup')
    const last = await box('math[display=block] > mrow > mn:last-child')
    expect(Math.abs(first.x - all.x - (all.x + all.width - last.x - last.width))).toBeLessThan(12)
    // On the line of the text: the middle of the fraction is near the middle of the letters beside it.
    const word = await shown.evaluate((element) => {
      const range = document.createRange()
      range.selectNode(element.firstChild!)
      const { y, height } = range.getBoundingClientRect()
      return y + height / 2
    })
    expect(Math.abs(fraction.y + fraction.height / 2 - word)).toBeLessThan(4)
  })

  test('school notation shows no command', async ({ page }) => {
    const formulas = [
      R`x_{1,2} = \frac{-b \pm \sqrt{\Delta}}{2a}`, R`\lim_{x \to 0} \frac{\sin x}{x}`, R`\int_0^1 x^2 dx`, R`\overrightarrow{AB}`,
      R`\widehat{ABC} = 90^\circ`, R`\mathrm{2H_2 + O_2 \xrightarrow{t^o} 2H_2O}`, R`V = S_{đáy} \cdot h \text{ với } h > 0`,
    ]
    const shown = await show(page, formulas.map((one) => `$$${one}$$`).join('\n'))
    await expect(shown.locator('math')).toHaveCount(formulas.length)
    await expect(shown).not.toContainText(/[\\${}]/)
    await expect(shown.locator('.invalid')).toHaveCount(0)
    await expect(shown.locator('math').last()).toContainText('đáy')
    await expect(shown.locator('math').last()).toContainText('\u00A0với\u00A0')
    // Above the arrow, and upright.
    const reaction = shown.locator('math').nth(5)
    const [arrow, condition] = [await reaction.locator('mover > mo').boundingBox(), await reaction.locator('mover > msup').boundingBox()]
    expect(condition!.y + condition!.height).toBeLessThan(arrow!.y + arrow!.height)
    await expect(reaction.locator('mi').first()).toHaveAttribute('mathvariant', 'normal')
  })

  test('marks above and below letters are drawn in their whole width, wherever they stand', async ({ browser }) => {
    const context = await browser.newContext({ deviceScaleFactor: 2, viewport: { width: 1280, height: 2600 } })
    const page = await context.newPage()
    const lines = Array.from({ length: 24 }, (_, i) => R`${'i'.repeat(3 * i)}   $\widehat{ABC}$   $\overline{abc}$   $\underbrace{a + a + a + a}$`)
    const shown = await show(page, lines.join('\n\n')) // apart, so that no picture shows its neighbor
    // Only the marks stay visible.
    await shown.evaluate((element) => {
      ;(element as HTMLElement).style.color = 'transparent'
      for (const mark of element.querySelectorAll<HTMLElement>('mo[stretchy=true]')) mark.style.color = 'black'
    })
    const reader = await context.newPage() // the page itself may not load the picture
    const marks = await shown.locator('.formula').all()
    const widths: number[] = []
    for (const mark of marks) {
      const picture = (await mark.screenshot()).toString('base64')
      widths.push(
        await reader.evaluate(async (data) => {
          const image = new Image()
          image.src = `data:image/png;base64,${data}`
          await image.decode()
          const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height })
          const context = canvas.getContext('2d')!
          context.drawImage(image, 0, 0)
          const { data: pixels } = context.getImageData(0, 0, image.width, image.height)
          const columns = [...pixels.keys()].filter((i) => i % 4 === 0 && pixels[i]! < 150).map((i) => (i / 4) % image.width)
          return Math.max(...columns) - Math.min(...columns)
        }, picture),
      )
    }
    expect(widths).toHaveLength(72)
    for (const kind of [0, 1, 2]) {
      const same = widths.filter((_, i) => i % 3 === kind)
      expect(Math.min(...same)).toBeGreaterThan(40)
      expect(Math.max(...same) - Math.min(...same)).toBeLessThan(5)
    }
    await context.close()
  })

  test('the condition of a limit written with \\limits stands below it in a line of text', async ({ page }) => {
    const shown = await show(page, R`Tính $\lim\limits_{x \to 1} x$ và $\sum\limits_{k} k$`)
    for (const i of [0, 1]) {
      const [sign, below] = [
        (await shown.locator('munder > :first-child').nth(i).boundingBox())!, (await shown.locator('munder > :last-child').nth(i).boundingBox())!,
      ]
      expect(below.y).toBeGreaterThan(sign.y + sign.height / 2)
      expect(Math.abs(below.x + below.width / 2 - sign.x - sign.width / 2)).toBeLessThan(3)
    }
  })

  for (const source of [
    R`\begin{cases} x + y = 1 \\ x - y = 3 \end{cases}`,
    R`\left\{ \begin{array}{l} x + y = 1 \\ x - y = 3 \end{array} \right.`,
  ]) {
    test(`a system of equations has one large brace: ${source.slice(0, 12)}`, async ({ page }) => {
      const shown = await show(page, `$$${source}$$`)
      const [first, second] = [(await shown.locator('mtr').first().boundingBox())!, (await shown.locator('mtr').last().boundingBox())!]
      expect(second.y).toBeGreaterThanOrEqual(first.y + first.height - 1)
      const brace = shown.getByText('{', { exact: true })
      await expect(brace).toHaveCount(1)
      expect((await brace.boundingBox())!.height).toBeGreaterThan(first.height * 1.5)
    })
  }

  test('an unknown command is red, the rest is shown', async ({ page }) => {
    const shown = await show(page, R`Tính $\badcmd{x} + \frac{1}{2}$ nhé`)
    await expect(shown.locator('.invalid')).toHaveText(R`\badcmd`)
    const danger = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement('i'))
      probe.style.color = 'var(--danger)'
      const { color } = getComputedStyle(probe)
      probe.remove()
      return color
    })
    await expect(shown.locator('.invalid')).toHaveCSS('color', danger)
    await expect(shown.locator('mfrac')).toBeVisible()
    await expect(shown).toContainText('nhé')
  })

  test('a formula with a missing brace is shown as typed', async ({ page }) => {
    const shown = await show(page, R`Tính $\frac{1}{2$ nhé`)
    await expect(shown).toHaveText(R`Tính $\frac{1}{2$ nhé`)
    await expect(shown.locator('.invalid')).toHaveText(R`$\frac{1}{2$`)
  })

  test('thousands of braces do not stop the app', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    const source = `$${'{'.repeat(2400)}x${'}'.repeat(2400)}$`
    await expect(await show(page, source)).toHaveText(source)
    await add(page, `${'**a *b '.repeat(3000)} $${'\\sqrt'.repeat(900)}x$`)
    await expect(questionTab(page).items).toHaveCount(2)
    expect(errors).toEqual([])
  })

  test('money keeps its dollar signs', async ({ page }) => {
    const shown = await show(page, 'Bút giá 5$ và vở giá 10$, from $5 to $10, \\$5')
    await expect(shown).toHaveText('Bút giá 5$ và vở giá 10$, from $5 to $10, $5')
    await expect(shown.locator('math')).toHaveCount(0)
    const list = 'Giá 5$, 10$ và 15$; từ 5$/kg đến 7$/kg; (5$) và (10$); 5 $ và 10 $'
    await expect(await show(page, list)).toHaveText(list)
    await expect(shown.locator('math')).toHaveCount(0)
  })

  test('bold, italic, code and line breaks', async ({ page }) => {
    const shown = await show(page, '**đậm**, *nghiêng*, `x = 1`\ndòng hai')
    await expect(shown.locator('strong')).toHaveText('đậm')
    await expect(shown.locator('strong')).toHaveCSS('font-weight', '700')
    await expect(shown.locator('em')).toHaveText('nghiêng')
    await expect(shown.locator('em')).toHaveCSS('font-style', 'italic')
    await expect(shown.locator('code')).toHaveText('x = 1')
    expect(await shown.innerText()).toBe('đậm, nghiêng, x = 1\ndòng hai')
    const line = await shown.evaluate((element) => parseFloat(getComputedStyle(element).lineHeight))
    expect((await shown.boundingBox())!.height).toBeCloseTo(2 * line, -1)
  })

  test('a formula inside bold text', async ({ page }) => {
    const shown = await show(page, '**Tính $a*b$ và *giải thích***')
    await expect(shown.locator('strong > .formula > math')).toHaveText('a∗b')
    await expect(shown.locator('strong > em')).toHaveText('giải thích')
    await expect(shown).not.toContainText('*')
  })

  test('asterisks that are no formatting stay', async ({ page }) => {
    const text = '2*3*4 và (*) rồi (*)\n* một\n* hai'
    const shown = await show(page, text)
    expect(await shown.innerText()).toBe(text)
    await expect(shown.locator('em, strong')).toHaveCount(0)
  })

  test('markup is text everywhere and loads nothing', async ({ page, baseURL }) => {
    const requests: string[] = []
    const problems: string[] = []
    page.on('request', (request) => requests.push(request.url()))
    page.on('pageerror', (error) => problems.push(error.message))
    page.on('console', (entry) => problems.push(entry.text()))
    page.on('dialog', (box) => problems.push(box.message()))
    const image = '<img src="https://example.invalid/x.png" onerror="alert(1)">'
    const text = `<i onclick="alert(1)">x</i> **${image}** $${image}$ $\\text{${image}}$ $\\frac{${image}$ \`${image}\` [a](javascript:alert(1))`
    await openQuestions(page, [{ subject: image, text, answer: `${image}<script>alert(1)</script>` }])
    const item = questionTab(page).items
    await item.locator('summary').click()
    await expect(item).toContainText('<i onclick="alert(1)">x</i>')
    await expect(item.locator('strong').first()).toHaveText(image)
    await expect(item.locator('code')).toHaveText(image)
    await questionTab(page).remove.click()
    await expect(dialog(page).root).toContainText(image)
    await expect(page.locator('img, script:not([src]), iframe, [onclick], [onerror], a')).toHaveCount(0)
    expect(requests.every((url) => new URL(url).origin === baseURL)).toBe(true)
    expect(problems).toEqual([])
  })

  test('a screen reader gets mathematics with its structure', async ({ page }) => {
    await show(page, R`Tính $\frac{1}{2} + x^2$`)
    const client = await page.context().newCDPSession(page)
    const { nodes } = await client.send('Accessibility.getFullAXTree')
    const roles = nodes.filter((node) => !node.ignored).map((node) => node.role?.value)
    expect(roles).toEqual(expect.arrayContaining(['MathMLMath', 'MathMLFraction', 'MathMLSup', 'MathMLNumber', 'MathMLIdentifier', 'MathMLOperator']))
    const math = nodes.find((node) => node.role?.value === 'MathMLMath')!
    expect(math.ignored).toBe(false)
  })
})

test.describe('layout', () => {
  const wide = `a = ${Array.from({ length: 40 }, (_, i) => `x_{${i}}`).join(' + ')}`
  const long = [
    { subject: 'M'.repeat(80), text: 'Một câu hỏi rất dài. '.repeat(100), answer: 'W'.repeat(200) },
    { text: `Trong dòng $${wide}$, rồi đến\n$$${wide}$$\nvà hết. ${'W'.repeat(200)}` },
    { text: R`$\frac{1}{2$ $\badcmd${'x'.repeat(10)}$ ` + '`' + 'y'.repeat(300) + '`' },
  ]
  for (const [width, size] of [[320, '100%'], [320, '200%'], [1280, '100%']] as const) {
    test(`only wide formulas scroll at ${width} px with ${size} text`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 })
      await openQuestions(page, long)
      await page.evaluate((fontSize) => (document.documentElement.style.fontSize = fontSize), size)
      const { root } = drawer(page)
      await expect.poll(async () => (await root.boundingBox())!.x + (await root.boundingBox())!.width).toBe(width)
      await questionTab(page).items.first().locator('summary').click()
      const check = () =>
        page.evaluate(() => {
          const scrolling = [...document.querySelectorAll('main *, .drawer, .drawer *, dialog, dialog *')]
            .filter((element) => !element.matches('option, select, svg *, .formula *'))
            .filter((element) => {
              const box = element.getBoundingClientRect()
              return (
                box.width > 0 &&
                ((element.clientWidth > 0 && element.scrollWidth > element.clientWidth) || box.left < 0 || box.right > innerWidth + 0.5)
              )
            })
          return scrolling.map((element) => element.className)
        })
      expect(await check()).toEqual(['formula', 'formula block'])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)

      for (const formula of await questionTab(page).items.locator('.formula').all()) {
        if (await formula.evaluate((element) => element.scrollWidth <= element.clientWidth)) continue
        await formula.scrollIntoViewIfNeeded()
        // The end can be reached, and nothing is cut off above or below.
        const inside = await formula.evaluate((element) => {
          element.scrollLeft = 1e6
          const frame = element.getBoundingClientRect()
          const ends = [...element.querySelectorAll('mn')].at(-1)!.getBoundingClientRect()
          return ends.right <= frame.right + 1 && ends.bottom <= frame.bottom && ends.top >= frame.top
        })
        expect(inside).toBe(true)
      }
      await questionTab(page).remove.nth(1).click()
      await expect(dialog(page).root).toBeVisible()
      expect(await check()).toEqual(['formula', 'formula block', 'formula', 'formula block'])
      await dialog(page).cancel.click()
      await questionTab(page).remove.nth(0).click()
      for (const button of [dialog(page).cancel, dialog(page).confirm]) {
        // With enlarged text the dialog is higher than the screen, and scrolls.
        if (size === '200%') await button.scrollIntoViewIfNeeded()
        await expect(button).toBeInViewport({ ratio: 1 })
      }
    })
  }

  test('500 questions with formulas: all listed, and typing is not slowed down', async ({ page }) => {
    const many = Array.from({ length: 500 }, (_, i) => ({ text: R`Câu ${i}: giải $\frac{x_${i}}{2} = \sqrt{${i}}$ và $$\begin{cases} x = ${i} \\ y = 1 \end{cases}$$`, answer: '$x$' }))
    await openQuestions(page, many)
    await expect(questionTab(page).items).toHaveCount(500)
    await questionTab(page).text.focus()
    const typical = page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          const durations: number[] = []
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) if (entry.name === 'keydown') durations.push(entry.duration)
          }).observe({ type: 'event', durationThreshold: 16 } as PerformanceObserverInit)
          setTimeout(() => resolve(durations.sort((a, b) => a - b)[Math.floor(durations.length / 2)] ?? 0), 2500)
        }),
    )
    await page.keyboard.type('Nêu ý nghĩa của sự kiện.', { delay: 30 })
    // Only against gross slowness; usual are 24 to 64 ms. A single slow key can be the busy computer.
    expect(await typical).toBeLessThan(200)
    await questionTab(page).add.click()
    await expect(questionTab(page).items).toHaveCount(501)
    await expect(questionTab(page).items.last()).toContainText('Câu 499')
  })
})
