import type { Locator, Page } from '@playwright/test'
import { defaultState, type Settings } from '../src/state'
import { COPY_PREFIX, STORAGE_KEY } from '../src/storage'

export const lobby = (page: Page) => ({
  theme: page.getByRole('button', { name: 'Dùng giao diện tối' }),
  fullscreen: page.getByRole('button', { name: 'Mở toàn màn hình' }),
  settings: page.getByRole('button', { name: 'Cài đặt', exact: true }),
  turnSize: (size: number) => turnSizeIn(page.locator('main'), size),
  count: page.locator('main').getByText('Có thể gọi'),
})

const turnSizeIn = (place: Locator, size: number) =>
  place.locator('[role=radiogroup], fieldset', { hasText: /lượt/ }).locator('label', { hasText: String(size) }).locator('input')

export const drawer = (page: Page) => {
  const root = page.getByRole('dialog', { name: 'Cài đặt' })
  return {
    root,
    close: root.getByRole('button', { name: 'Đóng cài đặt' }),
    classTab: root.getByRole('tab', { name: 'Lớp học' }),
    displayTab: root.getByRole('tab', { name: 'Hiển thị' }),
    light: root.getByRole('radio', { name: 'Sáng' }),
    dark: root.getByRole('radio', { name: 'Tối' }),
    fullscreen: root.getByRole('switch', { name: 'Mở toàn màn hình' }),
    noRepeat: root.getByRole('switch', { name: 'Không gọi lại em đã lên bảng' }),
    turnSize: (size: number) => turnSizeIn(root, size),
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
  }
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
  ...(typeof name === 'string' ? { name } : name),
})

interface More {
  /** For each class the places of the called students, from 0, in calling order. */
  called?: Record<string, number[]>
  settings?: Partial<Settings>
}

/** Saved data with these classes; a student is a name or an object with a name and more. */
export const withClasses = (
  classes: Record<string, (string | object)[]>,
  { called = {}, settings }: More = {},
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

export const message = (page: Page) => page.getByRole('status').locator('p')

/** Opens the app as if this text had been saved on an earlier visit. */
export async function openWithSaved(page: Page, text: string) {
  await page.goto('/')
  await page.evaluate(([key, value]) => localStorage.setItem(key!, value!), [STORAGE_KEY, text])
  await page.reload()
}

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
