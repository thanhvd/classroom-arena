import { expect, type Download, type Locator, type Page } from '@playwright/test'
import { defaultState, type Question, type Settings } from '../src/state'
import { COPY_PREFIX, STORAGE_KEY } from '../src/storage'

export const lobby = (page: Page) => ({
  theme: page.getByRole('button', { name: 'Dùng giao diện tối' }),
  sound: page.getByRole('button', { name: 'Bật âm thanh' }),
  fullscreen: page.getByRole('button', { name: 'Mở toàn màn hình' }),
  settings: page.getByRole('button', { name: 'Cài đặt', exact: true }),
  turnSize: (size: number) => turnSizeIn(page.locator('main'), size),
  count: page.locator('main').getByText('Có thể gọi'),
})

const turnSizeIn = (place: Locator, size: number) =>
  place.locator('[role=radiogroup], fieldset', { hasText: /HS\/lượt|Số học sinh/ }).locator('label', { hasText: String(size) }).locator('input')

export const drawer = (page: Page) => {
  const root = page.getByRole('dialog', { name: 'Cài đặt' })
  return {
    root,
    close: root.getByRole('button', { name: 'Đóng cài đặt' }),
    classTab: root.getByRole('tab', { name: 'Lớp học' }),
    questionTab: root.getByRole('tab', { name: 'Câu hỏi' }),
    displayTab: root.getByRole('tab', { name: 'Hiển thị' }),
    light: root.getByRole('radio', { name: 'Sáng' }),
    dark: root.getByRole('radio', { name: 'Tối' }),
    fullscreen: root.getByRole('switch', { name: 'Mở toàn màn hình' }),
    turnSeconds: (seconds: number) => root.getByRole('radio', { name: `${seconds} giây` }),
    noRepeat: root.getByRole('switch', { name: 'Không gọi lại em đã lên bảng' }),
    answerSeconds: (seconds: number) => root.getByRole('radio', { name: `${seconds} giây` }),
    perks: root.getByRole('switch', { name: 'Chọn thẻ may mắn sau mỗi lượt' }),
    turnSize: (size: number) => turnSizeIn(root, size),
    sound: root.getByRole('switch', { name: 'Âm thanh' }),
    voice: root.getByRole('switch', { name: 'Giọng đọc' }),
    textSize: (size: number) => root.getByRole('radio', { name: `${size}%` }),
    overscan: root.getByRole('switch', { name: 'Chừa lề' }),
    shake: root.getByRole('slider', { name: 'Độ rung' }),
    reduceFlash: root.getByRole('switch', { name: 'Giảm chớp sáng' }),
    reduceMotion: root.getByRole('switch', { name: 'Giảm chuyển động' }),
  }
}

export async function openDisplaySettings(page: Page) {
  await lobby(page).settings.click()
  await drawer(page).displayTab.click()
}

export const classTab = (page: Page) => {
  const { root } = drawer(page)
  const button = (name: string) => root.getByRole('button', { name, exact: true })
  return {
    select: root.getByRole('combobox', { name: 'Lớp đang chọn' }),
    add: button('Thêm lớp'),
    rename: button('Đổi tên lớp'),
    remove: button('Xóa lớp'),
    names: root.getByRole('textbox', { name: /^Học sinh/ }),
    save: button('Lưu danh sách'),
    import: button('Nhập từ tệp'),
    fileInput: root.locator('input[type=file]'),
    sample: button('Dùng 35 tên mẫu'),
    students: root.getByRole('group', { name: 'Học sinh vắng' }).getByRole('button'),
    everyonePresent: button('Tất cả có mặt'),
    designation: root.locator('summary'),
    designate: root.getByRole('group', { name: 'Học sinh được chỉ định' }).getByRole('button'),
    cancelDesignation: button('Hủy chỉ định'),
    called: root.getByRole('group', { name: 'Học sinh đã lên bảng' }).getByRole('button'),
    calledTitle: root.getByRole('heading', { name: /^Đã lên bảng/ }),
    resetCalled: button('Đặt lại danh sách đã gọi'),
    scores: button('Xuất bảng điểm'),
  }
}

export const questionTab = (page: Page) => {
  const { root } = drawer(page)
  const button = (name: string) => root.getByRole('button', { name, exact: true })
  return {
    subject: root.getByRole('textbox', { name: 'Môn hoặc chủ đề' }),
    text: root.getByRole('textbox', { name: 'Nội dung câu hỏi' }),
    answer: root.getByRole('textbox', { name: 'Đáp án' }),
    add: button('Thêm vào kho'),
    import: button('Thêm từ tệp'),
    fileInput: root.locator('input[type=file]'),
    notAdded: root.getByText('chưa được thêm vào kho'),
    title: root.getByRole('heading', { name: /^Kho câu hỏi/ }),
    samples: button('Dùng 5 câu hỏi mẫu'),
    /** The questions in the list, each with subject, text and answer. */
    items: root.locator('.questions > li'),
    remove: root.getByRole('button', { name: /^Xóa câu hỏi thứ/ }),
  }
}

const fullQuestions = (questions: Partial<Question>[]) =>
  questions.map((question, i) => ({ id: `q${i}`, subject: 'Toán', text: 'Tính.', answer: '', ...question }))

/** Opens the question settings, with these questions saved on an earlier visit or on a first run. */
export async function openQuestions(page: Page, questions?: Partial<Question>[]) {
  if (questions) {
    await openWithSaved(page, JSON.stringify({ ...defaultState, questions: fullQuestions(questions) }))
  } else await page.goto('/')
  await lobby(page).settings.click()
  await drawer(page).questionTab.click()
}

/** The question or form on top of everything. */
export const dialog = (page: Page) => {
  const root = page.locator('dialog')
  return {
    root,
    name: root.getByRole('textbox', { name: 'Tên lớp' }),
    cancel: root.getByRole('button', { name: 'Hủy' }),
    confirm: root.locator('[type=submit]'),
  }
}

export const lobbyClass = (page: Page) =>
  page.locator('main').getByRole('combobox', { name: 'Lớp đang chọn' })

const student = (name: string | object, i: number) => ({
  id: `s${i}`,
  absent: false,
  calledCount: 0,
  lastPerk: '',
  grades: {},
  ...(typeof name === 'string' ? { name } : name),
})

interface More {
  /** For each class the places of the called students, from 0, in calling order. */
  called?: Record<string, number[]>
  settings?: Partial<Settings>
  questions?: Partial<Question>[]
}

/** Saved data with these classes; a student is a name or an object with a name and more. */
export const withClasses = (
  classes: Record<string, (string | object)[]>,
  { called = {}, settings, questions }: More = {},
) => {
  const list = Object.entries(classes).map(([name, students]) => ({
    id: name,
    name,
    students: students.map(student),
    calledIds: (called[name] ?? []).map((i) => `s${i}`),
  }))
  return JSON.stringify({
    ...defaultState,
    settings: { ...defaultState.settings, ...settings },
    classes: list,
    activeClassId: list[0]!.id,
    ...(questions && { questions: fullQuestions(questions) }),
  })
}

/** Opens the class settings as if these classes had been saved on an earlier visit. */
export async function openClasses(
  page: Page,
  classes: Record<string, (string | object)[]>,
  more?: More,
) {
  await openWithSaved(page, withClasses(classes, more))
  await lobby(page).settings.click()
}

export const stage = (page: Page) => {
  const root = page.locator('.stage')
  return {
    root,
    start: root.getByRole('button', { name: 'Bắt đầu' }),
    back: root.getByRole('button', { name: 'Đổi trò chơi' }),
    picture: root.getByRole('img'),
    live: root.locator('.live'),
    banner: root.locator('.banner[role=status]'),
    progress: root.locator('.progress'),
    count: root.getByText('Có thể gọi'),
  }
}

export const result = (page: Page) => {
  const root = page.getByRole('dialog', { name: /^Mời .*em lên bảng$/ })
  return {
    root,
    names: root.locator('.winner'),
    cards: root.locator('.perk'),
    cardStatus: root.locator('.perk-status[role=status]'),
    record: root.getByRole('button', { name: 'Ghi nhận', exact: true }),
    next: root.getByRole('button', { name: 'Ghi nhận và chơi tiếp' }),
    close: root.getByRole('button', { name: /^Đóng, .*không ghi nhận$/ }),
    draw: root.getByRole('button', { name: 'Bốc câu hỏi' }),
    other: root.getByRole('button', { name: 'Đổi câu' }),
    question: root.getByRole('group', { name: 'Câu hỏi' }),
    answer: root.getByRole('button', { name: /đáp án$/ }),
    clock: root.getByRole('timer'),
    clockButton: root.getByRole('button', { name: /^(Bắt đầu đếm|Tạm dừng|Tiếp tục|Đếm lại)$/ }),
    grade: (points: 10 | 8 | 0) =>
      root.getByRole('button', { name: { 10: 'Tốt: +10 điểm', 8: 'Đạt: +8 điểm', 0: 'Cần cố gắng' }[points] }),
    status: root.locator('.result-status[role=status]'),
  }
}

/** Runs a turn to its result, which some games open a few seconds after the time in the settings. */
export async function runToResult(page: Page, seconds = 8) {
  for (let i = 0; i < (seconds + 4) * 4 && (await result(page).root.count()) === 0; i++) await page.clock.runFor(250)
  await expect(result(page).root).toBeVisible()
}

/** The same chance in every run, for the scene and for who is drawn. */
export const seedRandom = (page: Page, seed: number) =>
  page.addInitScript((start) => {
    const dice = (seed: number) => () => {
      seed = (seed + 0x6d2b79f5) | 0
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
    }
    Math.random = dice(start)
    // Dice of its own, so that the draw and the scene do not get the same numbers.
    const draw = dice(~start)
    crypto.getRandomValues = (array) => {
      const { buffer, byteOffset, byteLength } = array as unknown as Uint8Array
      const bytes = new Uint8Array(buffer, byteOffset, byteLength)
      bytes.forEach((_, i) => (bytes[i] = draw() * 256))
      return array
    }
  }, seed)

/** From now on remembers the texts of the last picture. */
export const watchTexts = (page: Page) =>
  page.evaluate(() => {
    const { fillText, clearRect } = CanvasRenderingContext2D.prototype
    const seen = Object.assign(window, { seen: [] as { text: string; y: number; size: number }[] })
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      seen.seen = []
      clearRect.apply(this, args)
    }
    CanvasRenderingContext2D.prototype.fillText = function (this: CanvasRenderingContext2D, ...args: any[]) {
      seen.seen.push({ text: args[0], y: args[2], size: parseFloat(this.font.match(/([\d.]+)px/)![1]!) })
      fillText.apply(this, args as any)
    }
  })
/** The names of the last picture that are larger than this, below this share of its height, from its top. */
export const largeNames = (page: Page, from: number, least = 30) =>
  page.evaluate(([from, least]) => {
    const { height } = document.querySelector('.picture')!.getBoundingClientRect()
    return (window as any).seen
      .filter(({ text, y, size }: any) => y > height * from && size > least && /\D/.test(text))
      .sort((a: any, b: any) => a.y - b.y)
      .map(({ text }: any) => text) as string[]
  }, [from, least] as const)

export const card = (page: Page, title = 'Vòng quay gọi tên') => page.getByRole('button', { name: title })

/** Opens a page with `open`. From then on time stands still and passes only with `page.clock.runFor`. */
export async function withStoppedTime(page: Page, open: () => Promise<unknown>) {
  await page.clock.install({ time: new Date(2026, 11, 25, 8) })
  await open()
  await page.clock.pauseAt(new Date(2026, 11, 25, 9))
}

/**
 * Opens the stage of the wheel with saved classes. From then on time stands still and passes only
 * with `page.clock.runFor`, so that a turn takes no longer than its pictures need.
 */
export async function openStage(page: Page, classes: Record<string, (string | object)[]>, more: More = {}) {
  const text = withClasses(classes, { ...more, settings: { turnSeconds: 8, ...more.settings } })
  await withStoppedTime(page, () => openWithSaved(page, text))
  await card(page).click()
}

export const finish = (page: Page) => page.clock.runFor(8100)

/** Opens the stage and plays a turn to its result. */
export async function openResult(page: Page, classes: Record<string, (string | object)[]>, more?: More) {
  await openStage(page, classes, more)
  await stage(page).start.click()
  await finish(page)
  await result(page).root.waitFor()
}

/** The picked students as places in the list, from the numbers in the result. */
export const picked = async (page: Page) =>
  (await result(page).names.allTextContents()).map((text) => Number(text.match(/Số (\d+)/)![1]) - 1)

/** Lets the browser refuse to store the data of the app, until `allowWrites` is called. */
export const refuseWrites = (page: Page) =>
  page.evaluate((key) => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new DOMException('full', 'QuotaExceededError')
      original.call(this, name, value)
    }
    Object.assign(window, { allowWrites: () => (Storage.prototype.setItem = original) })
  }, STORAGE_KEY)

export const message = (page: Page) => page.getByRole('status').locator('p')

/** Opens the app as if this text had been saved on an earlier visit. */
export async function openWithSaved(page: Page, text: string) {
  await page.goto('/')
  await page.evaluate(([key, value]) => localStorage.setItem(key!, value!), [STORAGE_KEY, text])
  await page.reload()
}

/** Stores text without the event that other windows normally get. */
export const saveUnnoticed = (page: Page, text: string) =>
  page.evaluate(([key, value]) => localStorage.setItem(key!, value!), [STORAGE_KEY, text])

export const saved = (page: Page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), STORAGE_KEY)

export const copies = (page: Page) =>
  page.evaluate(
    (prefix) =>
      Object.keys(localStorage)
        .filter((key) => key.startsWith(prefix))
        .map((key) => localStorage.getItem(key)),
    COPY_PREFIX,
  )

/** Fills the real storage of the browser until not even one more character fits. */
export const fillStorage = (page: Page) =>
  page.evaluate(() => {
    let chunk = 'x'.repeat(1 << 20)
    for (let i = 0; chunk; i++) {
      try {
        localStorage.setItem(`fill${i}`, chunk)
      } catch {
        chunk = chunk.slice(0, chunk.length >> 1)
      }
    }
  })

export const refuseFullscreen = (page: Page) =>
  page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new TypeError('refused'))
  })

export const inFullscreen = (page: Page) =>
  page.evaluate(() => document.fullscreenElement === document.documentElement)

/** The bytes of a file the page has handed to the browser. */
export async function downloaded(file: Download) {
  const bytes: number[] = []
  for await (const chunk of await file.createReadStream()) bytes.push(...chunk)
  return new Uint8Array(bytes)
}

/**
 * Elements of stage and result that lie partly outside the screen, or outside the margin when there
 * is one, or hold more than they show. A result may be higher than the screen; it scrolls.
 */
export const cut = (page: Page, marginX = 0, marginY = 0, selector = '.stage *, .result, .result *') =>
  page.evaluate(
    ([x, y, selector]) =>
      [...document.querySelectorAll(selector)]
        .filter((element) => {
          if (element.matches('svg *, .progress, .unseen')) return false
          const box = element.getBoundingClientRect()
          const inResult = element.closest('.result') !== null
          return (
            box.width > 0 &&
            box.height > 0 &&
            (box.left < x - 0.5 || box.right > innerWidth - x + 0.5 ||
              (!inResult && (box.top < y - 0.5 || box.bottom > innerHeight - y + 0.5)) ||
              element.scrollWidth > Math.max(element.clientWidth, 1) + 1)
          )
        })
        .map((element) => {
          const { left, top, right, bottom } = element.getBoundingClientRect()
          return `${element.tagName}.${element.className} ${[left, top, right, bottom].map(Math.round)} ${element.scrollWidth}/${element.clientWidth}`
        }),
    [marginX, marginY, selector] as const,
  )
