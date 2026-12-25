import { expect, test, type Page } from '@playwright/test'
import { PERKS } from '../src/perks'
import type { Student } from '../src/state'
import { STORAGE_KEY } from '../src/storage'
import {
  classTab, copies, downloaded, drawer, finish, lobby, message, openClasses, openDisplaySettings, openResult, openStage, openWithSaved,
  picked, refuseWrites, result, saved, saveUnnoticed, stage, withClasses, withStoppedTime,
} from './helpers'

const twelve = Array.from({ length: 12 }, (_, i) => `Trần Văn Em${i + 1}`)
const three = { settings: { turnSize: 3 } } as const
const QUESTIONS = [
  { text: 'Tính $\\frac{1}{2} + 1$.', answer: 'Bằng $\\frac{3}{2}$.' },
  { subject: 'Sử', text: 'Nêu ý nghĩa.' },
]
const [WITH_ANSWER, WITHOUT] = [[QUESTIONS[0]!], [QUESTIONS[1]!]]

const students = async (page: Page): Promise<Student[]> => (await saved(page)).classes[0].students
const total = ({ grades }: Student) => Object.values(grades).reduce((sum, points) => sum + points, 0)
/** Points of each student in the storage, in roster order. */
const totals = async (page: Page) => (await students(page)).map(total)
/** What all students have when those at these places have `points` and the others none. */
const only = (places: number[], points: number) => twelve.map((_, i) => (places.includes(i) ? points : 0))

/** Opens a result and draws a question. */
async function openQuestion(page: Page, more: Parameters<typeof openResult>[2] = {}, names: (string | object)[] = twelve) {
  await openResult(page, { 'Lớp 6A': names }, { questions: WITH_ANSWER, ...more })
  await result(page).draw.click()
  await expect(result(page).question).toBeVisible()
}

/** Tells this window about new data, as the browser does when another window has saved. */
const notice = (page: Page) => page.evaluate(() => void dispatchEvent(new StorageEvent('storage')))
const allowWrites = (page: Page) => page.evaluate(() => void (window as any).allowWrites())

test.describe('question', () => {
  test('a drawn question shows subject, text, full stopped clock and grades, and saves nothing', async ({ page }) => {
    await openResult(page, { 'Lớp 6A': twelve }, { questions: WITH_ANSWER })
    const before = await saved(page)
    const { question, clock, clockButton, root, draw, grade } = result(page)
    await expect(question).toHaveCount(0)
    await draw.click()
    await expect(root.getByRole('heading', { name: 'Toán' })).toBeVisible()
    await expect(question).toContainText('Tính')
    await expect(question.locator('mfrac')).toBeVisible()
    await expect(root).toHaveAccessibleName('Mời em lên bảng')
    await expect(result(page).names).toHaveText(/^Số \d+ Trần Văn Em\d+$/)
    for (const points of [10, 8, 0] as const) await expect(grade(points)).toHaveAttribute('aria-pressed', 'false')
    await page.clock.runFor(5000)
    await expect(clock).toHaveText('1:00')
    await expect(clockButton).toHaveText('Bắt đầu đếm')
    expect(await saved(page)).toEqual(before)
  })

  test('a double click draws once and presses nothing that appears under the pointer', async ({ page }) => {
    await openResult(page, { 'Lớp 6A': twelve }, { questions: WITH_ANSWER })
    const before = await saved(page)
    const box = (await result(page).draw.boundingBox())!
    await page.evaluate(({ x, y }) => {
      new MutationObserver(() => {
        const grade = document.querySelector<HTMLElement>('.grades button')
        if (grade) grade.style.cssText = `position: fixed; z-index: 1; left: ${x}px; top: ${y}px; width: 200px; height: 60px`
      }).observe(document.querySelector('.result')!, { childList: true, subtree: true })
    }, box)
    await page.mouse.dblclick(box.x + 20, box.y + 20)
    await expect(result(page).question).toBeVisible()
    await expect(result(page).grade(10)).toHaveAttribute('aria-pressed', 'false')
    expect(await saved(page)).toEqual(before)
  })

  test('another question: different, with a full stopped clock and a hidden answer', async ({ page }) => {
    const texts = ['Câu một', 'Câu hai', 'Câu ba']
    await openQuestion(page, { questions: texts.map((text) => ({ text, answer: `Đáp số của ${text}` })) })
    const { question, other, answer, clock, clockButton } = result(page)
    for (let i = 0; i < 8; i++) {
      const old = (await question.textContent())!
      await answer.click()
      await expect(question).toContainText('Đáp số')
      await clockButton.click()
      await page.clock.runFor(3000)
      await expect(clock).toHaveText('0:57')
      await other.click()
      await expect(question).not.toHaveText(new RegExp(`^${old}`))
      await expect(question).not.toContainText('Đáp số')
      await expect(answer).toHaveText('Hiện đáp án')
      await expect(clock).toHaveText('1:00')
      await page.clock.runFor(3000)
      await expect(clock).toHaveText('1:00')
      await expect(other).toBeFocused()
    }
  })

  test('without another question everything stays, and the result says so', async ({ page }) => {
    await openQuestion(page, { questions: [WITH_ANSWER[0]!, { ...WITH_ANSWER[0]!, id: 'copy' }] })
    const { question, other, answer, clock, clockButton, status } = result(page)
    await answer.click()
    await clockButton.click()
    await page.clock.runFor(3000)
    const old = (await question.textContent())!
    await other.click()
    await expect(status).toHaveText('Kho không có câu hỏi nào khác.')
    await expect(question).toHaveText(old)
    await expect(answer).toHaveText('Ẩn đáp án')
    await page.clock.runFor(2000)
    await expect(clock).toHaveText('0:55')
  })

  test('an empty bank shows no question and says where to add some', async ({ page }) => {
    await openResult(page, { 'Lớp 6A': twelve }, { questions: [] })
    await result(page).draw.click()
    await expect(result(page).status).toContainText('Kho câu hỏi đang trống. Hãy thêm câu hỏi trong phần cài đặt')
    await expect(result(page).question).toHaveCount(0)
    await expect(result(page).draw).toBeVisible()
  })

  test('a question that another window deletes stays, with its answer, and can be graded', async ({ page, context }) => {
    await openQuestion(page)
    const [place] = await picked(page)
    const other = await context.newPage()
    await other.goto('/')
    const theirs = withClasses({ 'Lớp 6A': twelve, 'Lớp 7B': [] }, { questions: [], settings: { theme: 'dark' } })
    await saveUnnoticed(other, theirs) // this window gets the event
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(result(page).question).toContainText('Tính')
    await result(page).answer.click()
    await expect(result(page).question).toContainText('Bằng')
    await result(page).grade(10).click()
    await expect(result(page).status).toContainText('Đã lưu 10 điểm')
    expect(await totals(page)).toEqual(only([place!], 10))
    expect((await saved(page)).questions).toEqual([])
    expect((await saved(page)).classes).toHaveLength(2)
  })

  test('the answer is not in the page until it is shown, and can be hidden again', async ({ page }) => {
    await openQuestion(page)
    const { question, answer, root } = result(page)
    const html = () => root.evaluate((element) => element.outerHTML)
    expect(await html()).not.toContain('Bằng')
    await expect(answer).toHaveText('Hiện đáp án')
    await answer.dblclick()
    await expect(question).toContainText('Đáp án gợi ý')
    await expect(question.locator('.answer mfrac')).toBeVisible()
    await expect(answer).toHaveText('Ẩn đáp án')
    await answer.click()
    await expect(answer).toHaveText('Hiện đáp án')
    expect(await html()).not.toContain('Bằng')
  })

  test('a question without an answer has no control for it', async ({ page }) => {
    await openQuestion(page, { questions: WITHOUT })
    await expect(result(page).question).toHaveText('Nêu ý nghĩa.')
    await expect(result(page).answer).toHaveCount(0)
  })
})

test.describe('clock', () => {
  test('starts, holds while paused, and goes on from there; a double click starts it', async ({ page }) => {
    await openQuestion(page)
    const { clock, clockButton } = result(page)
    await clockButton.dblclick()
    await expect(clockButton).toHaveText('Tạm dừng')
    await page.clock.runFor(1000)
    await expect(clock).toHaveText('0:59')
    await page.clock.runFor(9000)
    await expect(clock).toHaveText('0:50')
    await clockButton.click()
    await expect(clockButton).toHaveText('Tiếp tục')
    await page.clock.runFor(7000)
    await expect(clock).toHaveText('0:50')
    await clockButton.click()
    await page.clock.runFor(5000)
    await expect(clock).toHaveText('0:45')
    await expect(clockButton).toBeFocused()
  })

  test('parts of a second count too, however often the clock is paused', async ({ page }) => {
    await openQuestion(page)
    const { clock, clockButton } = result(page)
    for (let i = 0; i < 10; i++) {
      await clockButton.click()
      await page.clock.runFor(1500)
      await clockButton.click()
      await page.clock.runFor(700)
    }
    await expect(clock).toHaveText('0:45')
  })

  test('steps the browser leaves out do not lengthen the time', async ({ page }) => {
    await openQuestion(page)
    const { clock, clockButton } = result(page)
    await clockButton.click()
    await page.clock.fastForward(20_000) // every timer at most once
    await expect(clock).toHaveText('0:40')
    await page.clock.runFor(1000)
    await expect(clock).toHaveText('0:39')
    await page.clock.fastForward(500_000)
    await expect(clock).toHaveText('Hết giờ!')
  })

  test('the last seconds and the end stand out without flashing, and are announced', async ({ page }) => {
    await openQuestion(page)
    const { clock, clockButton, root, question } = result(page)
    const look = () => clock.evaluate((element) => {
      const { backgroundColor, borderTopColor, animationName } = getComputedStyle(element)
      return [backgroundColor, borderTopColor, animationName]
    })
    const said = root.getByRole('status').filter({ hasText: /giây|Hết giờ/ })
    const normal = await look()
    const frame = await question.evaluate((element) => getComputedStyle(element).borderTopColor)
    await clockButton.click()
    await page.clock.runFor(54_000)
    await expect(clock).toHaveText('0:06')
    expect(await look()).toEqual(normal)
    await expect(said).toHaveCount(0)
    await page.clock.runFor(1000)
    await expect(clock).toHaveText('0:05')
    const last = await look()
    expect(last[0]).not.toBe(normal[0])
    expect(last[1]).not.toBe(normal[1])
    expect(last[2]).toBe('none')
    await expect(said).toHaveText('Còn 5 giây.')
    await page.clock.runFor(4000)
    await expect(clock).toHaveText('0:01')
    expect(await look()).toEqual(last)
    await page.clock.runFor(1000)
    await expect(clock).toHaveText('Hết giờ!')
    await expect(said).toHaveText('Hết giờ!')
    expect(await clock.evaluate((element) => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(40)
    expect(await question.evaluate((element) => getComputedStyle(element).borderTopColor)).not.toBe(frame)
    // Everything else still works.
    await result(page).answer.click()
    await expect(question).toContainText('Bằng')
    await result(page).grade(8).click()
    await expect(result(page).status).toContainText('Đã lưu 8 điểm')
    await expect(clockButton).toHaveText('Đếm lại')
    await clockButton.click()
    await page.clock.runFor(1000)
    await expect(clock).toHaveText('0:59')
  })

  for (const way of ['close', 'Esc', 'record', 'next'] as const) {
    test(`nothing is left of it after the result (${way})`, async ({ page }) => {
      await openQuestion(page)
      // Steps of the clock wait up to a second; messages wait longer, and Preact far less.
      await page.evaluate(() => {
        const waiting = new Set<unknown>()
        const { setTimeout: set, clearTimeout: clear } = window
        Object.assign(window, {
          waiting,
          setTimeout: (action: () => void, ms: number) => {
            const id = set(() => { waiting.delete(id); action() }, ms)
            if (ms > 100 && ms <= 1000) waiting.add(id)
            return id
          },
          clearTimeout: (id: number) => { waiting.delete(id); clear(id) },
        })
      })
      const waiting = () => page.evaluate(() => (window as any).waiting.size)
      await result(page).clockButton.click()
      await page.clock.runFor(2300)
      expect(await waiting()).toBe(1)
      if (way === 'Esc') await page.keyboard.press('Escape')
      else await result(page)[way].click()
      await expect(result(page).root).toHaveCount(0)
      expect(await waiting()).toBe(0)
      if (way !== 'next') await stage(page).start.click()
      await finish(page)
      await expect(result(page).draw).toBeVisible()
      await expect(result(page).question).toHaveCount(0)
      await page.clock.runFor(70_000)
      await expect(page.getByText('Hết giờ')).toHaveCount(0)
    })
  }

  test('its length is a setting, saved, and counts from the next turn', async ({ page }) => {
    await openStage(page, { 'Lớp 6A': twelve })
    await openDisplaySettings(page)
    await expect(drawer(page).answerSeconds(60)).toBeChecked()
    await drawer(page).answerSeconds(30).check()
    expect((await saved(page)).settings.answerSeconds).toBe(30)
    await openResult(page, { 'Lớp 7B': twelve }, { settings: (await saved(page)).settings })
    await result(page).draw.click()
    await expect(result(page).clock).toHaveText('0:30')
    await result(page).close.click()
    await stage(page).start.click()
    await page.clock.runFor(1000)
    await openDisplaySettings(page)
    await drawer(page).answerSeconds(90).check()
    await drawer(page).close.click()
    await finish(page)
    await result(page).draw.click()
    await expect(result(page).clock).toHaveText('0:30')
    await result(page).next.click()
    await finish(page)
    await result(page).draw.click()
    await expect(result(page).clock).toHaveText('1:30')
  })

  test('data without the setting, or with a wrong one, get 60 seconds and keep the rest', async ({ page }) => {
    for (const wrong of [undefined, 45]) {
      const data = JSON.parse(withClasses({ 'Lớp 6A': [{ name: 'Lê An', calledCount: 4 }] }, { settings: { theme: 'dark' } }))
      data.settings.answerSeconds = wrong
      await openWithSaved(page, JSON.stringify(data))
      await expect(message(page)).toHaveCount(0)
      await openDisplaySettings(page)
      await expect(drawer(page).answerSeconds(60)).toBeChecked()
      await drawer(page).light.click()
      expect((await saved(page)).settings).toMatchObject({ theme: 'light', answerSeconds: 60 })
      expect(await students(page)).toMatchObject([{ name: 'Lê An', calledCount: 4 }])
    }
  })
})

test.describe('points', () => {
  for (const turnSize of [1, 3] as const) {
    test(`are added to every picked student and nobody else, at once, without a call (${turnSize})`, async ({ page }) => {
      await openQuestion(page, { settings: { turnSize } }, twelve.map((name) => ({ name, grades: { old: 8 } })))
      const places = await picked(page)
      await result(page).grade(10).click()
      const expected = twelve.map((_, i) => (places.includes(i) ? 18 : 8))
      expect(await totals(page)).toEqual(expected)
      await expect(result(page).status).toContainText('Đã lưu 10 điểm cho')
      for (const i of places) await expect(result(page).status).toContainText(`Văn Em${i + 1}`)
      await expect(result(page).grade(10)).toHaveAttribute('aria-pressed', 'true')
      await page.reload()
      expect(await totals(page)).toEqual(expected)
      const [{ calledIds }] = (await saved(page)).classes
      expect(calledIds).toEqual([])
      expect((await students(page)).every(({ calledCount }) => calledCount === 0)).toBe(true)
    })
  }

  test('of two turns add up', async ({ page }) => {
    await openQuestion(page, { settings: { noRepeat: false } }, ['Lê An'])
    await result(page).grade(10).click()
    await result(page).next.click()
    await finish(page)
    await result(page).draw.click()
    await expect(result(page).grade(10)).toHaveAttribute('aria-pressed', 'false')
    await expect(result(page).status).toBeEmpty()
    await result(page).grade(8).click()
    expect(await totals(page)).toEqual([18])
    expect(await students(page)).toMatchObject([{ calledCount: 1 }])
  })

  test('a second grade replaces the first, however fast, and also after another question', async ({ page }) => {
    await openQuestion(page, { questions: QUESTIONS }, [{ name: 'Lê An', grades: { t1: 10, t2: 8 } }])
    const { grade, other } = result(page)
    await grade(10).click()
    expect(await totals(page)).toEqual([28])
    await grade(8).click()
    await grade(8).dblclick()
    expect(await totals(page)).toEqual([26])
    await expect(grade(8)).toHaveAttribute('aria-pressed', 'true')
    await expect(grade(10)).toHaveAttribute('aria-pressed', 'false')
    await other.click()
    await expect(grade(8)).toHaveAttribute('aria-pressed', 'true')
    for (let i = 0; i < 4; i++) await grade(10).click({ clickCount: 3 })
    await grade(10).focus()
    for (let i = 0; i < 4; i++) await page.keyboard.down('Enter')
    expect(await totals(page)).toEqual([28])
  })

  test('the grade without points says so, and takes back points of this turn only', async ({ page }) => {
    await openQuestion(page, {}, [{ name: 'Lê An', grades: { t1: 10 } }])
    const { grade, status } = result(page)
    await grade(0).click()
    await expect(status).toContainText('Đã lưu mức “Cần cố gắng” cho Lê An, không cộng điểm.')
    expect(await totals(page)).toEqual([10])
    await grade(10).click()
    expect(await totals(page)).toEqual([20])
    await grade(0).click()
    expect(await totals(page)).toEqual([10])
  })

  for (const way of ['the button', 'Esc'] as const) {
    test(`stay when the result is closed with ${way}, which is said before and after`, async ({ page }) => {
      await openQuestion(page, {}, ['Lê An'])
      await expect(result(page).close).toHaveText('Đóng, không ghi nhận')
      await expect(result(page).status).toBeEmpty()
      await result(page).grade(10).click()
      await expect(result(page).close).toHaveText('Đóng, giữ điểm, không ghi nhận')
      await expect(result(page).status).toContainText('Nếu đóng mà không ghi nhận, điểm vẫn được giữ và em vẫn có thể được gọi lại.')
      if (way === 'Esc') await page.keyboard.press('Escape')
      else await result(page).close.click()
      await expect(result(page).root).toHaveCount(0)
      await expect(message(page)).toHaveText('Lượt không được ghi nhận. Đã lưu 10 điểm cho Lê An.')
      await expect(stage(page).count).toContainText('1/1')
      await expect(stage(page).start).toBeFocused()
      expect(await totals(page)).toEqual([10])
      expect(await students(page)).toMatchObject([{ calledCount: 0 }])
      expect((await saved(page)).classes[0].calledIds).toEqual([])
    })
  }

  test('closing without a grade says nothing about points', async ({ page }) => {
    await openQuestion(page)
    await result(page).close.click()
    await expect(result(page).root).toHaveCount(0)
    await expect(message(page)).toHaveCount(0)
  })

  test('recording after a grade adds no points again', async ({ page }) => {
    await openQuestion(page)
    const [place] = await picked(page)
    await result(page).grade(10).click()
    await result(page).record.click()
    await expect(message(page)).toContainText('Đã ghi nhận lượt của')
    expect(await totals(page)).toEqual(only([place!], 10))
    expect((await students(page))[place!]).toMatchObject({ calledCount: 1 })
  })
})

test.describe('points when something is in the way', () => {
  test('the device refuses to save: never called saved; the same click saves them once later', async ({ page }) => {
    await openQuestion(page, {}, ['Lê An'])
    const { grade, status, close } = result(page)
    await refuseWrites(page)
    await grade(10).click()
    await expect(status).toContainText('Không lưu được điểm vừa cho Lê An. Điểm này chỉ có hiệu lực đến khi đóng hoặc tải lại trang.')
    await expect(status).toContainText('Bấm lại mức điểm')
    await expect(status).not.toContainText('Đã lưu')
    await expect(status).not.toContainText('vẫn được giữ')
    await expect(close).toHaveText('Đóng, không ghi nhận')
    expect(await totals(page)).toEqual([0])
    await allowWrites(page)
    await grade(10).click()
    await expect(status).toContainText('Đã lưu 10 điểm cho Lê An.')
    await expect(status).not.toContainText('Không lưu được')
    expect(await totals(page)).toEqual([10])
  })

  test('closed while they are not saved: the message says it', async ({ page }) => {
    await openQuestion(page, {}, ['Lê An'])
    await refuseWrites(page)
    await result(page).grade(10).click()
    await result(page).close.click()
    await expect(message(page)).toContainText('Lượt không được ghi nhận. Không lưu được điểm vừa cho Lê An.')
    await expect(message(page)).not.toContainText('Đã lưu')
  })

  test('a second grade is refused: the first one stays stored, which is said before and after closing', async ({ page }) => {
    await openQuestion(page, {}, ['Lê An'])
    const { grade, status, close } = result(page)
    await grade(10).click()
    await refuseWrites(page)
    await grade(0).click()
    const older = 'Trên máy vẫn còn mức 10 điểm đã lưu trước đó.'
    await expect(status).toContainText('Không lưu được điểm vừa cho Lê An.')
    await expect(status).toContainText(older)
    await close.click()
    await expect(message(page)).toContainText(older)
    await page.reload()
    expect(await totals(page)).toEqual([10])
  })

  test('another window empties the storage: nothing is called saved, and the same grade saves all again', async ({ page, context }) => {
    await openQuestion(page, {}, [{ name: 'Lê An', calledCount: 3, grades: { t1: 8 } }])
    const { grade, status, close } = result(page)
    await grade(10).click()
    await expect(status).toContainText('Đã lưu 10 điểm')
    const before = await saved(page)
    const other = await context.newPage()
    await other.goto('/')
    await other.evaluate(() => localStorage.clear())
    await expect(status).toContainText('Không lưu được điểm vừa cho Lê An.')
    await expect(status).not.toContainText('Đã lưu')
    await expect(close).toHaveText('Đóng, không ghi nhận')
    expect(await saved(page)).toBeNull()
    await grade(10).click()
    await expect(status).toContainText('Đã lưu 10 điểm cho Lê An.')
    expect(await saved(page)).toEqual(before)
  })

  test('recording after a grade was lost says that the points are lost', async ({ page }) => {
    await openQuestion(page, {}, ['Lê An'])
    await refuseWrites(page)
    await result(page).grade(10).click()
    await allowWrites(page)
    await saveUnnoticed(page, withClasses({ 'Lớp 6A': ['Lê An'], 'Lớp 7B': [] }))
    await result(page).record.click()
    await expect(message(page)).toContainText('Đã ghi nhận lượt của Lê An.')
    await expect(message(page)).toContainText('Điểm vừa cho Lê An đã mất')
    expect(await students(page)).toMatchObject([{ calledCount: 1, grades: {} }])
  })

  test('two picked students with one name are told apart by their numbers, also after recording', async ({ page }) => {
    const both = { 'Lớp 6A': ['Lê An', 'Lê An'] }
    await openQuestion(page, { settings: { turnSize: 2 } }, both['Lớp 6A'])
    const theirs = JSON.parse(withClasses(both, { settings: { turnSize: 2 } }))
    theirs.classes[0].students.pop()
    await saveUnnoticed(page, JSON.stringify(theirs))
    await result(page).grade(10).click()
    await expect(result(page).status).toContainText('Đã lưu 10 điểm cho Lê An (số 1).')
    await expect(result(page).status).toContainText('Không có điểm cho Lê An (số 2), vì')
    expect(await totals(page)).toEqual([10])
    await result(page).record.click()
    await expect(message(page)).toContainText('Đã ghi nhận lượt của Lê An (số 1).')
    await expect(message(page)).toContainText('Không ghi nhận cho Lê An (số 2), vì')
  })

  test('a lost grade is told, and a new one adds in full', async ({ page }) => {
    await openQuestion(page, {}, ['Lê An'])
    const { grade, status } = result(page)
    await refuseWrites(page)
    await grade(10).click()
    await allowWrites(page)
    await saveUnnoticed(page, withClasses({ 'Lớp 6A': [{ name: 'Lê An', grades: { theirs: 8 } }] }))
    await notice(page)
    await expect(status).toContainText('Điểm vừa cho Lê An đã mất')
    await expect(status).toContainText('Hãy cho điểm lại.')
    await expect(status).not.toContainText('Đã lưu')
    await expect(grade(10)).toHaveAttribute('aria-pressed', 'false')
    await grade(8).click()
    expect(await totals(page)).toEqual([16])
  })

  test('a lost grade that this window has not noticed: the next one adds in full', async ({ page }) => {
    await openQuestion(page, {}, ['Lê An'])
    await refuseWrites(page)
    await result(page).grade(10).click()
    await allowWrites(page)
    await saveUnnoticed(page, withClasses({ 'Lớp 6A': [{ name: 'Lê An', grades: { theirs: 8 } }] }))
    await result(page).grade(8).click()
    await expect(result(page).status).toContainText('Đã lưu 8 điểm')
    expect(await totals(page)).toEqual([16])
  })

  test('another window has graded the same student in between: both turns count', async ({ page }) => {
    await openQuestion(page, {}, ['Lê An'])
    await result(page).grade(10).click()
    const theirs = await saved(page)
    theirs.classes[0].students[0].grades.theirs = 8
    await saveUnnoticed(page, JSON.stringify(theirs))
    await result(page).grade(8).click()
    expect(await totals(page)).toEqual([16])
  })

  test('data of a newer version stay as they are, and the points are not called saved', async ({ page }) => {
    await openQuestion(page)
    await page.evaluate((key) => localStorage.setItem(key, '{"version":99}'), STORAGE_KEY)
    await result(page).grade(10).click()
    await expect(result(page).status).toContainText('Không lưu được điểm')
    await expect(result(page).status).not.toContainText('Đã lưu')
    expect(await saved(page)).toEqual({ version: 99 })
  })

  test('another window has saved a class first: it is kept, and the points too', async ({ page }) => {
    await openQuestion(page)
    const [place] = await picked(page)
    await saveUnnoticed(page, withClasses({ 'Lớp 6A': twelve, 'Lớp 7B': ['Vũ Chi'] }))
    await result(page).grade(10).click()
    await expect(result(page).status).toContainText('Đã lưu 10 điểm')
    expect((await saved(page)).classes).toHaveLength(2)
    expect(await totals(page)).toEqual(only([place!], 10))
  })

  test('one of three has left the class: the others get points, and the result names all', async ({ page }) => {
    await openQuestion(page, three)
    const [gone, ...left] = await picked(page)
    const theirs = JSON.parse(withClasses({ 'Lớp 6A': twelve }, three))
    Object.assign(theirs.classes[0].students[gone!], { id: 'new', name: 'Trần Văn Sửa' })
    await saveUnnoticed(page, JSON.stringify(theirs))
    await result(page).grade(10).click()
    const [given, without] = (await result(page).status.textContent())!.split('Không có điểm cho')
    for (const i of left) expect(given).toMatch(new RegExp(`Văn Em${i + 1}(?!\\d)`))
    expect(given).not.toMatch(new RegExp(`Văn Em${gone! + 1}(?!\\d)`))
    expect(without).toContain(`Văn Em${gone! + 1}, vì không còn trong danh sách lớp`)
    expect(await totals(page)).toEqual(only(left, 10))
  })

  test('the class is gone: nothing is saved, and the result says so; also when it goes after the grade', async ({ page }) => {
    for (const first of [false, true]) {
      await openResult(page, { 'Lớp 6A': twelve, 'Lớp 7B': ['Vũ Chi'] }, { questions: WITH_ANSWER })
      await result(page).draw.click()
      const { grade, status } = result(page)
      const theirs = withClasses({ 'Lớp 7B': ['Vũ Chi'] })
      if (first) {
        await grade(10).click()
        await expect(status).toContainText('Đã lưu')
        await saveUnnoticed(page, theirs)
        await notice(page)
      } else {
        await saveUnnoticed(page, theirs)
        await grade(10).click()
      }
      await expect(status).toHaveText('Không có điểm nào được giữ, vì lớp “Lớp 6A” đã bị xóa.')
      await expect(grade(10)).toHaveAttribute('aria-pressed', 'false')
      expect(await saved(page)).toEqual(JSON.parse(theirs))
    }
  })

  test('data from before points existed are read, damaged points are kept as a copy', async ({ page }) => {
    const data = JSON.parse(withClasses({ 'Lớp 6A': [{ name: 'Lê An', calledCount: 4, grades: undefined }] }))
    await openWithSaved(page, JSON.stringify(data))
    await expect(message(page)).toHaveCount(0)
    await lobby(page).theme.click()
    expect(await students(page)).toEqual([expect.objectContaining({ name: 'Lê An', calledCount: 4, grades: {} })])
    const damaged = withClasses({ 'Lớp 6A': [{ name: 'Lê An', grades: { t1: 'mười' } }] })
    await page.clock.install({ time: new Date(2026, 11, 25, 8) })
    await openWithSaved(page, damaged)
    await page.clock.runFor(1000) // the message comes after the first picture
    await expect(message(page)).toContainText('bản sao')
    expect(await copies(page)).toEqual([damaged])
  })
})

test.describe('points and the card', () => {
  /** Turns the first card over and returns its title. */
  const choose = async (page: Page) => {
    await result(page).cards.first().click()
    return (await result(page).cards.first().locator('strong').textContent())!
  }
  const lastPerks = async (page: Page) => (await students(page)).map(({ lastPerk }) => lastPerk)

  for (const order of ['before', 'after'] as const) {
    test(`a card chosen ${order} the points is stored with them and stays after closing`, async ({ page }) => {
      await openQuestion(page, three)
      const places = await picked(page)
      const { grade, cardStatus, close } = result(page)
      let title = ''
      if (order === 'before') {
        title = await choose(page)
        await expect(cardStatus).toContainText('Thẻ được lưu khi cho điểm hoặc ghi nhận lượt.')
        expect(await lastPerks(page)).toEqual(Array(12).fill(''))
      }
      await grade(8).click()
      if (order === 'after') title = await choose(page)
      await expect(cardStatus).toContainText('Thẻ đã được lưu.')
      await close.click()
      await page.reload()
      expect(await lastPerks(page)).toEqual(twelve.map((_, i) => (places.includes(i) ? title : '')))
      expect(await totals(page)).toEqual(only(places, 8))
    })
  }

  test('the card is not called saved when the device refuses', async ({ page }) => {
    await openQuestion(page)
    await choose(page)
    await refuseWrites(page)
    await result(page).grade(8).click()
    await expect(result(page).cardStatus).not.toContainText('đã được lưu')
    await expect(result(page).cardStatus).toContainText('Thẻ được lưu khi')
  })

  test('the points are saved, then the card is refused: only the points are called saved', async ({ page }) => {
    await openQuestion(page, {}, ['Lê An'])
    const { grade, status, cardStatus } = result(page)
    await grade(10).click()
    await refuseWrites(page)
    await choose(page)
    await expect(status).toContainText('Đã lưu 10 điểm')
    await expect(cardStatus).toContainText('Thẻ được lưu khi')
    await expect(cardStatus).not.toContainText('đã được lưu')
    expect(await lastPerks(page)).toEqual([''])
    await allowWrites(page)
    await grade(10).click()
    await expect(cardStatus).toContainText('Thẻ đã được lưu.')
    expect(await lastPerks(page)).not.toEqual([''])
  })

  test('with a question open, all titles are shown, and the text of the chosen card stands above', async ({ page }) => {
    await openQuestion(page)
    const title = await choose(page)
    const { cards, cardStatus } = result(page)
    await expect(cards.first()).toContainText('Đã chọn')
    await expect(cards.nth(1)).toContainText('Bỏ lỡ')
    for (let i = 0; i < 3; i++) await expect(cards.nth(i).locator('strong')).toBeVisible()
    const text = (await cards.first().locator('span').last().textContent())!
    await expect(cardStatus).toContainText(`${title}. ${text}`)
    await expect(cardStatus.locator('.unseen')).toHaveCount(0)
  })
})

test.describe('score file', () => {
  /** A reader for this format of its own: cells by semicolon, rows by CRLF, quotes doubled. */
  const parse = (text: string) =>
    text.split('\r\n').slice(0, -1).map((row) =>
      [...row.matchAll(/(?:^|;)(?:"((?:[^"]|"")*)"|([^;"]*))(?=;|$)/g)].map(([, quoted, plain]) =>
        quoted === undefined ? plain : quoted.replaceAll('""', '"'),
      ),
    )

  test('header and one row for each student, as Excel with Vietnamese settings expects it', async ({ page }) => {
    const names = [
      { name: 'Nguyễn Thị Ánh Tuyết', calledCount: 3, lastPerk: 'Tự lực', grades: { t1: 10, t2: 8, t3: 0 } },
      { name: 'Lê "Tí" An; lớp phó', absent: true },
      { name: '=1+1', lastPerk: '@SUM(A1)', grades: { t1: 8 } },
      { name: '+84 An' }, { name: '-An' }, { name: 'An,=1+1' },
    ]
    const requests: string[] = []
    const name = 'Lớp 6A/2: Toán?'
    await withStoppedTime(page, () => openClasses(page, { [name]: names }, { called: { [name]: [0] } }))
    const before = await saved(page)
    page.on('request', (request) => requests.push(request.url()))
    const download = page.waitForEvent('download')
    await classTab(page).scores.dblclick()
    const file = await download
    expect(file.suggestedFilename()).toBe('SoDiem_Lớp_6A_2_Toán_.csv')
    const bytes = await downloaded(file)
    expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes) // leaves the mark out
    expect(text.replaceAll('\r\n', '')).not.toMatch(/[\r\n]/)
    expect(parse(text)).toEqual([
      ['STT', 'Họ và tên', 'Trạng thái', 'Số lần lên bảng', 'Tổng điểm', 'Thẻ may mắn gần nhất'],
      ['1', 'Nguyễn Thị Ánh Tuyết', 'Đã gọi', '3', '18', 'Tự lực'],
      ['2', 'Lê "Tí" An; lớp phó', 'Chưa gọi', '0', '0', ''],
      ['3', "'=1+1", 'Chưa gọi', '0', '8', "'@SUM(A1)"],
      ['4', "'+84 An", 'Chưa gọi', '0', '0', ''],
      ['5', "'-An", 'Chưa gọi', '0', '0', ''],
      ['6', "An,'=1+1", 'Chưa gọi', '0', '0', ''],
    ])
    await expect(message(page)).toContainText('Đã xuất bảng điểm của 6 học sinh ra tệp “SoDiem_Lớp_6A_2_Toán_.csv”')
    await expect(drawer(page).root).toContainText('Tệp có họ tên học sinh và chỉ được lưu trên máy này')
    expect(await saved(page)).toEqual(before)
    expect(requests.filter((url) => !url.startsWith('blob:'))).toEqual([])
  })

  test('points of another window that this one has not noticed are in the file', async ({ page }) => {
    await openClasses(page, { 'Lớp 6A': ['Lê An'] })
    await saveUnnoticed(page, withClasses({ 'Lớp 6A': [{ name: 'Lê An', grades: { t1: 10 } }] }))
    const download = page.waitForEvent('download')
    await classTab(page).scores.click()
    expect(new TextDecoder().decode(await downloaded(await download))).toContain('1;Lê An;Chưa gọi;0;10;')
  })

  test('a class without students gives no file and a message', async ({ page }) => {
    let files = 0
    page.on('download', () => files++)
    await withStoppedTime(page, () => openClasses(page, { 'Lớp 6A': [] }))
    await classTab(page).scores.click()
    await expect(message(page)).toHaveText('Lớp này chưa có học sinh, nên chưa có bảng điểm.')
    expect(files).toBe(0)
  })
})

test.describe('size', () => {
  const names35 = ['Trần Lê Nguyễn Phương Quỳnh Anh Thư', 'Nguyễn Hoàng Phương Khánh Linh Đan', 'Phạm Nguyễn Trường Giang Bảo Long']
  const SYSTEM = {
    subject: 'Toán 9',
    text: 'Giải hệ phương trình bằng phương pháp thế:\n$$\\begin{cases} 2x - y = 1 \\\\ x + 3y = 11 \\end{cases}$$\nSau đó thử lại nghiệm.',
    answer: 'Nghiệm là $(x; y) = (2; 3)$.',
  }
  const hidden = (page: Page, part: 'root' | 'question') =>
    result(page)[part].evaluate((element) => [
      element.scrollHeight - element.clientHeight, element.scrollWidth - element.clientWidth,
    ])
  /** The cards are random. Puts the longest title and text where the chosen card is told. */
  const setLongestCard = (page: Page) => {
    const [title, text] = (['title', 'text'] as const).map(
      (part) => PERKS.map((perk) => perk[part]).sort((a, b) => b.length - a.length)[0]!,
    )
    return result(page).root.evaluate((root, [title, text]) => {
      for (const strong of root.querySelectorAll('.perk-status strong, .perk strong')) strong.textContent = title!
      root.querySelector('.perk-status > span')!.textContent = `${text} `
    }, [title, text])
  }
  const fontSize = (page: Page, part: 'question' | 'clock') =>
    result(page)[part].evaluate((element) => parseFloat(getComputedStyle(element).fontSize))

  for (const [turnSize, width, height] of [[1, 1280, 720], [3, 1280, 720], [1, 1536, 730], [3, 1536, 730], [3, 1920, 1080]] as const) {
    test(`at ${width} x ${height} nothing has to be scrolled (${turnSize})`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await openQuestion(page, { settings: { turnSize }, questions: [SYSTEM] }, names35.slice(0, turnSize))
      const check = async () => {
        expect(await hidden(page, 'root')).toEqual([0, 0])
        expect(await hidden(page, 'question')).toEqual([0, 0])
      }
      await check()
      await result(page).cards.first().click()
      await result(page).clockButton.click()
      await result(page).grade(10).click()
      await expect(result(page).status).toContainText('Đã lưu')
      await setLongestCard(page)
      await check()
      // System fonts of other computers are up to a tenth wider.
      await page.evaluate(() => {
        for (const part of document.querySelectorAll<HTMLElement>('.result, .result button')) part.style.letterSpacing = '0.05em'
      })
      await check()
      expect(await fontSize(page, 'question')).toBeGreaterThanOrEqual(28)
      expect(await fontSize(page, 'clock')).toBeGreaterThanOrEqual(40)
      const name = result(page).names.first()
      expect(await name.evaluate((element) => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(24)
      for (const one of await result(page).names.all()) await expect(one).toBeInViewport({ ratio: 1 })
    })
  }

  for (const [kind, text] of [
    ['a long question', Array.from({ length: 40 }, (_, i) => `Dòng ${i + 1}`).join('\n')],
    ['a wide formula', `$$${Array.from({ length: 60 }, (_, i) => `x_{${i}}`).join(' + ')} = 0$$`],
  ] as const) {
    test(`${kind} scrolls in its own area`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 })
      await openQuestion(page, { ...three, questions: [{ text, answer: 'Đáp số' }] }, names35)
      const { clock, grade, record, close, question, answer } = result(page)
      expect(await hidden(page, 'root')).toEqual([0, 0])
      for (const control of [clock, grade(0), record, close]) await expect(control).toBeInViewport({ ratio: 1 })
      if (kind === 'a wide formula') {
        const formula = question.locator('.formula')
        expect(await formula.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true)
        expect((await hidden(page, 'question'))[1]).toBe(0)
      } else {
        await page.keyboard.press('End') // the question has the focus
        await expect.poll(() => question.evaluate((element) => element.scrollTop)).toBeGreaterThan(100)
        await question.evaluate((element) => (element.scrollTop = 0))
        await answer.click()
        await expect(question.locator('.answer')).toBeInViewport({ ratio: 0.99 }) // of parts of a pixel
      }
    })
  }

  for (const [width, height, text] of [[320, 640, 100], [568, 320, 100], [320, 640, 200]] as const) {
    test(`at ${width} x ${height} with ${text}% text nothing is cut off and each control can be reached`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      const long = names35.map((name) => `${name} ${name} Nguyễnphươngquỳnhanhthưtrầnlênguyễnphương`)
      await openQuestion(page, { ...three, questions: [SYSTEM, QUESTIONS[0]!] }, long)
      const { root, cards, clock, clockButton, other, answer, grade, record, next, close, question } = result(page)
      await page.evaluate((text) => (document.documentElement.style.fontSize = `${text}%`), text)
      await cards.first().click()
      await answer.click()
      await grade(10).click()
      await expect(result(page).status).toContainText('Đã lưu')
      expect((await hidden(page, 'root'))[1]).toBe(0)
      expect((await hidden(page, 'question'))[1]).toBe(0)
      const sticksOut = await root.evaluate((element) => {
        const { left, right } = element.getBoundingClientRect()
        return [...element.querySelectorAll('*')]
          .filter((part) => !part.closest('.unseen, .kicker, .formula'))
          .filter((part) => part.getBoundingClientRect().left < left || part.getBoundingClientRect().right > right)
          .map((part) => part.outerHTML.slice(0, 80))
      })
      expect(sticksOut).toEqual([])
      for (const control of [cards.nth(2), clock, clockButton, other, question, answer, grade(10), grade(8), grade(0), record, next, close]) {
        await control.evaluate((element) => element.scrollIntoView({ block: 'center' }))
        await expect(control).toBeInViewport({ ratio: 0.99 })
      }
    })
  }
})

test('keyboard: the question gets the focus, then its controls in order', async ({ page }) => {
  await openResult(page, { 'Lớp 6A': twelve }, { questions: QUESTIONS.slice(0, 1) })
  const { draw, question, answer, grade, record } = result(page)
  await draw.focus()
  await page.keyboard.press('Enter')
  await expect(question).toBeFocused()
  for (const control of [answer, grade(10), grade(8), grade(0), record]) {
    await page.keyboard.press('Tab')
    await expect(control).toBeFocused()
  }
  await grade(8).focus()
  await page.keyboard.press('Space')
  await expect(grade(8)).toHaveAttribute('aria-pressed', 'true')
  await expect(grade(8)).toBeFocused()
})

test('screen reader: areas that announce are there before their text changes', async ({ page }) => {
  const questions = ['Câu một', 'Câu hai'].map((text) => ({ text, answer: 'Đáp số' }))
  await openResult(page, { 'Lớp 6A': ['Lê An'] }, { questions })
  const status = (await result(page).status.elementHandle())!
  await result(page).draw.click()
  const area = (await result(page).question.elementHandle())!
  expect(await area.getAttribute('aria-live')).toBe('polite')
  const old = await area.textContent()
  // The area arrives together with its first question, so that one is read with the focus.
  await expect(result(page).question).toBeFocused()
  await expect(result(page).question).toHaveAccessibleDescription(old!)
  await result(page).other.click()
  await expect.poll(() => area.textContent()).not.toBe(old)
  await result(page).answer.click()
  await expect.poll(() => area.textContent()).toContain('Đáp án gợi ý')
  await result(page).grade(10).click()
  await expect.poll(() => status.textContent()).toContain('Đã lưu 10 điểm')
  await expect(result(page).grade(10)).toHaveAttribute('aria-pressed', 'true')
})
